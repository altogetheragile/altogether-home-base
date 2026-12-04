// POST { userId, typedEmail } as an administrator. Deletes the sign-in account; the profile, roles
// and the member's own records go with it (their tables cascade). Refuses: a non-administrator, the
// caller's own account, another administrator, and a typed email that does not match the account.
// The rules are in ../_shared/deleteUserRules.ts.
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.5';
import { refuseDelete, explainDeleteFailure } from '../_shared/deleteUserRules.ts';

const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

const corsHeaders = {
  'Access-Control-Allow-Origin': Deno.env.get('ALLOWED_ORIGIN') || 'https://altogetheragile.com',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  const supabase = createClient(supabaseUrl, supabaseServiceKey);
  const token = req.headers.get('Authorization')?.replace('Bearer ', '');
  const { data: { user }, error: authError } = await supabase.auth.getUser(token);
  if (authError || !user) return json({ error: 'Unauthorized' }, 401);
  const { data: callerIsAdmin } = await supabase.rpc('has_role', { _user_id: user.id, _role: 'admin' });

  let body: { userId?: string; typedEmail?: string } = {};
  try { body = await req.json(); } catch { return json({ error: 'Send userId and typedEmail.' }, 400); }
  const targetId = String(body.userId ?? '');

  const { data: target, error: findError } = targetId
    ? await supabase.auth.admin.getUserById(targetId)
    : { data: { user: null }, error: null };
  if (callerIsAdmin === true && targetId && (findError || !target?.user)) return json({ error: 'That account no longer exists.' }, 404);
  const { data: targetIsAdmin } = targetId ? await supabase.rpc('has_role', { _user_id: targetId, _role: 'admin' }) : { data: false };

  const refusal = refuseDelete({
    callerId: user.id,
    callerIsAdmin: callerIsAdmin === true,
    targetId,
    targetEmail: target?.user?.email ?? null,
    targetIsAdmin: targetIsAdmin === true,
    typedEmail: String(body.typedEmail ?? ''),
  });
  if (refusal) return json({ error: refusal }, callerIsAdmin === true ? 400 : 403);

  const { error } = await supabase.auth.admin.deleteUser(targetId);
  if (error) return json({ error: explainDeleteFailure(error.message) }, 409);
  console.log(`admin-delete-user: ${user.id} deleted ${targetId}`);
  return json({ deleted: targetId });
});
