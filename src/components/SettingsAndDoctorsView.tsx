import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Building2,
  Stethoscope,
  Save,
  Upload,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Plus,
  Database,
  Download,
  FileSpreadsheet,
  Search,
  Monitor,
  ShieldCheck,
} from 'lucide-react';
import { apiFetch, downloadProtectedFile } from '../lib/api';
import type { Doctor, LabOrder, LabSettings } from '../types/lab';
import { AnimatedPageHeader, GlassPanel, PageTransition, StatusIndicator, TactileButton } from './MotionPrimitives';
import { MasterSetupWizardModal } from './Modals';

interface DiagnosticsData {
  db_path: string;
  db_size_kb: number;
  integrity: string;
  counts: Record<string, number>;
  backups_count: number;
}

interface DoctorProfile extends Doctor {
  orders?: LabOrder[];
  total_paid?: number;
}

export function SettingsAndDoctorsView({
  isAdmin,
  initialSection = 'settings',
  onOpenOrder,
}: {
  isAdmin: boolean;
  initialSection?: 'settings' | 'doctors';
  onOpenOrder?: (orderId: number) => void;
}) {
  const [section, setSection] = useState<'settings' | 'doctors'>(initialSection);
  const [settings, setSettings] = useState<LabSettings | null>(null);
  const [diagnostics, setDiagnostics] = useState<DiagnosticsData | null>(null);
  const [wizardOpen, setWizardOpen] = useState(false);

  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [docSearch, setDocSearch] = useState('');
  const [docStatusFilter, setDocStatusFilter] = useState<'All' | 'Active' | 'VIP' | 'On Leave'>('All');
  const [selectedDoctor, setSelectedDoctor] = useState<DoctorProfile | null>(null);

  const [editDocId, setEditDocId] = useState<number | null>(null);
  const [docName, setDocName] = useState('');
  const [docSpec, setDocSpec] = useState('');
  const [docQual, setDocQual] = useState('');
  const [docClinic, setDocClinic] = useState('');
  const [docCity, setDocCity] = useState('');
  const [docPhone, setDocPhone] = useState('');
  const [docPmdc, setDocPmdc] = useState('');
  const [docComm, setDocComm] = useState('10');
  const [docStatus, setDocStatus] = useState<string>('Active');

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  useEffect(() => {
    setSection(initialSection);
  }, [initialSection]);

  async function loadAll() {
    const [setRes, docRes, diagRes] = await Promise.all([
      apiFetch<{ settings: LabSettings }>('/api/settings'),
      apiFetch<{ doctors: Doctor[] }>('/api/doctors'),
      apiFetch<{ diagnostics: DiagnosticsData }>('/api/diagnostics'),
    ]);
    const signers = [...(setRes.settings.signers || [])];
    while (signers.length < 3) signers.push({ name: '', title: '' });
    setSettings({ ...setRes.settings, signers: signers.slice(0, 3) });
    setDoctors(docRes.doctors);
    setDiagnostics(diagRes.diagnostics);
  }

  useEffect(() => {
    loadAll().catch((e) => setFeedback({ type: 'err', msg: (e as Error).message }));
  }, []);

  const filteredDoctors = useMemo(() => {
    const q = docSearch.trim().toLowerCase();
    return doctors.filter((d) => {
      const stOk = docStatusFilter === 'All' || (d.status || 'Active') === docStatusFilter;
      const qOk =
        !q ||
        `${d.name} ${d.specialty || ''} ${d.clinic_name || ''} ${d.city || ''} ${d.phone || ''}`
          .toLowerCase()
          .includes(q);
      return stOk && qOk;
    });
  }, [doctors, docSearch, docStatusFilter]);

  async function selectDoctor(d: Doctor) {
    setEditDocId(d.id);
    setDocName(d.name);
    setDocSpec(d.specialty || '');
    setDocQual(d.qualification || '');
    setDocClinic(d.clinic_name || '');
    setDocCity(d.city || '');
    setDocPhone(d.phone || '');
    setDocPmdc(d.pmdc_no || '');
    setDocComm(String(d.commission_pct || 0));
    setDocStatus(d.status || 'Active');
    try {
      const res = await apiFetch<{ doctor: DoctorProfile }>(`/api/doctors/${d.id}`);
      setSelectedDoctor(res.doctor);
    } catch {
      setSelectedDoctor(d);
    }
  }

  function clearDocForm() {
    setEditDocId(null);
    setSelectedDoctor(null);
    setDocName('');
    setDocSpec('');
    setDocQual('');
    setDocClinic('');
    setDocCity('');
    setDocPhone('');
    setDocPmdc('');
    setDocComm('10');
    setDocStatus('Active');
  }

  async function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !settings) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await apiFetch<{ logo_path: string }>('/api/settings/logo', {
          method: 'POST',
          body: JSON.stringify({ dataUrl: String(reader.result || '') }),
        });
        setSettings({ ...settings, logo_path: res.logo_path });
        setFeedback({ type: 'ok', msg: 'Lab logo uploaded successfully.' });
      } catch (err) {
        setFeedback({ type: 'err', msg: (err as Error).message });
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleRestoreBackup(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        await apiFetch('/api/backup/restore', {
          method: 'POST',
          body: JSON.stringify({ base64Data: String(reader.result || '') }),
        });
        await loadAll();
        setFeedback({ type: 'ok', msg: `Database restored cleanly from ${file.name}.` });
      } catch (err) {
        setFeedback({ type: 'err', msg: (err as Error).message });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  }

  async function handleCreateBackup() {
    try {
      const res = await apiFetch<{ filename: string }>('/api/backup', { method: 'POST' });
      await loadAll();
      setFeedback({ type: 'ok', msg: `Database backup created: ${res.filename}` });
    } catch (err) {
      setFeedback({ type: 'err', msg: (err as Error).message });
    }
  }

  async function handleSaveSettings() {
    if (!settings) return;
    setSaving(true);
    setFeedback(null);
    try {
      await apiFetch('/api/settings', { method: 'PUT', body: JSON.stringify(settings) });
      document.body.setAttribute('data-vfx', settings.visual_effects || 'Full');
      setFeedback({ type: 'ok', msg: 'Lab branding, letterhead, visual effects & signers updated.' });
    } catch (err) {
      setFeedback({ type: 'err', msg: (err as Error).message });
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveDoctor() {
    setFeedback(null);
    if (!docName.trim()) {
      setFeedback({ type: 'err', msg: 'Doctor name cannot be empty.' });
      return;
    }
    const payload = {
      name: docName,
      specialty: docSpec,
      qualification: docQual,
      clinic_name: docClinic,
      city: docCity,
      phone: docPhone,
      pmdc_no: docPmdc,
      commission_pct: Number(docComm || 0),
      status: docStatus,
    };
    try {
      if (editDocId) {
        await apiFetch(`/api/doctors/${editDocId}`, { method: 'PUT', body: JSON.stringify(payload) });
      } else {
        await apiFetch('/api/doctors', { method: 'POST', body: JSON.stringify(payload) });
      }
      clearDocForm();
      await loadAll();
      setFeedback({ type: 'ok', msg: 'Referring doctor saved cleanly.' });
    } catch (err) {
      setFeedback({ type: 'err', msg: (err as Error).message });
    }
  }

  async function handleDeleteDoctor(id: number) {
    try {
      await apiFetch(`/api/doctors/${id}`, { method: 'DELETE' });
      clearDocForm();
      await loadAll();
    } catch (err) {
      setFeedback({ type: 'err', msg: (err as Error).message });
    }
  }

  return (
    <PageTransition pageKey={`settings-${section}`}>
      <AnimatedPageHeader
        title={section === 'settings' ? 'Lab Branding, Diagnostics & Master Setup v8.0' : 'Referring Doctors CRM'}
        subtitle={
          section === 'settings'
            ? 'Configure Homigo Care letterhead, live A4 preview, SQLite diagnostics/backups, and standalone desktop setup.'
            : 'Manage referring physicians, VIP tiers, PMDC credentials, commission earnings, and referral order history.'
        }
        action={
          <div className="flex items-center gap-1 rounded-[14px] border border-[#D6E8EB] bg-white p-1">
            <button
              type="button"
              onClick={() => setSection('settings')}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] px-3 py-1.5 text-xs font-semibold transition-colors ${
                section === 'settings' ? 'bg-[#09677E] text-white' : 'text-[#4A6670] hover:text-[#0B3B45]'
              }`}
            >
              <Building2 className="h-3.5 w-3.5" />
              <span>Lab Branding</span>
            </button>
            <button
              type="button"
              onClick={() => setSection('doctors')}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] px-3 py-1.5 text-xs font-semibold transition-colors ${
                section === 'doctors' ? 'bg-[#09677E] text-white' : 'text-[#4A6670] hover:text-[#0B3B45]'
              }`}
            >
              <Stethoscope className="h-3.5 w-3.5" />
              <span>Doctors ({doctors.length})</span>
            </button>
          </div>
        }
      />

      {feedback ? (
        <motion.div
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          className={`flex items-center gap-2 rounded-[14px] border px-4 py-2.5 text-sm font-medium ${
            feedback.type === 'ok'
              ? 'border-[#067647]/25 bg-[#E6F6EE] text-[#067647]'
              : 'border-[#B42318]/25 bg-[#FEECEB] text-[#B42318]'
          }`}
        >
          {feedback.type === 'ok' ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
          <span>{feedback.msg}</span>
        </motion.div>
      ) : null}

      {section === 'settings' && settings ? (
        <div className="grid gap-6 lg:grid-cols-12">
          <GlassPanel solid className="lg:col-span-7">
            <h2 className="font-display text-base font-bold text-[#0B3B45]">Laboratory Identity & A4 Signers</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0B3B45]">Laboratory Name</label>
                <input
                  disabled={!isAdmin}
                  value={settings.lab_name}
                  onChange={(e) => setSettings({ ...settings, lab_name: e.target.value })}
                  className="h-10 w-full rounded-[10px] border border-[#D6E8EB] bg-white px-3 text-sm text-[#0B3B45] disabled:bg-[#F4FAFB]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0B3B45]">Tagline</label>
                <input
                  disabled={!isAdmin}
                  value={settings.tagline}
                  onChange={(e) => setSettings({ ...settings, tagline: e.target.value })}
                  className="h-10 w-full rounded-[10px] border border-[#D6E8EB] bg-white px-3 text-sm text-[#0B3B45] disabled:bg-[#F4FAFB]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0B3B45]">Address</label>
                <input
                  disabled={!isAdmin}
                  value={settings.address}
                  onChange={(e) => setSettings({ ...settings, address: e.target.value })}
                  className="h-10 w-full rounded-[10px] border border-[#D6E8EB] bg-white px-3 text-sm text-[#0B3B45] disabled:bg-[#F4FAFB]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0B3B45]">Phone / WhatsApp</label>
                <input
                  disabled={!isAdmin}
                  value={settings.phone}
                  onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                  className="font-mono-num h-10 w-full rounded-[10px] border border-[#D6E8EB] bg-white px-3 text-sm text-[#0B3B45] disabled:bg-[#F4FAFB]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0B3B45]">Monthly Revenue Target (Rs.)</label>
                <input
                  disabled={!isAdmin}
                  type="number"
                  value={settings.monthly_target}
                  onChange={(e) => setSettings({ ...settings, monthly_target: Number(e.target.value || 50000) })}
                  className="font-mono-num h-10 w-full rounded-[10px] border border-[#D6E8EB] bg-white px-3 text-sm text-[#0B3B45] disabled:bg-[#F4FAFB]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0B3B45]">Top Margin (mm)</label>
                  <input
                    disabled={!isAdmin}
                    type="number"
                    value={settings.top_margin_mm}
                    onChange={(e) => setSettings({ ...settings, top_margin_mm: Number(e.target.value || 12) })}
                    className="font-mono-num h-10 w-full rounded-[10px] border border-[#D6E8EB] bg-white px-3 text-sm text-[#0B3B45] disabled:bg-[#F4FAFB]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0B3B45]">Visual Effects</label>
                  <select
                    disabled={!isAdmin}
                    value={settings.visual_effects || 'Full'}
                    onChange={(e) =>
                      setSettings({ ...settings, visual_effects: e.target.value as 'Full' | 'Light' | 'Off' })
                    }
                    className="h-10 w-full rounded-[10px] border border-[#D6E8EB] bg-white px-3 text-sm text-[#0B3B45] disabled:bg-[#F4FAFB]"
                  >
                    <option value="Full">Full (Aurora + Cursor Glow)</option>
                    <option value="Light">Light (Calm Static Glass)</option>
                    <option value="Off">Off (Solid Matte)</option>
                  </select>
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-[#0B3B45]">Report Footer / Promo Note</label>
                <input
                  disabled={!isAdmin}
                  value={settings.footer_note}
                  onChange={(e) => setSettings({ ...settings, footer_note: e.target.value })}
                  className="h-10 w-full rounded-[10px] border border-[#D6E8EB] bg-white px-3 text-sm text-[#0B3B45] disabled:bg-[#F4FAFB]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
                <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-[#0B3B45]">
                  <input
                    disabled={!isAdmin}
                    type="checkbox"
                    checked={settings.show_header === 1}
                    onChange={(e) => setSettings({ ...settings, show_header: e.target.checked ? 1 : 0 })}
                    className="h-4 w-4 rounded border-[#D6E8EB]"
                  />
                  <span>Print Digital Letterhead Header (Uncheck for pre-printed pads)</span>
                </label>

                {isAdmin ? (
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-[10px] border border-[#D6E8EB] bg-[#F4FAFB] px-3 py-2 text-xs font-semibold text-[#0B3B45] hover:bg-[#E3F6F8]">
                    <Upload className="h-3.5 w-3.5" />
                    <span>Upload Lab Logo</span>
                    <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleLogoUpload} className="hidden" />
                  </label>
                ) : null}
              </div>
            </div>

            <div className="mt-6 border-t border-[#D6E8EB] pt-5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#4A6670]">Authorized Report Signers (3 Columns)</h3>
              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                {settings.signers.map((sig, idx) => (
                  <div key={idx} className="space-y-2 rounded-[14px] border border-[#D6E8EB] bg-[#F4FAFB] p-3">
                    <p className="text-xs font-semibold text-[#4A6670]">Signer {idx + 1}</p>
                    <input
                      disabled={!isAdmin}
                      value={sig.name}
                      placeholder="Name"
                      onChange={(e) => {
                        const next = [...settings.signers];
                        next[idx] = { ...next[idx], name: e.target.value };
                        setSettings({ ...settings, signers: next });
                      }}
                      className="h-9 w-full rounded-[10px] border border-[#D6E8EB] bg-white px-2.5 text-sm text-[#0B3B45]"
                    />
                    <input
                      disabled={!isAdmin}
                      value={sig.title.replace(/\n/g, ' | ')}
                      placeholder="Degree | Title"
                      onChange={(e) => {
                        const next = [...settings.signers];
                        next[idx] = { ...next[idx], title: e.target.value.replace(/ \| /g, '\n') };
                        setSettings({ ...settings, signers: next });
                      }}
                      className="h-9 w-full rounded-[10px] border border-[#D6E8EB] bg-white px-2.5 text-xs text-[#0B3B45]"
                    />
                  </div>
                ))}
              </div>
            </div>

            {isAdmin ? (
              <div className="mt-6 flex justify-end">
                <TactileButton variant="accent" disabled={saving} onClick={handleSaveSettings}>
                  <Save className="h-4 w-4" />
                  <span>{saving ? 'Saving...' : 'Save Lab Settings'}</span>
                </TactileButton>
              </div>
            ) : null}
          </GlassPanel>

          <div className="space-y-6 lg:col-span-5">
            {/* Live A4 Letterhead Preview (SCR-10) */}
            <GlassPanel solid>
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-bold text-[#0B3B45]">Live A4 Letterhead Preview</h3>
                <span className="rounded-full bg-[#E3F6F8] px-2.5 py-0.5 text-[11px] font-bold text-[#09677E]">
                  {settings.show_header === 1 ? 'Digital Banner' : `${settings.top_margin_mm}mm Pad`}
                </span>
              </div>
              <div className="mt-3 rounded-xl border border-[#CBD5E1] bg-white p-4 text-center">
                {settings.show_header === 1 ? (
                  <>
                    <div className="flex items-center justify-center gap-3">
                      <img
                        src={settings.logo_path || '/brand/logo_mark.png'}
                        alt="Lab Logo"
                        className="h-10 w-10 object-contain"
                      />
                      <div className="text-left">
                        <p className="font-display text-sm font-bold text-[#09677E]">{settings.lab_name}</p>
                        <p className="text-[11px] text-[#4A6670]">{settings.tagline}</p>
                      </div>
                    </div>
                    <div className="mt-2 border-t-2 border-[#09677E] pt-1.5 text-[11px] text-[#4A6670]">
                      {settings.address} · {settings.phone}
                    </div>
                  </>
                ) : (
                  <div className="rounded-lg border border-dashed border-[#CBD5E1] py-4 text-xs text-[#4A6670]">
                    Reserved Top Margin: {settings.top_margin_mm}mm for Pre-Printed Lab Stationary
                  </div>
                )}
              </div>
            </GlassPanel>

            {/* Database Health & 8-Table Diagnostics */}
            <GlassPanel solid>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Database className="h-4 w-4 text-[#09677E]" />
                  <h3 className="font-display text-base font-bold text-[#0B3B45]">Database Health & Backups</h3>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F6EE] px-2.5 py-0.5 text-[11px] font-bold text-[#067647]">
                  <ShieldCheck className="h-3 w-3" />
                  {diagnostics?.integrity || 'ok'}
                </span>
              </div>

              {diagnostics ? (
                <>
                  <p className="font-mono-num mt-2 truncate text-[11px] text-[#4A6670]" title={diagnostics.db_path}>
                    Size: {diagnostics.db_size_kb} KB · Backups: {diagnostics.backups_count}
                  </p>
                  <div className="mt-3 grid grid-cols-4 gap-2">
                    {[
                      ['Orders', diagnostics.counts.lab_orders],
                      ['Results', diagnostics.counts.order_results],
                      ['Tests', diagnostics.counts.test_catalog],
                      ['Doctors', diagnostics.counts.doctors],
                      ['Users', diagnostics.counts.users],
                      ['Keys', diagnostics.counts.license_keys],
                      ['Params', diagnostics.counts.test_parameters],
                      ['Logs', diagnostics.counts.activity_logs],
                    ].map(([lbl, val]) => (
                      <div key={String(lbl)} className="rounded-lg border border-[#D6E8EB] bg-[#F4FAFB] p-2 text-center">
                        <p className="text-[10px] font-semibold text-[#4A6670]">{lbl}</p>
                        <p className="font-mono-num text-xs font-bold text-[#0B3B45]">{val ?? 0}</p>
                      </div>
                    ))}
                  </div>
                </>
              ) : null}

              <div className="mt-4 flex flex-wrap gap-2">
                <TactileButton variant="secondary" onClick={handleCreateBackup} className="h-9 px-3 text-xs">
                  <Database className="h-3.5 w-3.5" />
                  <span>Create Backup</span>
                </TactileButton>
                <TactileButton
                  variant="secondary"
                  onClick={() => downloadProtectedFile('/api/backup/download', 'pathology_lab.db')}
                  className="h-9 px-3 text-xs"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download .db</span>
                </TactileButton>
                {isAdmin ? (
                  <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-[14px] border border-[#B42318]/35 bg-white px-3 text-xs font-semibold text-[#B42318] hover:bg-[#FEECEB]">
                    <Upload className="h-3.5 w-3.5" />
                    <span>Restore .db</span>
                    <input type="file" accept=".db,.sqlite,.sqlite3" onChange={handleRestoreBackup} className="hidden" />
                  </label>
                ) : null}
              </div>
            </GlassPanel>

            {/* Unified v8.0 Master Setup Standalone PC Installer */}
            <GlassPanel solid>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-base font-bold text-[#0B3B45]">Master Setup v8.0 Desktop Suite</h3>
                  <p className="mt-0.5 text-xs text-[#4A6670]">
                    Unified Windows PC standalone installer (Lab Suite + Secret Key Manager, Edge WebView2 & SQLite).
                  </p>
                </div>
                <Monitor className="h-5 w-5 shrink-0 text-[#09677E]" />
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <TactileButton variant="primary" onClick={() => setWizardOpen(true)} className="h-9 px-3 text-xs">
                  <Monitor className="h-3.5 w-3.5" />
                  <span>Open Installer Wizard</span>
                </TactileButton>
                <TactileButton
                  variant="accent"
                  onClick={() =>
                    downloadProtectedFile('/api/desktop/download-zip', 'HomigoCare_LabSuite_v8_MasterSetup_Bundle.zip')
                  }
                  className="h-9 px-3 text-xs"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download v8.0 Bundle (.zip)</span>
                </TactileButton>
              </div>
            </GlassPanel>
          </div>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left Master List */}
          <GlassPanel solid className="lg:col-span-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold text-[#0B3B45]">Referring Doctors</h2>
              <div className="flex items-center gap-2">
                <TactileButton
                  variant="secondary"
                  onClick={() => downloadProtectedFile('/api/doctors/export-csv', 'Homigo_Care_Doctors.csv')}
                  className="h-8 px-2.5 text-xs"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                  <span>CSV</span>
                </TactileButton>
                <TactileButton variant="accent" onClick={clearDocForm} className="h-8 px-2.5 text-xs">
                  <Plus className="h-3.5 w-3.5" />
                  <span>New Doctor</span>
                </TactileButton>
              </div>
            </div>

            <div className="relative mt-3">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#4A6670]" />
              <input
                value={docSearch}
                onChange={(e) => setDocSearch(e.target.value)}
                placeholder="Search doctor name, clinic, city..."
                className="h-9 w-full rounded-[10px] border border-[#D6E8EB] bg-white pr-3 pl-9 text-xs text-[#0B3B45] focus:border-[#09677E] focus:outline-none"
              />
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5 rounded-[12px] bg-[#F4FAFB] p-1">
              {(['All', 'Active', 'VIP', 'On Leave'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setDocStatusFilter(st)}
                  className={`cursor-pointer rounded-[10px] px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    docStatusFilter === st ? 'bg-[#09677E] text-white' : 'text-[#4A6670] hover:text-[#0B3B45]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            <div className="mt-3 max-h-[520px] space-y-2 overflow-y-auto pr-1">
              {filteredDoctors.map((d) => {
                const active = editDocId === d.id;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => selectDoctor(d)}
                    className={`w-full cursor-pointer rounded-[12px] border p-3 text-left transition-colors ${
                      active ? 'border-[#09677E] bg-[#E3F6F8]' : 'border-[#D6E8EB] bg-white hover:bg-[#F4FAFB]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-semibold text-[#0B3B45]">{d.name}</span>
                      <StatusIndicator status={d.status || 'Active'} />
                    </div>
                    <p className="mt-0.5 text-[11px] text-[#4A6670]">
                      {d.specialty || 'General'} · {d.clinic_name || '-'} · {d.referral_count ?? 0} referrals
                    </p>
                  </button>
                );
              })}
            </div>
          </GlassPanel>

          {/* Right Detail Editor & Earned Commission History */}
          <GlassPanel solid className="space-y-4 lg:col-span-7">
            <div className="flex items-center justify-between border-b border-[#D6E8EB] pb-3">
              <h2 className="font-display text-base font-bold text-[#0B3B45]">
                {editDocId ? `Doctor Profile: ${docName}` : 'Add Referring Doctor'}
              </h2>
              {editDocId && docName.toLowerCase() !== 'self' ? (
                <TactileButton variant="danger" onClick={() => handleDeleteDoctor(editDocId)} className="h-8 px-2.5 text-xs">
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Delete</span>
                </TactileButton>
              ) : null}
            </div>

            {selectedDoctor ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-[#06333F] to-[#09677E] p-4 text-white">
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-[#E3F6F8]">Earned Commission</p>
                  <p className="font-mono-num text-2xl font-bold">
                    Rs. {Number(selectedDoctor.commission_earned || 0).toLocaleString()}
                  </p>
                </div>
                <div className="font-mono-num text-right text-xs">
                  <p className="font-bold">{selectedDoctor.referral_count ?? 0} Referrals</p>
                  <p className="text-[#E3F6F8]">Billed: Rs. {Number(selectedDoctor.total_billed || 0).toLocaleString()}</p>
                </div>
              </div>
            ) : null}

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0B3B45]">Doctor Name *</label>
                <input
                  value={docName}
                  onChange={(e) => setDocName(e.target.value)}
                  placeholder="Dr. Full Name"
                  className="h-10 w-full rounded-[10px] border border-[#D6E8EB] bg-white px-3 text-sm text-[#0B3B45]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0B3B45]">Specialty</label>
                <input
                  value={docSpec}
                  onChange={(e) => setDocSpec(e.target.value)}
                  placeholder="Specialty"
                  className="h-10 w-full rounded-[10px] border border-[#D6E8EB] bg-white px-3 text-sm text-[#0B3B45]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0B3B45]">Qualification</label>
                <input
                  value={docQual}
                  onChange={(e) => setDocQual(e.target.value)}
                  placeholder="MBBS, FCPS"
                  className="h-10 w-full rounded-[10px] border border-[#D6E8EB] bg-white px-3 text-sm text-[#0B3B45]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0B3B45]">Clinic / Hospital</label>
                <input
                  value={docClinic}
                  onChange={(e) => setDocClinic(e.target.value)}
                  placeholder="Clinic Name"
                  className="h-10 w-full rounded-[10px] border border-[#D6E8EB] bg-white px-3 text-sm text-[#0B3B45]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0B3B45]">City</label>
                <input
                  value={docCity}
                  onChange={(e) => setDocCity(e.target.value)}
                  placeholder="City"
                  className="h-10 w-full rounded-[10px] border border-[#D6E8EB] bg-white px-3 text-sm text-[#0B3B45]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0B3B45]">Phone</label>
                <input
                  value={docPhone}
                  onChange={(e) => setDocPhone(e.target.value)}
                  placeholder="03XX-XXXXXXX"
                  className="font-mono-num h-10 w-full rounded-[10px] border border-[#D6E8EB] bg-white px-3 text-sm text-[#0B3B45]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0B3B45]">PMDC / Reg No</label>
                <input
                  value={docPmdc}
                  onChange={(e) => setDocPmdc(e.target.value)}
                  placeholder="PMDC No"
                  className="font-mono-num h-10 w-full rounded-[10px] border border-[#D6E8EB] bg-white px-3 text-sm text-[#0B3B45]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0B3B45]">Comm. %</label>
                  <input
                    value={docComm}
                    type="number"
                    onChange={(e) => setDocComm(e.target.value)}
                    className="font-mono-num h-10 w-full rounded-[10px] border border-[#D6E8EB] bg-white px-3 text-sm text-[#0B3B45]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0B3B45]">Status</label>
                  <select
                    value={docStatus}
                    onChange={(e) => setDocStatus(e.target.value)}
                    className="h-10 w-full rounded-[10px] border border-[#D6E8EB] bg-white px-2.5 text-sm text-[#0B3B45]"
                  >
                    <option value="Active">Active</option>
                    <option value="VIP">VIP</option>
                    <option value="On Leave">On Leave</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-[#D6E8EB] pt-3">
              {editDocId ? (
                <TactileButton variant="secondary" onClick={clearDocForm}>
                  Clear
                </TactileButton>
              ) : null}
              <TactileButton variant="accent" onClick={handleSaveDoctor}>
                <Save className="h-4 w-4" />
                <span>{editDocId ? 'Update Doctor Profile' : 'Save New Doctor'}</span>
              </TactileButton>
            </div>

            {selectedDoctor?.orders && selectedDoctor.orders.length > 0 ? (
              <div className="border-t border-[#D6E8EB] pt-3">
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#4A6670]">
                  Referral Order History ({selectedDoctor.orders.length})
                </p>
                <div className="max-h-52 overflow-y-auto rounded-xl border border-[#D6E8EB]">
                  <table className="w-full text-left text-xs">
                    <thead className="sticky top-0 bg-[#F4FAFB] text-[#4A6670]">
                      <tr>
                        <th className="px-3 py-2">Lab ID</th>
                        <th className="px-3 py-2">Patient</th>
                        <th className="px-3 py-2">Date</th>
                        <th className="px-3 py-2 text-right">Net Fee</th>
                        <th className="px-3 py-2">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#D6E8EB]/60">
                      {selectedDoctor.orders.map((ord) => {
                        const net = Math.max(0, Number(ord.total_fee || 0) - Number(ord.discount || 0));
                        return (
                          <tr
                            key={ord.id}
                            onClick={() => onOpenOrder && onOpenOrder(ord.id)}
                            className="cursor-pointer hover:bg-[#F4FAFB]"
                          >
                            <td className="font-mono-num px-3 py-2 font-semibold text-[#09677E]">{ord.lab_no}</td>
                            <td className="px-3 py-2 font-medium text-[#0B3B45]">{ord.patient_name}</td>
                            <td className="font-mono-num px-3 py-2 text-[#4A6670]">{ord.reporting_date}</td>
                            <td className="font-mono-num px-3 py-2 text-right font-semibold">Rs. {net.toLocaleString()}</td>
                            <td className="px-3 py-2">
                              <StatusIndicator status={ord.status} />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : null}
          </GlassPanel>
        </div>
      )}

      <MasterSetupWizardModal open={wizardOpen} onClose={() => setWizardOpen(false)} />
    </PageTransition>
  );
}
