// ============= Whether an administrator may delete an account =============
//
// Asked for on 4 December 2026: "How do I delete users? I cannot seem to in Admin." Deleting a
// sign-in account needs the service role, so it happens in admin-delete-user, never in the browser.
// The rules are here, pure, so they can be tested without a server.

export interface DeleteRequest {
  callerId: string;
  callerIsAdmin: boolean;
  targetId: string;
  targetEmail: string | null;
  targetIsAdmin: boolean;
  /** What the administrator typed to confirm: the account's email address. */
  typedEmail: string;
}

/** Why a deletion is refused, or null when it may go ahead. */
export function refuseDelete(r: DeleteRequest): string | null {
  if (!r.callerIsAdmin) return 'Only an administrator can delete accounts.';
  if (!r.targetId) return 'No account was chosen.';
  if (r.targetId === r.callerId) return 'You cannot delete your own account from here.';
  if (r.targetIsAdmin) return 'This account is an administrator. Remove their admin role first, then delete it.';
  const want = (r.targetEmail ?? '').trim().toLowerCase();
  if (!want || r.typedEmail.trim().toLowerCase() !== want) return 'The email you typed does not match this account.';
  return null;
}

/** What to tell the administrator when the database refuses. Supabase says only "Database error
 *  deleting user": the account is still named as the author or editor of something on the site
 *  (a created_by or updated_by column with no delete rule). */
export function explainDeleteFailure(message: string): string {
  return /database error/i.test(message)
    ? 'The database would not delete this account: it is still recorded as the author or editor of '
      + 'content on the site. Nothing was deleted. Ask for the content to be handed over first.'
    : `Nothing was deleted: ${message}`;
}
