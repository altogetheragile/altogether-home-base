import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';
import { supabase } from '@/integrations/supabase/client';
import { arrivalCode, arrivalError, confirmUrl } from '@/lib/auth/authLinks';
import { settleArrival } from '@/lib/auth/settleArrival';

// ============= Where a confirmation link lands =============
//
// The link from "Confirm your email" arrives here with a code. The Supabase client has usually
// exchanged it already (it does that for any page that loads with one); if not, this page does.
// Then the member goes to their dashboard with a welcome. A code that turns out to be a password
// reset goes on to /auth/reset, so a reset link that lands here by way of the home page still works.
// An expired, used or wrong-browser link says so and offers a new email. See authLinks.ts.

type Outcome = 'checking' | 'problem';

const AuthConfirm = () => {
  const navigate = useNavigate();
  const supabaseError = arrivalError();
  // Supabase's own "link expired" reply needs no checking.
  const [outcome, setOutcome] = useState<Outcome>(supabaseError && !arrivalCode ? 'problem' : 'checking');
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);

  useEffect(() => {
    document.title = 'Confirm Your Email | Altogether Agile';
    if (supabaseError && !arrivalCode) return;
    let live = true;
    settleArrival(arrivalCode).then((where) => {
      if (!live) return;
      if (where === 'dashboard') navigate('/dashboard?welcome=1', { replace: true });
      else if (where === 'reset') navigate('/auth/reset', { replace: true });
      else setOutcome('problem');
    });
    return () => { live = false; };
  }, [navigate, supabaseError]);

  const resend = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setSendError(null);
    const { error } = await supabase.auth.resend({ type: 'signup', email, options: { emailRedirectTo: confirmUrl() } });
    setSending(false);
    if (error) setSendError('That did not send. Check the address, or wait a minute and try again.');
    else setSent(true);
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navigation />
      <div id="main-content" className="flex flex-1 items-center justify-center px-4 py-12">
        <Card className="w-full max-w-md">
          {outcome === 'checking' ? (
            <CardHeader>
              <CardTitle>Confirming your email</CardTitle>
              <CardDescription>One moment while we sign you in.</CardDescription>
            </CardHeader>
          ) : (
            <>
              <CardHeader>
                <CardTitle>This link has not worked</CardTitle>
                <CardDescription>
                  It may have expired, been used already, or been opened in a different browser from the one you
                  signed up in. If you have already confirmed, you can simply sign in.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {sent ? (
                  <p role="status" className="rounded-md border border-primary/30 bg-primary/5 px-3 py-2 text-sm">
                    A new confirmation email is on its way to <strong>{email}</strong>. Open it in this browser.
                  </p>
                ) : (
                  <form onSubmit={resend} className="space-y-3" aria-label="Send a new confirmation email">
                    <div className="space-y-1.5">
                      <Label htmlFor="resend-email">Your email</Label>
                      <Input id="resend-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
                    </div>
                    {sendError && <p role="alert" className="text-sm text-destructive">{sendError}</p>}
                    <Button type="submit" className="w-full" disabled={sending}>
                      {sending ? 'Sending...' : 'Send a new confirmation email'}
                    </Button>
                  </form>
                )}
                <Button variant="outline" className="w-full" onClick={() => navigate('/auth')}>Go to sign in</Button>
              </CardContent>
            </>
          )}
        </Card>
      </div>
      <Footer />
    </div>
  );
};

export default AuthConfirm;
