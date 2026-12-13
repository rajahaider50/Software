import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Save, FileText, AlertCircle, CheckCircle2, ClipboardList, Copy, Check } from 'lucide-react';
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
  const [copiedWa, setCopiedWa] = useState(false);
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
        const trimmed = value.trim();
        const num = Number(trimmed);
        if (trimmed !== '' && !Number.isNaN(num)) {
          if (r.min_val !== null && r.min_val !== undefined && num < Number(r.min_val)) {
            nextFlag = 'LOW';
          } else if (r.max_val !== null && r.max_val !== undefined && num > Number(r.max_val)) {
            nextFlag = 'HIGH';
          } else if (r.min_val !== null || r.max_val !== null) {
            nextFlag = 'NORMAL';
          }
        } else {
          const low = trimmed.toLowerCase();
          if (['positive', 'reactive', 'detected', 'present'].some((k) => low.includes(k))) {
            nextFlag = 'ABNORMAL';
          } else if (['negative', 'non-reactive', 'absent'].some((k) => low.includes(k))) {
            nextFlag = 'NORMAL';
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

  async function handleCopyWhatsApp() {
    if (!order) return;
    const lines = [
      `*${settings?.lab_name || 'HOMIGO CARE DIAGNOSTIC LABORATORY'}*`,
      `Lab ID: ${order.lab_no} | Patient: ${order.patient_name}`,
      `Date: ${order.reporting_date || '-'} | Status: ${order.status}`,
      '',
    ];
    for (const [, grp] of grouped) {
      lines.push(`*${grp.testName}*`);
      for (const r of grp.items) {
        if (!r.result_value) continue;
        lines.push(`- ${r.param_name}: ${r.result_value} ${r.unit || ''} ${r.flag && r.flag !== 'NORMAL' ? `[${r.flag}]` : ''}`.trim());
      }
    }
    await navigator.clipboard.writeText(lines.join('\n'));
    setCopiedWa(true);
    setTimeout(() => setCopiedWa(false), 1800);
  }

  let flatInputIndex = 0;

  return (
    <PageTransition pageKey="results">
      <AnimatedPageHeader
        title="Result Entry & A4 PDF Report"
        subtitle="Clinical parameter entry on a solid crisp surface with automatic HIGH / LOW / ABNORMAL flagging."
        action={
          order ? (
            <div className="flex flex-wrap items-center gap-2">
              <TactileButton variant="secondary" onClick={handleCopyWhatsApp}>
                {copiedWa ? <Check className="h-4 w-4 text-[#067647]" /> : <Copy className="h-4 w-4" />}
                <span>{copiedWa ? 'Copied' : 'Copy Summary'}</span>
              </TactileButton>
              <TactileButton variant="secondary" disabled={saving} onClick={() => saveResults(false)}>
                <Save className="h-4 w-4" />
                <span>Save Only</span>
              </TactileButton>
              <TactileButton variant="accent" disabled={saving} onClick={() => saveResults(true)}>
                <FileText className="h-4 w-4" />
                <span>Save & Export A4 PDF</span>
              </TactileButton>
            </div>
          ) : null
        }
      />

      <GlassPanel solid className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <label className="text-xs font-semibold text-[#4A6670]" htmlFor="order-picker">
            Active Patient Order:
          </label>
          <select
            id="order-picker"
            value={orderId ?? ''}
            onChange={(e) => {
              const val = Number(e.target.value);
              if (val) onSelectOrderId(val);
            }}
            className="h-10 min-w-72 rounded-[10px] border border-[#D6E8EB] bg-white px-3 text-sm font-semibold text-[#0B3B45] focus:border-[#09677E] focus:outline-none"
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
          <div className="flex flex-wrap items-center gap-4 text-xs text-[#4A6670]">
            <span>
              <strong className="text-[#0B3B45]">Patient:</strong> {order.patient_name} ({order.age_text} / {order.gender})
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <strong className="text-[#0B3B45]">Ref:</strong> {order.ref_by || 'Self'}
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
          className={`flex items-center gap-2.5 rounded-[14px] border px-4 py-2.5 text-sm font-medium ${
            msg.type === 'ok'
              ? 'border-[#067647]/25 bg-[#E6F6EE] text-[#067647]'
              : 'border-[#B42318]/25 bg-[#FEECEB] text-[#B42318]'
          }`}
        >
          {msg.type === 'ok' ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
          <span>{msg.text}</span>
        </motion.div>
      ) : null}

      {!orderId ? (
        <GlassPanel solid className="flex flex-col items-center justify-center py-16 text-center">
          <ClipboardList className="h-10 w-10 text-[#4A6670]" />
          <h3 className="mt-3 font-display text-base font-bold text-[#0B3B45]">No Patient Order Selected</h3>
          <p className="mt-1 max-w-md text-sm text-[#4A6670]">
            Select an order from the dropdown above, or open any patient record from Reports History or Patient Booking.
          </p>
        </GlassPanel>
      ) : loading ? (
        <GlassPanel solid className="h-72 animate-pulse">
          <div />
        </GlassPanel>
      ) : (
        <div className="space-y-5">
          {grouped.map(([testId, group]) => (
            <GlassPanel solid key={testId}>
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#D6E8EB] pb-3">
                <h3 className="font-display text-base font-bold text-[#09677E]">{group.testName}</h3>
                {group.testNote ? <span className="text-xs italic text-[#4A6670]">{group.testNote}</span> : null}
              </div>

              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="text-xs font-semibold text-[#4A6670]">
                      <th className="py-2 pr-4">Parameter</th>
                      <th className="py-2 pr-4">Result Value</th>
                      <th className="py-2 pr-4">Unit</th>
                      <th className="py-2 pr-4">Normal Range</th>
                      <th className="py-2">Flag</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#D6E8EB]/60">
                    {group.items.map((row) => {
                      const idx = flatInputIndex++;
                      return (
                        <tr key={row.id} className="h-11 hover:bg-[#F4FAFB]">
                          <td className="py-2 pr-4 font-medium text-[#0B3B45]">{row.param_name}</td>
                          <td className="py-2 pr-4">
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
                              className="font-mono-num h-9 w-44 rounded-[10px] border border-[#D6E8EB] bg-white px-3 text-sm font-semibold text-[#0B3B45] focus:border-[#09677E] focus:outline-none"
                            />
                          </td>
                          <td className="py-2 pr-4 text-xs text-[#4A6670]">{row.unit || '-'}</td>
                          <td className="py-2 pr-4 text-xs text-[#4A6670]">{row.normal_range || '-'}</td>
                          <td className="py-2">
                            <select
                              value={row.flag || ''}
                              onChange={(e) => handleFlagChange(row.id, e.target.value as OrderResultRow['flag'])}
                              className={`h-9 rounded-[10px] border px-2.5 text-xs font-bold focus:outline-none ${
                                row.flag === 'HIGH' || row.flag === 'ABNORMAL'
                                  ? 'border-[#B42318]/40 bg-[#FEECEB] text-[#B42318]'
                                  : row.flag === 'LOW'
                                    ? 'border-[#1D4ED8]/40 bg-[#EAF0FF] text-[#1D4ED8]'
                                    : row.flag === 'NORMAL'
                                      ? 'border-[#067647]/40 bg-[#E6F6EE] text-[#067647]'
                                      : 'border-[#D6E8EB] bg-white text-[#0B3B45]'
                              }`}
                            >
                              <option value="">Auto / None</option>
                              <option value="NORMAL">NORMAL</option>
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
