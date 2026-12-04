import { describe, it, expect } from 'vitest';
import { confirmUrl, resetUrl, arrivalError, wasRecovery, markRecovery, isRecovery, clearRecovery } from './authLinks';

// 4 December 2026: a sign-up confirmation landed on the password reset form. The two links now land
// on their own routes, and a code is told apart by what the Supabase client says it was.

describe('where an emailed auth link lands', () => {
  it('sends a confirmation and a reset to different places', () => {
    expect(confirmUrl('https://altogetheragile.com')).toBe('https://altogetheragile.com/auth/confirm');
    expect(resetUrl('https://altogetheragile.com')).toBe('https://altogetheragile.com/auth/reset');
  });

  it('knows a reset only when the client says so', () => {
    expect(wasRecovery({ session: {}, redirectType: 'recovery' })).toBe(true);
    expect(wasRecovery({ session: {}, redirectType: null })).toBe(false);
    expect(wasRecovery({ session: {} })).toBe(false);
    expect(wasRecovery(null)).toBe(false);
  });

  it('remembers a reset for the rest of the visit, until the password is changed', () => {
    clearRecovery();
    expect(isRecovery()).toBe(false);
    markRecovery();
    expect(isRecovery()).toBe(true);
    clearRecovery();
    expect(isRecovery()).toBe(false);
  });

  it('reads Supabase’s "link expired" reply, in the query or the fragment', () => {
    expect(arrivalError('?error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired'))
      .toBe('Email link is invalid or has expired');
    expect(arrivalError('&error=access_denied&error_code=otp_expired')).toBe('otp_expired');
    expect(arrivalError('?code=abc')).toBeNull();
  });
});
