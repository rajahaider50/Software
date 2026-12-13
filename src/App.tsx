/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useState } from 'react';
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
  Users,
  Search,
  Bell,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { apiFetch, getStoredToken, setStoredToken } from './lib/api';
import type { AuthUser, LabOrder, LabSettings, LicenseStatus, NotificationAlert } from './types/lab';
import { LoginView } from './components/LoginView';
import { DashboardView } from './components/DashboardView';
import { BookingView, type BookingPrefill } from './components/BookingView';
import { ResultsView } from './components/ResultsView';
import { HistoryView } from './components/HistoryView';
import { TestsCatalogView } from './components/TestsCatalogView';
import { SettingsAndDoctorsView } from './components/SettingsAndDoctorsView';
import { AdminAccessView } from './components/AdminAccessView';
import { PatientsDuesView } from './components/PatientsDuesView';
import { BrandIntro } from './components/BrandIntro';
import { CursorGlow } from './components/CursorGlow';
import {
  AlertsModal,
  CollectPaymentModal,
  ForcePasswordModal,
  GlobalSearchModal,
  LicenseActivateModal,
} from './components/Modals';

type TabKey = 'dashboard' | 'booking' | 'results' | 'patients' | 'history' | 'tests' | 'settings' | 'access';

export default function App() {
  const [showIntro, setShowIntro] = useState(true);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [activeTab, setActiveTab] = useState<TabKey>('dashboard');
  const [activeOrderId, setActiveOrderId] = useState<number | null>(null);
  const [labSettings, setLabSettings] = useState<LabSettings | null>(null);
  const [licenseStatus, setLicenseStatus] = useState<LicenseStatus | null>(null);
  const [alerts, setAlerts] = useState<NotificationAlert[]>([]);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [alertsOpen, setAlertsOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [licenseModalOpen, setLicenseModalOpen] = useState(false);
  const [collectOrder, setCollectOrder] = useState<LabOrder | null>(null);
  const [patientsRefresh, setPatientsRefresh] = useState(0);
  const [bookingPrefill, setBookingPrefill] = useState<BookingPrefill | null>(null);
  const [settingsSection, setSettingsSection] = useState<'settings' | 'doctors'>('settings');

  const [soundEnabled, setSoundEnabled] = useState(true);

  const handleIntroDone = useCallback(() => {
    setShowIntro(false);
  }, []);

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

  const loadShellData = useCallback(() => {
    if (!user) return;
    apiFetch<{ settings: LabSettings }>('/api/settings')
      .then((res) => {
        setLabSettings(res.settings);
        setSoundEnabled(res.settings.sound_enabled !== 0);
        document.body.setAttribute('data-vfx', res.settings.visual_effects || 'Full');
      })
      .catch(() => {});
    apiFetch<LicenseStatus>('/api/license-keys/status')
      .then(setLicenseStatus)
      .catch(() => {});
    apiFetch<{ alerts: NotificationAlert[] }>('/api/notifications')
      .then((res) => setAlerts(res.alerts || []))
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    loadShellData();
  }, [loadShellData, activeTab]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (user) setSearchOpen(true);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
        setAlertsOpen(false);
        setLicenseModalOpen(false);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [user]);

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

  function toggleSound() {
    const next = !soundEnabled;
    setSoundEnabled(next);
    if (user?.role === 'Admin') {
      apiFetch('/api/settings/visual', {
        method: 'PATCH',
        body: JSON.stringify({ sound_enabled: next }),
      }).catch(() => {});
    }
  }

  const vfxMode = labSettings?.visual_effects || 'Full';

  if (showIntro) {
    return <BrandIntro onDone={handleIntroDone} soundEnabled={soundEnabled} />;
  }

  if (checkingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F4FAFB]">
        <div className="glass-surface rounded-[20px] px-6 py-4 text-sm font-semibold text-[#0B3B45]">
          Loading Homigo Care — Diagnostic Lab Suite v8.0...
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <CursorGlow enabled={vfxMode === 'Full'} suspended={false} clicksEnabled={vfxMode !== 'Off'} />
        <LoginView onSuccess={(u) => setUser(u)} />
      </>
    );
  }

  const isAdmin = user.role === 'Admin';
  const navItems: Array<{ key: TabKey; label: string; icon: React.ComponentType<{ className?: string }>; adminOnly?: boolean }> = [
    { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { key: 'booking', label: 'Patient Booking', icon: UserPlus },
    { key: 'results', label: 'Result Entry & PDF', icon: ClipboardCheck },
    { key: 'patients', label: 'Patients & Dues', icon: Users },
    { key: 'history', label: 'Reports History', icon: History },
    { key: 'tests', label: 'Test Catalog', icon: FlaskConical },
    { key: 'settings', label: 'Lab & Doctors', icon: Building2 },
    { key: 'access', label: 'Keys & Staff', icon: KeyRound, adminOnly: true },
  ];

  const visibleNav = navItems.filter((item) => !item.adminOnly || isAdmin);
  const avatarSrc = isAdmin
    ? '/assets/images/avatar_admin_doctor_1797160970967.jpg'
    : '/assets/images/avatar_lab_technologist_1797160971188.jpg';

  return (
    <div className="relative flex min-h-screen bg-[#F4FAFB] text-[#0B3B45]">
      <div className="aurora-blob aurora-aqua" />
      <div className="aurora-blob aurora-coral" />
      <CursorGlow enabled={vfxMode === 'Full'} suspended={activeTab === 'results'} clicksEnabled={vfxMode !== 'Off'} />

      {user.must_change_password === 1 ? (
        <ForcePasswordModal
          user={user}
          onRotated={(nextUser, nextToken) => {
            setStoredToken(nextToken);
            setUser(nextUser);
          }}
        />
      ) : null}

      <AlertsModal
        open={alertsOpen}
        alerts={alerts}
        onClose={() => setAlertsOpen(false)}
        onSelectAlert={(al) => {
          if (al.page === 'patients') {
            setActiveTab('patients');
          } else {
            handleOpenOrder(al.order_id);
          }
        }}
      />

      <GlobalSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onOpenOrder={handleOpenOrder}
        onNavigate={(t) => {
          if (t === 'doctors') {
            setSettingsSection('doctors');
            setActiveTab('settings');
          } else {
            if (t === 'settings') setSettingsSection('settings');
            setActiveTab(t);
          }
        }}
      />

      <CollectPaymentModal
        order={collectOrder}
        onClose={() => setCollectOrder(null)}
        onSaved={() => {
          setPatientsRefresh((x) => x + 1);
          loadShellData();
        }}
      />

      <LicenseActivateModal
        open={licenseModalOpen}
        isAdmin={isAdmin}
        status={licenseStatus}
        onClose={() => setLicenseModalOpen(false)}
        onActivated={loadShellData}
      />

      {mobileMenuOpen ? (
        <div
          className="fixed inset-0 z-30 bg-[#06333F]/45 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      ) : null}

      {/* 248px Teal Gradient Sidebar */}
      <aside
        className={`glass-sidebar fixed inset-y-0 left-0 z-40 flex w-[248px] shrink-0 flex-col justify-between p-5 text-white transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          <div className="flex items-center justify-between gap-2 border-b border-white/15 pb-5">
            <div className="flex min-w-0 items-center gap-3">
              <div className="h-10 w-10 shrink-0 overflow-hidden rounded-[12px] bg-white p-1 shadow-xs">
                <img
                  src={labSettings?.logo_path || '/brand/logo_mark.png'}
                  alt="Homigo Care Emblem"
                  className="h-full w-full object-contain"
                />
              </div>
              <div className="min-w-0">
                <p className="truncate font-display text-sm font-bold text-white">Homigo Care</p>
                <p className="truncate text-[11px] text-[#E3F6F8]">
                  {labSettings?.lab_name || 'Diagnostic Lab Suite v8.0'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-lg p-1 text-white/80 hover:bg-white/10 lg:hidden"
              aria-label="Close navigation"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <nav className="mt-5 space-y-1">
            {visibleNav.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.key;
              return (
                <motion.button
                  key={item.key}
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={() => {
                    setActiveTab(item.key);
                    setMobileMenuOpen(false);
                  }}
                  className={`relative flex w-full cursor-pointer items-center gap-3 rounded-[14px] px-3.5 py-2.5 text-sm font-medium whitespace-nowrap transition-colors ${
                    isActive
                      ? 'bg-white/18 text-white shadow-xs'
                      : 'text-white/75 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {isActive ? (
                    <span className="absolute top-2 bottom-2 left-0 w-[3px] rounded-full bg-[#22B3BE]" />
                  ) : null}
                  <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-[#22B3BE]' : 'text-white/65'}`} />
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
              className="h-10 w-10 shrink-0 rounded-[12px] border border-white/25 object-cover"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-white">{user.full_name}</p>
              <p className="truncate text-[11px] text-[#E3F6F8]">
                {user.username} · {user.role}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="mt-3 flex w-full cursor-pointer items-center justify-center gap-2 rounded-[14px] border border-white/15 bg-white/10 px-3 py-2 text-xs font-semibold text-white transition-colors hover:border-[#B42318] hover:bg-[#B42318]"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        <header className="glass-topbar sticky top-0 z-20 flex h-16 items-center justify-between gap-4 px-5 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-[10px] border border-[#D6E8EB] bg-white p-2 text-[#0B3B45] lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="hidden h-9 w-64 cursor-pointer items-center justify-between rounded-[12px] border border-[#D6E8EB] bg-white/90 px-3 text-xs text-[#4A6670] hover:border-[#09677E] sm:flex"
            >
              <span className="flex items-center gap-2">
                <Search className="h-3.5 w-3.5 text-[#09677E]" />
                <span>Search patient, doctor, test...</span>
              </span>
              <kbd className="font-mono-num rounded bg-[#F4FAFB] px-1.5 py-0.5 text-[10px] font-semibold text-[#4A6670]">
                Ctrl+K
              </kbd>
            </button>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setLicenseModalOpen(true)}
              className={`hidden cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold sm:inline-flex ${
                licenseStatus?.activated
                  ? 'bg-[#E6F6EE] text-[#067647]'
                  : 'bg-[#FFF4DB] text-[#8A5300]'
              }`}
            >
              <KeyRound className="h-3.5 w-3.5" />
              <span>{licenseStatus?.activated ? 'Licensed' : 'Demo Mode'}</span>
            </button>

            <button
              type="button"
              onClick={toggleSound}
              aria-label={soundEnabled ? 'Mute UI sounds' : 'Enable UI sounds'}
              className="cursor-pointer rounded-[12px] border border-[#D6E8EB] bg-white p-2 text-[#0B3B45] hover:bg-[#F4FAFB]"
            >
              {soundEnabled ? <Volume2 className="h-4 w-4 text-[#09677E]" /> : <VolumeX className="h-4 w-4 text-[#4A6670]" />}
            </button>

            <button
              type="button"
              onClick={() => setAlertsOpen(true)}
              aria-label="Open clinical alerts"
              className="relative cursor-pointer rounded-[12px] border border-[#D6E8EB] bg-white p-2 text-[#0B3B45] hover:bg-[#F4FAFB]"
            >
              <Bell className="h-4 w-4 text-[#09677E]" />
              {alerts.length > 0 ? (
                <span className="font-mono-num absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#B42318] px-1 text-[10px] font-bold text-white">
                  {alerts.length}
                </span>
              ) : null}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('booking')}
              className="cursor-pointer rounded-[14px] bg-[#FD7C41] px-4 py-2 text-xs font-bold text-[#3A1605] whitespace-nowrap shrink-0 shadow-xs transition-colors hover:bg-[#f66f32]"
            >
              + New Booking
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1320px] flex-1 p-5 sm:p-6">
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
                prefill={bookingPrefill}
                onOrderSaved={(orderId, openResults) => {
                  setBookingPrefill(null);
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
            ) : activeTab === 'patients' ? (
              <PatientsDuesView
                key="patients"
                onOpenOrder={handleOpenOrder}
                onOpenCollectPayment={(ord) => setCollectOrder(ord)}
                onRebookPatient={(pref) => {
                  setBookingPrefill(pref);
                  setActiveTab('booking');
                }}
                refreshSignal={patientsRefresh}
              />
            ) : activeTab === 'history' ? (
              <HistoryView
                key="history"
                isAdmin={isAdmin}
                onOpenOrder={handleOpenOrder}
                onOpenCollectPayment={(ord) => setCollectOrder(ord)}
                refreshSignal={patientsRefresh}
              />
            ) : activeTab === 'tests' ? (
              <TestsCatalogView key="tests" isAdmin={isAdmin} />
            ) : activeTab === 'settings' ? (
              <SettingsAndDoctorsView
                key="settings"
                isAdmin={isAdmin}
                initialSection={settingsSection}
                onOpenOrder={handleOpenOrder}
              />
            ) : (
              <AdminAccessView
                key="access"
                licenseStatus={licenseStatus}
                onLicenseChanged={loadShellData}
              />
            )}
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
