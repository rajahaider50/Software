import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Save, FileText, AlertCircle, CheckCircle2, ClipboardList } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { generateLabReportPdf } from '../lib/pdfGenerator';
import type { LabOrder, LabSettings, OrderResultRow } from '../types/lab';
import { AnimatedPageHeader, GlassPanel, PageTransition, StatusIndicator, TactileButton } from './MotionPrimitives';

export function ResultsView({
  orderId,
  onSelectOrderId,
}: {
  orderId: number | null;
  onSelectOrderId: (id: number) => void;
}) {
  const [recentOrders, setRecentOrders] = useState<LabOrder[]>([]);
  const [order, setOrder] = useState<LabOrder | null>(null);
  const [rows, setRows] = useState<OrderResultRow[]>([]);
  const [settings, setSettings] = useState<LabSettings | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    apiFetch<{ orders: LabOrder[] }>('/api/orders').then((r) => setRecentOrders(r.orders)).catch(() => {});
    apiFetch<{ settings: LabSettings }>('/api/settings').then((r) => setSettings(r.settings)).catch(() => {});
  }, []);

  useEffect(() => {
    if (!orderId) {
      setOrder(null);
      setRows([]);
      return;
    }
    setLoading(true);
    setMsg(null);
    apiFetch<{ order: LabOrder; results: OrderResultRow[] }>(`/api/orders/${orderId}`)
      .then((res) => {
        setOrder(res.order);
        setRows(res.results);
      })
      .catch((e) => setMsg({ type: 'err', text: (e as Error).message }))
      .finally(() => setLoading(false));
  }, [orderId]);

  const grouped = useMemo(() => {
    const map = new Map<number, { testName: string; testNote: string; items: OrderResultRow[] }>();
    for (const r of rows) {
      const existing = map.get(r.test_id) || { testName: r.test_name, testNote: r.test_note || '', items: [] };
      existing.items.push(r);
      map.set(r.test_id, existing);
    }
    return Array.from(map.entries());
  }, [rows]);

  function handleValueChange(rowId: number, value: string) {
    setRows((prev) =>
      prev.map((r) => {
        if (r.id !== rowId) return r;
        let nextFlag = r.flag;
        const num = Number(value.trim());
        if (value.trim() !== '' && !Number.isNaN(num)) {
          if (r.min_val !== null && r.min_val !== undefined && num < Number(r.min_val)) {
            nextFlag = 'LOW';
          } else if (r.max_val !== null && r.max_val !== undefined && num > Number(r.max_val)) {
            nextFlag = 'HIGH';
          } else if (r.min_val !== null || r.max_val !== null) {
            nextFlag = '';
          }
        }
        return { ...r, result_value: value, flag: nextFlag };
      })
    );
  }

  function handleFlagChange(rowId: number, flag: OrderResultRow['flag']) {
    setRows((prev) => prev.map((r) => (r.id === rowId ? { ...r, flag } : r)));
  }

  async function saveResults(andPrint: boolean) {
    if (!order) return;
    setSaving(true);
    setMsg(null);
    try {
      await apiFetch(`/api/orders/${order.id}/results`, {
        method: 'PUT',
        body: JSON.stringify({
          status: 'Completed',
          results: rows.map((r) => ({ id: r.id, result_value: r.result_value, flag: r.flag })),
        }),
      });
      setOrder({ ...order, status: 'Completed' });
      setMsg({ type: 'ok', text: 'Results saved and marked Completed.' });
      if (andPrint && settings) {
        generateLabReportPdf({ ...order, status: 'Completed' }, rows, settings);
      }
    } catch (e) {
      setMsg({ type: 'err', text: (e as Error).message });
    } finally {
      setSaving(false);
    }
  }

  let flatInputIndex = 0;

  return (
    <PageTransition pageKey="results">
      <AnimatedPageHeader
        title="Result Entry & A4 PDF Report"
        subtitle="Enter diagnostic parameter values with automatic HIGH / LOW flagging and instant A4 report export."
        action={
          order ? (
            <>
              <TactileButton variant="secondary" disabled={saving} onClick={() => saveResults(false)}>
                <Save className="h-4 w-4" />
                <span>Save Results Only</span>
              </TactileButton>
              <TactileButton disabled={saving} onClick={() => saveResults(true)}>
                <FileText className="h-4 w-4" />
                <span>Save & Generate A4 PDF</span>
              </TactileButton>
            </>
          ) : null
        }
      />

      <GlassPanel className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <label className="text-xs font-semibold text-slate-600" htmlFor="order-picker">
            Active Patient Order:
          </label>
          <select
            id="order-picker"
            value={orderId ?? ''}
            onChange={(e) => {
              const val = Number(e.target.value);
              if (val) onSelectOrderId(val);
            }}
            className="h-10 min-w-72 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-900 focus:border-sky-600 focus:outline-none"
          >
            <option value="">-- Select a patient order --</option>
            {recentOrders.map((o) => (
              <option key={o.id} value={o.id}>
                {o.lab_no} · {o.patient_name} ({o.status})
              </option>
            ))}
          </select>
        </div>

        {order ? (
          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
            <span>
              <strong className="text-slate-900">Patient:</strong> {order.patient_name} ({order.age_text} / {order.gender})
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <strong className="text-slate-900">Ref:</strong> {order.ref_by || 'Self'}
            </span>
            <span aria-hidden="true">·</span>
            <StatusIndicator status={order.status} />
          </div>
        ) : null}
      </GlassPanel>

      {msg ? (
        <motion.div
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          className={`flex items-center gap-2.5 rounded-xl border px-4 py-2.5 text-sm ${
            msg.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          {msg.type === 'ok' ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
          <span>{msg.text}</span>
        </motion.div>
      ) : null}

      {!orderId ? (
        <GlassPanel className="flex flex-col items-center justify-center py-16 text-center">
          <ClipboardList className="h-10 w-10 text-slate-400" />
          <h3 className="mt-3 font-display text-base font-bold text-slate-900">No Patient Order Selected</h3>
          <p className="mt-1 max-w-md text-sm text-slate-500">
            Select an order from the dropdown above, or open any patient record from Reports History or Patient Booking.
          </p>
        </GlassPanel>
      ) : loading ? (
        <GlassPanel className="h-72 animate-pulse bg-white/50">
          <div />
        </GlassPanel>
      ) : (
        <div className="space-y-5">
          {grouped.map(([testId, group]) => (
            <GlassPanel key={testId}>
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200/75 pb-3">
                <h3 className="font-display text-base font-bold text-[#0B2545]">{group.testName}</h3>
                {group.testNote ? <span className="text-xs italic text-slate-500">{group.testNote}</span> : null}
              </div>

              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="text-xs font-semibold text-slate-500">
                      <th className="py-2 pr-4">Parameter</th>
                      <th className="py-2 pr-4">Result Value</th>
                      <th className="py-2 pr-4">Unit</th>
                      <th className="py-2 pr-4">Normal Range</th>
                      <th className="py-2">Flag</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/60">
                    {group.items.map((row) => {
                      const idx = flatInputIndex++;
                      return (
                        <tr key={row.id} className="hover:bg-white/50">
                          <td className="py-2.5 pr-4 font-medium text-slate-900">{row.param_name}</td>
                          <td className="py-2.5 pr-4">
                            <input
                              ref={(el) => {
                                inputRefs.current[idx] = el;
                              }}
                              value={row.result_value || ''}
                              onChange={(e) => handleValueChange(row.id, e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  inputRefs.current[idx + 1]?.focus();
                                }
                              }}
                              placeholder="Enter value"
                              className="font-mono-num h-9 w-44 rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-900 focus:border-sky-600 focus:outline-none"
                            />
                          </td>
                          <td className="py-2.5 pr-4 text-xs text-slate-600">{row.unit || '-'}</td>
                          <td className="py-2.5 pr-4 text-xs text-slate-600">{row.normal_range || '-'}</td>
                          <td className="py-2.5">
                            <select
                              value={row.flag || ''}
                              onChange={(e) => handleFlagChange(row.id, e.target.value as OrderResultRow['flag'])}
                              className={`h-9 rounded-lg border px-2.5 text-xs font-bold focus:outline-none ${
                                row.flag === 'HIGH' || row.flag === 'ABNORMAL'
                                  ? 'border-red-300 bg-red-50 text-red-700'
                                  : row.flag === 'LOW'
                                    ? 'border-amber-300 bg-amber-50 text-amber-800'
                                    : 'border-slate-200 bg-white text-slate-700'
                              }`}
                            >
                              <option value="">Normal</option>
                              <option value="HIGH">HIGH</option>
                              <option value="LOW">LOW</option>
                              <option value="ABNORMAL">ABNORMAL</option>
                            </select>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </GlassPanel>
          ))}
        </div>
      )}
    </PageTransition>
  );
}
