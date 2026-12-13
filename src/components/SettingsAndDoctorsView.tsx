import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Building2, Stethoscope, Save, Upload, Trash2, CheckCircle2, AlertCircle, Plus } from 'lucide-react';
import { apiFetch } from '../lib/api';
import type { Doctor, LabSettings } from '../types/lab';
import { AnimatedPageHeader, GlassPanel, PageTransition, StatusIndicator, TactileButton } from './MotionPrimitives';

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
  const [docQual, setDocQual] = useState('');
  const [docClinic, setDocClinic] = useState('');
  const [docCity, setDocCity] = useState('');
  const [docPhone, setDocPhone] = useState('');
  const [docPmdc, setDocPmdc] = useState('');
  const [docComm, setDocComm] = useState('10');
  const [docStatus, setDocStatus] = useState<'Active' | 'Paused'>('Active');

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
      document.body.setAttribute('data-vfx', settings.visual_effects || 'Full');
      setFeedback({ type: 'ok', msg: 'Lab branding, letterhead, visual effects & signers updated.' });
    } catch (err) {
      setFeedback({ type: 'err', msg: (err as Error).message });
    } finally {
      setSaving(false);
    }
  }

  function clearDocForm() {
    setEditDocId(null);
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
      await loadAll();
    } catch (err) {
      setFeedback({ type: 'err', msg: (err as Error).message });
    }
  }

  return (
    <PageTransition pageKey={`settings-${section}`}>
      <AnimatedPageHeader
        title={section === 'settings' ? 'Lab Branding, Visual Effects & Signers' : 'Referring Doctors CRM'}
        subtitle={
          section === 'settings'
            ? 'Configure Homigo Care diagnostic report header, pre-printed pad margins, visual effects level, and signers.'
            : 'Manage referring physicians, PMDC numbers, commission rates, and referral billing totals.'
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
        <GlassPanel solid>
          <div className="grid gap-5 sm:grid-cols-2">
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
                <span>Print Digital Letterhead Header (Uncheck for pre-printed lab pads)</span>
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
            <div className="mt-3 grid gap-4 sm:grid-cols-3">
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
      ) : (
        <GlassPanel solid>
          <div className="grid gap-3 border-b border-[#D6E8EB] pb-4 sm:grid-cols-12">
            <input
              value={docName}
              onChange={(e) => setDocName(e.target.value)}
              placeholder="Doctor Name *"
              className="h-10 rounded-[10px] border border-[#D6E8EB] bg-white px-3 text-sm text-[#0B3B45] sm:col-span-3"
            />
            <input
              value={docQual}
              onChange={(e) => setDocQual(e.target.value)}
              placeholder="Qualification (MBBS, FCPS)"
              className="h-10 rounded-[10px] border border-[#D6E8EB] bg-white px-3 text-sm text-[#0B3B45] sm:col-span-2"
            />
            <input
              value={docSpec}
              onChange={(e) => setDocSpec(e.target.value)}
              placeholder="Specialty"
              className="h-10 rounded-[10px] border border-[#D6E8EB] bg-white px-3 text-sm text-[#0B3B45] sm:col-span-2"
            />
            <input
              value={docClinic}
              onChange={(e) => setDocClinic(e.target.value)}
              placeholder="Clinic / Hospital"
              className="h-10 rounded-[10px] border border-[#D6E8EB] bg-white px-3 text-sm text-[#0B3B45] sm:col-span-2"
            />
            <input
              value={docPhone}
              onChange={(e) => setDocPhone(e.target.value)}
              placeholder="Phone"
              className="font-mono-num h-10 rounded-[10px] border border-[#D6E8EB] bg-white px-3 text-sm text-[#0B3B45] sm:col-span-2"
            />
            <input
              value={docComm}
              type="number"
              onChange={(e) => setDocComm(e.target.value)}
              placeholder="Comm %"
              className="font-mono-num h-10 rounded-[10px] border border-[#D6E8EB] bg-white px-3 text-sm text-[#0B3B45] sm:col-span-1"
            />
            <input
              value={docCity}
              onChange={(e) => setDocCity(e.target.value)}
              placeholder="City"
              className="h-10 rounded-[10px] border border-[#D6E8EB] bg-white px-3 text-sm text-[#0B3B45] sm:col-span-3"
            />
            <input
              value={docPmdc}
              onChange={(e) => setDocPmdc(e.target.value)}
              placeholder="PMDC / Reg No"
              className="font-mono-num h-10 rounded-[10px] border border-[#D6E8EB] bg-white px-3 text-sm text-[#0B3B45] sm:col-span-3"
            />
            <select
              value={docStatus}
              onChange={(e) => setDocStatus(e.target.value as 'Active' | 'Paused')}
              className="h-10 rounded-[10px] border border-[#D6E8EB] bg-white px-3 text-sm text-[#0B3B45] sm:col-span-2"
            >
              <option value="Active">Active</option>
              <option value="Paused">Paused</option>
            </select>
            <div className="flex gap-2 sm:col-span-4">
              <TactileButton variant="accent" onClick={handleSaveDoctor} className="flex-1">
                <Plus className="h-4 w-4" />
                <span>{editDocId ? 'Update Doctor' : 'Save Doctor'}</span>
              </TactileButton>
              {editDocId ? (
                <TactileButton variant="secondary" onClick={clearDocForm}>
                  Cancel
                </TactileButton>
              ) : null}
            </div>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#D6E8EB] text-xs font-semibold text-[#4A6670]">
                  <th className="py-2.5 pr-3">Doctor</th>
                  <th className="py-2.5 pr-3">Clinic / Specialty</th>
                  <th className="py-2.5 pr-3">Phone</th>
                  <th className="py-2.5 pr-3 text-center">Referrals</th>
                  <th className="py-2.5 pr-3 text-right">Billed</th>
                  <th className="py-2.5 pr-3 text-right">Comm.</th>
                  <th className="py-2.5 pr-3">Status</th>
                  <th className="py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D6E8EB]/60">
                {doctors.map((d) => (
                  <tr key={d.id} className="h-11 hover:bg-[#F4FAFB]">
                    <td className="py-2.5 pr-3">
                      <p className="font-semibold text-[#0B3B45]">{d.name}</p>
                      {d.qualification ? <p className="text-xs text-[#4A6670]">{d.qualification}</p> : null}
                    </td>
                    <td className="py-2.5 pr-3 text-xs text-[#4A6670]">
                      {[d.clinic_name, d.specialty].filter(Boolean).join(' · ') || '-'}
                    </td>
                    <td className="font-mono-num py-2.5 pr-3 text-xs text-[#4A6670]">{d.phone || '-'}</td>
                    <td className="font-mono-num py-2.5 pr-3 text-center font-semibold text-[#0B3B45]">
                      {d.referral_count ?? 0}
                    </td>
                    <td className="font-mono-num py-2.5 pr-3 text-right text-[#0B3B45]">
                      Rs. {Number(d.total_billed || 0).toLocaleString()}
                    </td>
                    <td className="font-mono-num py-2.5 pr-3 text-right text-[#09677E]">
                      {d.commission_pct || 0}% (Rs. {Number(d.commission_earned || 0).toLocaleString()})
                    </td>
                    <td className="py-2.5 pr-3">
                      <StatusIndicator status={d.status || 'Active'} />
                    </td>
                    <td className="py-2.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditDocId(d.id);
                            setDocName(d.name);
                            setDocSpec(d.specialty || '');
                            setDocQual(d.qualification || '');
                            setDocClinic(d.clinic_name || '');
                            setDocCity(d.city || '');
                            setDocPhone(d.phone || '');
                            setDocPmdc(d.pmdc_no || '');
                            setDocComm(String(d.commission_pct || 0));
                            setDocStatus(d.status === 'Paused' ? 'Paused' : 'Active');
                          }}
                          className="cursor-pointer text-xs font-semibold text-[#09677E] hover:underline"
                        >
                          Edit
                        </button>
                        {d.name.toLowerCase() !== 'self' ? (
                          <button
                            type="button"
                            onClick={() => handleDeleteDoctor(d.id)}
                            className="cursor-pointer rounded p-1 text-[#B42318] hover:bg-[#FEECEB]"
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
