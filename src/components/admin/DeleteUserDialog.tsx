import { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useDeleteUser } from '@/hooks/useDeleteUser';

/** Delete an account, confirmed by typing its email address. Permanent, so it says what goes. */
export function DeleteUserDialog({ user, open, onOpenChange }: {
  user: { id: string; email: string | null; full_name?: string | null } | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [typed, setTyped] = useState('');
  const del = useDeleteUser();
  const email = user?.email ?? '';
  const matches = !!email && typed.trim().toLowerCase() === email.toLowerCase();
  const close = (o: boolean) => { if (!o) { setTyped(''); del.reset(); } onOpenChange(o); };

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Delete this account?</DialogTitle>
          <DialogDescription className="space-y-2">
            <span className="block">
              <strong className="text-foreground">{user?.full_name || email}</strong> will no longer be able to sign in. Their
              profile and their own records (event registrations, saved work) are deleted with the account.
            </span>
            <span className="block">This cannot be undone.</span>
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!user || !matches) return;
            del.mutate({ userId: user.id, typedEmail: typed }, { onSuccess: () => close(false) });
          }}
        >
          <Label htmlFor="delete-confirm">Type <span className="font-mono">{email}</span> to confirm</Label>
          <Input id="delete-confirm" autoComplete="off" value={typed} onChange={(e) => setTyped(e.target.value)} />
          {del.error && <p role="alert" className="text-sm text-destructive">{del.error.message}</p>}
          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={() => close(false)}>Cancel</Button>
            <Button type="submit" variant="destructive" disabled={!matches || del.isPending}>
              {del.isPending ? 'Deleting...' : 'Delete account'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
