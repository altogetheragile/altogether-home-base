import { NextResponse, type NextRequest } from 'next/server';
import { updateSession } from '@/lib/supabase/middleware';

// ============= An auth link that lands here has to get to the form =============
//
// Supabase sends a password reset to the redirect URL it was asked for, and falls back to the
// project's Site URL when that redirect is not on its allowlist. The Site URL is `/`, which this
// app answers, and at the time this app had no auth of any kind - so the link arrived as
//
//   https://altogetheragile.com/?code=5b1e0457-...
//
// and the home page rendered, the code untouched. The person who asked to reset their password got
// the home page and no explanation.
//
// The App owns /auth/confirm, which exchanges the code and sends a password reset on to
// /auth/reset and anything else to the dashboard. So anything arriving here carrying one is sent
// there with its query intact. It used to be sent to /auth/reset, and a sign-up confirmation that
// fell back to the Site URL asked a new member to set a new password (4 December 2026).
//
// This is a safety net, not the fix. The fix is the redirect allowlist in the Supabase dashboard,
// so the link points at /auth/confirm or /auth/reset in the first place. This is here because the Site URL will
// always be `/`, and a link that has already been emailed cannot be corrected.

// A code, or Supabase's reply that the link had expired or been used: both belong on /auth/confirm.
const AUTH_PARAMS = ['code', 'token_hash', 'error_code'];

export async function middleware(request: NextRequest) {
  const { searchParams, pathname } = request.nextUrl;

  // The redirect first. A link carrying a code is on its way somewhere else, and refreshing a
  // session it has not established yet would be work thrown away.
  if (AUTH_PARAMS.some((p) => searchParams.has(p))) {
    const target = new URL('/auth/confirm', request.url);
    searchParams.forEach((value, key) => target.searchParams.set(key, value));
    // Where it came from, so the form can say something useful if it needs to.
    if (pathname !== '/') target.searchParams.set('from', pathname);
    return NextResponse.redirect(target);
  }

  // Otherwise keep the shared session fresh, so a Server Component can ask who is asking.
  // See lib/supabase/middleware.ts for why this cannot happen in the page itself.
  return updateSession(request);
}

export const config = {
  // Every page this app serves, and nothing static.
  matcher: ['/((?!_next/static|_next/image|favicon.ico|images|og|robots.txt|sitemap.xml).*)'],
};
