import { useState } from 'react';
import { FolderOpen, Lock, Mail, User, Loader2, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function AuthScreen() {
  const { signIn, signUp, resendConfirmation } = useAuth();
  const { showToast } = useToast();

  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [formError, setFormError] = useState(null); // { message, code, status }
  const [formNotice, setFormNotice] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError(null);
    setFormNotice('');

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !password) {
      setFormError({ message: 'Please enter your email and password.' });
      return;
    }

    if (mode === 'register') {
      const trimmedUser = username.trim();
      if (!trimmedUser || trimmedUser.length < 2) {
        setFormError({ message: 'Username must be at least 2 characters.' });
        return;
      }
      if (password.length < 6) {
        setFormError({ message: 'Password must be at least 6 characters.' });
        return;
      }
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        await signIn(trimmedEmail, password);
        showToast('Signed in successfully!', 'success');
      } else {
        const result = await signUp(trimmedEmail, password, username);
        if (result?.session) {
          showToast('Account created and signed in!', 'success');
        } else {
          const notice =
            'Account created! Please check your email inbox (and spam folder) to confirm your email address before signing in.';
          setFormNotice(notice);
          showToast(notice, 'info', 7000);
          setMode('login');
        }
      }
    } catch (err) {
      const message = err?.message || 'Authentication failed. Please try again.';
      const code = err?.code || '';
      const status = err?.status || '';
      setFormError({ message, code, status });
      showToast(message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    setResending(true);
    try {
      await resendConfirmation(email);
      const msg = 'Confirmation email resent. Please check your inbox.';
      setFormNotice(msg);
      setFormError(null);
      showToast(msg, 'success');
    } catch (err) {
      const message = err?.message || 'Could not resend confirmation email.';
      setFormError({ message, code: err?.code, status: err?.status });
      showToast(message, 'error');
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-700 via-blue-800 to-slate-900 flex flex-col justify-center p-4 sm:p-6">
      <div className="mx-auto w-full max-w-md">
        {/* Brand Header */}
        <div className="text-center mb-6">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15 backdrop-blur-sm border border-white/25 shadow-lg">
            <FolderOpen className="h-7 w-7 text-white" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            MURPOKKU ILANGAR MANDRAM
          </h1>
          <p className="mt-1.5 text-sm text-blue-100">
            Multi-User Online Text File Explorer
          </p>
        </div>

        {/* Auth Card */}
        <div className="rounded-2xl bg-white shadow-2xl border border-blue-100 overflow-hidden">
          {/* Tabs */}
          <div className="grid grid-cols-2 border-b border-slate-200 bg-slate-50">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setFormError(null);
              }}
              className={`min-h-[48px] py-3 text-sm font-semibold transition-colors ${
                mode === 'login'
                  ? 'bg-white text-blue-700 border-b-2 border-blue-700'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setFormError(null);
                setFormNotice('');
              }}
              className={`min-h-[48px] py-3 text-sm font-semibold transition-colors ${
                mode === 'register'
                  ? 'bg-white text-blue-700 border-b-2 border-blue-700'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-5 sm:p-7 space-y-4">
            {formNotice && (
              <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800">
                {formNotice}
              </div>
            )}

            {formError && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 space-y-1.5">
                <p className="font-semibold">
                  {formError.message}
                  {formError.code ? ` (${formError.code})` : ''}
                </p>
                {formError.code === 'invalid_credentials' && (
                  <p className="text-xs text-red-700">
                    Make sure you have created an account first, typed the exact email and
                    password, and confirmed your email address if email confirmation is enabled.
                  </p>
                )}
                {formError.code === 'email_not_confirmed' && (
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={handleResend}
                      disabled={resending}
                      className="text-xs font-semibold underline text-red-800 hover:text-red-950"
                    >
                      {resending ? 'Sending...' : 'Resend confirmation email'}
                    </button>
                  </div>
                )}
                {formError.code === 'over_email_send_rate_limit' && (
                  <p className="text-xs text-red-700">
                    Supabase&apos;s built-in email rate limit was reached. Wait a bit or disable
                    &ldquo;Confirm email&rdquo; in Supabase Dashboard &rarr; Authentication &rarr;
                    Providers &rarr; Email.
                  </p>
                )}
              </div>
            )}

            {mode === 'register' && (
              <div>
                <label
                  htmlFor="auth-username"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Username
                </label>
                <div className="relative">
                  <User className="h-5 w-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="auth-username"
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Enter your display name"
                    className="w-full min-h-[46px] rounded-xl border border-slate-300 pl-11 pr-4 py-2.5 text-slate-900 placeholder-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 outline-none transition"
                  />
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Email Address
              </label>
              <div className="relative">
                <Mail className="h-5 w-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="auth-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="member@example.com"
                  className="w-full min-h-[46px] rounded-xl border border-slate-300 pl-11 pr-4 py-2.5 text-slate-900 placeholder-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 outline-none transition"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="h-5 w-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full min-h-[46px] rounded-xl border border-slate-300 pl-11 pr-12 py-2.5 text-slate-900 placeholder-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 outline-none transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-2 text-slate-400 hover:text-slate-600"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[48px] rounded-xl bg-blue-700 hover:bg-blue-800 active:bg-blue-900 disabled:bg-blue-400 text-white font-semibold text-base shadow-md shadow-blue-700/20 flex items-center justify-center gap-2 transition-colors"
            >
              {submitting && <Loader2 className="h-5 w-5 animate-spin" />}
              {mode === 'login' ? 'Sign In' : 'Create Member Account'}
            </button>

            <div className="flex items-center justify-center gap-1.5 pt-2 text-xs text-slate-500">
              <ShieldCheck className="h-4 w-4 text-blue-600 shrink-0" />
              <span>Protected with Supabase Authentication &amp; Row Level Security</span>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
