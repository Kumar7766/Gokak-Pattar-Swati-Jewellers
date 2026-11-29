import React, { useState } from 'react';
import { KeyRound, Lock, Mail, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { useGirviStore } from '@/src/hooks/useGirviStore';
import { authService } from '@/src/services';

export function LockAuthScreen() {
  const { settings, user, unlockWithPin, signIn, createAccount } = useGirviStore();
  const [mode, setMode] = useState<'pin' | 'signin' | 'signup' | 'forgot'>(
    user.isAuthenticated && settings.pinEnabled ? 'pin' : 'signin'
  );

  const [pin, setPin] = useState('');
  const [email, setEmail] = useState(user.email || '');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!unlockWithPin(pin)) {
      setPin('');
    }
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      toast.error('Please enter email and password');
      return;
    }
    setBusy(true);
    try {
      await signIn(email.trim(), password);
    } finally {
      setBusy(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || password.length < 6) {
      toast.error('Enter name, email, and password (min 6 characters)');
      return;
    }
    setBusy(true);
    try {
      await createAccount(name.trim(), email.trim(), password);
    } finally {
      setBusy(false);
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      toast.error('Enter your registered email address');
      return;
    }
    setBusy(true);
    try {
      const res = await authService.requestPasswordReset(email.trim());
      toast.success(res.message);
      setMode('signin');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0F1D3A] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden">
        <div className="px-6 py-6 bg-[#091326] text-white text-center border-b border-[#1C2F59]">
          <img
            src={settings.shopLogoUrl}
            alt={settings.shopName}
            referrerPolicy="no-referrer"
            className="w-14 h-14 mx-auto rounded-xl object-cover border border-[#C99A2E]/50"
          />
          <h1
            className="mt-3 text-xl font-bold text-[#F6DA86]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {settings.shopName}
          </h1>
          <p className="mt-0.5 text-xs text-slate-300">Gold &amp; Silver Girvi Manager</p>
        </div>

        <div className="p-6">
          {mode === 'pin' && (
            <form onSubmit={handlePinSubmit} className="space-y-4">
              <div className="text-center">
                <div className="w-10 h-10 mx-auto rounded-lg bg-[#0F1D3A]/8 text-[#0F1D3A] flex items-center justify-center">
                  <Lock className="w-5 h-5" />
                </div>
                <h2 className="mt-2.5 text-base font-semibold text-slate-900">
                  Enter Shop PIN
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Default demo PIN is 1234 (configurable in Settings)
                </p>
              </div>
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                placeholder="••••"
                autoFocus
                className="w-full h-12 text-center text-xl tracking-[0.5em] font-mono border border-slate-200 rounded-lg focus:outline-none focus:border-[#0F1D3A]"
              />
              <button
                type="submit"
                className="w-full py-2.5 bg-[#0F1D3A] text-white text-sm font-medium rounded-lg hover:bg-[#172B54] transition-colors"
              >
                Unlock Workspace
              </button>
              <button
                type="button"
                onClick={() => setMode('signin')}
                className="w-full text-xs text-slate-500 hover:text-[#0F1D3A]"
              >
                Sign in with email instead
              </button>
            </form>
          )}

          {mode === 'signin' && (
            <form onSubmit={handleSignIn} className="space-y-4">
              <h2 className="text-base font-semibold text-slate-900">Sign In</h2>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="owner@gokakswatijewellers.in"
                    className="w-full h-10 pl-9 pr-3 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-[#0F1D3A]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Password
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full h-10 pl-9 pr-3 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-[#0F1D3A]"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 bg-[#0F1D3A] text-white text-sm font-medium rounded-lg hover:bg-[#172B54] disabled:opacity-50"
              >
                {busy ? 'Signing in...' : 'Sign In'}
              </button>
              <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
                <button
                  type="button"
                  onClick={() => setMode('forgot')}
                  className="hover:text-[#0F1D3A]"
                >
                  Forgot password?
                </button>
                <button
                  type="button"
                  onClick={() => setMode('signup')}
                  className="font-medium text-[#9C7216] hover:underline"
                >
                  Create account
                </button>
              </div>
            </form>
          )}

          {mode === 'signup' && (
            <form onSubmit={handleSignUp} className="space-y-4">
              <div className="flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-[#9C7216]" />
                <h2 className="text-base font-semibold text-slate-900">Create Account</h2>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Pattar Swati"
                  className="w-full h-10 px-3 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-[#0F1D3A]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="owner@gokakswatijewellers.in"
                  className="w-full h-10 px-3 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-[#0F1D3A]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Password (min 6 characters)
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full h-10 px-3 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-[#0F1D3A]"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 bg-[#0F1D3A] text-white text-sm font-medium rounded-lg hover:bg-[#172B54]"
              >
                Create Account
              </button>
              <button
                type="button"
                onClick={() => setMode('signin')}
                className="w-full text-xs text-slate-500 hover:text-[#0F1D3A]"
              >
                Already have an account? Sign in
              </button>
            </form>
          )}

          {mode === 'forgot' && (
            <form onSubmit={handleForgot} className="space-y-4">
              <h2 className="text-base font-semibold text-slate-900">Reset Password</h2>
              <p className="text-xs text-slate-500">
                Enter your email to prepare a password recovery request.
              </p>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="owner@gokakswatijewellers.in"
                className="w-full h-10 px-3 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-[#0F1D3A]"
              />
              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 bg-[#0F1D3A] text-white text-sm font-medium rounded-lg hover:bg-[#172B54]"
              >
                Send Reset Request
              </button>
              <button
                type="button"
                onClick={() => setMode('signin')}
                className="w-full text-xs text-slate-500 hover:text-[#0F1D3A]"
              >
                Back to Sign In
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
