import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Search, FileText, Printer, Database, Download, ClipboardEdit, Trash2, CheckCircle2, Wallet, Eye, FileSpreadsheet } from 'lucide-react';
import { apiFetch, downloadProtectedFile } from '../lib/api';
import { generateLabReportPdf, generateReceiptPdf } from '../lib/pdfGenerator';
import type { LabOrder, LabSettings, OrderResultRow } from '../types/lab';
import { AnimatedPageHeader, GlassPanel, PageTransition, StatusIndicator, TactileButton } from './MotionPrimitives';
import { PrintPreviewModal } from './Modals';

export function HistoryView({
  isAdmin,
  onOpenOrder,
  onOpenCollectPayment,
  refreshSignal = 0,
}: {
  isAdmin: boolean;
  onOpenOrder: (orderId: number) => void;
  onOpenCollectPayment: (order: LabOrder) => void;
  refreshSignal?: number;
}) {
  const [orders, setOrders] = useState<LabOrder[]>([]);
  const [settings, setSettings] = useState<LabSettings | null>(null);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'Pending' | 'Completed'>('ALL');
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [previewData, setPreviewData] = useState<{
    order: LabOrder;
    results: OrderResultRow[];
    tests: Array<{ test_name: string; fee: number }>;
  } | null>(null);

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
  }, [refreshSignal]);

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
    await generateLabReportPdf(res.order, res.results, settings);
  }

  async function handlePrintReceipt(orderId: number) {
    if (!settings) return;
    const res = await apiFetch<{ order: LabOrder; tests: Array<{ test_name: string; fee: number }> }>(`/api/orders/${orderId}`);
    await generateReceiptPdf(res.order, res.tests, settings);
  }

  async function handlePreviewOrder(orderId: number) {
    const res = await apiFetch<{
      order: LabOrder;
      results: OrderResultRow[];
      tests: Array<{ test_name: string; fee: number }>;
    }>(`/api/orders/${orderId}`);
    setPreviewData(res);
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
        subtitle="Search patient bookings, export A4 diagnostic reports or 80mm thermal receipts, and back up SQLite."
        action={
          <>
            <TactileButton
              variant="secondary"
              onClick={() =>
                downloadProtectedFile(
                  `/api/orders/export-csv?q=${encodeURIComponent(query)}&status=${encodeURIComponent(statusFilter)}`,
                  'Homigo_Care_Lab_Orders.csv'
                )
              }
            >
              <FileSpreadsheet className="h-4 w-4" />
              <span>Export CSV</span>
            </TactileButton>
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
          className="flex items-center gap-2 rounded-[14px] border border-[#067647]/25 bg-[#E6F6EE] px-4 py-2.5 text-sm font-medium text-[#067647]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </motion.div>
      ) : null}

      <GlassPanel solid>
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#D6E8EB] pb-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative w-72">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#4A6670]" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search Name, Lab ID, Doctor..."
                className="h-10 w-full rounded-[10px] border border-[#D6E8EB] bg-white pr-3 pl-9 text-sm text-[#0B3B45] focus:border-[#09677E] focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1 rounded-[12px] bg-[#F4FAFB] p-1">
              {(['ALL', 'Pending', 'Completed'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`cursor-pointer rounded-[10px] px-3 py-1.5 text-xs font-semibold transition-colors ${
                    statusFilter === st ? 'bg-[#09677E] text-white' : 'text-[#4A6670] hover:text-[#0B3B45]'
                  }`}
                >
                  {st === 'ALL' ? 'All Orders' : st}
                </button>
              ))}
            </div>
          </div>

          <div className="font-mono-num flex flex-wrap items-center gap-4 text-xs font-semibold text-[#0B3B45]">
            <span>Net Billing: Rs. {totals.net.toLocaleString()}</span>
            <span className="text-[#067647]">Received: Rs. {totals.paid.toLocaleString()}</span>
            <span className="text-[#8A5300]">Pending Due: Rs. {totals.due.toLocaleString()}</span>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          {loading ? (
            <div className="h-56 animate-pulse rounded-xl bg-[#F4FAFB]" />
          ) : filtered.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#4A6670]">No matching orders found.</div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#D6E8EB] text-xs font-semibold text-[#4A6670]">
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
              <tbody className="divide-y divide-[#D6E8EB]/60">
                {filtered.map((o) => {
                  const net = Math.max(0, Number(o.total_fee || 0) - Number(o.discount || 0));
                  const due = Math.max(0, net - Number(o.paid_amount || 0));
                  return (
                    <tr key={o.id} className="h-11 transition-colors hover:bg-[#F4FAFB]">
                      <td className="font-mono-num py-2.5 pr-3 font-semibold text-[#09677E]">{o.lab_no}</td>
                      <td className="font-mono-num py-2.5 pr-3 text-xs text-[#4A6670]">{o.reporting_date}</td>
                      <td className="py-2.5 pr-3 font-medium text-[#0B3B45]">{o.patient_name}</td>
                      <td className="py-2.5 pr-3 text-[#4A6670]">{o.ref_by || 'Self'}</td>
                      <td className="font-mono-num py-2.5 pr-3 text-right text-[#0B3B45]">Rs. {net.toLocaleString()}</td>
                      <td className="font-mono-num py-2.5 pr-3 text-right font-medium text-[#067647]">
                        Rs. {Number(o.paid_amount || 0).toLocaleString()}
                      </td>
                      <td className="py-2.5 pr-3">
                        <StatusIndicator status={o.status} />
                      </td>
                      <td className="py-2.5 pr-3 text-xs text-[#4A6670]">{o.created_by}</td>
                      <td className="py-2.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onOpenOrder(o.id)}
                            title="Enter / Edit Results"
                            className="cursor-pointer rounded-[10px] border border-[#D6E8EB] bg-white px-2.5 py-1 text-xs font-semibold text-[#0B3B45] hover:bg-[#F4FAFB]"
                          >
                            <ClipboardEdit className="mr-1 inline h-3.5 w-3.5" />
                            Results
                          </button>
                          <button
                            type="button"
                            onClick={() => handlePreviewOrder(o.id)}
                            title="Preview A4 & 80mm Receipt"
                            className="cursor-pointer rounded-[10px] border border-[#D6E8EB] bg-white p-1.5 text-[#09677E] hover:bg-[#F4FAFB]"
                            aria-label="Preview report"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handlePrintReport(o.id)}
                            title="Download A4 Lab Report PDF"
                            className="cursor-pointer rounded-[10px] bg-[#09677E] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#06333F]"
                          >
                            <FileText className="mr-1 inline h-3.5 w-3.5" />
                            Report
                          </button>
                          <button
                            type="button"
                            onClick={() => handlePrintReceipt(o.id)}
                            title="Download 80mm Receipt PDF"
                            className="cursor-pointer rounded-[10px] border border-[#D6E8EB] bg-white p-1.5 text-[#0B3B45] hover:bg-[#F4FAFB]"
                            aria-label="Download receipt"
                          >
                            <Printer className="h-3.5 w-3.5" />
                          </button>
                          {due > 0.5 ? (
                            <button
                              type="button"
                              onClick={() => onOpenCollectPayment(o)}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-[10px] bg-[#FD7C41] px-2.5 py-1 text-xs font-bold text-[#3A1605] hover:bg-[#f66f32]"
                            >
                              <Wallet className="h-3.5 w-3.5" />
                              <span>Collect</span>
                            </button>
                          ) : null}
                          {isAdmin ? (
                            <button
                              type="button"
                              onClick={() => handleDeleteOrder(o.id)}
                              title="Delete Order"
                              className="cursor-pointer rounded-lg p-1.5 text-[#B42318] hover:bg-[#FEECEB]"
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

      <PrintPreviewModal
        open={Boolean(previewData)}
        order={previewData?.order || null}
        results={previewData?.results || []}
        tests={previewData?.tests || []}
        settings={settings}
        onClose={() => setPreviewData(null)}
      />
    </PageTransition>
  );
}
