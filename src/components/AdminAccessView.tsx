import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  KeyRound,
  Copy,
  Check,
  ShieldCheck,
  UserPlus,
  Trash2,
  Power,
  Download,
  FileCode2,
  AlertCircle,
} from 'lucide-react';
import { apiFetch, downloadProtectedFile } from '../lib/api';
import type { LicenseKeyRecord, StaffUser } from '../types/lab';
import { AnimatedPageHeader, GlassPanel, PageTransition, StatusIndicator, TactileButton } from './MotionPrimitives';

export function AdminAccessView() {
  const [keys, setKeys] = useState<LicenseKeyRecord[]>([]);
  const [users, setUsers] = useState<StaffUser[]>([]);
  const [desktopFiles, setDesktopFiles] = useState<Array<{ name: string; size: number }>>([]);

  // Secret Key Generator state
  const [days, setDays] = useState('30');
  const [hours, setHours] = useState('0');
  const [label, setLabel] = useState('');
  const [generatedKey, setGeneratedKey] = useState('');
  const [copied, setCopied] = useState(false);

  // Key Validator state
  const [testKey, setTestKey] = useState('');
  const [validateResult, setValidateResult] = useState<{ valid: boolean; message: string } | null>(null);

  // Staff User state
  const [uname, setUname] = useState('');
  const [fname, setFname] = useState('');
  const [upass, setUpass] = useState('');
  const [urole, setUrole] = useState<'Admin' | 'Operator'>('Operator');

  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  async function loadAll() {
    const [kRes, uRes, dRes] = await Promise.all([
      apiFetch<{ keys: LicenseKeyRecord[] }>('/api/license-keys'),
      apiFetch<{ users: StaffUser[] }>('/api/users'),
      apiFetch<{ files: Array<{ name: string; size: number }> }>('/api/desktop/files'),
    ]);
    setKeys(kRes.keys);
    setUsers(uRes.users);
    setDesktopFiles(dRes.files);
  }

  useEffect(() => {
    loadAll().catch((e) => setNotice({ type: 'err', text: (e as Error).message }));
  }, []);

  async function handleGenerateKey() {
    setNotice(null);
    try {
      const res = await apiFetch<{ license_key: string; expires_at: string }>('/api/license-keys', {
        method: 'POST',
        body: JSON.stringify({ days: Number(days || 0), hours: Number(hours || 0), label }),
      });
      setGeneratedKey(res.license_key);
      setTestKey(res.license_key);
      setLabel('');
      await loadAll();
      setNotice({ type: 'ok', text: `Secret Key generated (${res.license_key}), expires ${res.expires_at}` });
    } catch (e) {
      setNotice({ type: 'err', text: (e as Error).message });
    }
  }

  async function handleCopyKey() {
    if (!generatedKey) return;
    await navigator.clipboard.writeText(generatedKey);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  async function handleToggleKey(id: number, currentActive: number) {
    await apiFetch(`/api/license-keys/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ is_active: currentActive ? 0 : 1 }),
    });
    await loadAll();
  }

  async function handleDeleteKey(id: number) {
    await apiFetch(`/api/license-keys/${id}`, { method: 'DELETE' });
    await loadAll();
  }

  async function handleValidateKey() {
    const res = await apiFetch<{ valid: boolean; message: string }>('/api/license-keys/validate', {
      method: 'POST',
      body: JSON.stringify({ key: testKey }),
    });
    setValidateResult(res);
  }

  async function handleSaveUser() {
    setNotice(null);
    try {
      await apiFetch('/api/users', {
        method: 'POST',
        body: JSON.stringify({ username: uname, full_name: fname, password: upass, role: urole }),
      });
      setUname('');
      setFname('');
      setUpass('');
      await loadAll();
      setNotice({ type: 'ok', text: 'Staff user saved/updated.' });
    } catch (e) {
      setNotice({ type: 'err', text: (e as Error).message });
    }
  }

  async function handleToggleUser(id: number) {
    try {
      await apiFetch(`/api/users/${id}/toggle`, { method: 'PATCH' });
      await loadAll();
    } catch (e) {
      setNotice({ type: 'err', text: (e as Error).message });
    }
  }

  async function handleDeleteUser(id: number) {
    try {
      await apiFetch(`/api/users/${id}`, { method: 'DELETE' });
      await loadAll();
    } catch (e) {
      setNotice({ type: 'err', text: (e as Error).message });
    }
  }

  return (
    <PageTransition pageKey="admin-access">
      <AnimatedPageHeader
        title="Secret Key Generator, Staff & Desktop Suite"
        subtitle="Generate time-limited license keys, manage staff login credentials, and download fixed Windows Python source files."
      />

      {notice ? (
        <motion.div
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm ${
            notice.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          {notice.type === 'ok' ? <ShieldCheck className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
          <span>{notice.text}</span>
        </motion.div>
      ) : null}

      {/* Secret Key Generator Section */}
      <GlassPanel>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/75 pb-4">
          <div className="flex items-center gap-2.5">
            <KeyRound className="h-5 w-5 text-sky-700" />
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">Private Secret Key Generator</h2>
              <p className="text-xs text-slate-500">Time-limited access keys stored directly in pathology_lab.db</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              value={testKey}
              onChange={(e) => setTestKey(e.target.value)}
              placeholder="Verify key (e.g. LAB-30D-...)"
              className="font-mono-num h-9 w-56 rounded-xl border border-slate-200 bg-white px-3 text-xs uppercase focus:border-sky-600 focus:outline-none"
            />
            <TactileButton variant="secondary" onClick={handleValidateKey} className="h-9 px-3 text-xs">
              Verify Key
            </TactileButton>
          </div>
        </div>

        {validateResult ? (
          <div
            className={`mt-3 rounded-xl border px-3.5 py-2 text-xs font-medium ${
              validateResult.valid ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-red-200 bg-red-50 text-red-700'
            }`}
          >
            {validateResult.message}
          </div>
        ) : null}

        <div className="mt-4 grid gap-3 sm:grid-cols-12">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-slate-600">Days</label>
            <input
              type="number"
              value={days}
              onChange={(e) => setDays(e.target.value)}
              className="font-mono-num h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-slate-600">Extra Hours</label>
            <input
              type="number"
              value={hours}
              onChange={(e) => setHours(e.target.value)}
              className="font-mono-num h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
            />
          </div>
          <div className="sm:col-span-5">
            <label className="mb-1 block text-xs font-semibold text-slate-600">Client / Note</label>
            <input
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g. City Diagnostic Branch"
              className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
            />
          </div>
          <div className="flex items-end sm:col-span-3">
            <TactileButton onClick={handleGenerateKey} className="w-full">
              <KeyRound className="h-4 w-4" />
              <span>Generate Secret Key</span>
            </TactileButton>
          </div>
        </div>

        {generatedKey ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-200 bg-sky-50/80 px-4 py-3">
            <div>
              <span className="text-xs font-semibold text-slate-600">Generated Key:</span>
              <p className="font-mono-num text-base font-bold text-[#0B2545]">{generatedKey}</p>
            </div>
            <TactileButton variant="secondary" onClick={handleCopyKey}>
              {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
              <span>{copied ? 'Copied' : 'Copy Key'}</span>
            </TactileButton>
          </div>
        ) : null}

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                <th className="py-2 pr-3">ID</th>
                <th className="py-2 pr-3">Key</th>
                <th className="py-2 pr-3">Client / Note</th>
                <th className="py-2 pr-3">Expires At</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/60">
              {keys.map((k) => (
                <tr key={k.id} className="hover:bg-white/60">
                  <td className="font-mono-num py-2 pr-3 text-xs text-slate-500">{k.id}</td>
                  <td className="font-mono-num py-2 pr-3 font-semibold text-[#0B2545]">{k.license_key}</td>
                  <td className="py-2 pr-3 text-slate-600">{k.label || '-'}</td>
                  <td className="font-mono-num py-2 pr-3 text-xs text-slate-600">{k.expires_at}</td>
                  <td className="py-2 pr-3">
                    <StatusIndicator status={k.computed_status} />
                  </td>
                  <td className="py-2 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleToggleKey(k.id, k.is_active)}
                        className="cursor-pointer rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        {k.is_active ? 'Disable' : 'Enable'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteKey(k.id)}
                        className="cursor-pointer rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                        aria-label="Delete key"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GlassPanel>

      {/* Staff Users & Fixed Desktop Source Downloads */}
      <div className="grid gap-6 lg:grid-cols-12">
        <GlassPanel className="lg:col-span-7">
          <div className="flex items-center gap-2 border-b border-slate-200/75 pb-3">
            <UserPlus className="h-5 w-5 text-sky-700" />
            <h2 className="font-display text-base font-bold text-slate-900">Staff Users & Login IDs</h2>
          </div>

          <div className="mt-4 grid gap-2.5 sm:grid-cols-12">
            <input
              value={uname}
              onChange={(e) => setUname(e.target.value)}
              placeholder="Login ID"
              className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs sm:col-span-3"
            />
            <input
              value={fname}
              onChange={(e) => setFname(e.target.value)}
              placeholder="Full Name"
              className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs sm:col-span-3"
            />
            <input
              value={upass}
              onChange={(e) => setUpass(e.target.value)}
              placeholder="Password"
              type="password"
              className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs sm:col-span-2"
            />
            <select
              value={urole}
              onChange={(e) => setUrole(e.target.value as 'Admin' | 'Operator')}
              className="h-9 rounded-xl border border-slate-200 bg-white px-2 text-xs sm:col-span-2"
            >
              <option value="Operator">Operator</option>
              <option value="Admin">Admin</option>
            </select>
            <TactileButton onClick={handleSaveUser} className="h-9 px-3 text-xs sm:col-span-2">
              Save User
            </TactileButton>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                  <th className="py-2 pr-3">Username</th>
                  <th className="py-2 pr-3">Full Name</th>
                  <th className="py-2 pr-3">Role</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/60">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="font-mono-num py-2 pr-3 font-semibold text-slate-900">{u.username}</td>
                    <td className="py-2 pr-3 text-slate-700">{u.full_name}</td>
                    <td className="py-2 pr-3 text-xs text-slate-600">{u.role}</td>
                    <td className="py-2 pr-3">
                      <StatusIndicator status={u.is_active ? 'Active' : 'Disabled'} />
                    </td>
                    <td className="py-2 text-right">
                      {u.username !== 'admin' ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleToggleUser(u.id)}
                            className="cursor-pointer rounded-lg border border-slate-200 bg-white p-1.5 text-slate-700 hover:bg-slate-50"
                            title="Enable/Disable user"
                          >
                            <Power className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteUser(u.id)}
                            className="cursor-pointer rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                            title="Delete user"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">Protected</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlassPanel>

        <GlassPanel className="lg:col-span-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/75 pb-3">
            <div className="flex items-center gap-2">
              <FileCode2 className="h-5 w-5 text-sky-700" />
              <div>
                <h2 className="font-display text-base font-bold text-slate-900">Fixed Windows Desktop Source</h2>
                <p className="text-xs text-slate-500">Splash screen, sound effects, charts & fixed 8.5 TclError</p>
              </div>
            </div>
            <TactileButton
              onClick={() => downloadProtectedFile('/api/desktop/download-zip', 'PathologyLabPro_Source_Bundle.zip')}
              className="h-8 px-3 text-xs"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download .zip</span>
            </TactileButton>
          </div>

          <div className="mt-4 divide-y divide-slate-200/60">
            {desktopFiles.map((f) => (
              <div key={f.name} className="flex items-center justify-between py-2.5 text-sm">
                <div>
                  <p className="font-mono-num text-xs font-semibold text-slate-900">{f.name}</p>
                  <p className="font-mono-num text-[11px] text-slate-500">{(f.size / 1024).toFixed(1)} KB</p>
                </div>
                <button
                  type="button"
                  onClick={() => downloadProtectedFile(`/api/desktop/download?file=${encodeURIComponent(f.name)}`, f.name)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download</span>
                </button>
              </div>
            ))}
          </div>
        </GlassPanel>
      </div>
    </PageTransition>
  );
}
