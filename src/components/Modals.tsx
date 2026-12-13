import React, { useEffect, useState } from 'react';
import {
  X,
  ShieldAlert,
  Search,
  Bell,
  Wallet,
  KeyRound,
  CheckCircle2,
  AlertCircle,
  Stethoscope,
  Printer,
  FileText,
  Monitor,
  FolderOpen,
  Download,
  ShieldCheck,
} from 'lucide-react';
import { apiFetch, downloadProtectedFile } from '../lib/api';
import { generateLabReportPdf, generateReceiptPdf } from '../lib/pdfGenerator';
import type { AuthUser, GlobalSearchResult, LabOrder, LabSettings, LicenseStatus, NotificationAlert, OrderResultRow } from '../types/lab';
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
  onNavigate: (tab: 'settings' | 'tests' | 'doctors') => void;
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
                          onNavigate('doctors');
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
  const gross = order ? Number(order.total_fee || 0) : 0;
  const paidAlready = order ? Number(order.paid_amount || 0) : 0;
  const initialDisc = order ? Number(order.discount || 0) : 0;
  const [discount, setDiscount] = useState(String(initialDisc));
  const [amount, setAmount] = useState(String(Math.max(0, gross - initialDisc - paidAlready)));
  const [saving, setSaving] = useState(false);

  const parsedDisc = Math.max(0, Math.min(gross, Number(discount || 0) || 0));
  const net = Math.max(0, gross - parsedDisc);
  const due = Math.max(0, net - paidAlready);

  useEffect(() => {
    if (!order) return;
    const d0 = Number(order.discount || 0);
    setDiscount(String(d0));
    setAmount(String(Math.max(0, Number(order.total_fee || 0) - d0 - Number(order.paid_amount || 0))));
  }, [order]);

  if (!order) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch(`/api/orders/${order!.id}/payment`, {
        method: 'PATCH',
        body: JSON.stringify({
          add_paid_amount: Math.max(0, Number(amount || 0)),
          discount: parsedDisc,
        }),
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
              Gross: Rs. {gross.toLocaleString()} · Net: Rs. {net.toLocaleString()} · Paid: Rs. {paidAlready.toLocaleString()}
            </p>
            <p className="font-mono-num mt-0.5 font-bold text-[#B42318]">Current Due: Rs. {due.toLocaleString()}</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B3B45]">Receive Cash Now (Rs.)</label>
              <input
                type="number"
                min={0}
                max={due}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="font-mono-num h-10 w-full rounded-[10px] border border-[#D6E8EB] px-3 text-sm font-bold text-[#0B3B45]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B3B45]">Total Discount (Rs.)</label>
              <input
                type="number"
                min={0}
                max={gross}
                value={discount}
                onChange={(e) => setDiscount(e.target.value)}
                className="font-mono-num h-10 w-full rounded-[10px] border border-[#D6E8EB] px-3 text-sm font-semibold text-[#0B3B45]"
              />
            </div>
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
              <div className="flex flex-wrap items-center justify-between gap-2">
                {status?.activated ? (
                  <TactileButton
                    type="button"
                    variant="secondary"
                    disabled={saving}
                    onClick={async () => {
                      setSaving(true);
                      setMsg(null);
                      try {
                        const res = await apiFetch<{ message: string }>('/api/license-keys/deactivate', { method: 'POST' });
                        setMsg({ ok: true, text: res.message });
                        onActivated();
                      } catch (err) {
                        setMsg({ ok: false, text: (err as Error).message });
                      } finally {
                        setSaving(false);
                      }
                    }}
                  >
                    Deactivate
                  </TactileButton>
                ) : (
                  <span />
                )}
                <div className="flex items-center gap-2">
                  <TactileButton type="button" variant="secondary" onClick={onClose}>
                    Close
                  </TactileButton>
                  <TactileButton type="submit" disabled={saving}>
                    {saving ? 'Activating...' : 'Activate Key'}
                  </TactileButton>
                </div>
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

export function QuickAddDoctorModal({
  open,
  onClose,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  onSaved: (doctorName: string) => void;
}) {
  const [name, setName] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [phone, setPhone] = useState('');
  const [clinicName, setClinicName] = useState('');
  const [commissionPct, setCommissionPct] = useState('10');
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');

  if (!open) return null;

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    if (!name.trim()) {
      setErr('Doctor name is required.');
      return;
    }
    setSaving(true);
    try {
      await apiFetch('/api/doctors', {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          specialty: specialty.trim(),
          phone: phone.trim(),
          clinic_name: clinicName.trim(),
          commission_pct: Number(commissionPct || 0),
          status: 'Active',
        }),
      });
      const savedName = name.trim();
      setName('');
      setSpecialty('');
      setPhone('');
      setClinicName('');
      onSaved(savedName);
      onClose();
    } catch (error) {
      setErr((error as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#06333F]/45 p-4 backdrop-blur-sm" onClick={onClose}>
      <div className="glass-surface w-full max-w-lg rounded-[28px] p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-[#D6E8EB] pb-3">
          <div className="flex items-center gap-2">
            <Stethoscope className="h-5 w-5 text-[#09677E]" />
            <h2 className="font-display text-base font-bold text-[#0B3B45]">Quick Add Referring Doctor</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Close doctor modal" className="cursor-pointer p-1 text-[#4A6670]">
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="mt-4 space-y-3 rounded-2xl bg-white p-4">
          {err ? <div className="rounded-[10px] bg-[#FEECEB] px-3 py-2 text-xs font-semibold text-[#B42318]">{err}</div> : null}
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0B3B45]">Doctor Full Name *</label>
            <input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Dr.Tariq Mahmood"
              className="h-10 w-full rounded-[10px] border border-[#D6E8EB] px-3 text-sm text-[#0B3B45] focus:border-[#09677E] focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B3B45]">Specialty</label>
              <input
                value={specialty}
                onChange={(e) => setSpecialty(e.target.value)}
                placeholder="e.g. Medicine"
                className="h-10 w-full rounded-[10px] border border-[#D6E8EB] px-3 text-sm text-[#0B3B45]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B3B45]">Phone</label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0300-0000000"
                className="font-mono-num h-10 w-full rounded-[10px] border border-[#D6E8EB] px-3 text-sm text-[#0B3B45]"
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[#0B3B45]">Clinic / Hospital</label>
              <input
                value={clinicName}
                onChange={(e) => setClinicName(e.target.value)}
                placeholder="City Medical Center"
                className="h-10 w-full rounded-[10px] border border-[#D6E8EB] px-3 text-sm text-[#0B3B45]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B3B45]">Comm. %</label>
              <input
                type="number"
                value={commissionPct}
                onChange={(e) => setCommissionPct(e.target.value)}
                className="font-mono-num h-10 w-full rounded-[10px] border border-[#D6E8EB] px-3 text-sm text-[#0B3B45]"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <TactileButton type="button" variant="secondary" onClick={onClose}>
              Cancel
            </TactileButton>
            <TactileButton type="submit" variant="primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save & Select Doctor'}
            </TactileButton>
          </div>
        </form>
      </div>
    </div>
  );
}

export function PrintPreviewModal({
  open,
  order,
  results,
  tests,
  settings,
  onClose,
}: {
  open: boolean;
  order: LabOrder | null;
  results: OrderResultRow[];
  tests?: Array<{ test_name: string; fee: number }>;
  settings: LabSettings | null;
  onClose: () => void;
}) {
  const [mode, setMode] = useState<'a4' | 'receipt'>('a4');
  const [exporting, setExporting] = useState(false);

  if (!open || !order || !settings) return null;

  const net = Math.max(0, Number(order.total_fee || 0) - Number(order.discount || 0));
  const due = Math.max(0, net - Number(order.paid_amount || 0));

  async function handleExportA4() {
    if (!order || !settings) return;
    setExporting(true);
    try {
      await generateLabReportPdf(order, results, settings);
    } finally {
      setExporting(false);
    }
  }

  async function handleExportReceipt() {
    if (!order || !settings) return;
    setExporting(true);
    try {
      const receiptItems =
        tests && tests.length > 0
          ? tests
          : Array.from(new Set(results.map((r) => r.test_name))).map((tn) => ({ test_name: tn, fee: 0 }));
      await generateReceiptPdf(order, receiptItems, settings);
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#06333F]/50 p-4 backdrop-blur-sm" onClick={onClose}>
      <div className="glass-surface flex max-h-[90vh] w-full max-w-3xl flex-col rounded-[28px] p-5 sm:p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D6E8EB] pb-3">
          <div className="flex items-center gap-1 rounded-[12px] bg-[#F4FAFB] p-1">
            <button
              type="button"
              onClick={() => setMode('a4')}
              className={`cursor-pointer rounded-[10px] px-3 py-1.5 text-xs font-semibold transition-colors ${
                mode === 'a4' ? 'bg-[#09677E] text-white' : 'text-[#4A6670] hover:text-[#0B3B45]'
              }`}
            >
              A4 Clinical Report
            </button>
            <button
              type="button"
              onClick={() => setMode('receipt')}
              className={`cursor-pointer rounded-[10px] px-3 py-1.5 text-xs font-semibold transition-colors ${
                mode === 'receipt' ? 'bg-[#09677E] text-white' : 'text-[#4A6670] hover:text-[#0B3B45]'
              }`}
            >
              80mm Thermal Receipt
            </button>
          </div>
          <div className="flex items-center gap-2">
            <TactileButton variant="primary" disabled={exporting} onClick={handleExportA4} className="h-9 px-3 text-xs">
              <FileText className="h-3.5 w-3.5" />
              <span>Export A4 PDF</span>
            </TactileButton>
            <TactileButton variant="secondary" disabled={exporting} onClick={handleExportReceipt} className="h-9 px-3 text-xs">
              <Printer className="h-3.5 w-3.5" />
              <span>Export 80mm</span>
            </TactileButton>
            <button type="button" onClick={onClose} aria-label="Close print preview" className="cursor-pointer p-1.5 text-[#4A6670]">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="mt-4 overflow-y-auto">
          {mode === 'a4' ? (
            <div className="mx-auto rounded-xl border border-[#CBD5E1] bg-white p-6 text-[#0B3B45] shadow-sm">
              {settings.show_header !== 0 ? (
                <div className="flex items-center justify-center gap-3 border-b-2 border-[#09677E] pb-3 text-center">
                  <img
                    src={settings.logo_path || '/brand/logo_mark.png'}
                    alt="Lab Logo"
                    className="h-11 w-11 object-contain"
                  />
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#09677E]">{settings.lab_name}</h3>
                    <p className="text-xs text-[#4A6670]">{settings.tagline}</p>
                    <p className="text-[11px] text-[#4A6670]">
                      {settings.address} · {settings.phone}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="mb-3 rounded-lg border border-dashed border-[#CBD5E1] py-3 text-center text-xs text-[#4A6670]">
                  Top Margin Reserved ({settings.top_margin_mm}mm) for Pre-Printed Letterhead
                </div>
              )}

              <div className="mt-3 grid grid-cols-2 gap-2 rounded-lg border border-[#1E293B] p-3 text-xs sm:grid-cols-3">
                <div>
                  <strong>Lab ID:</strong> <span className="font-mono-num">{order.lab_no}</span>
                </div>
                <div>
                  <strong>Patient:</strong> {order.patient_name}
                </div>
                <div>
                  <strong>Age/Sex:</strong> {order.age_text} / {order.gender}
                </div>
                <div>
                  <strong>Referred By:</strong> {order.ref_by || 'Self'}
                </div>
                <div>
                  <strong>Specimen:</strong> {order.specimen || 'Blood'}
                </div>
                <div>
                  <strong>Reporting:</strong> <span className="font-mono-num">{order.reporting_date}</span>
                </div>
              </div>

              <table className="mt-4 w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#CBD5E1] bg-[#F4FAFB] text-[#09677E]">
                    <th className="px-2.5 py-2">Parameter</th>
                    <th className="px-2.5 py-2">Result</th>
                    <th className="px-2.5 py-2">Unit</th>
                    <th className="px-2.5 py-2">Normal Range</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {results.map((r) => {
                    const abn = r.flag === 'HIGH' || r.flag === 'LOW' || r.flag === 'ABNORMAL';
                    return (
                      <tr key={r.id}>
                        <td className="px-2.5 py-1.5 font-medium">{r.param_name}</td>
                        <td className={`font-mono-num px-2.5 py-1.5 font-bold ${abn ? 'text-[#B42318] underline' : ''}`}>
                          {r.result_value || '-'} {r.flag && r.flag !== 'NORMAL' ? `(${r.flag})` : ''}
                        </td>
                        <td className="px-2.5 py-1.5 text-[#4A6670]">{r.unit || '-'}</td>
                        <td className="px-2.5 py-1.5 text-[#4A6670]">{r.normal_range || '-'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              <div className="mt-6 grid grid-cols-3 gap-4 border-t border-[#CBD5E1] pt-3 text-center text-[11px]">
                {(settings.signers || []).slice(0, 3).map((sig, i) => (
                  <div key={i}>
                    <p className="font-bold text-[#0B3B45]">{sig.name}</p>
                    <p className="whitespace-pre-line text-[#4A6670]">{sig.title}</p>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="font-mono-num mx-auto w-80 rounded-xl border border-dashed border-[#64748B] bg-white p-5 text-xs text-[#0B3B45] shadow-sm">
              <div className="border-b border-dashed border-[#94A3B8] pb-3 text-center">
                <img
                  src={settings.logo_path || '/brand/logo_mark.png'}
                  alt="Logo"
                  className="mx-auto mb-1.5 h-9 w-9 object-contain"
                />
                <p className="font-bold">{settings.lab_name}</p>
                <p className="text-[11px] text-[#4A6670]">{settings.phone}</p>
                <p className="mt-1 text-[11px] font-bold">80MM OFFICIAL RECEIPT</p>
              </div>
              <div className="my-2.5 space-y-0.5 text-[11px]">
                <p>Lab ID: {order.lab_no}</p>
                <p>Patient: {order.patient_name}</p>
                <p>Date: {order.reporting_date}</p>
                <p>Ref By: {order.ref_by || 'Self'}</p>
              </div>
              <div className="my-2.5 space-y-1 border-y border-dashed border-[#94A3B8] py-2 text-[11px]">
                <div className="flex justify-between">
                  <span>Gross Total</span>
                  <span>Rs. {Number(order.total_fee || 0).toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span>Discount</span>
                  <span>Rs. {Number(order.discount || 0).toLocaleString()}</span>
                </div>
                <div className="flex justify-between font-bold">
                  <span>Net Payable</span>
                  <span>Rs. {net.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span>Paid</span>
                  <span>Rs. {Number(order.paid_amount || 0).toLocaleString()}</span>
                </div>
                <div className="flex justify-between font-bold text-[#B42318]">
                  <span>Balance Due</span>
                  <span>Rs. {due.toLocaleString()}</span>
                </div>
              </div>
              <p className="text-center text-[10px] text-[#4A6670]">{settings.tagline} · v8.0</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function MasterSetupWizardModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [installDir, setInstallDir] = useState('C:\\Users\\ClinicPC\\AppData\\Local\\HomigoCareLabSuite');
  const [includeKeygen, setIncludeKeygen] = useState(true);
  const [createDesktopIcon, setCreateDesktopIcon] = useState(true);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#06333F]/55 p-4 backdrop-blur-sm" onClick={onClose}>
      <div
        className="w-full max-w-2xl overflow-hidden rounded-[24px] border border-[#D6E8EB] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#D6E8EB] bg-[#F4FAFB] px-5 py-3">
          <div className="flex items-center gap-2 text-xs font-bold text-[#0B3B45]">
            <Monitor className="h-4 w-4 text-[#09677E]" />
            <span>Homigo Care Diagnostic Lab Suite v8.0 — Master Setup Wizard</span>
          </div>
          <button type="button" onClick={onClose} aria-label="Close installer wizard" className="cursor-pointer p-1 text-[#4A6670]">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid sm:grid-cols-12">
          <div className="flex flex-col justify-between bg-gradient-to-b from-[#06333F] via-[#09677E] to-[#22B3BE] p-5 text-white sm:col-span-4">
            <div className="rounded-2xl bg-white p-3.5 text-center shadow-sm">
              <img src="/brand/logo_mark.png" alt="Homigo Care" className="mx-auto h-20 w-20 object-contain" />
              <img src="/brand/wordmark.png" alt="HOMIGO CARE" className="mx-auto mt-2.5 h-4 w-auto object-contain" />
              <p className="mt-1 text-[10px] font-semibold text-[#09677E]">Master Setup v8.0</p>
            </div>
            <div className="mt-6 space-y-1.5 text-[11px] text-white/85">
              <p className={step === 1 ? 'font-bold text-white' : 'opacity-70'}>1. Welcome & Release Notes</p>
              <p className={step === 2 ? 'font-bold text-white' : 'opacity-70'}>2. Destination & Components</p>
              <p className={step === 3 ? 'font-bold text-white' : 'opacity-70'}>3. Offline App Ready</p>
            </div>
          </div>

          <div className="flex min-h-[340px] flex-col justify-between p-6 sm:col-span-8">
            {step === 1 ? (
              <div className="space-y-3">
                <h3 className="font-display text-lg font-bold text-[#0B3B45]">
                  Welcome to Homigo Care Lab Suite v8.0
                </h3>
                <p className="text-xs leading-relaxed text-[#4A6670]">
                  This unified Windows Master Setup installs the complete offline standalone PC diagnostic software
                  powered by Edge WebView2 and SQLite—not a browser shortcut.
                </p>
                <div className="space-y-2 rounded-xl border border-[#D6E8EB] bg-[#F4FAFB] p-3 text-xs text-[#0B3B45]">
                  <div className="flex items-center gap-2 font-semibold">
                    <ShieldCheck className="h-4 w-4 text-[#067647]" />
                    <span>Upgrade Safe: Existing patient records & tests are preserved</span>
                  </div>
                  <p className="text-[#4A6670]">
                    Includes automatic migration from older PathologyLabPro installs, Microsoft WebView2 runtime check,
                    Start Menu entry, and Add/Remove Programs uninstaller.
                  </p>
                </div>
              </div>
            ) : step === 2 ? (
              <div className="space-y-3.5">
                <h3 className="font-display text-base font-bold text-[#0B3B45]">Select Destination & Components</h3>
                <div>
                  <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-[#0B3B45]">
                    <FolderOpen className="h-3.5 w-3.5 text-[#09677E]" />
                    <span>Install Directory (User Chooses Folder)</span>
                  </label>
                  <input
                    value={installDir}
                    onChange={(e) => setInstallDir(e.target.value)}
                    className="font-mono-num h-9 w-full rounded-[10px] border border-[#D6E8EB] bg-white px-2.5 text-xs text-[#0B3B45]"
                  />
                </div>
                <div className="space-y-2 rounded-xl border border-[#D6E8EB] bg-[#F4FAFB] p-3 text-xs">
                  <label className="flex items-center gap-2 font-semibold text-[#0B3B45]">
                    <input type="checkbox" checked readOnly className="h-4 w-4" />
                    <span>Homigo Care Lab Suite v8.0 Desktop App (Required)</span>
                  </label>
                  <label className="flex cursor-pointer items-center gap-2 text-[#0B3B45]">
                    <input
                      type="checkbox"
                      checked={includeKeygen}
                      onChange={(e) => setIncludeKeygen(e.target.checked)}
                      className="h-4 w-4"
                    />
                    <span>Secret Key Manager v8.0 (Optional Admin Utility)</span>
                  </label>
                  <label className="flex cursor-pointer items-center gap-2 text-[#0B3B45]">
                    <input
                      type="checkbox"
                      checked={createDesktopIcon}
                      onChange={(e) => setCreateDesktopIcon(e.target.checked)}
                      className="h-4 w-4"
                    />
                    <span>Create Native Desktop & Start Menu App Icons</span>
                  </label>
                </div>
              </div>
            ) : (
              <div className="space-y-3.5">
                <div className="flex items-center gap-2 text-[#067647]">
                  <CheckCircle2 className="h-5 w-5" />
                  <h3 className="font-display text-base font-bold">Ready to Build / Download v8.0 Master Setup</h3>
                </div>
                <p className="text-xs leading-relaxed text-[#4A6670]">
                  On Windows, run <code className="font-mono-num font-bold text-[#0B3B45]">build_exes.bat</code> or push
                  to GitHub Actions (<code className="font-mono-num">build-windows-exe.yml</code>) to compile{' '}
                  <code className="font-mono-num font-bold text-[#09677E]">PathologyLabPro_MasterSetup.exe</code> into{' '}
                  <span className="font-mono-num">{installDir}</span>.
                </p>
                <div className="rounded-xl border border-[#D6E8EB] bg-[#F4FAFB] p-3 text-xs text-[#4A6670]">
                  Bundle includes: <strong className="text-[#0B3B45]">main_web.py</strong>,{' '}
                  <strong className="text-[#0B3B45]">secret_key_web.py</strong>,{' '}
                  <strong className="text-[#0B3B45]">database.py</strong>,{' '}
                  <strong className="text-[#0B3B45]">report_pdf.py</strong>,{' '}
                  <strong className="text-[#0B3B45]">PathologyLabPro_MasterSetup.iss</strong>, icons & BMP wizard artwork.
                </div>
                <TactileButton
                  variant="accent"
                  onClick={() =>
                    downloadProtectedFile('/api/desktop/download-zip', 'HomigoCare_LabSuite_v8_MasterSetup_Bundle.zip')
                  }
                  className="w-full"
                >
                  <Download className="h-4 w-4" />
                  <span>Download v8.0 Master Setup Source Bundle (.zip)</span>
                </TactileButton>
              </div>
            )}

            <div className="mt-6 flex items-center justify-between border-t border-[#D6E8EB] pt-3">
              <button
                type="button"
                onClick={() => (step > 1 ? setStep((step - 1) as 1 | 2 | 3) : onClose())}
                className="cursor-pointer rounded-[10px] border border-[#D6E8EB] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0B3B45]"
              >
                {step > 1 ? '← Back' : 'Close'}
              </button>
              {step < 3 ? (
                <TactileButton variant="primary" onClick={() => setStep((step + 1) as 1 | 2 | 3)} className="h-9 px-4 text-xs">
                  Next →
                </TactileButton>
              ) : (
                <TactileButton variant="secondary" onClick={onClose} className="h-9 px-4 text-xs">
                  Done
                </TactileButton>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
