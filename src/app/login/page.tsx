'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import { ArrowLeft, Lock, Mail, Phone, ShieldCheck, User } from 'lucide-react';
import { createSupabaseBrowserClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { useCrisis } from '@/components/providers/crisis-provider';
import { DayNightToggle } from '@/components/layout/day-night-toggle';
import { cn } from '@/lib/utils';

type AuthMode = 'signin' | 'signup';
type AuthMethod = 'email' | 'phone';

export default function LoginPage() {
  const router = useRouter();
  const { theme, toggleTheme, updateSettings, markAuthenticated } = useCrisis();

  const [waveRevealed, setWaveRevealed] = useState(false);
  const [mode, setMode] = useState<AuthMode>('signin');
  const [method, setMethod] = useState<AuthMethod>('email');

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setWaveRevealed(true), 1650);
    return () => clearTimeout(t);
  }, []);

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    if (!email.trim() || password.length < 6) {
      setErrorMsg('Please enter a valid email and a password of at least 6 characters.');
      return;
    }
    if (mode === 'signup' && displayName.trim().length < 2) {
      setErrorMsg('Please enter your name (at least 2 characters) to sign up.');
      return;
    }

    setLoading(true);
    try {
      const endpoint = mode === 'signup' ? '/api/auth/signup' : '/api/auth/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          display_name: displayName.trim(),
          email: email.trim(),
          password,
          remember_me: rememberMe,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Authentication failed.');
      }
      await updateSettings({ operator_name: data.user?.display_name || email.split('@')[0] });
      markAuthenticated();
      setStatusMsg(mode === 'signup' ? 'Account created! Entering Command Center...' : 'Signed in! Redirecting...');
      setTimeout(() => router.push('/'), 350);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const handlePhoneAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    if (phone.trim().length < 8) {
      setErrorMsg('Enter a valid phone number with country code (e.g. +91...).');
      return;
    }

    setLoading(true);
    const supabase = createSupabaseBrowserClient();

    if (!supabase || !isSupabaseConfigured()) {
      await updateSettings({ operator_name: `Op-${phone.slice(-4)}` });
      markAuthenticated();
      setStatusMsg('Phone operator session started (Prototype Mode). Redirecting...');
      setLoading(false);
      setTimeout(() => router.push('/'), 400);
      return;
    }

    try {
      if (!otpSent) {
        const { error } = await supabase.auth.signInWithOtp({ phone: phone.trim() });
        if (error) throw error;
        setOtpSent(true);
        setStatusMsg('OTP sent to your phone number.');
      } else {
        const { error } = await supabase.auth.verifyOtp({
          phone: phone.trim(),
          token: otp.trim(),
          type: 'sms',
        });
        if (error) throw error;
        await updateSettings({ operator_name: `Op-${phone.slice(-4)}` });
        markAuthenticated();
        router.push('/');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Phone verification failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleAuth = async () => {
    setErrorMsg(null);
    setStatusMsg(null);
    const supabase = createSupabaseBrowserClient();
    if (!supabase || !isSupabaseConfigured()) {
      setErrorMsg('Google OAuth requires Supabase Auth configuration in .env.local.');
      return;
    }
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/` },
    });
    if (error) setErrorMsg(error.message);
  };

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)] flex items-center justify-center p-4 sm:p-6">
      {/* Multi-Layer Liquid Wave Reveal Curtain */}
      <AnimatePresence>
        {!waveRevealed && (
          <motion.div
            initial={{ y: 0 }}
            animate={{ y: '-120%' }}
            exit={{ opacity: 0 }}
            transition={{ delay: 0.45, duration: 1.15, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-50 pointer-events-none flex flex-col justify-end overflow-hidden"
            style={{
              background: 'linear-gradient(180deg, #091F5C 0%, #334DAF 55%, #7096D1 100%)',
            }}
          >
            <div className="flex flex-col items-center justify-center flex-1 text-[#F9FBFF] gap-3">
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                className="h-16 w-16 rounded-full bg-white p-3 shadow-2xl"
              >
                <img src="/logo.png" alt="CrisisSense" className="h-full w-full object-contain" />
              </motion.div>
              <motion.span
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15, duration: 0.4 }}
                className="text-xl font-semibold tracking-tight"
              >
                CrisisSense
              </motion.span>
            </div>
            {/* Undulating Dual SVG Wave Bottom Edge */}
            <div className="relative w-full h-24 -mb-1 overflow-hidden">
              <motion.svg
                animate={{ x: [0, -40, 0] }}
                transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
                viewBox="0 0 1440 120"
                className="absolute bottom-0 left-0 w-[110%] h-24 text-[#D0E4FE]/40 fill-current"
                preserveAspectRatio="none"
              >
                <path d="M0,48 C280,110 620,10 980,72 C1220,112 1340,40 1440,24 L1440,120 L0,120 Z" />
              </motion.svg>
              <motion.svg
                animate={{ x: [-30, 0, -30] }}
                transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
                viewBox="0 0 1440 120"
                className="absolute bottom-0 left-0 w-[110%] h-20 text-[var(--bg-canvas)] fill-current"
                preserveAspectRatio="none"
              >
                <path d="M0,64 C320,120 560,0 960,64 C1200,104 1340,48 1440,32 L1440,120 L0,120 Z" />
              </motion.svg>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Split Login Card */}
      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-5xl rounded-[32px] bg-[var(--bg-surface)] shadow-2xl p-3 sm:p-4 grid grid-cols-1 lg:grid-cols-2 gap-4"
      >
        {/* Left Column: Auth Form */}
        <div className="flex flex-col justify-between p-5 sm:p-8">
          <div className="flex items-center justify-between gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-elevated)] hover:bg-[var(--bg-muted)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Command Center</span>
            </Link>
            <DayNightToggle theme={theme} onToggle={toggleTheme} />
          </div>

          <div className="my-6 max-w-sm w-full mx-auto space-y-5">
            {/* Brand + Title */}
            <div className="space-y-2">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-full bg-white p-1.5 shadow-sm flex items-center justify-center">
                  <img src="/logo.png" alt="CrisisSense" className="h-full w-full object-contain" />
                </div>
                <span className="text-sm font-semibold tracking-tight">CrisisSense</span>
              </div>
              <h1 className="text-2xl font-semibold tracking-tight">
                {mode === 'signin' ? 'Sign in' : 'Create account'}
              </h1>
              <p className="text-xs text-[var(--text-muted)]">
                Access the AI Emergency Triage Command Center with Email, Phone, or Google.
              </p>
            </div>

            {/* Sign In / Sign Up Switch */}
            <div className="grid grid-cols-2 rounded-full bg-[var(--bg-elevated)] p-1">
              <LayoutGroup id="auth-mode-switch">
                {(['signin', 'signup'] as const).map((m) => {
                  const active = mode === m;
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => {
                        setMode(m);
                        setErrorMsg(null);
                        setStatusMsg(null);
                      }}
                      className={cn(
                        'relative rounded-full py-1.5 text-xs font-medium z-10 transition-colors',
                        active ? 'text-[#F9FBFF]' : 'text-[var(--text-secondary)]'
                      )}
                    >
                      {active && (
                        <motion.span
                          layoutId="auth-mode-pill"
                          transition={{ type: 'spring', stiffness: 280, damping: 26 }}
                          className="absolute inset-0 rounded-full bg-[#334DAF] -z-10 shadow-sm"
                        />
                      )}
                      {m === 'signin' ? 'Sign in' : 'Sign up'}
                    </button>
                  );
                })}
              </LayoutGroup>
            </div>

            {/* Email or Phone Form */}
            <AnimatePresence mode="wait">
              {method === 'email' ? (
                <motion.form
                  key="email-form"
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 12 }}
                  transition={{ duration: 0.2 }}
                  onSubmit={handleEmailAuth}
                  className="space-y-3.5"
                >
                  <AnimatePresence initial={false}>
                    {mode === 'signup' && (
                      <motion.label
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2 }}
                        className="block space-y-1 text-xs overflow-hidden"
                      >
                        <span className="font-medium text-[var(--text-secondary)]">Full Name</span>
                        <div className="relative">
                          <User className="h-4 w-4 absolute left-3.5 top-3 text-[var(--text-muted)]" />
                          <input
                            type="text"
                            value={displayName}
                            onChange={(e) => setDisplayName(e.target.value)}
                            placeholder="Operator Name"
                            className="w-full rounded-full bg-[var(--bg-elevated)] pl-10 pr-4 py-2.5 text-sm"
                            required={mode === 'signup'}
                          />
                        </div>
                      </motion.label>
                    )}
                  </AnimatePresence>

                  <label className="block space-y-1 text-xs">
                    <span className="font-medium text-[var(--text-secondary)]">Email Address</span>
                    <div className="relative">
                      <Mail className="h-4 w-4 absolute left-3.5 top-3 text-[var(--text-muted)]" />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="operator@crisissense.org"
                        className="w-full rounded-full bg-[var(--bg-elevated)] pl-10 pr-4 py-2.5 text-sm"
                        required
                      />
                    </div>
                  </label>

                  <label className="block space-y-1 text-xs">
                    <span className="font-medium text-[var(--text-secondary)]">Password</span>
                    <div className="relative">
                      <Lock className="h-4 w-4 absolute left-3.5 top-3 text-[var(--text-muted)]" />
                      <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full rounded-full bg-[var(--bg-elevated)] pl-10 pr-4 py-2.5 text-sm"
                        required
                      />
                    </div>
                  </label>

                  <div className="flex items-center justify-between text-xs">
                    <label className="inline-flex items-center gap-2 cursor-pointer text-[var(--text-secondary)]">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                      />
                      <span>Remember me</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setStatusMsg('Contact your shift supervisor or use Supabase Auth recovery.')}
                      className="text-[var(--accent-link)] hover:underline"
                    >
                      Forgot password?
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full rounded-full bg-[#334DAF] hover:bg-[#7096D1] text-[#F9FBFF] py-2.5 text-sm font-medium shadow-md disabled:opacity-50"
                  >
                    {loading ? 'Please wait...' : mode === 'signin' ? 'Sign in' : 'Create account'}
                  </button>
                </motion.form>
              ) : (
                <motion.form
                  key="phone-form"
                  initial={{ opacity: 0, x: 12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -12 }}
                  transition={{ duration: 0.2 }}
                  onSubmit={handlePhoneAuth}
                  className="space-y-3.5"
                >
                  <label className="block space-y-1 text-xs">
                    <span className="font-medium text-[var(--text-secondary)]">Phone Number</span>
                    <div className="relative">
                      <Phone className="h-4 w-4 absolute left-3.5 top-3 text-[var(--text-muted)]" />
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 98765 43210"
                        className="w-full rounded-full bg-[var(--bg-elevated)] pl-10 pr-4 py-2.5 text-sm"
                        required
                      />
                    </div>
                  </label>

                  {otpSent && (
                    <label className="block space-y-1 text-xs">
                      <span className="font-medium text-[var(--text-secondary)]">Verification Code (OTP)</span>
                      <input
                        type="text"
                        value={otp}
                        onChange={(e) => setOtp(e.target.value)}
                        placeholder="6-digit code"
                        className="w-full rounded-full bg-[var(--bg-elevated)] px-4 py-2.5 text-sm"
                        required
                      />
                    </label>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full rounded-full bg-[#334DAF] hover:bg-[#7096D1] text-[#F9FBFF] py-2.5 text-sm font-medium shadow-md disabled:opacity-50"
                  >
                    {loading ? 'Processing...' : otpSent ? 'Verify OTP & Sign in' : 'Send OTP'}
                  </button>
                </motion.form>
              )}
            </AnimatePresence>

            {errorMsg && (
              <div className="rounded-2xl bg-red-500/15 px-3.5 py-2 text-xs text-red-400">{errorMsg}</div>
            )}
            {statusMsg && (
              <div className="rounded-2xl bg-emerald-500/15 px-3.5 py-2 text-xs text-emerald-400">{statusMsg}</div>
            )}

            {/* Auth Provider Logos: ONLY Google, Email, Phone */}
            <div className="pt-2 space-y-3">
              <div className="text-center text-[11px] text-[var(--text-muted)]">
                Continue with Google, Email, or Phone
              </div>
              <div className="flex items-center justify-center gap-3">
                {/* Google */}
                <button
                  type="button"
                  onClick={handleGoogleAuth}
                  aria-label="Continue with Google"
                  title="Continue with Google"
                  className="h-11 w-11 rounded-full bg-[var(--bg-elevated)] hover:bg-[var(--bg-muted)] shadow-sm flex items-center justify-center"
                >
                  <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
                    <path
                      fill="#EA4335"
                      d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.8-5.5 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.3 14.6 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12s4.3 9.6 9.6 9.6c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-2H12z"
                    />
                    <path
                      fill="#34A853"
                      d="M3.5 7.3l3.2 2.3C7.6 7.5 9.6 6 12 6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.3 14.6 2.4 12 2.4 8.3 2.4 5.1 4.5 3.5 7.3z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M12 21.6c2.6 0 4.8-.9 6.4-2.4l-3-2.5c-.8.6-1.9 1-3.4 1-2.6 0-4.8-1.7-5.6-4.1l-3.2 2.5c1.6 3.2 4.9 5.5 8.8 5.5z"
                    />
                    <path
                      fill="#4285F4"
                      d="M21.2 12.2c0-.6-.1-1.1-.2-2H12v3.9h5.5c-.3 1.3-1.1 2.4-2.1 3.1l3 2.5c1.8-1.6 2.8-4.1 2.8-7.5z"
                    />
                  </svg>
                </button>

                {/* Email */}
                <button
                  type="button"
                  onClick={() => setMethod('email')}
                  aria-label="Sign in with Email"
                  title="Sign in with Email"
                  className={cn(
                    'h-11 w-11 rounded-full shadow-sm flex items-center justify-center transition-colors',
                    method === 'email'
                      ? 'bg-[#334DAF] text-[#F9FBFF]'
                      : 'bg-[var(--bg-elevated)] hover:bg-[var(--bg-muted)] text-[var(--text-primary)]'
                  )}
                >
                  <Mail className="h-5 w-5" />
                </button>

                {/* Phone */}
                <button
                  type="button"
                  onClick={() => setMethod('phone')}
                  aria-label="Sign in with Phone"
                  title="Sign in with Phone"
                  className={cn(
                    'h-11 w-11 rounded-full shadow-sm flex items-center justify-center transition-colors',
                    method === 'phone'
                      ? 'bg-[#334DAF] text-[#F9FBFF]'
                      : 'bg-[var(--bg-elevated)] hover:bg-[var(--bg-muted)] text-[var(--text-primary)]'
                  )}
                >
                  <Phone className="h-5 w-5" />
                </button>
              </div>
            </div>
          </div>

          <div className="text-[11px] text-[var(--text-muted)] text-center">
            Decision-support prototype. No automatic emergency dispatch.
          </div>
        </div>

        {/* Right Column: Sky & Foliage Hero Image */}
        <div className="relative min-h-[380px] lg:min-h-[600px] rounded-[26px] overflow-hidden shadow-lg">
          <img
            src="/login-hero.jpg"
            alt="Sunlit sky and foliage"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(9, 31, 92, 0.10) 0%, rgba(9, 31, 92, 0.45) 60%, rgba(9, 31, 92, 0.85) 100%)',
            }}
          />

          <div className="relative z-10 h-full flex flex-col justify-end p-6 sm:p-8 text-[#F9FBFF] space-y-5">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/15 backdrop-blur-md px-3 py-1 text-xs font-medium">
                <ShieldCheck className="h-3.5 w-3.5 text-[#D0E4FE]" />
                <span>CrisisSense Command</span>
              </div>
              <h2 className="text-2xl font-semibold tracking-tight">Welcome to CrisisSense</h2>
              <p className="text-xs text-[#E8F2FE]/90 leading-relaxed max-w-md">
                Multilingual AI emergency triage converting citizen distress messages into an explainable,
                human-verifiable incident queue.
              </p>
            </div>

            <div className="rounded-2xl bg-white/15 backdrop-blur-md p-4 space-y-1.5 shadow-lg">
              <div className="text-sm font-semibold">Evidence-First Human Triage</div>
              <p className="text-xs text-[#E8F2FE]/90 leading-relaxed">
                Every report deserves attention. Every decision deserves evidence. Every uncertain fact deserves human verification.
              </p>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
