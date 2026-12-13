import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Plus, Trash2, Save, Search, FlaskConical, CheckCircle2, AlertCircle } from 'lucide-react';
import { apiFetch } from '../lib/api';
import type { TestCatalogItem, TestParameter } from '../types/lab';
import { AnimatedPageHeader, GlassPanel, PageTransition, TactileButton } from './MotionPrimitives';

export function TestsCatalogView({ isAdmin }: { isAdmin: boolean }) {
  const [tests, setTests] = useState<TestCatalogItem[]>([]);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('ALL');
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

  const categories = useMemo(() => {
    const set = new Set(tests.map((t) => t.category || 'General'));
    return ['ALL', ...Array.from(set)];
  }, [tests]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tests.filter((t) => {
      const catOk = catFilter === 'ALL' || (t.category || 'General') === catFilter;
      const qOk =
        !q ||
        t.test_name.toLowerCase().includes(q) ||
        (t.test_code || '').toLowerCase().includes(q) ||
        (t.category || '').toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [tests, search, catFilter]);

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
      setFeedback({ type: 'err', msg: 'Test Code and Test Name are required.' });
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

  async function handleDeleteTest() {
    if (!selectedId) return;
    setSaving(true);
    try {
      await apiFetch(`/api/tests/${selectedId}`, { method: 'DELETE' });
      clearEditor();
      await loadTests();
      setFeedback({ type: 'ok', msg: 'Diagnostic test deleted from catalog.' });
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
            <TactileButton variant="accent" onClick={clearEditor}>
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

      <div className="grid gap-6 lg:grid-cols-12">
        <GlassPanel solid className="lg:col-span-4">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#4A6670]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter tests..."
              className="h-10 w-full rounded-[10px] border border-[#D6E8EB] bg-white pr-3 pl-9 text-sm text-[#0B3B45] focus:border-[#09677E] focus:outline-none"
            />
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5 rounded-[12px] bg-[#F4FAFB] p-1">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCatFilter(cat)}
                className={`cursor-pointer rounded-[10px] px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  catFilter === cat ? 'bg-[#09677E] text-white' : 'text-[#4A6670] hover:text-[#0B3B45]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="mt-3 max-h-[500px] divide-y divide-[#D6E8EB]/60 overflow-y-auto pr-1">
            {filtered.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => selectTest(t)}
                className={`flex w-full cursor-pointer items-center justify-between rounded-[12px] px-3 py-2.5 text-left transition-colors ${
                  selectedId === t.id ? 'bg-[#09677E] text-white' : 'hover:bg-[#F4FAFB]'
                }`}
              >
                <div className="min-w-0 pr-2">
                  <p className="truncate text-sm font-semibold">{t.test_name}</p>
                  <p className={`text-xs ${selectedId === t.id ? 'text-[#E3F6F8]' : 'text-[#4A6670]'}`}>
                    {t.test_code} · {t.category} · {t.parameters?.length || 0} params
                  </p>
                </div>
                <span className={`font-mono-num shrink-0 text-xs font-semibold ${selectedId === t.id ? 'text-white' : 'text-[#0B3B45]'}`}>
                  Rs. {t.fee}
                </span>
              </button>
            ))}
          </div>
        </GlassPanel>

        <GlassPanel solid className="lg:col-span-8">
          <div className="flex items-center justify-between border-b border-[#D6E8EB] pb-3">
            <div className="flex items-center gap-2">
              <FlaskConical className="h-5 w-5 text-[#09677E]" />
              <h2 className="font-display text-base font-bold text-[#0B3B45]">
                {selectedId ? `Editing: ${testName}` : 'New Diagnostic Test'}
              </h2>
            </div>
            {!isAdmin ? <span className="text-xs font-semibold text-[#8A5300]">Read-only (Admin required to modify)</span> : null}
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B3B45]">Test Code (Unique)</label>
              <input
                disabled={!isAdmin}
                value={testCode}
                onChange={(e) => setTestCode(e.target.value)}
                placeholder="e.g. LFTS"
                className="font-mono-num h-10 w-full rounded-[10px] border border-[#D6E8EB] bg-white px-3 text-sm uppercase focus:border-[#09677E] focus:outline-none disabled:bg-[#F4FAFB]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B3B45]">Report Heading / Test Name</label>
              <input
                disabled={!isAdmin}
                value={testName}
                onChange={(e) => setTestName(e.target.value)}
                placeholder="e.g. LIVER FUNCTION TEST (LFTs)"
                className="h-10 w-full rounded-[10px] border border-[#D6E8EB] bg-white px-3 text-sm focus:border-[#09677E] focus:outline-none disabled:bg-[#F4FAFB]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B3B45]">Category</label>
              <input
                disabled={!isAdmin}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="h-10 w-full rounded-[10px] border border-[#D6E8EB] bg-white px-3 text-sm focus:border-[#09677E] focus:outline-none disabled:bg-[#F4FAFB]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B3B45]">Standard Fee (Rs.)</label>
              <input
                disabled={!isAdmin}
                type="number"
                value={fee}
                onChange={(e) => setFee(e.target.value)}
                className="font-mono-num h-10 w-full rounded-[10px] border border-[#D6E8EB] bg-white px-3 text-sm focus:border-[#09677E] focus:outline-none disabled:bg-[#F4FAFB]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[#0B3B45]">Bottom Test Note</label>
              <input
                disabled={!isAdmin}
                value={defaultNote}
                onChange={(e) => setDefaultNote(e.target.value)}
                placeholder="Printed below test results table on A4 report"
                className="h-10 w-full rounded-[10px] border border-[#D6E8EB] bg-white px-3 text-sm focus:border-[#09677E] focus:outline-none disabled:bg-[#F4FAFB]"
              />
            </div>
          </div>

          <div className="mt-6">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#4A6670]">Parameters & Reference Ranges</h3>
            <div className="mt-2 overflow-x-auto rounded-[12px] border border-[#D6E8EB] bg-white">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F4FAFB] text-[#4A6670]">
                  <tr>
                    <th className="px-3 py-2">Parameter</th>
                    <th className="px-3 py-2">Unit</th>
                    <th className="px-3 py-2">Normal Range</th>
                    <th className="px-3 py-2">Min</th>
                    <th className="px-3 py-2">Max</th>
                    {isAdmin ? <th className="px-3 py-2 text-right">Del</th> : null}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D6E8EB]/60">
                  {params.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-3 py-6 text-center text-[#4A6670]">
                        No parameters added yet.
                      </td>
                    </tr>
                  ) : (
                    params.map((p, idx) => (
                      <tr key={`${p.param_name}-${idx}`} className="h-10">
                        <td className="px-3 py-2 font-medium text-[#0B3B45]">{p.param_name}</td>
                        <td className="px-3 py-2 text-[#4A6670]">{p.unit || '-'}</td>
                        <td className="px-3 py-2 text-[#4A6670]">{p.normal_range || '-'}</td>
                        <td className="font-mono-num px-3 py-2 text-[#0B3B45]">{p.min_val ?? '-'}</td>
                        <td className="font-mono-num px-3 py-2 text-[#0B3B45]">{p.max_val ?? '-'}</td>
                        {isAdmin ? (
                          <td className="px-3 py-2 text-right">
                            <button
                              type="button"
                              onClick={() => removeParamRow(idx)}
                              className="cursor-pointer rounded p-1 text-[#B42318] hover:bg-[#FEECEB]"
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
                  className="h-9 rounded-[10px] border border-[#D6E8EB] bg-white px-2.5 text-xs sm:col-span-3"
                />
                <input
                  value={newParamUnit}
                  onChange={(e) => setNewParamUnit(e.target.value)}
                  placeholder="Unit"
                  className="h-9 rounded-[10px] border border-[#D6E8EB] bg-white px-2.5 text-xs sm:col-span-2"
                />
                <input
                  value={newParamRange}
                  onChange={(e) => setNewParamRange(e.target.value)}
                  placeholder="Normal range text"
                  className="h-9 rounded-[10px] border border-[#D6E8EB] bg-white px-2.5 text-xs sm:col-span-3"
                />
                <input
                  value={newParamMin}
                  onChange={(e) => setNewParamMin(e.target.value)}
                  placeholder="Min"
                  className="font-mono-num h-9 rounded-[10px] border border-[#D6E8EB] bg-white px-2.5 text-xs sm:col-span-1"
                />
                <input
                  value={newParamMax}
                  onChange={(e) => setNewParamMax(e.target.value)}
                  placeholder="Max"
                  className="font-mono-num h-9 rounded-[10px] border border-[#D6E8EB] bg-white px-2.5 text-xs sm:col-span-1"
                />
                <button
                  type="button"
                  onClick={addParamRow}
                  className="h-9 cursor-pointer rounded-[10px] bg-[#09677E] px-3 text-xs font-semibold text-white hover:bg-[#06333F] sm:col-span-2"
                >
                  + Add Row
                </button>
              </div>
            ) : null}
          </div>

          {isAdmin ? (
            <div className="mt-6 flex flex-wrap justify-end gap-3 border-t border-[#D6E8EB] pt-4">
              {selectedId ? (
                <TactileButton variant="danger" disabled={saving} onClick={handleDeleteTest}>
                  <Trash2 className="h-4 w-4" />
                  <span>Delete Test</span>
                </TactileButton>
              ) : null}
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
