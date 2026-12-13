import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Plus, Trash2, Search, Printer, ArrowRight, Check, AlertCircle } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { generateReceiptPdf } from '../lib/pdfGenerator';
import type { Doctor, LabOrder, LabSettings, TestCatalogItem } from '../types/lab';
import { AnimatedPageHeader, GlassPanel, PageTransition, TactileButton } from './MotionPrimitives';
import { QuickAddDoctorModal } from './Modals';

function todayDdMmYyyy(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}-${pad(d.getMonth() + 1)}-${d.getFullYear()}`;
}

export interface BookingPrefill {
  patient_name?: string;
  age_text?: string;
  gender?: string;
  phone?: string;
  ref_by?: string;
}

export function BookingView({
  prefill,
  onOrderSaved,
}: {
  prefill?: BookingPrefill | null;
  onOrderSaved: (orderId: number, openResults: boolean) => void;
}) {
  const [labNo, setLabNo] = useState('');
  const [patientName, setPatientName] = useState(prefill?.patient_name || '');
  const [ageText, setAgeText] = useState(prefill?.age_text || '25 Yrs');
  const [gender, setGender] = useState(prefill?.gender || 'Male');
  const [phone, setPhone] = useState(prefill?.phone || '');
  const [refBy, setRefBy] = useState(prefill?.ref_by || 'Self');
  const [specimen, setSpecimen] = useState('Blood');
  const [quickDocOpen, setQuickDocOpen] = useState(false);
  const [collectionDate, setCollectionDate] = useState(todayDdMmYyyy());
  const [reportingDate, setReportingDate] = useState(todayDdMmYyyy());

  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [catalog, setCatalog] = useState<TestCatalogItem[]>([]);
  const [settings, setSettings] = useState<LabSettings | null>(null);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('ALL');
  const [selectedTests, setSelectedTests] = useState<Array<{ id: number; test_name: string; fee: number }>>([]);
  const [discount, setDiscount] = useState('0');
  const [paidAmount, setPaidAmount] = useState('0');
  const [paidManuallyEdited, setPaidManuallyEdited] = useState(false);

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  async function loadInitial() {
    const [labRes, docRes, testRes, setRes] = await Promise.all([
      apiFetch<{ labNo: string }>('/api/orders/next-lab-no'),
      apiFetch<{ doctors: Doctor[] }>('/api/doctors'),
      apiFetch<{ tests: TestCatalogItem[] }>('/api/tests'),
      apiFetch<{ settings: LabSettings }>('/api/settings'),
    ]);
    setLabNo(labRes.labNo);
    setDoctors(docRes.doctors);
    setCatalog(testRes.tests);
    setSettings(setRes.settings);
  }

  useEffect(() => {
    loadInitial().catch((e) => setFeedback({ type: 'err', msg: (e as Error).message }));
  }, []);

  useEffect(() => {
    if (!prefill) return;
    if (prefill.patient_name) setPatientName(prefill.patient_name);
    if (prefill.age_text) setAgeText(prefill.age_text);
    if (prefill.gender) setGender(prefill.gender);
    if (prefill.phone && prefill.phone !== '-') setPhone(prefill.phone);
    if (prefill.ref_by) setRefBy(prefill.ref_by);
  }, [prefill]);

  const categories = useMemo(() => {
    const set = new Set(catalog.map((t) => t.category || 'General'));
    return ['ALL', ...Array.from(set)];
  }, [catalog]);

  const filteredCatalog = useMemo(() => {
    const q = search.trim().toLowerCase();
    return catalog.filter((t) => {
      const catOk = catFilter === 'ALL' || (t.category || 'General') === catFilter;
      const qOk =
        !q ||
        t.test_name.toLowerCase().includes(q) ||
        (t.test_code || '').toLowerCase().includes(q) ||
        (t.category || '').toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [catalog, search, catFilter]);

  const grossTotal = useMemo(
    () => selectedTests.reduce((acc, item) => acc + Math.max(0, Number(item.fee || 0)), 0),
    [selectedTests]
  );
  const discNum = Math.max(0, Number(discount || 0) || 0);
  const netPayable = Math.max(0, grossTotal - discNum);

  useEffect(() => {
    if (!paidManuallyEdited) {
      setPaidAmount(String(netPayable));
    }
  }, [netPayable, paidManuallyEdited]);

  function addTest(t: TestCatalogItem) {
    if (selectedTests.some((s) => s.id === t.id)) return;
    setSelectedTests((prev) => [...prev, { id: t.id, test_name: t.test_name, fee: Number(t.fee || 0) }]);
    setPaidManuallyEdited(false);
  }

  function removeTest(id: number) {
    setSelectedTests((prev) => prev.filter((s) => s.id !== id));
    setPaidManuallyEdited(false);
  }

  function updateItemFee(id: number, raw: string) {
    const num = Math.max(0, Number(raw) || 0);
    setSelectedTests((prev) => prev.map((s) => (s.id === id ? { ...s, fee: num } : s)));
    setPaidManuallyEdited(false);
  }

  async function handleSave(mode: 'results' | 'receipt') {
    setFeedback(null);
    if (!patientName.trim() || selectedTests.length === 0) {
      setFeedback({ type: 'err', msg: 'Patient name and at least 1 selected test are required.' });
      return;
    }

    setSaving(true);
    try {
      const paidNum = Math.max(0, Number(paidAmount || 0) || 0);
      const res = await apiFetch<{ id: number }>('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          lab_no: labNo,
          patient_name: patientName.trim(),
          age_text: ageText.trim(),
          gender,
          phone: phone.trim(),
          ref_by: refBy.trim() || 'Self',
          specimen,
          collection_date: collectionDate,
          reporting_date: reportingDate,
          tests: selectedTests,
          discount: discNum,
          paid_amount: paidNum,
        }),
      });

      if (mode === 'receipt' && settings) {
        const orderObj: LabOrder = {
          id: res.id,
          lab_no: labNo,
          patient_name: patientName.trim(),
          age_text: ageText.trim(),
          gender,
          phone: phone.trim(),
          ref_by: refBy.trim() || 'Self',
          specimen,
          collection_date: collectionDate,
          reporting_date: reportingDate,
          total_fee: grossTotal,
          discount: discNum,
          paid_amount: paidNum,
          status: 'Pending',
          created_by: 'current',
          created_at: '',
        };
        await generateReceiptPdf(orderObj, selectedTests, settings);
      }

      const nextNo = await apiFetch<{ labNo: string }>('/api/orders/next-lab-no');
      setLabNo(nextNo.labNo);
      setPatientName('');
      setPhone('');
      setSelectedTests([]);
      setDiscount('0');
      setPaidAmount('0');
      setPaidManuallyEdited(false);
      setFeedback({ type: 'ok', msg: `Order #${res.id} successfully booked.` });
      onOrderSaved(res.id, mode === 'results');
    } catch (err) {
      setFeedback({ type: 'err', msg: (err as Error).message });
    } finally {
      setSaving(false);
    }
  }

  return (
    <PageTransition pageKey="booking">
      <AnimatedPageHeader
        title="Patient Booking & Receipt"
        subtitle="Register a patient, assign diagnostic tests with custom rate adjustments, and print an 80mm receipt."
      />

      {feedback ? (
        <motion.div
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          className={`flex items-center gap-2.5 rounded-[14px] border px-4 py-2.5 text-sm font-medium ${
            feedback.type === 'ok'
              ? 'border-[#067647]/25 bg-[#E6F6EE] text-[#067647]'
              : 'border-[#B42318]/25 bg-[#FEECEB] text-[#B42318]'
          }`}
        >
          {feedback.type === 'ok' ? <Check className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
          <span>{feedback.msg}</span>
        </motion.div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-12">
        <GlassPanel solid className="lg:col-span-4">
          <h2 className="font-display text-base font-bold text-[#0B3B45]">Patient Details</h2>
          <p className="mt-0.5 text-xs text-[#4A6670]">Clinical intake & specimen metadata</p>

          <div className="mt-4 space-y-3.5">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B3B45]">Lab ID No</label>
              <input
                value={labNo}
                onChange={(e) => setLabNo(e.target.value)}
                className="font-mono-num h-10 w-full rounded-[10px] border border-[#D6E8EB] bg-white px-3 text-sm font-semibold text-[#09677E] focus:border-[#09677E] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B3B45]">Specimen Type</label>
              <div className="flex flex-wrap gap-1.5">
                {['Blood', 'Urine', 'Stool', 'Semen', 'Sputum', 'Pus', 'Swab'].map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => setSpecimen(sp)}
                    className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                      specimen === sp
                        ? 'bg-[#09677E] text-white'
                        : 'border border-[#D6E8EB] bg-[#F4FAFB] text-[#4A6670] hover:text-[#0B3B45]'
                    }`}
                  >
                    {sp}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B3B45]">Patient Name *</label>
              <input
                value={patientName}
                onChange={(e) => setPatientName(e.target.value)}
                placeholder="Enter full patient name"
                className="h-10 w-full rounded-[10px] border border-[#D6E8EB] bg-white px-3 text-sm text-[#0B3B45] focus:border-[#09677E] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0B3B45]">Age</label>
                <input
                  value={ageText}
                  onChange={(e) => setAgeText(e.target.value)}
                  placeholder="25 Yrs"
                  className="h-10 w-full rounded-[10px] border border-[#D6E8EB] bg-white px-3 text-sm text-[#0B3B45] focus:border-[#09677E] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0B3B45]">Phone</label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="03XX-XXXXXXX"
                  className="font-mono-num h-10 w-full rounded-[10px] border border-[#D6E8EB] bg-white px-3 text-sm text-[#0B3B45] focus:border-[#09677E] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B3B45]">Gender</label>
              <div className="flex flex-wrap gap-1.5">
                {['Male', 'Female', 'Child'].map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGender(g)}
                    className={`cursor-pointer rounded-full px-3.5 py-1 text-xs font-semibold transition-colors ${
                      gender === g
                        ? 'bg-[#09677E] text-white'
                        : 'border border-[#D6E8EB] bg-[#F4FAFB] text-[#4A6670] hover:text-[#0B3B45]'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="block text-xs font-semibold text-[#0B3B45]">Referred By Doctor</label>
                <button
                  type="button"
                  onClick={() => setQuickDocOpen(true)}
                  className="cursor-pointer rounded-md bg-[#E3F6F8] px-2 py-0.5 text-[11px] font-bold text-[#09677E] hover:bg-[#d1eff2]"
                >
                  + Dr
                </button>
              </div>
              <input
                list="doctors-datalist"
                value={refBy}
                onChange={(e) => setRefBy(e.target.value)}
                className="h-10 w-full rounded-[10px] border border-[#D6E8EB] bg-white px-3 text-sm text-[#0B3B45] focus:border-[#09677E] focus:outline-none"
              />
              <datalist id="doctors-datalist">
                {doctors.map((d) => (
                  <option key={d.id} value={d.name} />
                ))}
              </datalist>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0B3B45]">Collection Date</label>
                <input
                  value={collectionDate}
                  onChange={(e) => setCollectionDate(e.target.value)}
                  className="font-mono-num h-10 w-full rounded-[10px] border border-[#D6E8EB] bg-white px-3 text-xs text-[#0B3B45] focus:border-[#09677E] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0B3B45]">Reporting Date</label>
                <input
                  value={reportingDate}
                  onChange={(e) => setReportingDate(e.target.value)}
                  className="font-mono-num h-10 w-full rounded-[10px] border border-[#D6E8EB] bg-white px-3 text-xs text-[#0B3B45] focus:border-[#09677E] focus:outline-none"
                />
              </div>
            </div>
          </div>
        </GlassPanel>

        <div className="space-y-6 lg:col-span-8">
          <GlassPanel solid>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-bold text-[#0B3B45]">Select Diagnostic Tests</h2>
                <p className="text-xs text-[#4A6670]">Click any test to add it to this patient order</p>
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#4A6670]" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search CBC, LFT, Glucose..."
                  className="h-10 w-full rounded-[10px] border border-[#D6E8EB] bg-white pr-3 pl-9 text-sm text-[#0B3B45] focus:border-[#09677E] focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5 rounded-[12px] bg-[#F4FAFB] p-1">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCatFilter(cat)}
                  className={`cursor-pointer rounded-[10px] px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                    catFilter === cat ? 'bg-[#09677E] text-white' : 'text-[#4A6670] hover:text-[#0B3B45]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="mt-3 max-h-56 overflow-y-auto rounded-[12px] border border-[#D6E8EB] bg-white">
              <table className="w-full text-left text-sm">
                <thead className="sticky top-0 bg-[#F4FAFB] text-xs font-semibold text-[#4A6670]">
                  <tr>
                    <th className="px-3 py-2">Code</th>
                    <th className="px-3 py-2">Test Name</th>
                    <th className="px-3 py-2">Category</th>
                    <th className="px-3 py-2 text-right">Fee</th>
                    <th className="px-3 py-2 text-right">Add</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D6E8EB]/60">
                  {filteredCatalog.map((t) => {
                    const already = selectedTests.some((s) => s.id === t.id);
                    return (
                      <tr
                        key={t.id}
                        onClick={() => !already && addTest(t)}
                        className={`h-11 transition-colors ${already ? 'bg-[#E3F6F8]' : 'cursor-pointer hover:bg-[#F4FAFB]'}`}
                      >
                        <td className="font-mono-num px-3 py-2 text-xs font-semibold text-[#09677E]">{t.test_code}</td>
                        <td className="px-3 py-2 font-medium text-[#0B3B45]">{t.test_name}</td>
                        <td className="px-3 py-2 text-xs text-[#4A6670]">{t.category}</td>
                        <td className="font-mono-num px-3 py-2 text-right text-[#0B3B45]">Rs. {t.fee}</td>
                        <td className="px-3 py-2 text-right">
                          <button
                            type="button"
                            disabled={already}
                            onClick={(e) => {
                              e.stopPropagation();
                              addTest(t);
                            }}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-[10px] bg-[#09677E] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#06333F] disabled:bg-[#067647]"
                          >
                            {already ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                            <span>{already ? 'Added' : 'Add'}</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </GlassPanel>

          <GlassPanel solid>
            <h2 className="font-display text-base font-bold text-[#0B3B45]">Selected Tests & Billing</h2>

            {selectedTests.length === 0 ? (
              <div className="mt-3 rounded-[14px] border border-dashed border-[#D6E8EB] bg-[#F4FAFB] py-6 text-center text-sm text-[#4A6670]">
                No tests selected yet. Select one or more tests from the catalog above.
              </div>
            ) : (
              <div className="mt-3 overflow-x-auto rounded-[12px] border border-[#D6E8EB] bg-white">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#F4FAFB] text-xs font-semibold text-[#4A6670]">
                    <tr>
                      <th className="px-3 py-2">Selected Test</th>
                      <th className="px-3 py-2 text-right">Charges (Rs.)</th>
                      <th className="px-3 py-2 text-right">Remove</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#D6E8EB]/60">
                    {selectedTests.map((st) => (
                      <tr key={st.id} className="h-11">
                        <td className="px-3 py-2 font-medium text-[#0B3B45]">{st.test_name}</td>
                        <td className="px-3 py-2 text-right">
                          <input
                            type="number"
                            value={st.fee}
                            onChange={(e) => updateItemFee(st.id, e.target.value)}
                            className="font-mono-num h-8 w-24 rounded-[10px] border border-[#D6E8EB] bg-white px-2 text-right text-sm font-semibold text-[#0B3B45] focus:border-[#09677E] focus:outline-none"
                          />
                        </td>
                        <td className="px-3 py-2 text-right">
                          <button
                            type="button"
                            onClick={() => removeTest(st.id)}
                            aria-label={`Remove ${st.test_name}`}
                            className="cursor-pointer rounded-lg p-1.5 text-[#B42318] hover:bg-[#FEECEB]"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="mt-5 grid gap-3 sm:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#4A6670]">Gross Total (Rs.)</label>
                <input
                  readOnly
                  value={grossTotal}
                  className="font-mono-num h-10 w-full rounded-[10px] border border-[#D6E8EB] bg-[#F4FAFB] px-3 text-sm font-bold text-[#0B3B45]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#4A6670]">Discount (Rs.)</label>
                <input
                  type="number"
                  value={discount}
                  onChange={(e) => setDiscount(e.target.value)}
                  className="font-mono-num h-10 w-full rounded-[10px] border border-[#D6E8EB] bg-white px-3 text-sm font-semibold text-[#0B3B45] focus:border-[#09677E] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#4A6670]">Net Payable (Rs.)</label>
                <input
                  readOnly
                  value={netPayable}
                  className="font-mono-num h-10 w-full rounded-[10px] border border-[#D6E8EB] bg-[#E3F6F8] px-3 text-sm font-bold text-[#09677E]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#4A6670]">Paid Amount (Rs.)</label>
                <input
                  type="number"
                  value={paidAmount}
                  onChange={(e) => {
                    setPaidManuallyEdited(true);
                    setPaidAmount(e.target.value);
                  }}
                  className="font-mono-num h-10 w-full rounded-[10px] border border-[#D6E8EB] bg-white px-3 text-sm font-bold text-[#067647] focus:border-[#09677E] focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-5 flex flex-wrap justify-end gap-3 border-t border-[#D6E8EB] pt-4">
              <TactileButton variant="secondary" disabled={saving} onClick={() => handleSave('receipt')}>
                <Printer className="h-4 w-4" />
                <span>Save & Print 80mm Receipt</span>
              </TactileButton>
              <TactileButton variant="accent" disabled={saving} onClick={() => handleSave('results')}>
                <span>Save & Enter Results</span>
                <ArrowRight className="h-4 w-4" />
              </TactileButton>
            </div>
          </GlassPanel>
        </div>
      </div>

      <QuickAddDoctorModal
        open={quickDocOpen}
        onClose={() => setQuickDocOpen(false)}
        onSaved={(newName) => {
          setRefBy(newName);
          apiFetch<{ doctors: Doctor[] }>('/api/doctors').then((r) => setDoctors(r.doctors)).catch(() => {});
        }}
      />
    </PageTransition>
  );
}
