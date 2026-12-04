import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

/** Delete a sign-in account, as an administrator. The work and the checks are in the
 *  admin-delete-user edge function, which holds the service role; the browser never does. */
export function useDeleteUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ userId, typedEmail }: { userId: string; typedEmail: string }) => {
      const { data, error } = await supabase.functions.invoke('admin-delete-user', { body: { userId, typedEmail } });
      // The function answers a refusal with a message in the body; functions.invoke wraps any
      // non-2xx as a FunctionsHttpError, so read the message back out of its response.
      if (error) {
        const context = (error as { context?: Response }).context;
        const said = context ? await context.json().then((b: { error?: string }) => b.error).catch(() => null) : null;
        throw new Error(said ?? error.message);
      }
      return data as { deleted: string };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success('Account deleted');
    },
  });
}
