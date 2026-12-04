import { describe, it, expect, vi } from 'vitest';

vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));
import { deleteErrorMessage } from './useDeleteUser';

// 4 December 2026: the function was not deployed yet, the request failed before it reached one,
// and the dialog said "o.json is not a function". It should say what happened.
describe('what the delete dialog says when nothing was deleted', () => {
  it('passes on the function’s own refusal', async () => {
    const context = new Response(JSON.stringify({ error: 'You cannot delete your own account.' }), { status: 403 });
    expect(await deleteErrorMessage({ name: 'FunctionsHttpError', message: 'Edge Function returned a non-2xx status code', context })).toBe('You cannot delete your own account.');
  });

  it('says the service could not be reached when the request never got there', async () => {
    const said = await deleteErrorMessage({ name: 'FunctionsFetchError', message: 'Failed to send a request to the Edge Function', context: new TypeError('Load failed') });
    expect(said).toMatch(/could not be reached/);
    expect(said).not.toMatch(/json/);
  });

  it('falls back to the error itself, saying nothing was deleted', async () => {
    expect(await deleteErrorMessage({ message: 'Something odd' })).toBe('Nothing was deleted: Something odd');
  });
});
