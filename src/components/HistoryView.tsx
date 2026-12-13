import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Search, FileText, Printer, Database, Download, ClipboardEdit, Trash2, CheckCircle2 } from 'lucide-react';
import { apiFetch, downloadProtectedFile } from '../lib/api';
import { generateLabReportPdf, generateReceiptPdf } from '../lib/pdfGenerator';
import type { LabOrder, LabSettings, OrderResultRow } from '../types/lab';
import { AnimatedPageHeader, GlassPanel, PageTransition, StatusIndicator, TactileButton } from './MotionPrimitives';

export function HistoryView({
  isAdmin,
  onOpenOrder,
}: {
  isAdmin: boolean;
  onOpenOrder: (orderId: number) => void;
}) {
  const [orders, setOrders] = useState<LabOrder[]>([]);
  const [settings, setSettings] = useState<LabSettings | null>(null);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'Pending' | 'Completed'>('ALL');
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');

  async function loadOrders() {
    setLoading(true);
    try {
      const [ordRes, setRes] = await Promise.all([
        apiFetch<{ orders: LabOrder[] }>('/api/orders'),
        apiFetch<{ settings: LabSettings }>('/api/settings'),
      ]);
      setOrders(ordRes.orders);
      setSettings(setRes.settings);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOrders();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((o) => {
      const stOk = statusFilter === 'ALL' || o.status === statusFilter;
      const qOk =
        !q ||
        o.patient_name.toLowerCase().includes(q) ||
        o.lab_no.toLowerCase().includes(q) ||
        (o.ref_by || '').toLowerCase().includes(q) ||
        (o.phone || '').toLowerCase().includes(q);
      return stOk && qOk;
    });
  }, [orders, query, statusFilter]);

  const totals = useMemo(() => {
    let net = 0;
    let paid = 0;
    for (const o of filtered) {
      net += Math.max(0, Number(o.total_fee || 0) - Number(o.discount || 0));
      paid += Number(o.paid_amount || 0);
    }
    return { net, paid, due: Math.max(0, net - paid) };
  }, [filtered]);

  async function handlePrintReport(orderId: number) {
    if (!settings) return;
    const res = await apiFetch<{ order: LabOrder; results: OrderResultRow[] }>(`/api/orders/${orderId}`);
    generateLabReportPdf(res.order, res.results, settings);
  }

  async function handlePrintReceipt(orderId: number) {
    if (!settings) return;
    const res = await apiFetch<{ order: LabOrder; tests: Array<{ test_name: string; fee: number }> }>(`/api/orders/${orderId}`);
    generateReceiptPdf(res.order, res.tests, settings);
  }

  async function handleBackup() {
    const res = await apiFetch<{ filename: string }>('/api/backup', { method: 'POST' });
    setNotice(`Backup created: ${res.filename}`);
  }

  async function handleDeleteOrder(orderId: number) {
    await apiFetch(`/api/orders/${orderId}`, { method: 'DELETE' });
    setOrders((prev) => prev.filter((o) => o.id !== orderId));
  }

  return (
    <PageTransition pageKey="history">
      <AnimatedPageHeader
        title="Reports History & Cash Ledger"
        subtitle="Search patient bookings, export A4 diagnostic reports or 80mm thermal receipts, and back up the SQLite database."
        action={
          <>
            <TactileButton variant="secondary" onClick={handleBackup}>
              <Database className="h-4 w-4" />
              <span>Backup DB</span>
            </TactileButton>
            <TactileButton onClick={() => downloadProtectedFile('/api/backup/download', 'pathology_lab.db')}>
              <Download className="h-4 w-4" />
              <span>Download .db</span>
            </TactileButton>
          </>
        }
      />

      {notice ? (
        <motion.div
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </motion.div>
      ) : null}

      <GlassPanel>
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/75 pb-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative w-72">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search Name, Lab ID, Doctor..."
                className="h-10 w-full rounded-xl border border-slate-200 bg-white/90 pr-3 pl-9 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1">
              {(['ALL', 'Pending', 'Completed'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    statusFilter === st ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {st === 'ALL' ? 'All Orders' : st}
                </button>
              ))}
            </div>
          </div>

          <div className="font-mono-num flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-700">
            <span>Net Billing: Rs. {totals.net.toLocaleString()}</span>
            <span className="text-emerald-700">Received: Rs. {totals.paid.toLocaleString()}</span>
            <span className="text-amber-700">Pending Due: Rs. {totals.due.toLocaleString()}</span>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          {loading ? (
            <div className="h-56 animate-pulse rounded-xl bg-white/50" />
          ) : filtered.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">No matching orders found.</div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                  <th className="py-2.5 pr-3">Lab ID</th>
                  <th className="py-2.5 pr-3">Date</th>
                  <th className="py-2.5 pr-3">Patient</th>
                  <th className="py-2.5 pr-3">Ref By</th>
                  <th className="py-2.5 pr-3 text-right">Net Fee</th>
                  <th className="py-2.5 pr-3 text-right">Paid</th>
                  <th className="py-2.5 pr-3">Status</th>
                  <th className="py-2.5 pr-3">User</th>
                  <th className="py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/60">
                {filtered.map((o) => {
                  const net = Math.max(0, Number(o.total_fee || 0) - Number(o.discount || 0));
                  return (
                    <tr key={o.id} className="transition-colors hover:bg-white/60">
                      <td className="font-mono-num py-2.5 pr-3 font-semibold text-[#0B2545]">{o.lab_no}</td>
                      <td className="font-mono-num py-2.5 pr-3 text-xs text-slate-600">{o.reporting_date}</td>
                      <td className="py-2.5 pr-3 font-medium text-slate-900">{o.patient_name}</td>
                      <td className="py-2.5 pr-3 text-slate-600">{o.ref_by || 'Self'}</td>
                      <td className="font-mono-num py-2.5 pr-3 text-right text-slate-800">Rs. {net.toLocaleString()}</td>
                      <td className="font-mono-num py-2.5 pr-3 text-right text-emerald-700">
                        Rs. {Number(o.paid_amount || 0).toLocaleString()}
                      </td>
                      <td className="py-2.5 pr-3">
                        <StatusIndicator status={o.status} />
                      </td>
                      <td className="py-2.5 pr-3 text-xs text-slate-500">{o.created_by}</td>
                      <td className="py-2.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onOpenOrder(o.id)}
                            title="Enter / Edit Results"
                            className="cursor-pointer rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                          >
                            <ClipboardEdit className="inline h-3.5 w-3.5 mr-1" />
                            Results
                          </button>
                          <button
                            type="button"
                            onClick={() => handlePrintReport(o.id)}
                            title="Download A4 Lab Report PDF"
                            className="cursor-pointer rounded-lg bg-[#0B2545] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#133863]"
                          >
                            <FileText className="inline h-3.5 w-3.5 mr-1" />
                            Report
                          </button>
                          <button
                            type="button"
                            onClick={() => handlePrintReceipt(o.id)}
                            title="Download 80mm Receipt PDF"
                            className="cursor-pointer rounded-lg border border-slate-200 bg-white p-1.5 text-slate-700 hover:bg-slate-50"
                            aria-label="Download receipt"
                          >
                            <Printer className="h-3.5 w-3.5" />
                          </button>
                          {isAdmin ? (
                            <button
                              type="button"
                              onClick={() => handleDeleteOrder(o.id)}
                              title="Delete Order"
                              className="cursor-pointer rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                              aria-label="Delete order"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </GlassPanel>
    </PageTransition>
  );
}
