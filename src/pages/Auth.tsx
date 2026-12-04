
import { useState } from "react";
import { AppLink } from '@/components/AppLink';
import { useAppNavigate } from '@/hooks/useAppNavigate';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { useEffect } from "react";
import { getFriendlyAuthError } from "@/utils/authErrors";
import { supabase } from "@/integrations/supabase/client";
import { confirmUrl, resetUrl } from "@/lib/auth/authLinks";
import { cleanupAuthState } from "@/utils/authCleanup";
import type { Factor } from "@supabase/auth-js";
import type { MfaAuthError } from "@/types/supabaseMfa";
import { useCompanyName } from '@/hooks/useCompanyName';

const Auth = () => {
  const companyName = useCompanyName();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(false);
  // After Sign Up: the address the confirmation went to. The form gives way to a message that stays
  // on screen; a toast that faded was the only sign anything had happened.
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [resent, setResent] = useState(false);

  // MFA state
  const [mfaRequired, setMfaRequired] = useState(false);
  const [, setMfaFactors] = useState<Factor[]>([]);
  const [mfaFactorId, setMfaFactorId] = useState<string | null>(null);
  const [mfaChallengeId, setMfaChallengeId] = useState<string | null>(null);
  const [mfaCode, setMfaCode] = useState("");

  const { signIn, signUp, user } = useAuth();
  const { toast } = useToast();
  const navigate = useAppNavigate();

  // Helper to navigate after successful auth
  const navigateAfterAuth = () => {
    const returnTo = sessionStorage.getItem('auth:returnTo');
    if (returnTo) {
      sessionStorage.removeItem('auth:returnTo');
      navigate(returnTo);
    } else {
      navigate('/');
    }
  };

  // Start MFA challenge after an MFA-required sign-in response
  const handleStartMfa = async (factorsHint?: Factor[]) => {
    try {
      // Prevent redirect race by marking MFA step immediately
      setMfaRequired(true);

      let factors: Factor[] = Array.isArray(factorsHint) ? factorsHint : [];
      if (factors.length === 0) {
        try {
          const { data } = await supabase.auth.mfa.listFactors();
          factors = data?.all ?? [];
        } catch (error) {
          console.error('MFA: failed to list factors:', error);
        }
      }
      setMfaFactors(factors);

      const verifiedTotp = factors.find((f) => f.factor_type === "totp" && f.status === "verified");
      if (!verifiedTotp) {
        const hasTotp = factors.some((f) => f.factor_type === "totp");
        setMfaRequired(false);
        toast({
          title: hasTotp ? "Authenticator not verified" : "No authenticator found",
          description: hasTotp ? "Finish authenticator setup before using MFA." : "Add an authenticator app in your profile to enable MFA.",
          variant: "destructive",
        });
        try {
          const { data: sess } = await supabase.auth.getSession();
          if (sess?.session) {
            navigateAfterAuth();
          }
        } catch (error) {
          console.error('MFA: failed to check session after factor check:', error);
        }
        return;
      }

      const { data: chData, error: chErr } = await supabase.auth.mfa.challenge({ factorId: verifiedTotp.id });
      if (chErr) throw chErr;
      const challengeId = chData?.id ?? null;
      setMfaFactorId(verifiedTotp.id);
      setMfaChallengeId(challengeId);
      toast({ title: "MFA required", description: "Enter the 6‑digit code from your authenticator app." });
    } catch (err: unknown) {
      // Don't sign the user out on challenge errors
      setMfaRequired(false);
      const message = err instanceof Error ? err.message : "Please try again.";
      toast({ title: "MFA challenge failed", description: message, variant: "destructive" });
    }
  };

useEffect(() => {
  let cancelled = false;
  (async () => {
    if (!user || mfaRequired) {
      return;
    }

    // If another part of the app requested MFA prompt, honor it
    const flag = sessionStorage.getItem('mfa:prompt');
    if (flag) {
      sessionStorage.removeItem('mfa:prompt');
      await handleStartMfa();
      return;
    }

    try {
      const { data: aalData } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      const currentLevel = aalData?.currentLevel;

      if (currentLevel === 'aal2') {
        if (!cancelled) navigateAfterAuth();
        return;
      }

      const { data: lf } = await supabase.auth.mfa.listFactors();
      const all = lf?.all ?? [];
      const verifiedTotp = all.find((f) => f.factor_type === 'totp' && f.status === 'verified');

      if (verifiedTotp) {
        await handleStartMfa(all);
        return;
      }

      // No verified TOTP → safe to redirect
      if (!cancelled) navigateAfterAuth();
    } catch (err) {
      if (!cancelled) navigateAfterAuth();
    }
  })();
  return () => { cancelled = true; };
}, [user, mfaRequired, navigate]);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Reset any previous MFA state
      setMfaRequired(false);
      setMfaFactorId(null);
      setMfaChallengeId(null);
      setMfaCode("");

      const result = await signIn(email, password);
      
      if (!result) {
        toast({
          title: "Error signing in",
          description: "An unexpected error occurred",
          variant: "destructive",
        });
        setLoading(false);
        return;
      }

      const { data, error } = result;

      if (error) {
        const mfaErr = error as MfaAuthError;
        const isMfaError = mfaErr.name === 'AuthMFAError' || /mfa|factor/i.test(mfaErr.message || '');
        if (isMfaError) {
          // MFA factor hints are not part of the typed error; start MFA without hints
          await handleStartMfa();
          setLoading(false);
          return;
        }
        const friendly = getFriendlyAuthError(error, 'sign-in');
        toast({ title: friendly.title, description: friendly.description, variant: friendly.variant });
        setLoading(false);
        return;
      }

      // No error: check if MFA is required but not signaled via error, and proactively step up to AAL2 when TOTP exists
      try {
        const hasSession = !!data?.session;
        const hasUser = !!data?.user;
        const userFactors = data?.user?.factors;

        // If Supabase hinted factors but no session was returned, start MFA immediately
        if (!hasSession && (Array.isArray(userFactors) ? userFactors.length > 0 : hasUser)) {
          await handleStartMfa(userFactors ?? undefined);
          setLoading(false);
          return;
        }

        // If we do have a session, check AAL and step up if needed
        const { data: aalData } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
        if (aalData?.currentLevel !== 'aal2') {
          const { data: lf } = await supabase.auth.mfa.listFactors();
          const all = lf?.all ?? [];
          const verifiedTotp = all.find((f) => f.factor_type === 'totp' && f.status === 'verified');
          if (verifiedTotp) {
            await handleStartMfa(all);
            setLoading(false);
            return;
          }
        }
      } catch (aalErr) {
        console.error('Auth: AAL check failed after sign-in:', aalErr);
      }

      toast({ title: "Welcome back!", description: "You have been signed in successfully." });
      navigateAfterAuth();
    } catch (err) {
      const friendly = getFriendlyAuthError(err, 'sign-in');
      toast({
        title: friendly.title,
        description: friendly.description,
        variant: friendly.variant,
      });
    }

    setLoading(false);
  };

  // Verify the TOTP code to complete sign in
  const handleVerifyMfa = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mfaFactorId) return;
    setLoading(true);
    try {
      const { error } = await supabase.auth.mfa.verify({
        factorId: mfaFactorId,
        challengeId: mfaChallengeId!,
        code: mfaCode,
      });
      if (error) throw error;
      setMfaRequired(false);
      setMfaCode("");
      setMfaChallengeId(null);
      try {
        await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      } catch (aalErr) {
        console.error('MFA: AAL check failed after verification:', aalErr);
      }
      toast({ title: "MFA verified (AAL2)", description: "You're fully signed in." });
      navigateAfterAuth();
    } catch (err: unknown) {
      const mfaErr = err as MfaAuthError;
      const msg = (mfaErr.message || '').toLowerCase();
      const is422 = mfaErr.status === 422 || mfaErr.statusCode === 422;
      const isExpired = /expired|challenge|not found/i.test(msg);
      if (is422 || isExpired) {
        try { await refreshMfaChallenge(); } catch (refreshErr) { console.error('MFA: failed to refresh challenge:', refreshErr); }
      }
      toast({ title: is422 || isExpired ? "Code expired or invalid" : "Invalid code", description: is422 || isExpired ? "We requested a fresh code. Enter the latest 6‑digit code." : (mfaErr.message || "Please try again."), variant: is422 || isExpired ? undefined : "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const cancelMfa = async () => {
    setMfaRequired(false);
    setMfaFactorId(null);
    setMfaChallengeId(null);
    setMfaCode("");
    try {
      cleanupAuthState();
      await supabase.auth.signOut({ scope: "global" });
    } catch (error) {
      console.error('MFA cancel: sign-out failed:', error);
    }
  };

  const refreshMfaChallenge = async () => {
    if (!mfaFactorId) return;
    try {
      const { data, error } = await supabase.auth.mfa.challenge({ factorId: mfaFactorId });
      if (error) throw error;
      setMfaChallengeId(data?.id ?? null);
      setMfaCode("");
      toast({ title: "New code requested", description: "Enter the latest 6‑digit code." });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Try again.";
      toast({ title: "Couldn't refresh code", description: message, variant: "destructive" });
    }
  };

  const handleForgotPassword = async () => {
    if (!email) {
      toast({
        title: "Enter your email",
        description: "Please enter your email above, then click Forgot password.",
        variant: "destructive",
      });
      return;
    }
    try {
      const redirectTo = resetUrl();
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
      if (error) {
        const friendly = getFriendlyAuthError(error, 'sign-in');
        toast({ title: friendly.title, description: friendly.description, variant: friendly.variant });
      } else {
        toast({
          title: "Reset link sent",
          description: "Check your email for a password reset link.",
        });
      }
    } catch (err) {
      const friendly = getFriendlyAuthError(err, 'sign-in');
      toast({ title: friendly.title, description: friendly.description, variant: friendly.variant });
    }
  };
  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const result = await signUp(email, password, fullName);
      
      if (!result) {
        toast({
          title: "Error creating account",
          description: "An unexpected error occurred",
          variant: "destructive",
        });
        setLoading(false);
        return;
      }

      const { error } = result;

      if (error) {
        const friendly = getFriendlyAuthError(error, 'sign-up');
        toast({
          title: friendly.title,
          description: friendly.description,
          variant: friendly.variant,
        });
      } else {
        setSentTo(email);
        setResent(false);
      }
    } catch (err) {
      const friendly = getFriendlyAuthError(err, 'sign-up');
      toast({
        title: friendly.title,
        description: friendly.description,
        variant: friendly.variant,
      });
    }

    setLoading(false);
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navigation />
      
      <div id="main-content" className="flex-1 flex items-center justify-center py-12">
        <div className="w-full max-w-md">
          <Tabs defaultValue="signin" className="space-y-6">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="signin">Sign In</TabsTrigger>
              <TabsTrigger value="signup">Sign Up</TabsTrigger>
            </TabsList>

            <TabsContent value="signin">
              <Card>
                <CardHeader>
                  <CardTitle>Welcome Back</CardTitle>
                  <CardDescription>
                    Sign in to your {companyName} account to access your courses and events.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={mfaRequired ? handleVerifyMfa : handleSignIn} className="space-y-4" data-testid="sign-in-form">
                    {!mfaRequired ? (
                      <>
                        <div className="space-y-2">
                          <Label htmlFor="email">Email</Label>
                          <Input
                            id="email"
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                            data-testid="email-input"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="password">Password</Label>
                          <Input
                            id="password"
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                            data-testid="password-input"
                          />
                        </div>
                        <Button 
                          type="submit" 
                          className="w-full" 
                          disabled={loading}
                          data-testid="signin-submit-button"
                        >
                          {loading ? "Signing in..." : "Sign In"}
                        </Button>
                        <div className="mt-2 text-right">
                          <button
                            type="button"
                            onClick={handleForgotPassword}
                            className="text-sm text-muted-foreground hover:text-primary"
                          >
                            Forgot password?
                          </button>
                        </div>
                      </>
                    ) : (
                      <>
                        <p className="text-sm text-muted-foreground">Enter the 6‑digit code from your authenticator app.</p>
                        <div className="space-y-2">
                          <Label htmlFor="mfa-code">6‑digit code</Label>
                          <Input
                            id="mfa-code"
                            value={mfaCode}
                            onChange={(e) => {
                              const v = e.target.value.replace(/\D/g, '').slice(0, 6);
                              setMfaCode(v);
                            }}
                            placeholder="123456"
                            inputMode="numeric"
                            maxLength={6}
                          />
                        </div>
                          <div className="flex gap-2">
                            <Button type="submit" disabled={loading || mfaCode.length < 6}>Verify</Button>
                            <Button type="button" variant="secondary" onClick={refreshMfaChallenge} disabled={loading || !mfaFactorId}>Refresh code</Button>
                            <Button type="button" variant="outline" onClick={cancelMfa}>Cancel</Button>
                          </div>
                      </>
                    )}
                  </form>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="signup">
              <Card>
                <CardHeader>
                  <CardTitle>Create Account</CardTitle>
                  <CardDescription>
                    Join {companyName} to register for events and access exclusive content.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {sentTo ? (
                    <div role="status" className="space-y-3" data-testid="check-your-email">
                      <p className="text-base font-semibold">Check your email</p>
                      <p className="text-sm text-muted-foreground">
                        We have sent a confirmation link to <strong className="text-foreground">{sentTo}</strong>.
                        Open it in this browser to confirm your account and sign in. It can take a minute or two to arrive;
                        check your spam folder if it does not.
                      </p>
                      {resent && <p className="text-sm">A new link is on its way.</p>}
                      <div className="flex flex-wrap gap-2">
                        <Button type="button" variant="outline" disabled={loading} onClick={async () => {
                          setLoading(true);
                          const { error } = await supabase.auth.resend({ type: 'signup', email: sentTo, options: { emailRedirectTo: confirmUrl() } });
                          setLoading(false);
                          if (error) toast({ title: "Could not send it again", description: "Wait a minute, then try again.", variant: "destructive" });
                          else setResent(true);
                        }}>Send it again</Button>
                        <Button type="button" variant="ghost" onClick={() => setSentTo(null)}>Use a different email</Button>
                      </div>
                    </div>
                  ) : (
                  <form onSubmit={handleSignUp} className="space-y-4" data-testid="sign-up-form">
                    <div className="space-y-2">
                      <Label htmlFor="fullName">Full Name</Label>
                      <Input
                        id="fullName"
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        required
                        data-testid="fullname-input"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="email-signup">Email</Label>
                      <Input
                        id="email-signup"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        data-testid="email-signup-input"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="password-signup">Password</Label>
                      <Input
                        id="password-signup"
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        minLength={6}
                        data-testid="password-signup-input"
                      />
                    </div>
                    <Button 
                      type="submit" 
                      className="w-full" 
                      disabled={loading}
                      data-testid="signup-submit-button"
                    >
                      {loading ? "Creating account..." : "Sign Up"}
                    </Button>
                  </form>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          <div className="text-center mt-6">
            <AppLink to="/" className="text-muted-foreground hover:text-primary">
              ← Back to Home
            </AppLink>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
};

export default Auth;
