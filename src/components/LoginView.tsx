import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Lock, User, ArrowRight, ShieldCheck, AlertCircle } from 'lucide-react';
import { apiFetch, setStoredToken } from '../lib/api';
import type { AuthUser } from '../types/lab';

export function LoginView({ onSuccess }: { onSuccess: (user: AuthUser) => void }) {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('1234');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiFetch<{ token: string; user: AuthUser }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      });
      setStoredToken(res.token);
      onSuccess(res.user);
    } catch (err) {
      setError((err as Error).message || 'Login failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-100 p-4 sm:p-8">
      <img
        src="/src/assets/images/bg_glass_texture_1797160971110.jpg"
        alt="Clinical laboratory frosted glass backdrop"
        referrerPolicy="no-referrer"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-55"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#0B2545]/20 via-slate-50/50 to-cyan-900/15" />

      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="glass-surface relative z-10 grid w-full max-w-4xl overflow-hidden rounded-3xl lg:grid-cols-12"
      >
        {/* Left Clinical Identity Panel */}
        <div className="glass-sidebar flex flex-col justify-between p-8 text-white lg:col-span-5">
          <div>
            <div className="flex items-center gap-3.5">
              <div className="h-12 w-12 overflow-hidden rounded-xl bg-white p-1 shadow-md">
                <img
                  src="/src/assets/images/lab_brand_emblem_1797160971689.jpg"
                  alt="Pathology Lab Pro Emblem"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-contain"
                />
              </div>
              <div>
                <h2 className="font-display text-lg font-bold tracking-tight text-white">Pathology Lab Pro</h2>
                <p className="text-xs text-cyan-200/90">Diagnostic Management Suite</p>
              </div>
            </div>

            <motion.h1
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.08, duration: 0.3 }}
              className="mt-10 font-display text-2xl font-bold leading-snug text-white"
            >
              Precision diagnostic reporting & clinical operations.
            </motion.h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              Manage patient bookings, automated parameter flagging, A4 diagnostic reports, thermal receipts, and access keys from one unified workspace.
            </p>
          </div>

          <div className="mt-8 border-t border-white/15 pt-5 text-xs text-slate-300">
            <div className="flex items-center gap-2 font-medium text-cyan-200">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>Role-Based Clinical Access</span>
            </div>
            <p className="mt-1.5 text-slate-400">Admin: admin / 1234 · Operator: staff / 1234</p>
          </div>
        </div>

        {/* Right Login Form */}
        <div className="bg-white/75 p-8 sm:p-10 lg:col-span-7">
          <div className="mx-auto max-w-sm">
            <h2 className="font-display text-2xl font-bold text-slate-900">Sign in to workspace</h2>
            <p className="mt-1.5 text-sm text-slate-600">Enter your laboratory User ID and password to continue.</p>

            {error ? (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-5 flex items-center gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
              >
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </motion.div>
            ) : null}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700" htmlFor="login-username">
                  User ID (Username)
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="login-username"
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                    className="h-11 w-full rounded-xl border border-slate-200 bg-white/90 pr-4 pl-10 text-sm text-slate-900 transition-colors focus:border-sky-600 focus:outline-none"
                    placeholder="admin"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700" htmlFor="login-password">
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="login-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="h-11 w-full rounded-xl border border-slate-200 bg-white/90 pr-4 pl-10 text-sm text-slate-900 transition-colors focus:border-sky-600 focus:outline-none"
                    placeholder="••••"
                  />
                </div>
              </div>

              <motion.button
                type="submit"
                disabled={loading}
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.98 }}
                className="mt-2 flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#0B2545] px-4 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#133863] disabled:opacity-60"
              >
                <span>{loading ? 'Signing in...' : 'Sign In to Lab Pro'}</span>
                <ArrowRight className="h-4 w-4" />
              </motion.button>
            </form>

            <div className="mt-6 flex items-center justify-between border-t border-slate-200/80 pt-4 text-xs text-slate-500">
              <button
                type="button"
                onClick={() => {
                  setUsername('admin');
                  setPassword('1234');
                }}
                className="cursor-pointer font-medium text-sky-700 hover:underline"
              >
                Use Admin Demo
              </button>
              <button
                type="button"
                onClick={() => {
                  setUsername('staff');
                  setPassword('1234');
                }}
                className="cursor-pointer font-medium text-slate-600 hover:underline"
              >
                Use Staff Operator
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
