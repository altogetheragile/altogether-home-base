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
      if (error) throw new Error(await deleteErrorMessage(error));
      return data as { deleted: string };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success('Account deleted');
    },
  });
}

/** What to tell the admin when the delete did not happen. The function answers a refusal with a
 *  message in the body, and functions.invoke wraps that non-2xx as an error whose context is the
 *  Response. When the request never reached a function (not deployed, offline, blocked) the
 *  context is not a Response at all, and reading it as one said "o.json is not a function". */
export async function deleteErrorMessage(error: { message: string; name?: string; context?: unknown }): Promise<string> {
  const context = error.context as { json?: () => Promise<unknown> } | undefined;
  if (context && typeof context.json === 'function') {
    const body = await context.json().catch(() => null) as { error?: unknown } | null;
    if (body && typeof body.error === 'string') return body.error;
  }
  if (error.name === 'FunctionsFetchError' || error.name === 'FunctionsRelayError') {
    return 'Nothing was deleted: the delete service could not be reached. It may not be deployed yet, or the connection dropped. Try again in a minute.';
  }
  return `Nothing was deleted: ${error.message}`;
}
