import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Plus, Trash2, Save, Search, FlaskConical, CheckCircle2, AlertCircle } from 'lucide-react';
import { apiFetch } from '../lib/api';
import type { TestCatalogItem, TestParameter } from '../types/lab';
import { AnimatedPageHeader, GlassPanel, PageTransition, TactileButton } from './MotionPrimitives';

export function TestsCatalogView({ isAdmin }: { isAdmin: boolean }) {
  const [tests, setTests] = useState<TestCatalogItem[]>([]);
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const [testCode, setTestCode] = useState('');
  const [testName, setTestName] = useState('');
  const [category, setCategory] = useState('Biochemistry');
  const [fee, setFee] = useState('500');
  const [defaultNote, setDefaultNote] = useState('');
  const [params, setParams] = useState<TestParameter[]>([]);

  const [newParamName, setNewParamName] = useState('');
  const [newParamUnit, setNewParamUnit] = useState('');
  const [newParamRange, setNewParamRange] = useState('');
  const [newParamMin, setNewParamMin] = useState('');
  const [newParamMax, setNewParamMax] = useState('');

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  async function loadTests() {
    const res = await apiFetch<{ tests: TestCatalogItem[] }>('/api/tests');
    setTests(res.tests);
  }

  useEffect(() => {
    loadTests().catch((e) => setFeedback({ type: 'err', msg: (e as Error).message }));
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tests.filter(
      (t) =>
        !q ||
        t.test_name.toLowerCase().includes(q) ||
        (t.test_code || '').toLowerCase().includes(q) ||
        (t.category || '').toLowerCase().includes(q)
    );
  }, [tests, search]);

  function selectTest(t: TestCatalogItem) {
    setSelectedId(t.id);
    setTestCode(t.test_code || '');
    setTestName(t.test_name || '');
    setCategory(t.category || 'Biochemistry');
    setFee(String(t.fee ?? 0));
    setDefaultNote(t.default_note || '');
    setParams(
      (t.parameters || []).map((p) => ({
        param_name: p.param_name,
        unit: p.unit || '',
        normal_range: p.normal_range || '',
        min_val: p.min_val ?? '',
        max_val: p.max_val ?? '',
      }))
    );
    setFeedback(null);
  }

  function clearEditor() {
    setSelectedId(null);
    setTestCode('');
    setTestName('');
    setCategory('Biochemistry');
    setFee('500');
    setDefaultNote('');
    setParams([]);
    setFeedback(null);
  }

  function addParamRow() {
    if (!newParamName.trim()) return;
    setParams((prev) => [
      ...prev,
      {
        param_name: newParamName.trim(),
        unit: newParamUnit.trim(),
        normal_range: newParamRange.trim(),
        min_val: newParamMin.trim(),
        max_val: newParamMax.trim(),
      },
    ]);
    setNewParamName('');
    setNewParamUnit('');
    setNewParamRange('');
    setNewParamMin('');
    setNewParamMax('');
  }

  function removeParamRow(idx: number) {
    setParams((prev) => prev.filter((_, i) => i !== idx));
  }

  async function handleSaveTest() {
    setFeedback(null);
    if (!testCode.trim() || !testName.trim()) {
      setFeedback({ type: 'err', msg: 'Test Code aur Test Name zaroori hain.' });
      return;
    }
    setSaving(true);
    try {
      const payload = {
        test_code: testCode.trim().toUpperCase(),
        test_name: testName.trim(),
        category: category.trim() || 'General',
        fee: Number(fee || 0),
        default_note: defaultNote.trim(),
        parameters: params,
      };
      if (selectedId) {
        await apiFetch(`/api/tests/${selectedId}`, { method: 'PUT', body: JSON.stringify(payload) });
      } else {
        const res = await apiFetch<{ id: number }>('/api/tests', { method: 'POST', body: JSON.stringify(payload) });
        setSelectedId(res.id);
      }
      await loadTests();
      setFeedback({ type: 'ok', msg: `Test '${payload.test_name}' saved to database.` });
    } catch (e) {
      setFeedback({ type: 'err', msg: (e as Error).message });
    } finally {
      setSaving(false);
    }
  }

  return (
    <PageTransition pageKey="tests">
      <AnimatedPageHeader
        title="Test Catalog & Parameters Builder"
        subtitle="Configure diagnostic panels, fee schedules, reference ranges, and auto-flagging thresholds."
        action={
          isAdmin ? (
            <TactileButton onClick={clearEditor}>
              <Plus className="h-4 w-4" />
              <span>Create New Test</span>
            </TactileButton>
          ) : null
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

      <div className="grid gap-6 lg:grid-cols-12">
        <GlassPanel className="lg:col-span-4">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter tests..."
              className="h-10 w-full rounded-xl border border-slate-200 bg-white/90 pr-3 pl-9 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
            />
          </div>

          <div className="mt-3 max-h-[540px] divide-y divide-slate-200/60 overflow-y-auto pr-1">
            {filtered.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => selectTest(t)}
                className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2.5 text-left transition-colors ${
                  selectedId === t.id ? 'bg-[#0B2545] text-white' : 'hover:bg-white/80'
                }`}
              >
                <div className="min-w-0 pr-2">
                  <p className="truncate text-sm font-semibold">{t.test_name}</p>
                  <p className={`text-xs ${selectedId === t.id ? 'text-cyan-200' : 'text-slate-500'}`}>
                    {t.test_code} · {t.category} · {t.parameters?.length || 0} params
                  </p>
                </div>
                <span className={`font-mono-num shrink-0 text-xs font-semibold ${selectedId === t.id ? 'text-white' : 'text-slate-700'}`}>
                  Rs. {t.fee}
                </span>
              </button>
            ))}
          </div>
        </GlassPanel>

        <GlassPanel className="lg:col-span-8">
          <div className="flex items-center justify-between border-b border-slate-200/75 pb-3">
            <div className="flex items-center gap-2">
              <FlaskConical className="h-5 w-5 text-sky-700" />
              <h2 className="font-display text-base font-bold text-slate-900">
                {selectedId ? `Editing: ${testName}` : 'New Diagnostic Test'}
              </h2>
            </div>
            {!isAdmin ? <span className="text-xs font-medium text-amber-700">Read-only (Admin required to modify)</span> : null}
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Test Code (Unique)</label>
              <input
                disabled={!isAdmin}
                value={testCode}
                onChange={(e) => setTestCode(e.target.value)}
                placeholder="e.g. LFTS"
                className="font-mono-num h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm uppercase focus:border-sky-600 focus:outline-none disabled:bg-slate-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Report Heading / Test Name</label>
              <input
                disabled={!isAdmin}
                value={testName}
                onChange={(e) => setTestName(e.target.value)}
                placeholder="e.g. LIVER FUNCTION TEST (LFTs)"
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm focus:border-sky-600 focus:outline-none disabled:bg-slate-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Category</label>
              <input
                disabled={!isAdmin}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm focus:border-sky-600 focus:outline-none disabled:bg-slate-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Standard Fee (Rs.)</label>
              <input
                disabled={!isAdmin}
                type="number"
                value={fee}
                onChange={(e) => setFee(e.target.value)}
                className="font-mono-num h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm focus:border-sky-600 focus:outline-none disabled:bg-slate-100"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">Bottom Test Note</label>
              <input
                disabled={!isAdmin}
                value={defaultNote}
                onChange={(e) => setDefaultNote(e.target.value)}
                placeholder="Printed below test results table on A4 report"
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm focus:border-sky-600 focus:outline-none disabled:bg-slate-100"
              />
            </div>
          </div>

          <div className="mt-6">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Parameters & Reference Ranges</h3>
            <div className="mt-2 overflow-x-auto rounded-xl border border-slate-200/75 bg-white/75">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-3 py-2">Parameter</th>
                    <th className="px-3 py-2">Unit</th>
                    <th className="px-3 py-2">Normal Range</th>
                    <th className="px-3 py-2">Min</th>
                    <th className="px-3 py-2">Max</th>
                    {isAdmin ? <th className="px-3 py-2 text-right">Del</th> : null}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/60">
                  {params.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-3 py-6 text-center text-slate-400">
                        No parameters added yet.
                      </td>
                    </tr>
                  ) : (
                    params.map((p, idx) => (
                      <tr key={`${p.param_name}-${idx}`}>
                        <td className="px-3 py-2 font-medium text-slate-900">{p.param_name}</td>
                        <td className="px-3 py-2 text-slate-600">{p.unit || '-'}</td>
                        <td className="px-3 py-2 text-slate-600">{p.normal_range || '-'}</td>
                        <td className="font-mono-num px-3 py-2 text-slate-700">{p.min_val ?? '-'}</td>
                        <td className="font-mono-num px-3 py-2 text-slate-700">{p.max_val ?? '-'}</td>
                        {isAdmin ? (
                          <td className="px-3 py-2 text-right">
                            <button
                              type="button"
                              onClick={() => removeParamRow(idx)}
                              className="cursor-pointer rounded p-1 text-red-600 hover:bg-red-50"
                              aria-label="Remove parameter"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        ) : null}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {isAdmin ? (
              <div className="mt-3 grid gap-2 sm:grid-cols-12">
                <input
                  value={newParamName}
                  onChange={(e) => setNewParamName(e.target.value)}
                  placeholder="Parameter name"
                  className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs sm:col-span-3"
                />
                <input
                  value={newParamUnit}
                  onChange={(e) => setNewParamUnit(e.target.value)}
                  placeholder="Unit"
                  className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs sm:col-span-2"
                />
                <input
                  value={newParamRange}
                  onChange={(e) => setNewParamRange(e.target.value)}
                  placeholder="Normal range text"
                  className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs sm:col-span-3"
                />
                <input
                  value={newParamMin}
                  onChange={(e) => setNewParamMin(e.target.value)}
                  placeholder="Min"
                  className="font-mono-num h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs sm:col-span-1"
                />
                <input
                  value={newParamMax}
                  onChange={(e) => setNewParamMax(e.target.value)}
                  placeholder="Max"
                  className="font-mono-num h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs sm:col-span-1"
                />
                <button
                  type="button"
                  onClick={addParamRow}
                  className="h-9 cursor-pointer rounded-lg bg-slate-800 px-3 text-xs font-semibold text-white hover:bg-slate-900 sm:col-span-2"
                >
                  + Add Row
                </button>
              </div>
            ) : null}
          </div>

          {isAdmin ? (
            <div className="mt-6 flex justify-end border-t border-slate-200/70 pt-4">
              <TactileButton disabled={saving} onClick={handleSaveTest}>
                <Save className="h-4 w-4" />
                <span>{saving ? 'Saving...' : 'Save Test to Database'}</span>
              </TactileButton>
            </div>
          ) : null}
        </GlassPanel>
      </div>
    </PageTransition>
  );
}
