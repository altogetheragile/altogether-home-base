import { describe, it, expect } from 'vitest';
import { refuseDelete, explainDeleteFailure } from '../../../supabase/functions/_shared/deleteUserRules';

// The rules admin-delete-user applies before it deletes a sign-in account (4 December 2026).

const ok = { callerId: 'me', callerIsAdmin: true, targetId: 'them', targetEmail: 'Test.Member@example.com', targetIsAdmin: false, typedEmail: 'test.member@example.com' };

describe('deleting an account from Admin', () => {
  it('goes ahead for an administrator who typed the account’s email', () => {
    expect(refuseDelete(ok)).toBeNull();
    expect(refuseDelete({ ...ok, typedEmail: '  TEST.MEMBER@example.com ' })).toBeNull();
  });

  it('refuses anyone who is not an administrator', () => {
    expect(refuseDelete({ ...ok, callerIsAdmin: false })).toMatch(/Only an administrator/);
  });

  it('refuses your own account and another administrator’s', () => {
    expect(refuseDelete({ ...ok, targetId: 'me' })).toMatch(/your own account/);
    expect(refuseDelete({ ...ok, targetIsAdmin: true })).toMatch(/Remove their admin role first/);
  });

  it('refuses when the typed email does not match', () => {
    expect(refuseDelete({ ...ok, typedEmail: 'someone.else@example.com' })).toMatch(/does not match/);
    expect(refuseDelete({ ...ok, typedEmail: '' })).toMatch(/does not match/);
  });

  it('explains the database refusing an account still named on site content', () => {
    expect(explainDeleteFailure('Database error deleting user')).toMatch(/author or editor of content.*Nothing was deleted/);
    expect(explainDeleteFailure('User not found')).toBe('Nothing was deleted: User not found');
  });
});
