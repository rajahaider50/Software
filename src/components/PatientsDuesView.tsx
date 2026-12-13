import React, { useEffect, useMemo, useState } from 'react';
import { Search, Users, Wallet, ClipboardEdit, CheckCircle2, RefreshCw } from 'lucide-react';
import { apiFetch } from '../lib/api';
import type { LabOrder, PatientSummary } from '../types/lab';
import { AnimatedPageHeader, GlassPanel, PageTransition, TactileButton } from './MotionPrimitives';
import type { BookingPrefill } from './BookingView';

export function PatientsDuesView({
  onOpenOrder,
  onOpenCollectPayment,
  onRebookPatient,
  refreshSignal = 0,
}: {
  onOpenOrder: (orderId: number) => void;
  onOpenCollectPayment: (order: LabOrder) => void;
  onRebookPatient: (prefill: BookingPrefill) => void;
  refreshSignal?: number;
}) {
  const [patients, setPatients] = useState<PatientSummary[]>([]);
  const [query, setQuery] = useState('');
  const [duesOnly, setDuesOnly] = useState(false);
  const [loading, setLoading] = useState(true);

  async function loadPatients() {
    setLoading(true);
    try {
      const res = await apiFetch<{ patients: PatientSummary[] }>('/api/patients');
      setPatients(res.patients);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPatients().catch(() => {});
  }, [refreshSignal]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return patients.filter((p) => {
      if (duesOnly && p.pending_due <= 0.01) return false;
      if (!q) return true;
      return `${p.patient_name} ${p.phone} ${p.latest_lab_no} ${p.ref_by}`.toLowerCase().includes(q);
    });
  }, [patients, query, duesOnly]);

  const totals = useMemo(() => {
    let billed = 0;
    let paid = 0;
    let due = 0;
    for (const p of filtered) {
      billed += p.total_billed;
      paid += p.total_paid;
      due += p.pending_due;
    }
    return { billed, paid, due };
  }, [filtered]);

  return (
    <PageTransition pageKey="patients-dues">
      <AnimatedPageHeader
        title="Patients Directory & Pending Dues"
        subtitle="Track repeat patient visits, cumulative diagnostic billing, and settle outstanding balances."
        action={
          <TactileButton
            variant={duesOnly ? 'accent' : 'secondary'}
            onClick={() => setDuesOnly((d) => !d)}
          >
            <Wallet className="h-4 w-4" />
            <span>{duesOnly ? 'Showing Pending Dues Only' : 'Filter: Pending Dues'}</span>
          </TactileButton>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <GlassPanel className="p-5">
          <p className="text-xs font-semibold text-[#4A6670]">Unique Patients Shown</p>
          <p className="font-mono-num mt-1.5 text-2xl font-bold text-[#0B3B45]">{filtered.length}</p>
        </GlassPanel>
        <GlassPanel className="p-5">
          <p className="text-xs font-semibold text-[#4A6670]">Cumulative Collected</p>
          <p className="font-mono-num mt-1.5 text-2xl font-bold text-[#067647]">Rs. {totals.paid.toLocaleString()}</p>
        </GlassPanel>
        <GlassPanel className="p-5">
          <p className="text-xs font-semibold text-[#4A6670]">Total Pending Due</p>
          <p className="font-mono-num mt-1.5 text-2xl font-bold text-[#8A5300]">Rs. {totals.due.toLocaleString()}</p>
        </GlassPanel>
      </div>

      <div className="solid-panel rounded-[20px] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#D6E8EB] pb-4">
          <div className="relative w-full max-w-sm">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#4A6670]" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search patient name, phone, Lab ID, or doctor..."
              className="h-10 w-full rounded-[10px] border border-[#D6E8EB] bg-white pr-3 pl-9 text-sm text-[#0B3B45] focus:border-[#09677E] focus:outline-none"
            />
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D6E8EB] bg-[#F4FAFB] px-3 py-1 text-xs font-semibold text-[#0B3B45]">
            <Users className="h-3.5 w-3.5 text-[#09677E]" />
            <span>{patients.filter((p) => p.pending_due > 0.01).length} with open balances</span>
          </span>
        </div>

        <div className="mt-4 overflow-x-auto">
          {loading ? (
            <div className="h-52 animate-pulse rounded-xl bg-[#F4FAFB]" />
          ) : filtered.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#4A6670]">No matching patient records found.</div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#D6E8EB] text-xs font-semibold text-[#4A6670]">
                  <th className="py-2.5 pr-3">Patient</th>
                  <th className="py-2.5 pr-3">Phone</th>
                  <th className="py-2.5 pr-3">Latest ID</th>
                  <th className="py-2.5 pr-3 text-center">Visits</th>
                  <th className="py-2.5 pr-3 text-right">Total Billed</th>
                  <th className="py-2.5 pr-3 text-right">Paid</th>
                  <th className="py-2.5 pr-3 text-right">Due</th>
                  <th className="py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D6E8EB]/60">
                {filtered.map((p) => {
                  const dueOrder =
                    p.orders.find((o) => Math.max(0, Number(o.total_fee || 0) - Number(o.discount || 0) - Number(o.paid_amount || 0)) > 0.5) ||
                    p.orders[0];
                  return (
                    <tr key={`${p.patient_name}-${p.phone}-${p.latest_order_id}`} className="h-11 transition-colors hover:bg-[#F4FAFB]">
                      <td className="py-2.5 pr-3">
                        <p className="font-semibold text-[#0B3B45]">{p.patient_name}</p>
                        <p className="text-xs text-[#4A6670]">
                          {p.age_text} · {p.gender} · Ref: {p.ref_by}
                        </p>
                      </td>
                      <td className="font-mono-num py-2.5 pr-3 text-xs text-[#0B3B45]">{p.phone}</td>
                      <td className="font-mono-num py-2.5 pr-3 text-xs font-semibold text-[#09677E]">{p.latest_lab_no}</td>
                      <td className="font-mono-num py-2.5 pr-3 text-center font-semibold text-[#0B3B45]">{p.visits}</td>
                      <td className="font-mono-num py-2.5 pr-3 text-right text-[#0B3B45]">Rs. {p.total_billed.toLocaleString()}</td>
                      <td className="font-mono-num py-2.5 pr-3 text-right font-medium text-[#067647]">Rs. {p.total_paid.toLocaleString()}</td>
                      <td className="font-mono-num py-2.5 pr-3 text-right">
                        {p.pending_due > 0.01 ? (
                          <span className="inline-flex rounded-full bg-[#FFF4DB] px-2.5 py-0.5 text-xs font-bold text-[#8A5300]">
                            Rs. {p.pending_due.toLocaleString()}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F6EE] px-2.5 py-0.5 text-xs font-semibold text-[#067647]">
                            <CheckCircle2 className="h-3 w-3" />
                            Settled
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onOpenOrder(p.latest_order_id)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-[10px] border border-[#D6E8EB] bg-white px-2.5 py-1 text-xs font-semibold text-[#0B3B45] hover:bg-[#F4FAFB]"
                          >
                            <ClipboardEdit className="h-3.5 w-3.5" />
                            <span>Latest Order</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onRebookPatient({
                                patient_name: p.patient_name,
                                phone: p.phone === '-' ? '' : p.phone,
                                age_text: p.age_text,
                                gender: p.gender,
                                ref_by: p.ref_by,
                              })
                            }
                            className="inline-flex cursor-pointer items-center gap-1 rounded-[10px] border border-[#D6E8EB] bg-[#E3F6F8] px-2.5 py-1 text-xs font-semibold text-[#09677E] hover:bg-[#d1eff2]"
                          >
                            <RefreshCw className="h-3.5 w-3.5" />
                            <span>Re-Book</span>
                          </button>
                          {p.pending_due > 0.01 && dueOrder ? (
                            <button
                              type="button"
                              onClick={() => onOpenCollectPayment(dueOrder)}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-[10px] bg-[#FD7C41] px-2.5 py-1 text-xs font-bold text-[#3A1605] hover:bg-[#f66f32]"
                            >
                              <Wallet className="h-3.5 w-3.5" />
                              <span>Collect</span>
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
      </div>
    </PageTransition>
  );
}
