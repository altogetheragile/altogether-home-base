import { supabase } from '@/integrations/supabase/client';
import { isRecovery, wasRecovery } from './authLinks';

/** Where an arriving auth link should go: the dashboard (a sign-up confirmation), the reset form (a
 *  password reset) or an explanation (expired, used, or opened in another browser). */
export async function settleArrival(code: string | null): Promise<'dashboard' | 'reset' | 'problem'> {
  let { data: { session } } = await supabase.auth.getSession();
  if (isRecovery()) return 'reset';
  if (!session && code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) return 'problem';
    if (wasRecovery(data)) return 'reset';
    session = data.session;
  }
  return session ? 'dashboard' : 'problem';
}
