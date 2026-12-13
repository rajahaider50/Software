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
  CheckCircle2,
} from 'lucide-react';
import { apiFetch, downloadProtectedFile } from '../lib/api';
import type { LicenseKeyRecord, LicenseStatus, StaffUser } from '../types/lab';
import { AnimatedPageHeader, GlassPanel, PageTransition, StatusIndicator, TactileButton } from './MotionPrimitives';

export function AdminAccessView({
  licenseStatus,
  onLicenseChanged,
}: {
  licenseStatus?: LicenseStatus | null;
  onLicenseChanged?: () => void;
}) {
  const [keys, setKeys] = useState<LicenseKeyRecord[]>([]);
  const [users, setUsers] = useState<StaffUser[]>([]);
  const [desktopFiles, setDesktopFiles] = useState<Array<{ name: string; size: number }>>([]);
  const [localLicense, setLocalLicense] = useState<LicenseStatus | null>(licenseStatus || null);

  const [days, setDays] = useState('30');
  const [hours, setHours] = useState('0');
  const [label, setLabel] = useState('');
  const [generatedKey, setGeneratedKey] = useState('');
  const [copied, setCopied] = useState(false);

  const [testKey, setTestKey] = useState('');
  const [validateResult, setValidateResult] = useState<{ valid: boolean; message: string } | null>(null);

  const [uname, setUname] = useState('');
  const [fname, setFname] = useState('');
  const [upass, setUpass] = useState('');
  const [urole, setUrole] = useState<'Admin' | 'Operator'>('Operator');

  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  async function loadAll() {
    const [kRes, uRes, dRes, sRes] = await Promise.all([
      apiFetch<{ keys: LicenseKeyRecord[] }>('/api/license-keys'),
      apiFetch<{ users: StaffUser[] }>('/api/users'),
      apiFetch<{ files: Array<{ name: string; size: number }> }>('/api/desktop/files'),
      apiFetch<LicenseStatus>('/api/license-keys/status'),
    ]);
    setKeys(kRes.keys);
    setUsers(uRes.users);
    setDesktopFiles(dRes.files);
    setLocalLicense(sRes);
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
      onLicenseChanged?.();
      setNotice({ type: 'ok', text: `Secret Key generated (${res.license_key}), expires ${res.expires_at}` });
    } catch (e) {
      setNotice({ type: 'err', text: (e as Error).message });
    }
  }

  async function handleActivateKey(keyStr: string) {
    setNotice(null);
    try {
      const res = await apiFetch<{ message: string }>('/api/license-keys/activate', {
        method: 'POST',
        body: JSON.stringify({ key: keyStr }),
      });
      await loadAll();
      onLicenseChanged?.();
      setNotice({ type: 'ok', text: res.message });
    } catch (e) {
      setNotice({ type: 'err', text: (e as Error).message });
    }
  }

  async function handleDeactivateLicense() {
    setNotice(null);
    try {
      await apiFetch('/api/license-keys/deactivate', { method: 'POST' });
      await loadAll();
      onLicenseChanged?.();
      setNotice({ type: 'ok', text: 'License deactivated — switched to Demo Mode.' });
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
    onLicenseChanged?.();
  }

  async function handleDeleteKey(id: number) {
    await apiFetch(`/api/license-keys/${id}`, { method: 'DELETE' });
    await loadAll();
    onLicenseChanged?.();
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
      setNotice({ type: 'ok', text: 'Staff user saved cleanly.' });
    } catch (e) {
      setNotice({ type: 'err', text: (e as Error).message });
    }
  }

  async function handleApproveUser(id: number) {
    try {
      await apiFetch(`/api/users/${id}/approve`, { method: 'PATCH' });
      await loadAll();
      setNotice({ type: 'ok', text: 'Pending staff account approved and activated.' });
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
        title="Secret Keys, Staff Approvals & Desktop Bundle"
        subtitle="Generate time-limited branch license keys, approve pending accounts, and download the Windows pywebview desktop source."
      />

      {notice ? (
        <motion.div
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          className={`flex items-center gap-2 rounded-[14px] border px-4 py-2.5 text-sm font-medium ${
            notice.type === 'ok'
              ? 'border-[#067647]/25 bg-[#E6F6EE] text-[#067647]'
              : 'border-[#B42318]/25 bg-[#FEECEB] text-[#B42318]'
          }`}
        >
          {notice.type === 'ok' ? <ShieldCheck className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
          <span>{notice.text}</span>
        </motion.div>
      ) : null}

      <GlassPanel solid>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[#D6E8EB] bg-[#F4FAFB] px-4 py-3">
          <div className="flex items-center gap-2.5 text-xs">
            <span
              className={`rounded-full px-2.5 py-0.5 font-bold ${
                localLicense?.activated ? 'bg-[#E6F6EE] text-[#067647]' : 'bg-[#FFF4DB] text-[#8A5300]'
              }`}
            >
              {localLicense?.activated ? 'Licensed Terminal' : 'Demo Mode'}
            </span>
            <span className="font-mono-num font-semibold text-[#0B3B45]">
              {localLicense?.key ? `${localLicense.key} · ${localLicense.message}` : localLicense?.message || 'No key activated'}
            </span>
          </div>
          {localLicense?.activated ? (
            <TactileButton variant="secondary" onClick={handleDeactivateLicense} className="h-8 px-3 text-xs">
              Deactivate Key
            </TactileButton>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D6E8EB] pb-4">
          <div className="flex items-center gap-2.5">
            <KeyRound className="h-5 w-5 text-[#09677E]" />
            <div>
              <h2 className="font-display text-base font-bold text-[#0B3B45]">Private Secret Key Generator</h2>
              <p className="text-xs text-[#4A6670]">Time-limited access keys stored in pathology_lab.db</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              value={testKey}
              onChange={(e) => setTestKey(e.target.value)}
              placeholder="Verify key (e.g. LAB-30D-...)"
              className="font-mono-num h-9 w-56 rounded-[10px] border border-[#D6E8EB] bg-white px-3 text-xs uppercase text-[#0B3B45] focus:border-[#09677E] focus:outline-none"
            />
            <TactileButton variant="secondary" onClick={handleValidateKey} className="h-9 px-3 text-xs">
              Verify Key
            </TactileButton>
          </div>
        </div>

        {validateResult ? (
          <div
            className={`mt-3 rounded-[10px] border px-3.5 py-2 text-xs font-semibold ${
              validateResult.valid
                ? 'border-[#067647]/25 bg-[#E6F6EE] text-[#067647]'
                : 'border-[#B42318]/25 bg-[#FEECEB] text-[#B42318]'
            }`}
          >
            {validateResult.message}
          </div>
        ) : null}

        <div className="mt-4 grid gap-3 sm:grid-cols-12">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-[#4A6670]">Days</label>
            <input
              type="number"
              value={days}
              onChange={(e) => setDays(e.target.value)}
              className="font-mono-num h-10 w-full rounded-[10px] border border-[#D6E8EB] bg-white px-3 text-sm text-[#0B3B45]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-[#4A6670]">Extra Hours</label>
            <input
              type="number"
              value={hours}
              onChange={(e) => setHours(e.target.value)}
              className="font-mono-num h-10 w-full rounded-[10px] border border-[#D6E8EB] bg-white px-3 text-sm text-[#0B3B45]"
            />
          </div>
          <div className="sm:col-span-5">
            <label className="mb-1 block text-xs font-semibold text-[#4A6670]">Client / Branch Note</label>
            <input
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g. Homigo Diagnostic Main Branch"
              className="h-10 w-full rounded-[10px] border border-[#D6E8EB] bg-white px-3 text-sm text-[#0B3B45]"
            />
          </div>
          <div className="flex items-end sm:col-span-3">
            <TactileButton variant="accent" onClick={handleGenerateKey} className="w-full">
              <KeyRound className="h-4 w-4" />
              <span>Generate Secret Key</span>
            </TactileButton>
          </div>
        </div>

        {generatedKey ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[#D6E8EB] bg-[#E3F6F8] px-4 py-3">
            <div>
              <span className="text-xs font-semibold text-[#4A6670]">Generated Key:</span>
              <p className="font-mono-num text-base font-bold text-[#06333F]">{generatedKey}</p>
            </div>
            <div className="flex items-center gap-2">
              <TactileButton variant="secondary" onClick={handleCopyKey}>
                {copied ? <Check className="h-4 w-4 text-[#067647]" /> : <Copy className="h-4 w-4" />}
                <span>{copied ? 'Copied' : 'Copy Key'}</span>
              </TactileButton>
              <TactileButton onClick={() => handleActivateKey(generatedKey)}>
                <span>Activate Now</span>
              </TactileButton>
            </div>
          </div>
        ) : null}

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#D6E8EB] text-xs font-semibold text-[#4A6670]">
                <th className="py-2 pr-3">ID</th>
                <th className="py-2 pr-3">Key</th>
                <th className="py-2 pr-3">Branch / Note</th>
                <th className="py-2 pr-3">Expires At</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D6E8EB]/60">
              {keys.map((k) => (
                <tr key={k.id} className="h-11 hover:bg-[#F4FAFB]">
                  <td className="font-mono-num py-2 pr-3 text-xs text-[#4A6670]">{k.id}</td>
                  <td className="font-mono-num py-2 pr-3 font-semibold text-[#09677E]">{k.license_key}</td>
                  <td className="py-2 pr-3 text-[#4A6670]">{k.label || '-'}</td>
                  <td className="font-mono-num py-2 pr-3 text-xs text-[#4A6670]">{k.expires_at}</td>
                  <td className="py-2 pr-3">
                    <StatusIndicator status={k.computed_status} />
                  </td>
                  <td className="py-2 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      {k.computed_status === 'Active' ? (
                        <button
                          type="button"
                          onClick={() => handleActivateKey(k.license_key)}
                          className="cursor-pointer rounded-[10px] bg-[#E3F6F8] px-2.5 py-1 text-xs font-semibold text-[#09677E] hover:bg-[#d1eff2]"
                        >
                          Activate
                        </button>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => handleToggleKey(k.id, k.is_active)}
                        className="cursor-pointer rounded-[10px] border border-[#D6E8EB] bg-white px-2.5 py-1 text-xs font-semibold text-[#0B3B45] hover:bg-[#F4FAFB]"
                      >
                        {k.is_active ? 'Disable' : 'Enable'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteKey(k.id)}
                        className="cursor-pointer rounded-lg p-1.5 text-[#B42318] hover:bg-[#FEECEB]"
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

      <div className="grid gap-6 lg:grid-cols-12">
        <GlassPanel solid className="lg:col-span-7">
          <div className="flex items-center gap-2 border-b border-[#D6E8EB] pb-3">
            <UserPlus className="h-5 w-5 text-[#09677E]" />
            <h2 className="font-display text-base font-bold text-[#0B3B45]">Staff Users & Pending Approvals</h2>
          </div>

          <div className="mt-4 grid gap-2.5 sm:grid-cols-12">
            <input
              value={uname}
              onChange={(e) => setUname(e.target.value)}
              placeholder="Login ID"
              className="h-10 rounded-[10px] border border-[#D6E8EB] bg-white px-3 text-xs text-[#0B3B45] sm:col-span-3"
            />
            <input
              value={fname}
              onChange={(e) => setFname(e.target.value)}
              placeholder="Full Name"
              className="h-10 rounded-[10px] border border-[#D6E8EB] bg-white px-3 text-xs text-[#0B3B45] sm:col-span-3"
            />
            <input
              value={upass}
              onChange={(e) => setUpass(e.target.value)}
              placeholder="Password (min 6)"
              type="password"
              className="h-10 rounded-[10px] border border-[#D6E8EB] bg-white px-3 text-xs text-[#0B3B45] sm:col-span-2"
            />
            <select
              value={urole}
              onChange={(e) => setUrole(e.target.value as 'Admin' | 'Operator')}
              className="h-10 rounded-[10px] border border-[#D6E8EB] bg-white px-2 text-xs text-[#0B3B45] sm:col-span-2"
            >
              <option value="Operator">Operator</option>
              <option value="Admin">Admin</option>
            </select>
            <TactileButton onClick={handleSaveUser} className="h-10 px-3 text-xs sm:col-span-2">
              Save
            </TactileButton>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#D6E8EB] text-xs font-semibold text-[#4A6670]">
                  <th className="py-2 pr-3">Username</th>
                  <th className="py-2 pr-3">Full Name</th>
                  <th className="py-2 pr-3">Role</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D6E8EB]/60">
                {users.map((u) => (
                  <tr key={u.id} className="h-11">
                    <td className="font-mono-num py-2 pr-3 font-semibold text-[#0B3B45]">{u.username}</td>
                    <td className="py-2 pr-3 text-[#4A6670]">{u.full_name}</td>
                    <td className="py-2 pr-3 text-xs text-[#4A6670]">{u.role}</td>
                    <td className="py-2 pr-3">
                      <StatusIndicator status={u.is_active ? 'Active' : 'Pending'} />
                    </td>
                    <td className="py-2 text-right">
                      {u.username !== 'admin' ? (
                        <div className="inline-flex items-center gap-1.5">
                          {!u.is_active ? (
                            <button
                              type="button"
                              onClick={() => handleApproveUser(u.id)}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-[10px] bg-[#E6F6EE] px-2.5 py-1 text-xs font-bold text-[#067647]"
                              title="Approve user"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>Approve</span>
                            </button>
                          ) : null}
                          <button
                            type="button"
                            onClick={() => handleToggleUser(u.id)}
                            className="cursor-pointer rounded-[10px] border border-[#D6E8EB] bg-white p-1.5 text-[#0B3B45] hover:bg-[#F4FAFB]"
                            title="Enable/Disable user"
                          >
                            <Power className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteUser(u.id)}
                            className="cursor-pointer rounded-lg p-1.5 text-[#B42318] hover:bg-[#FEECEB]"
                            title="Delete user"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-[#4A6670]">Protected</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlassPanel>

        <GlassPanel solid className="lg:col-span-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D6E8EB] pb-3">
            <div className="flex items-center gap-2">
              <FileCode2 className="h-5 w-5 text-[#09677E]" />
              <div>
                <h2 className="font-display text-base font-bold text-[#0B3B45]">Master Setup v8.0 Desktop Bundle</h2>
                <p className="text-xs text-[#4A6670]">Unified Windows PC Installer (WebView2 + scrypt + Inno Setup)</p>
              </div>
            </div>
            <TactileButton
              onClick={() => downloadProtectedFile('/api/desktop/download-zip', 'HomigoCare_LabSuite_v8_MasterSetup_Bundle.zip')}
              className="h-9 px-3 text-xs"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download .zip</span>
            </TactileButton>
          </div>

          <div className="mt-4 divide-y divide-[#D6E8EB]/60">
            {desktopFiles.map((f) => (
              <div key={f.name} className="flex items-center justify-between py-2.5 text-sm">
                <div>
                  <p className="font-mono-num text-xs font-semibold text-[#0B3B45]">{f.name}</p>
                  <p className="font-mono-num text-[11px] text-[#4A6670]">{(f.size / 1024).toFixed(1)} KB</p>
                </div>
                <button
                  type="button"
                  onClick={() => downloadProtectedFile(`/api/desktop/download?file=${encodeURIComponent(f.name)}`, f.name)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] border border-[#D6E8EB] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0B3B45] hover:bg-[#F4FAFB]"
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
