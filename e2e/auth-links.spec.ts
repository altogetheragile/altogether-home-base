import { test, expect, type Page, type BrowserContext } from '@playwright/test';

// Where an emailed auth link lands (4 December 2026). A new member clicked "Confirm Your Signup" and
// was asked to set a new password: the link fell back to the Site URL, and every arriving code was
// sent to the reset form. These run the built App in a real browser with Supabase's server faked:
// the Supabase client, its cookies and the routing are the real ones; only the token exchange and
// the user lookup are answered here, since a test cannot open a real inbox.
//
// A returning link carries a code; the browser that asked for it holds the matching verifier in a
// cookie, marked "/recovery" when it was a password reset. That cookie is what tells the two apart.

const REF = 'wqaplkypnetifpqrungv';
const VERIFIER_COOKIE = `sb-${REF}-auth-token-code-verifier`;
const b64url = (s: string) => Buffer.from(s, 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

const user = {
  id: '00000000-0000-4000-8000-00000000e2e1', aud: 'authenticated', role: 'authenticated',
  email: 'new.member@example.com', email_confirmed_at: new Date().toISOString(),
  app_metadata: { provider: 'email' }, user_metadata: { full_name: 'New Member' }, created_at: new Date().toISOString(),
};
const jwt = (() => {
  const head = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = b64url(JSON.stringify({ sub: user.id, role: 'authenticated', aud: 'authenticated', email: user.email, exp: Math.floor(Date.now() / 1000) + 3600, aal: 'aal1', session_id: 'e2e' }));
  return `${head}.${body}.e2e`;
})();
const session = { access_token: jwt, token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, refresh_token: 'e2e-refresh', user };

async function fakeSupabase(page: Page, exchange: 'ok' | 'fails') {
  await page.route(`https://${REF}.supabase.co/auth/v1/token**`, (route) => (exchange === 'ok'
    ? route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(session) })
    : route.fulfill({ status: 403, contentType: 'application/json', body: JSON.stringify({ code: 'flow_state_expired', error_code: 'flow_state_expired', msg: 'invalid flow state, flow state has expired' }) })));
  await page.route(`https://${REF}.supabase.co/auth/v1/user**`, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(user) }));
  await page.route(`https://${REF}.supabase.co/auth/v1/factors**`, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  // The fake session's token is not signed by Supabase, so the database would refuse every request
  // made with it and the App would wait for its site settings for ever. Database reads go out as
  // the public key instead, as a signed-out visitor's would.
  await page.route(`https://${REF}.supabase.co/rest/v1/**`, (route) => {
    const headers = route.request().headers();
    return route.continue({ headers: { ...headers, authorization: `Bearer ${headers.apikey}` } });
  });
}

async function holdVerifier(context: BrowserContext, kind: 'signup' | 'recovery') {
  const value = kind === 'recovery' ? 'e2e-verifier/recovery' : 'e2e-verifier';
  await context.addCookies([{ name: VERIFIER_COOKIE, value: `base64-${b64url(JSON.stringify(value))}`, url: 'http://localhost:4173' }]);
}

test.describe('an emailed auth link lands in the right place', () => {
  test('a sign-up confirmation signs the member in and welcomes them on the dashboard', async ({ page, context }) => {
    await fakeSupabase(page, 'ok');
    await holdVerifier(context, 'signup');
    await page.goto('/auth/confirm?code=e2e-signup-code');
    await expect(page).toHaveURL(/\/dashboard\?welcome=1/, { timeout: 20_000 });
    await expect(page.getByText(/Welcome to Altogether Agile/)).toBeVisible();
    await expect(page.getByLabel(/New password/i)).toHaveCount(0);
  });

  test('a sign-up confirmation that reaches the reset form is sent on to the dashboard', async ({ page, context }) => {
    await fakeSupabase(page, 'ok');
    await holdVerifier(context, 'signup');
    await page.goto('/auth/reset?code=e2e-signup-code');
    await expect(page).toHaveURL(/\/dashboard\?welcome=1/, { timeout: 20_000 });
  });

  test('a password reset lands on the reset form', async ({ page, context }) => {
    await fakeSupabase(page, 'ok');
    await holdVerifier(context, 'recovery');
    await page.goto('/auth/reset?code=e2e-recovery-code');
    await expect(page).toHaveURL(/\/auth\/reset/);
    await expect(page).toHaveTitle('Reset Password | Altogether Agile');
    await expect(page.locator('input[type="password"]').first()).toBeVisible({ timeout: 20_000 });
  });

  test('a password reset that arrives at /auth/confirm goes on to the reset form', async ({ page, context }) => {
    await fakeSupabase(page, 'ok');
    await holdVerifier(context, 'recovery');
    await page.goto('/auth/confirm?code=e2e-recovery-code');
    await expect(page).toHaveURL(/\/auth\/reset/, { timeout: 20_000 });
  });

  test('an expired or used link says so and offers a new email', async ({ page, context }) => {
    await fakeSupabase(page, 'fails');
    await holdVerifier(context, 'signup');
    await page.goto('/auth/confirm?code=e2e-old-code');
    await expect(page.getByText('This link has not worked')).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('button', { name: 'Send a new confirmation email' })).toBeVisible();
  });

  test('Supabase’s own "link expired" reply is explained too', async ({ page }) => {
    await page.goto('/auth/confirm?error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired');
    await expect(page.getByText('This link has not worked')).toBeVisible({ timeout: 20_000 });
  });
});

test('after Sign Up the "check your email" message stays on screen, and the link is asked to land on /auth/confirm', async ({ page }) => {
  let asked: string | null = null;
  await page.route(`https://${REF}.supabase.co/auth/v1/signup**`, (route) => {
    asked = new URL(route.request().url()).searchParams.get('redirect_to');
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ...user, email_confirmed_at: null, identities: [{ id: 'x' }] }) });
  });
  await page.route(`https://${REF}.supabase.co/auth/v1/logout**`, (route) => route.fulfill({ status: 204, body: '' }));
  await page.goto('/auth');
  await page.getByRole('tab', { name: 'Sign Up' }).click();
  await page.getByTestId('fullname-input').fill('New Member');
  await page.getByTestId('email-signup-input').fill('new.member@example.com');
  await page.getByTestId('password-signup-input').fill('a-long-password');
  await page.getByTestId('signup-submit-button').click();
  const panel = page.getByTestId('check-your-email');
  await expect(panel).toBeVisible();
  await expect(panel).toContainText('new.member@example.com');
  await page.waitForTimeout(6000); // longer than a toast lasts
  await expect(panel).toBeVisible();
  expect(asked).toMatch(/^http:\/\/localhost:4173\/auth\/confirm/);
});
