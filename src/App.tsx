/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  LayoutDashboard,
  UserPlus,
  ClipboardCheck,
  History,
  FlaskConical,
  Building2,
  KeyRound,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { apiFetch, getStoredToken, setStoredToken } from './lib/api';
import type { AuthUser, LabSettings } from './types/lab';
import { LoginView } from './components/LoginView';
import { DashboardView } from './components/DashboardView';
import { BookingView } from './components/BookingView';
import { ResultsView } from './components/ResultsView';
import { HistoryView } from './components/HistoryView';
import { TestsCatalogView } from './components/TestsCatalogView';
import { SettingsAndDoctorsView } from './components/SettingsAndDoctorsView';
import { AdminAccessView } from './components/AdminAccessView';

type TabKey = 'dashboard' | 'booking' | 'results' | 'history' | 'tests' | 'settings' | 'access';

export default function App() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [activeTab, setActiveTab] = useState<TabKey>('dashboard');
  const [activeOrderId, setActiveOrderId] = useState<number | null>(null);
  const [labSettings, setLabSettings] = useState<LabSettings | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setCheckingAuth(false);
      return;
    }
    apiFetch<{ user: AuthUser }>('/api/auth/me')
      .then((res) => setUser(res.user))
      .catch(() => setStoredToken(null))
      .finally(() => setCheckingAuth(false));
  }, []);

  useEffect(() => {
    if (!user) return;
    apiFetch<{ settings: LabSettings }>('/api/settings')
      .then((res) => setLabSettings(res.settings))
      .catch(() => {});
  }, [user, activeTab]);

  function handleLogout() {
    setStoredToken(null);
    setUser(null);
    setActiveTab('dashboard');
    setActiveOrderId(null);
  }

  function handleOpenOrder(orderId: number) {
    setActiveOrderId(orderId);
    setActiveTab('results');
  }

  if (checkingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100">
        <div className="glass-surface rounded-2xl px-6 py-4 text-sm font-medium text-slate-700">
          Loading Pathology Lab Pro...
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginView onSuccess={(u) => setUser(u)} />;
  }

  const isAdmin = user.role === 'Admin';
  const navItems: Array<{ key: TabKey; label: string; icon: React.ComponentType<{ className?: string }>; adminOnly?: boolean }> = [
    { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { key: 'booking', label: 'Patient Booking', icon: UserPlus },
    { key: 'results', label: 'Result Entry & PDF', icon: ClipboardCheck },
    { key: 'history', label: 'Reports History', icon: History },
    { key: 'tests', label: 'Test Catalog', icon: FlaskConical },
    { key: 'settings', label: 'Lab & Doctors', icon: Building2 },
    { key: 'access', label: 'Keys & Staff', icon: KeyRound, adminOnly: true },
  ];

  const visibleNav = navItems.filter((item) => !item.adminOnly || isAdmin);
  const avatarSrc = isAdmin
    ? '/src/assets/images/avatar_admin_doctor_1797160970967.jpg'
    : '/src/assets/images/avatar_lab_technologist_1797160971188.jpg';

  return (
    <div className="relative flex min-h-screen bg-slate-100 text-slate-900">
      {/* Frosted Clinical Background Texture */}
      <img
        src="/src/assets/images/bg_glass_texture_1797160971110.jpg"
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="pointer-events-none fixed inset-0 h-full w-full object-cover opacity-35"
      />
      <div className="pointer-events-none fixed inset-0 bg-gradient-to-br from-slate-50/75 via-sky-50/35 to-slate-200/65" />

      {/* Mobile Drawer Backdrop */}
      {mobileMenuOpen ? (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      ) : null}

      {/* Sidebar */}
      <aside
        className={`glass-sidebar fixed inset-y-0 left-0 z-40 flex w-64 flex-col justify-between p-5 text-white transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          <div className="flex items-center justify-between gap-2 pb-6 border-b border-white/15">
            <div className="flex items-center gap-3 min-w-0">
              <div className="h-10 w-10 shrink-0 overflow-hidden rounded-xl bg-white p-1 shadow-xs">
                <img
                  src={labSettings?.logo_path || '/src/assets/images/lab_brand_emblem_1797160971689.jpg'}
                  alt="Lab Emblem"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-contain"
                />
              </div>
              <div className="min-w-0">
                <p className="truncate font-display text-sm font-bold text-white">Pathology Lab Pro</p>
                <p className="truncate text-[11px] text-cyan-200/85">
                  {labSettings?.lab_name || 'Diagnostic Suite'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-lg p-1 text-slate-300 hover:bg-white/10 lg:hidden"
              aria-label="Close navigation"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <nav className="mt-5 space-y-1.5">
            {visibleNav.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.key;
              return (
                <motion.button
                  key={item.key}
                  type="button"
                  whileTap={{ scale: 0.98 }}
                  onClick={() => {
                    setActiveTab(item.key);
                    setMobileMenuOpen(false);
                  }}
                  className={`relative flex w-full cursor-pointer items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium whitespace-nowrap transition-colors ${
                    isActive ? 'bg-white/15 text-white shadow-xs' : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-cyan-300' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </motion.button>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-white/15 pt-4">
          <div className="flex items-center gap-3">
            <img
              src={avatarSrc}
              alt={user.full_name}
              referrerPolicy="no-referrer"
              className="h-10 w-10 shrink-0 rounded-xl object-cover border border-white/25"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-white">{user.full_name}</p>
              <p className="truncate text-[11px] text-slate-300">
                {user.username} · {user.role}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="mt-3 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-red-600/85 hover:border-red-500"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        <header className="glass-topbar sticky top-0 z-20 flex h-16 items-center justify-between gap-8 px-5 sm:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg border border-slate-200 bg-white p-2 text-slate-700 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-4 w-4" />
            </button>
            <span className="truncate font-display text-sm font-bold text-slate-900 whitespace-nowrap shrink-0">
              {labSettings?.lab_name || 'Pathology Lab Pro'}
            </span>
          </div>

          <div className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <button
              type="button"
              onClick={() => setActiveTab('dashboard')}
              className="cursor-pointer whitespace-nowrap shrink-0 hover:text-slate-900"
            >
              Dashboard
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('history')}
              className="cursor-pointer whitespace-nowrap shrink-0 hover:text-slate-900"
            >
              History
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('tests')}
              className="cursor-pointer whitespace-nowrap shrink-0 hover:text-slate-900"
            >
              Catalog
            </button>
            {isAdmin ? (
              <button
                type="button"
                onClick={() => setActiveTab('access')}
                className="cursor-pointer whitespace-nowrap shrink-0 hover:text-slate-900"
              >
                Secret Keys
              </button>
            ) : null}
          </div>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('booking')}
              className="cursor-pointer rounded-xl bg-[#0B2545] px-4 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-colors hover:bg-[#133863]"
            >
              + New Booking
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1320px] flex-1 p-5 sm:p-8">
          <AnimatePresence mode="wait">
            {activeTab === 'dashboard' ? (
              <DashboardView
                key="dashboard"
                onOpenOrder={handleOpenOrder}
                onNavigate={(t) => setActiveTab(t)}
              />
            ) : activeTab === 'booking' ? (
              <BookingView
                key="booking"
                onOrderSaved={(orderId, openResults) => {
                  setActiveOrderId(orderId);
                  if (openResults) setActiveTab('results');
                }}
              />
            ) : activeTab === 'results' ? (
              <ResultsView
                key="results"
                orderId={activeOrderId}
                onSelectOrderId={(id) => setActiveOrderId(id)}
              />
            ) : activeTab === 'history' ? (
              <HistoryView key="history" isAdmin={isAdmin} onOpenOrder={handleOpenOrder} />
            ) : activeTab === 'tests' ? (
              <TestsCatalogView key="tests" isAdmin={isAdmin} />
            ) : activeTab === 'settings' ? (
              <SettingsAndDoctorsView key="settings" isAdmin={isAdmin} />
            ) : (
              <AdminAccessView key="access" />
            )}
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
