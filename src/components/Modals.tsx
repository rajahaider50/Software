import React, { useEffect, useState } from 'react';
import { X, ShieldAlert, Search, Bell, Wallet, KeyRound, CheckCircle2, AlertCircle } from 'lucide-react';
import { apiFetch } from '../lib/api';
import type { AuthUser, GlobalSearchResult, LabOrder, LicenseStatus, NotificationAlert } from '../types/lab';
import { TactileButton } from './MotionPrimitives';

export function ForcePasswordModal({
  user,
  onRotated,
}: {
  user: AuthUser;
  onRotated: (nextUser: AuthUser, nextToken: string) => void;
}) {
  const [curPw, setCurPw] = useState('1234');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (newPw.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    if (newPw !== confirmPw) {
      setError('Passwords do not match.');
      return;
    }
    setSaving(true);
    try {
      const res = await apiFetch<{ user: AuthUser; token: string }>('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ current_password: curPw, new_password: newPw }),
      });
      onRotated(res.user, res.token);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#06333F]/55 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-[28px] border border-[#D6E8EB] bg-white p-6 shadow-2xl">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FFF4DB] text-[#8A5300]">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-[#0B3B45]">Update Default Password</h2>
            <p className="text-xs text-[#4A6670]">
              Account <strong>{user.username}</strong> is still using a default password. Set a private password to continue.
            </p>
          </div>
        </div>

        {error ? (
          <div className="mt-4 flex items-center gap-2 rounded-[10px] border border-[#FEECEB] bg-[#FEECEB] px-3 py-2 text-xs font-semibold text-[#B42318]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0B3B45]">Current Password</label>
            <input
              type="password"
              value={curPw}
              onChange={(e) => setCurPw(e.target.value)}
              required
              className="h-10 w-full rounded-[10px] border border-[#D6E8EB] px-3 text-sm text-[#0B3B45] focus:border-[#09677E] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0B3B45]">New Private Password (min 6 chars)</label>
            <input
              type="password"
              value={newPw}
              onChange={(e) => setNewPw(e.target.value)}
              required
              className="h-10 w-full rounded-[10px] border border-[#D6E8EB] px-3 text-sm text-[#0B3B45] focus:border-[#09677E] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0B3B45]">Confirm New Password</label>
            <input
              type="password"
              value={confirmPw}
              onChange={(e) => setConfirmPw(e.target.value)}
              required
              className="h-10 w-full rounded-[10px] border border-[#D6E8EB] px-3 text-sm text-[#0B3B45] focus:border-[#09677E] focus:outline-none"
            />
          </div>

          <TactileButton type="submit" disabled={saving} className="mt-2 w-full">
            {saving ? 'Updating Password...' : 'Save Private Password & Continue'}
          </TactileButton>
        </form>
      </div>
    </div>
  );
}

export function AlertsModal({
  open,
  alerts,
  onClose,
  onSelectAlert,
}: {
  open: boolean;
  alerts: NotificationAlert[];
  onClose: () => void;
  onSelectAlert: (alert: NotificationAlert) => void;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#06333F]/45 p-4 backdrop-blur-sm" onClick={onClose}>
      <div
        className="glass-surface w-full max-w-lg rounded-[28px] p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#D6E8EB] pb-3">
          <div className="flex items-center gap-2.5">
            <Bell className="h-5 w-5 text-[#09677E]" />
            <h2 className="font-display text-base font-bold text-[#0B3B45]">Clinical Alerts & Pending Queue</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close alerts"
            className="cursor-pointer rounded-full p-1.5 text-[#4A6670] hover:bg-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 max-h-96 space-y-2.5 overflow-y-auto">
          {alerts.length === 0 ? (
            <div className="rounded-2xl bg-white p-6 text-center text-sm text-[#4A6670]">
              All diagnostic reports and balances are up to date.
            </div>
          ) : (
            alerts.map((al, i) => (
              <button
                key={`${al.order_id}-${i}`}
                type="button"
                onClick={() => {
                  onSelectAlert(al);
                  onClose();
                }}
                className="flex w-full cursor-pointer items-start justify-between gap-3 rounded-2xl border border-[#D6E8EB] bg-white p-3.5 text-left transition-colors hover:bg-[#F4FAFB]"
              >
                <div>
                  <span
                    className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-bold ${
                      al.level === 'critical'
                        ? 'bg-[#FEECEB] text-[#B42318]'
                        : al.level === 'warning'
                          ? 'bg-[#FFF4DB] text-[#8A5300]'
                          : 'bg-[#EAF0FF] text-[#1D4ED8]'
                    }`}
                  >
                    {al.level === 'critical' ? 'ABNORMAL' : al.level === 'warning' ? 'PENDING' : 'DUE'}
                  </span>
                  <p className="mt-1 text-sm font-semibold text-[#0B3B45]">{al.title}</p>
                  <p className="text-xs text-[#4A6670]">{al.detail}</p>
                </div>
                <span className="shrink-0 text-xs font-semibold text-[#09677E]">Open →</span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export function GlobalSearchModal({
  open,
  onClose,
  onOpenOrder,
  onNavigate,
}: {
  open: boolean;
  onClose: () => void;
  onOpenOrder: (orderId: number) => void;
  onNavigate: (tab: 'settings' | 'tests') => void;
}) {
  const [query, setQuery] = useState('');
  const [res, setRes] = useState<GlobalSearchResult>({ orders: [], doctors: [], tests: [] });

  useEffect(() => {
    if (!open) return;
    if (!query.trim()) {
      setRes({ orders: [], doctors: [], tests: [] });
      return;
    }
    const t = window.setTimeout(() => {
      apiFetch<GlobalSearchResult>(`/api/search?q=${encodeURIComponent(query)}`)
        .then(setRes)
        .catch(() => {});
    }, 150);
    return () => window.clearTimeout(t);
  }, [query, open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-[#06333F]/45 px-4 pt-20 backdrop-blur-sm" onClick={onClose}>
      <div className="glass-surface w-full max-w-xl rounded-[28px] p-5" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3 rounded-2xl border border-[#D6E8EB] bg-white px-3.5">
          <Search className="h-4 w-4 text-[#4A6670]" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search patient orders, doctors, or diagnostic tests... (Esc to close)"
            className="h-11 w-full bg-transparent text-sm text-[#0B3B45] focus:outline-none"
          />
          <button type="button" onClick={onClose} aria-label="Close search" className="cursor-pointer p-1 text-[#4A6670]">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 max-h-80 space-y-4 overflow-y-auto">
          {!query.trim() ? (
            <p className="py-6 text-center text-xs text-[#4A6670]">Type a patient name, Lab ID, doctor name, or test code.</p>
          ) : (
            <>
              {res.orders.length > 0 ? (
                <div>
                  <p className="mb-1.5 text-xs font-bold text-[#4A6670]">Patient Orders</p>
                  <div className="space-y-1.5">
                    {res.orders.map((o) => (
                      <button
                        key={o.id}
                        type="button"
                        onClick={() => {
                          onOpenOrder(o.id);
                          onClose();
                        }}
                        className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-[#D6E8EB] bg-white px-3 py-2 text-left text-xs hover:bg-[#F4FAFB]"
                      >
                        <span className="font-semibold text-[#0B3B45]">
                          {o.lab_no} · {o.patient_name}
                        </span>
                        <span className="text-[#09677E]">{o.status}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              {res.doctors.length > 0 ? (
                <div>
                  <p className="mb-1.5 text-xs font-bold text-[#4A6670]">Referring Doctors</p>
                  <div className="space-y-1.5">
                    {res.doctors.map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => {
                          onNavigate('settings');
                          onClose();
                        }}
                        className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-[#D6E8EB] bg-white px-3 py-2 text-left text-xs hover:bg-[#F4FAFB]"
                      >
                        <span className="font-semibold text-[#0B3B45]">{d.name}</span>
                        <span className="text-[#4A6670]">{d.specialty || d.clinic_name || '-'}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              {res.tests.length > 0 ? (
                <div>
                  <p className="mb-1.5 text-xs font-bold text-[#4A6670]">Test Catalog</p>
                  <div className="space-y-1.5">
                    {res.tests.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          onNavigate('tests');
                          onClose();
                        }}
                        className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-[#D6E8EB] bg-white px-3 py-2 text-left text-xs hover:bg-[#F4FAFB]"
                      >
                        <span className="font-semibold text-[#0B3B45]">
                          {t.test_code} · {t.test_name}
                        </span>
                        <span className="font-mono-num text-[#09677E]">Rs. {t.fee}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              {res.orders.length === 0 && res.doctors.length === 0 && res.tests.length === 0 ? (
                <p className="py-6 text-center text-xs text-[#4A6670]">No results matched "{query}".</p>
              ) : null}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export function CollectPaymentModal({
  order,
  onClose,
  onSaved,
}: {
  order: LabOrder | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const net = order ? Math.max(0, Number(order.total_fee || 0) - Number(order.discount || 0)) : 0;
  const due = order ? Math.max(0, net - Number(order.paid_amount || 0)) : 0;
  const [amount, setAmount] = useState(String(due));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setAmount(String(due));
  }, [due]);

  if (!order) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch(`/api/orders/${order!.id}/payment`, {
        method: 'PATCH',
        body: JSON.stringify({ add_paid_amount: Math.max(0, Number(amount || 0)) }),
      });
      onSaved();
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#06333F]/45 p-4 backdrop-blur-sm" onClick={onClose}>
      <div className="glass-surface w-full max-w-md rounded-[28px] p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-[#D6E8EB] pb-3">
          <div className="flex items-center gap-2">
            <Wallet className="h-5 w-5 text-[#09677E]" />
            <h2 className="font-display text-base font-bold text-[#0B3B45]">Collect Pending Payment</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Close payment modal" className="cursor-pointer p-1 text-[#4A6670]">
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3 rounded-2xl bg-white p-4">
          <div className="text-xs text-[#4A6670]">
            <p className="font-semibold text-[#0B3B45]">
              {order.patient_name} ({order.lab_no})
            </p>
            <p className="font-mono-num mt-1">
              Net: Rs. {net.toLocaleString()} · Paid: Rs. {Number(order.paid_amount || 0).toLocaleString()} · Due: Rs. {due.toLocaleString()}
            </p>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0B3B45]">Amount Received Now (Rs.)</label>
            <input
              type="number"
              min={0}
              max={due}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="font-mono-num h-10 w-full rounded-[10px] border border-[#D6E8EB] px-3 text-sm font-bold text-[#0B3B45]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <TactileButton type="button" variant="secondary" onClick={onClose}>
              Cancel
            </TactileButton>
            <TactileButton type="submit" variant="accent" disabled={saving}>
              {saving ? 'Recording...' : 'Record Payment'}
            </TactileButton>
          </div>
        </form>
      </div>
    </div>
  );
}

export function LicenseActivateModal({
  open,
  isAdmin,
  status,
  onClose,
  onActivated,
}: {
  open: boolean;
  isAdmin: boolean;
  status: LicenseStatus | null;
  onClose: () => void;
  onActivated: () => void;
}) {
  const [keyInput, setKeyInput] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  async function handleActivate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      const res = await apiFetch<{ ok: boolean; message: string }>('/api/license-keys/activate', {
        method: 'POST',
        body: JSON.stringify({ key: keyInput }),
      });
      setMsg({ ok: res.ok, text: res.message });
      onActivated();
    } catch (err) {
      setMsg({ ok: false, text: (err as Error).message });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#06333F]/45 p-4 backdrop-blur-sm" onClick={onClose}>
      <div className="glass-surface w-full max-w-md rounded-[28px] p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-[#D6E8EB] pb-3">
          <div className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-[#09677E]" />
            <h2 className="font-display text-base font-bold text-[#0B3B45]">License Activation</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Close license modal" className="cursor-pointer p-1 text-[#4A6670]">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 rounded-2xl bg-white p-4">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[#4A6670]">Current Status</span>
            <span
              className={`rounded-full px-2.5 py-0.5 font-bold ${
                status?.activated ? 'bg-[#E6F6EE] text-[#067647]' : 'bg-[#FFF4DB] text-[#8A5300]'
              }`}
            >
              {status?.activated ? 'Licensed' : 'Demo Mode'}
            </span>
          </div>
          <p className="font-mono-num mt-1.5 text-xs text-[#0B3B45]">{status?.message || 'No license key activated'}</p>

          {msg ? (
            <div
              className={`mt-3 flex items-center gap-2 rounded-[10px] px-3 py-2 text-xs font-semibold ${
                msg.ok ? 'bg-[#E6F6EE] text-[#067647]' : 'bg-[#FEECEB] text-[#B42318]'
              }`}
            >
              {msg.ok ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
              <span>{msg.text}</span>
            </div>
          ) : null}

          {isAdmin ? (
            <form onSubmit={handleActivate} className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0B3B45]">Enter Secret Key (LAB-XXD-XXXX-XXXX)</label>
                <input
                  value={keyInput}
                  onChange={(e) => setKeyInput(e.target.value)}
                  placeholder="LAB-30D-A1B2-C3D4"
                  className="font-mono-num h-10 w-full rounded-[10px] border border-[#D6E8EB] px-3 text-sm uppercase text-[#0B3B45]"
                />
              </div>
              <div className="flex justify-end gap-2">
                <TactileButton type="button" variant="secondary" onClick={onClose}>
                  Close
                </TactileButton>
                <TactileButton type="submit" disabled={saving}>
                  {saving ? 'Activating...' : 'Activate Key'}
                </TactileButton>
              </div>
            </form>
          ) : (
            <p className="mt-3 text-xs text-[#4A6670]">Ask an Administrator to generate or activate a branch license key.</p>
          )}
        </div>
      </div>
    </div>
  );
}
