import { ArrowLeft, Eye, EyeOff, Loader2, ShieldCheck } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { UserProfile } from '../../shared/types.ts';
import { api, setApiToken } from '../lib/api.ts';

interface AuthPagesProps {
  mode: 'login' | 'signup';
  onSwitchMode: (mode: 'login' | 'signup') => void;
  onBackHome: () => void;
  onAuthenticated: (user: UserProfile, token: string) => void;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

const REMEMBERED_EMAIL_KEY = 'clauseclear_remembered_email';

export function AuthPages({
  mode,
  onSwitchMode,
  onBackHome,
  onAuthenticated,
  onNotify,
}: AuthPagesProps) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState(() => {
    try {
      return localStorage.getItem(REMEMBERED_EMAIL_KEY) || '';
    } catch {
      return '';
    }
  });
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [error, setError] = useState('');
  const [forgotMode, setForgotMode] = useState(false);
  const [forgotNotice, setForgotNotice] = useState('');
  const [authImgFailed, setAuthImgFailed] = useState(false);

  const hasMinLen = password.length >= 8;
  const hasLetterAndNum = /[A-Za-z]/.test(password) && /\d/.test(password);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setForgotNotice('');

    if (forgotMode) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        setError('Please enter a valid email address.');
        return;
      }
      setSubmitting(true);
      try {
        const res = await api.forgotPassword(email.trim());
        setForgotNotice(res.message);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Request failed.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (mode === 'signup') {
      if (fullName.trim().length < 2) {
        setError('Please enter your full name.');
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        setError('Please enter a valid email address.');
        return;
      }
      if (!hasMinLen || !hasLetterAndNum) {
        setError('Password must be at least 8 characters and include both letters and numbers.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
      if (!agreeTerms) {
        setError('Please agree to the Terms and informational disclaimer to continue.');
        return;
      }

      setSubmitting(true);
      try {
        const res = await api.signup({
          fullName: fullName.trim(),
          email: email.trim(),
          password,
        });
        setApiToken(res.token);
        onNotify('success', `Welcome to ClauseClear, ${res.user.fullName}.`);
        onAuthenticated(res.user, res.token);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not create account.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    // Login
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.login({
        email: email.trim(),
        password,
        rememberMe,
      });
      try {
        if (rememberMe) {
          localStorage.setItem(REMEMBERED_EMAIL_KEY, email.trim());
        } else {
          localStorage.removeItem(REMEMBERED_EMAIL_KEY);
        }
      } catch {
        // Ignore storage errors inside restricted contexts
      }
      setApiToken(res.token);
      onNotify('success', `Signed in as ${res.user.fullName}.`);
      onAuthenticated(res.user, res.token);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDemoAccess() {
    setError('');
    setDemoLoading(true);
    try {
      const res = await api.demoLogin();
      setApiToken(res.token);
      onNotify('info', 'Signed in to the Demo Account with a sample rental agreement.');
      onAuthenticated(res.user, res.token);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo login unavailable.');
    } finally {
      setDemoLoading(false);
    }
  }

  function handleGoogleNotice() {
    onNotify(
      'info',
      'Google Sign-In requires external OAuth configuration. Please use email & password or click Try Demo Account.'
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] grid lg:grid-cols-12">
      {/* Left Architectural Photo Panel */}
      <div className="hidden lg:flex lg:col-span-5 relative bg-[#0F1D3A] overflow-hidden flex-col justify-between p-10">
        {!authImgFailed && (
          <img
            src="/src/assets/images/auth_modern_home_1797932043196.jpg"
            alt="Bright modern apartment entryway with oak flooring and navy chair"
            referrerPolicy="no-referrer"
            onError={() => setAuthImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover opacity-55"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#091224]/95 via-[#0F1D3A]/60 to-[#091224]/70" />

        <div className="relative z-10">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-2 text-sm text-slate-200 hover:text-white transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to ClauseClear
          </button>
        </div>

        <div className="relative z-10 max-w-sm">
          <p className="font-display text-2xl font-bold text-white leading-snug mb-3">
            Understand Before You Sign.
          </p>
          <p className="text-sm text-slate-200 leading-relaxed mb-6">
            Review rental agreements in plain English, Hindi, or Telugu with cited page
            numbers, deadline reminders, and balanced negotiation drafts.
          </p>
          <div className="flex items-start gap-2.5 text-xs text-slate-300">
            <ShieldCheck className="w-4 h-4 text-purple-300 shrink-0 mt-0.5" />
            <span>
              Your agreements stay scoped to your account and are processed securely on
              the server.
            </span>
          </div>
        </div>
      </div>

      {/* Right Form Panel */}
      <div className="lg:col-span-7 flex flex-col justify-center items-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          <div className="lg:hidden mb-6">
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-2 text-sm text-slate-600 hover:text-[#0F1D3A] cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Home
            </button>
          </div>

          <div className="mb-7">
            <p className="font-display font-bold text-lg text-[#0F1D3A] mb-1">
              ClauseClear
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F1D3A]">
              {forgotMode
                ? 'Reset your password'
                : mode === 'signup'
                  ? 'Create your account'
                  : 'Welcome back'}
            </h1>
            <p className="text-sm text-slate-600 mt-1.5">
              {forgotMode
                ? 'Enter your registered email to receive recovery instructions.'
                : mode === 'signup'
                  ? 'Upload and analyze rental agreements privately in minutes.'
                  : 'Sign in to access your saved documents, deadlines, and reports.'}
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-7">
            {error && (
              <div
                role="alert"
                className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs sm:text-sm text-red-700"
              >
                {error}
              </div>
            )}
            {forgotNotice && (
              <div className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs sm:text-sm text-emerald-800">
                {forgotNotice}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              {!forgotMode && mode === 'signup' && (
                <div>
                  <label
                    htmlFor="auth-name"
                    className="block text-sm font-medium text-[#0F1D3A] mb-1.5"
                  >
                    Full Name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Ananya Rao"
                    autoComplete="name"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-[#0F1D3A] focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/25 focus:border-[#6D28D9]"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-email"
                  className="block text-sm font-medium text-[#0F1D3A] mb-1.5"
                >
                  Email Address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-[#0F1D3A] focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/25 focus:border-[#6D28D9]"
                />
              </div>

              {!forgotMode && (
                <div>
                  <label
                    htmlFor="auth-password"
                    className="block text-sm font-medium text-[#0F1D3A] mb-1.5"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={
                        mode === 'signup' ? 'At least 8 characters' : 'Enter your password'
                      }
                      autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                      className="w-full px-3.5 py-2.5 pr-10 text-sm border border-slate-300 rounded-lg bg-white text-[#0F1D3A] focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/25 focus:border-[#6D28D9]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                  {mode === 'signup' && password.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
                      <span className={hasMinLen ? 'text-emerald-700' : 'text-slate-500'}>
                        {hasMinLen ? '✓' : '·'} 8+ characters
                      </span>
                      <span
                        className={hasLetterAndNum ? 'text-emerald-700' : 'text-slate-500'}
                      >
                        {hasLetterAndNum ? '✓' : '·'} Letters and numbers
                      </span>
                    </div>
                  )}
                </div>
              )}

              {!forgotMode && mode === 'signup' && (
                <div>
                  <label
                    htmlFor="auth-confirm"
                    className="block text-sm font-medium text-[#0F1D3A] mb-1.5"
                  >
                    Confirm Password
                  </label>
                  <input
                    id="auth-confirm"
                    type={showPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your password"
                    autoComplete="new-password"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-[#0F1D3A] focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/25 focus:border-[#6D28D9]"
                  />
                </div>
              )}

              {!forgotMode && mode === 'signup' && (
                <label className="flex items-start gap-2.5 text-xs text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={agreeTerms}
                    onChange={(e) => setAgreeTerms(e.target.checked)}
                    className="mt-0.5 accent-[#6D28D9]"
                  />
                  <span>
                    I agree to the Terms and understand ClauseClear provides informational
                    assistance only, not legal advice.
                  </span>
                </label>
              )}

              {!forgotMode && mode === 'login' && (
                <div className="flex items-center justify-between text-xs">
                  <label className="flex items-center gap-2 text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="accent-[#6D28D9]"
                    />
                    Remember Me
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotMode(true);
                      setError('');
                    }}
                    className="text-[#6D28D9] font-medium hover:underline cursor-pointer"
                  >
                    Forgot Password?
                  </button>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#0F1D3A] hover:bg-[#172A52] disabled:opacity-60 rounded-lg transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                {forgotMode
                  ? 'Send Reset Request'
                  : mode === 'signup'
                    ? 'Create Account'
                    : 'Login'}
              </button>
            </form>

            {forgotMode ? (
              <button
                type="button"
                onClick={() => {
                  setForgotMode(false);
                  setForgotNotice('');
                  setError('');
                }}
                className="mt-4 w-full text-center text-xs font-medium text-[#6D28D9] hover:underline cursor-pointer"
              >
                Back to Login
              </button>
            ) : (
              <>
                <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
                  <span className="h-px bg-slate-200 flex-1" />
                  or
                  <span className="h-px bg-slate-200 flex-1" />
                </div>

                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={handleGoogleNotice}
                    className="w-full py-2.5 px-4 text-sm font-medium text-[#0F1D3A] bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
                  >
                    Continue with Google
                  </button>
                  <button
                    type="button"
                    onClick={handleDemoAccess}
                    disabled={demoLoading}
                    className="w-full py-2.5 px-4 text-sm font-semibold text-[#6D28D9] bg-[#F5F3FF] border border-[#DDD6FE] hover:bg-[#EDE9FE] rounded-lg transition-colors inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    {demoLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                    Try Demo Account (Preloaded Sample Lease)
                  </button>
                </div>
              </>
            )}
          </div>

          <p className="mt-6 text-center text-sm text-slate-600">
            {mode === 'signup' ? (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    onSwitchMode('login');
                    setError('');
                    setForgotMode(false);
                  }}
                  className="text-[#6D28D9] font-semibold hover:underline cursor-pointer"
                >
                  Login
                </button>
              </>
            ) : (
              <>
                Don&apos;t have an account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    onSwitchMode('signup');
                    setError('');
                    setForgotMode(false);
                  }}
                  className="text-[#6D28D9] font-semibold hover:underline cursor-pointer"
                >
                  Create Account
                </button>
              </>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}
