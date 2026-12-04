// ============= Where an emailed auth link lands, and what kind it was =============
//
// 4 December 2026: a new member clicked "Confirm Your Signup" and was asked to set a new password.
// Two faults met. Supabase did not accept the address sign-up asked for, so the link went to the
// project's Site URL (the vercel.app address), which redirects to the home page with ?code=; and
// the Site's middleware sent every arriving code to /auth/reset, which signed them in and showed a
// password form. A sign-up code and a reset code look identical in a URL.
//
// They are told apart by the Supabase client, not the URL: the reset request stores its PKCE
// verifier marked "recovery", and exchanging the code reports it (PASSWORD_RECOVERY). This module
// records that, and the code the page arrived with, before the client's own background exchange
// can strip it.

export const RECOVERY_FLAG = 'aa-auth-recovery';

/** Where a sign-up confirmation link should land: this site's /auth/confirm. */
export const confirmUrl = (origin: string = window.location.origin): string => `${origin}/auth/confirm`;

/** Where a password reset link should land. Its own route, so the two flows cannot cross. */
export const resetUrl = (origin: string = window.location.origin): string => `${origin}/auth/reset`;

/** The ?code= this page arrived with, read once when the app loads. */
export const arrivalCode: string | null = typeof window === 'undefined'
  ? null
  : new URLSearchParams(window.location.search).get('code');

/** An error Supabase sent back instead of a code (an expired or used link). */
export function arrivalError(search: string = typeof window === 'undefined' ? '' : window.location.search + window.location.hash.replace(/^#/, '&')): string | null {
  const p = new URLSearchParams(search);
  return p.get('error_description') ?? p.get('error_code') ?? p.get('error');
}

export const markRecovery = (): void => { try { sessionStorage.setItem(RECOVERY_FLAG, '1'); } catch { /* private mode */ } };
export const clearRecovery = (): void => { try { sessionStorage.removeItem(RECOVERY_FLAG); } catch { /* private mode */ } };
export const isRecovery = (): boolean => { try { return sessionStorage.getItem(RECOVERY_FLAG) === '1'; } catch { return false; } };

/** Whether an exchanged code was a password reset. auth-js returns `redirectType: 'recovery'` from
 *  exchangeCodeForSession (2.117) but its declared type does not include it yet. */
export const wasRecovery = (data: unknown): boolean =>
  !!data && typeof data === 'object' && (data as { redirectType?: string | null }).redirectType === 'recovery';
