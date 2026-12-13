import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Lock, User, ArrowRight, ShieldCheck, AlertCircle, CheckCircle2, UserPlus, Eye, EyeOff } from 'lucide-react';
import { apiFetch, setStoredToken } from '../lib/api';
import type { AuthUser } from '../types/lab';

export function LoginView({ onSuccess }: { onSuccess: (user: AuthUser) => void }) {
  const [mode, setMode] = useState<'signin' | 'register'>('signin');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setNotice('');
    setLoading(true);
    try {
      const res = await apiFetch<{ token: string; user: AuthUser }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      });
      setStoredToken(res.token);
      onSuccess(res.user);
    } catch (err) {
      setError((err as Error).message || 'Sign in failed');
    } finally {
      setLoading(false);
    }
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setNotice('');
    setLoading(true);
    try {
      const res = await apiFetch<{ message: string }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          full_name: fullName,
          username: regUsername,
          password: regPassword,
        }),
      });
      setNotice(res.message);
      setFullName('');
      setRegUsername('');
      setRegPassword('');
      setMode('signin');
    } catch (err) {
      setError((err as Error).message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#F4FAFB] p-4 sm:p-8">
      <div className="aurora-blob aurora-aqua" />
      <div className="aurora-blob aurora-coral" />

      <motion.div
        initial={{ opacity: 0, y: 14, scale: 0.99 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        className="glass-surface relative z-10 grid w-full max-w-[840px] overflow-hidden rounded-[28px] lg:grid-cols-12"
      >
        {/* Left Clinical Identity Panel */}
        <div className="glass-sidebar flex flex-col justify-between p-8 text-white lg:col-span-5">
          <div>
            <div className="flex items-center gap-3.5 rounded-2xl bg-white/95 p-3.5 shadow-md">
              <img
                src="/brand/logo_mark.png"
                alt="Homigo Care Emblem"
                className="h-14 w-14 shrink-0 object-contain"
              />
              <div className="min-w-0 flex-1 space-y-1.5">
                <img
                  src="/brand/wordmark.png"
                  alt="Homigo Care"
                  className="h-5 w-auto max-w-full object-contain object-left"
                />
                <img
                  src="/brand/tagline.png"
                  alt="Because Care Begins at Home"
                  className="h-3.5 w-auto max-w-full object-contain object-left"
                />
              </div>
            </div>

            <div className="mt-8 rounded-2xl border border-white/15 bg-white/10 p-4">
              <svg viewBox="0 0 240 44" className="h-9 w-full">
                <path
                  d="M0 24 L42 24 L52 10 L62 38 L72 18 L82 24 L132 24 L142 6 L152 38 L162 16 L172 24 L240 24"
                  fill="none"
                  stroke="#22B3BE"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="ecg-path"
                />
              </svg>
              <p className="mt-1 text-xs font-medium text-[#E3F6F8]">
                Diagnostic Lab Suite · Precision clinical workflows
              </p>
            </div>

            <h1 className="mt-6 font-display text-xl font-bold leading-snug text-white">
              Diagnostic booking, clinical flagging & A4 reports.
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-white/80">
              Manage sample intake, automated parameter thresholds, patient ledgers, referring doctors, and license controls.
            </p>
          </div>

          <div className="mt-8 border-t border-white/15 pt-5 text-xs text-white/80">
            <div className="flex items-center gap-2 font-semibold text-[#E3F6F8]">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#22B3BE]" />
              <span>Admin-Approved Clinical Workspace</span>
            </div>
            <p className="mt-1 text-white/70">
              Sign in with your assigned laboratory User ID. New staff requests require Administrator approval.
            </p>
          </div>
        </div>

        {/* Right Sign In / Create Account Panel */}
        <div className="bg-white p-8 sm:p-10 lg:col-span-7">
          <div className="mx-auto max-w-sm">
            <div className="inline-flex rounded-[14px] border border-[#D6E8EB] bg-[#F4FAFB] p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setError('');
                }}
                className={`cursor-pointer rounded-[10px] px-4 py-1.5 text-xs font-semibold transition-colors ${
                  mode === 'signin' ? 'bg-[#09677E] text-white' : 'text-[#4A6670] hover:text-[#0B3B45]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                }}
                className={`cursor-pointer rounded-[10px] px-4 py-1.5 text-xs font-semibold transition-colors ${
                  mode === 'register' ? 'bg-[#09677E] text-white' : 'text-[#4A6670] hover:text-[#0B3B45]'
                }`}
              >
                Create Account
              </button>
            </div>

            <h2 className="mt-5 font-display text-2xl font-bold text-[#0B3B45]">
              {mode === 'signin' ? 'Sign in to workspace' : 'Request staff account'}
            </h2>
            <p className="mt-1 text-sm text-[#4A6670]">
              {mode === 'signin'
                ? 'Enter your laboratory User ID and private password.'
                : 'New accounts are created inactive until approved by an Administrator.'}
            </p>

            {error ? (
              <div className="mt-4 flex items-center gap-2 rounded-[10px] border border-[#FEECEB] bg-[#FEECEB] px-3.5 py-2.5 text-xs font-semibold text-[#B42318]">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            ) : null}

            {notice ? (
              <div className="mt-4 flex items-center gap-2 rounded-[10px] border border-[#E6F6EE] bg-[#E6F6EE] px-3.5 py-2.5 text-xs font-semibold text-[#067647]">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{notice}</span>
              </div>
            ) : null}

            {mode === 'signin' ? (
              <form onSubmit={handleSignIn} className="mt-6 space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#0B3B45]" htmlFor="login-username">
                    User ID (Username)
                  </label>
                  <div className="relative">
                    <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#4A6670]" />
                    <input
                      id="login-username"
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      required
                      autoComplete="username"
                      className="h-10 w-full rounded-[10px] border border-[#D6E8EB] bg-white pr-4 pl-10 text-sm text-[#0B3B45] transition-colors focus:border-[#09677E] focus:outline-none"
                      placeholder="Enter your User ID"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#0B3B45]" htmlFor="login-password">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#4A6670]" />
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      autoComplete="current-password"
                      className="h-10 w-full rounded-[10px] border border-[#D6E8EB] bg-white pr-10 pl-10 text-sm text-[#0B3B45] transition-colors focus:border-[#09677E] focus:outline-none"
                      placeholder="Enter your password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer rounded-md p-1 text-[#4A6670] hover:bg-[#F4FAFB] hover:text-[#0B3B45]"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[#D6E8EB] bg-[#F4FAFB] px-3 py-2 text-xs">
                  <span className="text-[#4A6670]">
                    Default Admin: <strong className="font-mono-num text-[#0B3B45]">admin</strong> /{' '}
                    <strong className="font-mono-num text-[#0B3B45]">1234</strong>
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setUsername('admin');
                        setPassword('1234');
                        setError('');
                      }}
                      className="cursor-pointer rounded-lg border border-[#D6E8EB] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#09677E] hover:bg-[#E3F6F8]"
                    >
                      Fill Admin
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setUsername('staff');
                        setPassword('1234');
                        setError('');
                      }}
                      className="cursor-pointer rounded-lg border border-[#D6E8EB] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#4A6670] hover:bg-[#E3F6F8]"
                    >
                      Fill Staff
                    </button>
                  </div>
                </div>

                <motion.button
                  type="submit"
                  disabled={loading}
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.97 }}
                  className="mt-2 flex h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-[14px] bg-[#FD7C41] px-4 text-sm font-bold text-[#3A1605] shadow-sm transition-colors hover:bg-[#f66f32] disabled:opacity-60"
                >
                  <span>{loading ? 'Signing in...' : 'Sign In to Lab Suite'}</span>
                  <ArrowRight className="h-4 w-4" />
                </motion.button>
              </form>
            ) : (
              <form onSubmit={handleRegister} className="mt-6 space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#0B3B45]" htmlFor="reg-fullname">
                    Full Name
                  </label>
                  <input
                    id="reg-fullname"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                    className="h-10 w-full rounded-[10px] border border-[#D6E8EB] bg-white px-3.5 text-sm text-[#0B3B45] focus:border-[#09677E] focus:outline-none"
                    placeholder="e.g. Ayesha Siddiqui"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#0B3B45]" htmlFor="reg-username">
                    Desired Username
                  </label>
                  <input
                    id="reg-username"
                    type="text"
                    value={regUsername}
                    onChange={(e) => setRegUsername(e.target.value)}
                    required
                    className="h-10 w-full rounded-[10px] border border-[#D6E8EB] bg-white px-3.5 text-sm text-[#0B3B45] focus:border-[#09677E] focus:outline-none"
                    placeholder="e.g. ayesha.mlt"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#0B3B45]" htmlFor="reg-password">
                    Password (min 6 characters)
                  </label>
                  <input
                    id="reg-password"
                    type="password"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    required
                    minLength={6}
                    className="h-10 w-full rounded-[10px] border border-[#D6E8EB] bg-white px-3.5 text-sm text-[#0B3B45] focus:border-[#09677E] focus:outline-none"
                    placeholder="Minimum 6 characters"
                  />
                </div>
                <motion.button
                  type="submit"
                  disabled={loading}
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.97 }}
                  className="mt-2 flex h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-[14px] bg-[#09677E] px-4 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#06333F] disabled:opacity-60"
                >
                  <UserPlus className="h-4 w-4" />
                  <span>{loading ? 'Submitting...' : 'Submit Account Request'}</span>
                </motion.button>
              </form>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
