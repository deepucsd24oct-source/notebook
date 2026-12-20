import React, { useState } from 'react';
import { ArrowRight, Lock, Mail, User } from 'lucide-react';
import { useNotebook } from '../../context/NotebookContext';
import { BrandMark } from '../ui/BrandMark';
import calmHeroImg from '../../assets/images/character_calm_hero_1797757538466.jpg';

type AuthMode = 'signin' | 'signup' | 'forgot';

export function AuthScreen() {
  const { loginWithGoogle, loginWithEmail, signupWithEmail, resetPassword, enterGuestMode } = useNotebook();
  const [mode, setMode] = useState<AuthMode>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const friendlyError = (err: unknown): string => {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('operation-not-allowed')) {
      return 'Email/password sign-in is not yet enabled in Firebase Console. Use Google Sign-In or Guest mode, or enable Email/Password under Authentication → Sign-in method.';
    }
    if (msg.includes('popup-closed-by-user')) return 'Sign-in window was closed before completing.';
    if (msg.includes('invalid-credential') || msg.includes('wrong-password')) return 'Incorrect email or password.';
    if (msg.includes('email-already-in-use')) return 'An account already exists for this email.';
    if (msg.includes('weak-password')) return 'Password must be at least 6 characters.';
    if (msg.includes('invalid-email')) return 'Please enter a valid email address.';
    return msg;
  };

  const handleGoogle = async () => {
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      await loginWithGoogle();
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    if (!email.trim()) {
      setError('Email address is required.');
      return;
    }
    setBusy(true);
    try {
      if (mode === 'forgot') {
        await resetPassword(email);
        setInfo('Password reset link sent. Check your inbox.');
      } else if (mode === 'signup') {
        if (!name.trim()) {
          setError('Please enter your name.');
          setBusy(false);
          return;
        }
        if (password.length < 6) {
          setError('Password must be at least 6 characters.');
          setBusy(false);
          return;
        }
        await signupWithEmail(name, email, password);
        setInfo('Account created. Verification email sent.');
      } else {
        await loginWithEmail(email, password);
      }
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen w-full nb-canvas flex items-center justify-center p-5 md:p-10">
      <div className="w-full max-w-4xl grid md:grid-cols-2 gap-6 items-stretch nb-animate-in">
        {/* Left Calm Botanical Panel */}
        <div
          className="rounded-[2rem] p-8 md:p-10 flex flex-col justify-between gap-6 bg-[#C0E6BA] text-[#013237] relative overflow-hidden"
          style={{ boxShadow: 'var(--shadow-card)' }}
        >
          <div className="flex items-center gap-3 relative z-10">
            <BrandMark size={40} />
            <span className="font-display text-xl font-bold tracking-tight">NOTEBOOK</span>
          </div>

          <div className="flex justify-center">
            <img
              src={calmHeroImg}
              alt="Calm workspace illustration"
              className="w-52 h-60 object-contain rounded-2xl nb-float"
            />
          </div>

          <div className="space-y-2.5 relative z-10">
            <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight leading-tight">
              Your Life. Your Notes. Your Space.
            </h1>
            <p className="text-xs md:text-sm leading-relaxed opacity-85">
              Notes, checklists, reminders, expenses in ₹, voice memos, and sketches — calm and ready offline or synced.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 pt-4 border-t border-[#013237]/15 text-xs relative z-10">
            <div>
              <div className="font-mono-num font-bold text-lg">8</div>
              <div className="opacity-75 mt-0.5">Quick Widgets</div>
            </div>
            <div>
              <div className="font-mono-num font-bold text-lg">24</div>
              <div className="opacity-75 mt-0.5">Templates</div>
            </div>
            <div>
              <div className="font-mono-num font-bold text-lg">Offline</div>
              <div className="opacity-75 mt-0.5">Ready Always</div>
            </div>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="nb-surface rounded-[2rem] p-7 md:p-9 flex flex-col justify-center gap-5">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight">
              {mode === 'signin'
                ? 'Welcome back'
                : mode === 'signup'
                  ? 'Create account'
                  : 'Reset password'}
            </h2>
            <p className="text-xs opacity-65 mt-1">
              {mode === 'signin'
                ? 'Sign in to synchronize your workspace across devices.'
                : mode === 'signup'
                  ? 'Start organizing your notes, tasks, and reminders.'
                  : 'Enter your email and we will send a recovery link.'}
            </p>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={handleGoogle}
            className="nb-btn-primary w-full min-h-[48px] rounded-full text-sm font-semibold flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-60"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M21.8 12.2c0-.7-.1-1.4-.2-2H12v3.9h5.5c-.2 1.2-.9 2.3-2 3v2.5h3.2c1.9-1.7 3.1-4.3 3.1-7.4zM12 22c2.7 0 5-.9 6.7-2.4l-3.2-2.5c-.9.6-2.1 1-3.5 1-2.7 0-4.9-1.8-5.7-4.2H3v2.6C4.7 19.9 8.1 22 12 22zM6.3 13.9c-.2-.6-.3-1.2-.3-1.9s.1-1.3.3-1.9V7.5H3C2.4 8.9 2 10.4 2 12s.4 3.1 1 4.5l3.3-2.6zM12 5.9c1.5 0 2.8.5 3.9 1.5l2.9-2.9C17 2.9 14.7 2 12 2 8.1 2 4.7 4.1 3 7.5l3.3 2.6c.8-2.4 3-4.2 5.7-4.2z"
              />
            </svg>
            <span>Continue with Google</span>
          </button>

          <div className="flex items-center gap-3 text-xs opacity-55">
            <span className="flex-1 h-px bg-[#013237]/15 dark:bg-[#C0E6BA]/20" />
            <span>or email</span>
            <span className="flex-1 h-px bg-[#013237]/15 dark:bg-[#C0E6BA]/20" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'signup' && (
              <div className="relative">
                <User className="w-4 h-4 opacity-55 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="nb-input w-full min-h-[46px] pl-11 pr-4 rounded-2xl text-sm"
                  autoComplete="name"
                />
              </div>
            )}

            <div className="relative">
              <Mail className="w-4 h-4 opacity-55 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="nb-input w-full min-h-[46px] pl-11 pr-4 rounded-2xl text-sm"
                autoComplete="email"
              />
            </div>

            {mode !== 'forgot' && (
              <div className="relative">
                <Lock className="w-4 h-4 opacity-55 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="nb-input w-full min-h-[46px] pl-11 pr-4 rounded-2xl text-sm"
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                />
              </div>
            )}

            {error && (
              <div className="p-3 rounded-2xl border border-[#4CA771]/50 bg-[#EAF9E7] text-[#013237] dark:bg-[#013237] dark:text-[#EAF9E7] text-xs leading-relaxed">
                {error}
              </div>
            )}
            {info && (
              <div className="p-3 rounded-2xl border border-[#4CA771]/50 bg-[#C0E6BA] text-[#013237] text-xs leading-relaxed">
                {info}
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="nb-btn-secondary w-full min-h-[46px] rounded-full text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <span>
                {mode === 'signin'
                  ? 'Sign in with Email'
                  : mode === 'signup'
                    ? 'Create Account'
                    : 'Send Reset Link'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1">
            {mode === 'signin' ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setInfo(null);
                    setMode('signup');
                  }}
                  className="text-[#4CA771] dark:text-[#C0E6BA] font-medium hover:underline underline-offset-4 cursor-pointer min-h-[36px]"
                >
                  Create account
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setInfo(null);
                    setMode('forgot');
                  }}
                  className="opacity-75 hover:opacity-100 hover:underline underline-offset-4 cursor-pointer min-h-[36px]"
                >
                  Forgot password?
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setInfo(null);
                  setMode('signin');
                }}
                className="text-[#4CA771] dark:text-[#C0E6BA] font-medium hover:underline underline-offset-4 cursor-pointer min-h-[36px]"
              >
                Back to sign in
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={enterGuestMode}
            className="w-full min-h-[44px] rounded-full text-xs font-medium opacity-75 hover:opacity-100 border transition-opacity cursor-pointer"
          >
            Continue as Guest (offline local workspace)
          </button>
        </div>
      </div>
    </div>
  );
}
