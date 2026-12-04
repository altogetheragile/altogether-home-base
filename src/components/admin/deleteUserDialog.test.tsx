import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

// Admin's Delete User (4 December 2026): confirmed by typing the account's email; the deleting is
// done by the admin-delete-user edge function, never the browser.

const invoke = vi.fn();
vi.mock('@/integrations/supabase/client', () => ({ supabase: { functions: { invoke: (...a: unknown[]) => invoke(...a) } } }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
const { DeleteUserDialog } = await import('./DeleteUserDialog');

const user = { id: 'u-1', email: 'test.member@example.com', full_name: 'Test Member' };
const show = (onOpenChange = vi.fn()) => {
  render(<QueryClientProvider client={new QueryClient()}><DeleteUserDialog user={user} open onOpenChange={onOpenChange} /></QueryClientProvider>);
  return onOpenChange;
};

describe('deleting an account from Admin', () => {
  beforeEach(() => invoke.mockReset());

  it('cannot be pressed until the account’s email is typed', () => {
    show();
    const del = screen.getByRole('button', { name: 'Delete account' });
    expect(del).toBeDisabled();
    fireEvent.change(screen.getByLabelText(/to confirm/), { target: { value: 'someone@example.com' } });
    expect(del).toBeDisabled();
    fireEvent.change(screen.getByLabelText(/to confirm/), { target: { value: 'Test.Member@example.com' } });
    expect(del).toBeEnabled();
  });

  it('asks the edge function to delete it, and closes when it has', async () => {
    invoke.mockResolvedValue({ data: { deleted: 'u-1' }, error: null });
    const onOpenChange = show();
    fireEvent.change(screen.getByLabelText(/to confirm/), { target: { value: 'test.member@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: 'Delete account' }));
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    expect(invoke).toHaveBeenCalledWith('admin-delete-user', { body: { userId: 'u-1', typedEmail: 'test.member@example.com' } });
  });

  it('says why when the server refuses, and stays open', async () => {
    const context = new Response(JSON.stringify({ error: 'This account is an administrator. Remove their admin role first, then delete it.' }), { status: 400 });
    invoke.mockResolvedValue({ data: null, error: Object.assign(new Error('Edge Function returned a non-2xx status code'), { context }) });
    const onOpenChange = show();
    fireEvent.change(screen.getByLabelText(/to confirm/), { target: { value: 'test.member@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: 'Delete account' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Remove their admin role first');
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
  });
});
