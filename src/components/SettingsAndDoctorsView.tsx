import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Building2, Stethoscope, Save, Upload, Trash2, CheckCircle2, AlertCircle, Plus } from 'lucide-react';
import { apiFetch } from '../lib/api';
import type { Doctor, LabSettings } from '../types/lab';
import { AnimatedPageHeader, GlassPanel, PageTransition, TactileButton } from './MotionPrimitives';

export function SettingsAndDoctorsView({
  isAdmin,
  initialSection = 'settings',
}: {
  isAdmin: boolean;
  initialSection?: 'settings' | 'doctors';
}) {
  const [section, setSection] = useState<'settings' | 'doctors'>(initialSection);
  const [settings, setSettings] = useState<LabSettings | null>(null);
  const [doctors, setDoctors] = useState<Doctor[]>([]);

  const [editDocId, setEditDocId] = useState<number | null>(null);
  const [docName, setDocName] = useState('');
  const [docSpec, setDocSpec] = useState('');
  const [docPhone, setDocPhone] = useState('');

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  useEffect(() => {
    setSection(initialSection);
  }, [initialSection]);

  async function loadAll() {
    const [setRes, docRes] = await Promise.all([
      apiFetch<{ settings: LabSettings }>('/api/settings'),
      apiFetch<{ doctors: Doctor[] }>('/api/doctors'),
    ]);
    const signers = [...(setRes.settings.signers || [])];
    while (signers.length < 3) signers.push({ name: '', title: '' });
    setSettings({ ...setRes.settings, signers: signers.slice(0, 3) });
    setDoctors(docRes.doctors);
  }

  useEffect(() => {
    loadAll().catch((e) => setFeedback({ type: 'err', msg: (e as Error).message }));
  }, []);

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

  async function handleSaveSettings() {
    if (!settings) return;
    setSaving(true);
    setFeedback(null);
    try {
      await apiFetch('/api/settings', { method: 'PUT', body: JSON.stringify(settings) });
      setFeedback({ type: 'ok', msg: 'Lab branding, letterhead & signers updated.' });
    } catch (err) {
      setFeedback({ type: 'err', msg: (err as Error).message });
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveDoctor() {
    setFeedback(null);
    if (!docName.trim()) {
      setFeedback({ type: 'err', msg: 'Doctor ka naam khali nahi ho sakta.' });
      return;
    }
    try {
      if (editDocId) {
        await apiFetch(`/api/doctors/${editDocId}`, {
          method: 'PUT',
          body: JSON.stringify({ name: docName, specialty: docSpec, phone: docPhone }),
        });
      } else {
        await apiFetch('/api/doctors', {
          method: 'POST',
          body: JSON.stringify({ name: docName, specialty: docSpec, phone: docPhone }),
        });
      }
      setEditDocId(null);
      setDocName('');
      setDocSpec('');
      setDocPhone('');
      await loadAll();
      setFeedback({ type: 'ok', msg: 'Doctor record saved.' });
    } catch (err) {
      setFeedback({ type: 'err', msg: (err as Error).message });
    }
  }

  async function handleDeleteDoctor(id: number) {
    try {
      await apiFetch(`/api/doctors/${id}`, { method: 'DELETE' });
      await loadAll();
    } catch (err) {
      setFeedback({ type: 'err', msg: (err as Error).message });
    }
  }

  return (
    <PageTransition pageKey={`settings-${section}`}>
      <AnimatedPageHeader
        title={section === 'settings' ? 'Lab Branding, Letterhead & Signers' : 'Referring Doctors Directory'}
        subtitle={
          section === 'settings'
            ? 'Customize your diagnostic report header, pre-printed pad margins, monthly revenue target, and authorized signers.'
            : 'Manage referring physicians and clinics available in Patient Booking.'
        }
        action={
          <div className="flex items-center gap-1 rounded-xl bg-white/80 p-1 border border-slate-200/80">
            <button
              type="button"
              onClick={() => setSection('settings')}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                section === 'settings' ? 'bg-[#0B2545] text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Building2 className="h-3.5 w-3.5" />
              <span>Lab Branding</span>
            </button>
            <button
              type="button"
              onClick={() => setSection('doctors')}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                section === 'doctors' ? 'bg-[#0B2545] text-white' : 'text-slate-600 hover:text-slate-900'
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
          className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm ${
            feedback.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          {feedback.type === 'ok' ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
          <span>{feedback.msg}</span>
        </motion.div>
      ) : null}

      {section === 'settings' && settings ? (
        <GlassPanel>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Laboratory Name</label>
              <input
                disabled={!isAdmin}
                value={settings.lab_name}
                onChange={(e) => setSettings({ ...settings, lab_name: e.target.value })}
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm disabled:bg-slate-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Tagline</label>
              <input
                disabled={!isAdmin}
                value={settings.tagline}
                onChange={(e) => setSettings({ ...settings, tagline: e.target.value })}
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm disabled:bg-slate-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Address</label>
              <input
                disabled={!isAdmin}
                value={settings.address}
                onChange={(e) => setSettings({ ...settings, address: e.target.value })}
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm disabled:bg-slate-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Phone / WhatsApp</label>
              <input
                disabled={!isAdmin}
                value={settings.phone}
                onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                className="font-mono-num h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm disabled:bg-slate-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Monthly Revenue Target (Rs.)</label>
              <input
                disabled={!isAdmin}
                type="number"
                value={settings.monthly_target}
                onChange={(e) => setSettings({ ...settings, monthly_target: Number(e.target.value || 50000) })}
                className="font-mono-num h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm disabled:bg-slate-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Top Margin (mm) for Pre-printed Pad</label>
              <input
                disabled={!isAdmin}
                type="number"
                value={settings.top_margin_mm}
                onChange={(e) => setSettings({ ...settings, top_margin_mm: Number(e.target.value || 12) })}
                className="font-mono-num h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm disabled:bg-slate-100"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">Report Footer / Promo Note</label>
              <input
                disabled={!isAdmin}
                value={settings.footer_note}
                onChange={(e) => setSettings({ ...settings, footer_note: e.target.value })}
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm disabled:bg-slate-100"
              />
            </div>

            <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
              <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
                <input
                  disabled={!isAdmin}
                  type="checkbox"
                  checked={settings.show_header === 1}
                  onChange={(e) => setSettings({ ...settings, show_header: e.target.checked ? 1 : 0 })}
                  className="h-4 w-4 rounded border-slate-300"
                />
                <span>Print Digital Letterhead Header (Uncheck when printing on pre-printed lab pad)</span>
              </label>

              {isAdmin ? (
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50">
                  <Upload className="h-3.5 w-3.5" />
                  <span>Upload Lab Logo</span>
                  <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleLogoUpload} className="hidden" />
                </label>
              ) : null}
            </div>
          </div>

          <div className="mt-6 border-t border-slate-200/75 pt-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Authorized Report Signers (3 Columns)</h3>
            <div className="mt-3 grid gap-4 sm:grid-cols-3">
              {settings.signers.map((sig, idx) => (
                <div key={idx} className="rounded-xl border border-slate-200/75 bg-white/70 p-3 space-y-2">
                  <p className="text-xs font-semibold text-slate-500">Signer {idx + 1}</p>
                  <input
                    disabled={!isAdmin}
                    value={sig.name}
                    placeholder="Name"
                    onChange={(e) => {
                      const next = [...settings.signers];
                      next[idx] = { ...next[idx], name: e.target.value };
                      setSettings({ ...settings, signers: next });
                    }}
                    className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm"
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
                    className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
                  />
                </div>
              ))}
            </div>
          </div>

          {isAdmin ? (
            <div className="mt-6 flex justify-end">
              <TactileButton disabled={saving} onClick={handleSaveSettings}>
                <Save className="h-4 w-4" />
                <span>{saving ? 'Saving...' : 'Save Lab Settings'}</span>
              </TactileButton>
            </div>
          ) : null}
        </GlassPanel>
      ) : (
        <GlassPanel>
          <div className="grid gap-3 border-b border-slate-200/75 pb-4 sm:grid-cols-12">
            <input
              value={docName}
              onChange={(e) => setDocName(e.target.value)}
              placeholder="Doctor / Ref Name *"
              className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm sm:col-span-4"
            />
            <input
              value={docSpec}
              onChange={(e) => setDocSpec(e.target.value)}
              placeholder="Specialty / Clinic"
              className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm sm:col-span-3"
            />
            <input
              value={docPhone}
              onChange={(e) => setDocPhone(e.target.value)}
              placeholder="Phone"
              className="font-mono-num h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm sm:col-span-3"
            />
            <div className="flex gap-2 sm:col-span-2">
              <TactileButton onClick={handleSaveDoctor} className="w-full">
                <Plus className="h-4 w-4" />
                <span>{editDocId ? 'Update' : 'Save'}</span>
              </TactileButton>
            </div>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                  <th className="py-2.5 pr-4">Doctor / Referred By</th>
                  <th className="py-2.5 pr-4">Specialty / Clinic</th>
                  <th className="py-2.5 pr-4">Phone</th>
                  <th className="py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/60">
                {doctors.map((d) => (
                  <tr key={d.id} className="hover:bg-white/60">
                    <td className="py-2.5 pr-4 font-medium text-slate-900">{d.name}</td>
                    <td className="py-2.5 pr-4 text-slate-600">{d.specialty || '-'}</td>
                    <td className="font-mono-num py-2.5 pr-4 text-xs text-slate-600">{d.phone || '-'}</td>
                    <td className="py-2.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditDocId(d.id);
                            setDocName(d.name);
                            setDocSpec(d.specialty);
                            setDocPhone(d.phone);
                          }}
                          className="cursor-pointer text-xs font-semibold text-sky-700 hover:underline"
                        >
                          Edit
                        </button>
                        {d.name.toLowerCase() !== 'self' ? (
                          <button
                            type="button"
                            onClick={() => handleDeleteDoctor(d.id)}
                            className="cursor-pointer rounded p-1 text-red-600 hover:bg-red-50"
                            aria-label="Delete doctor"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlassPanel>
      )}
    </PageTransition>
  );
}
