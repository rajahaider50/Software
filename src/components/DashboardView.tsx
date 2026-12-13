import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  Activity,
  Banknote,
  CheckCircle2,
  Clock3,
  FileSpreadsheet,
  KeyRound,
  Stethoscope,
  Target,
  TrendingUp,
  ArrowUpRight,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import type { DashboardData } from '../types/lab';
import { AnimatedPageHeader, GlassPanel, PageTransition, StatusIndicator, TactileButton } from './MotionPrimitives';

export function DashboardView({
  onOpenOrder,
  onNavigate,
}: {
  onOpenOrder: (orderId: number) => void;
  onNavigate: (tab: 'booking' | 'history' | 'access') => void;
}) {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiFetch<DashboardData>('/api/dashboard')
      .then((res) => {
        if (active) {
          setData(res);
          setError('');
        }
      })
      .catch((err) => {
        if (active) setError((err as Error).message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <PageTransition pageKey="dashboard-loading">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((idx) => (
            <div key={idx} className="glass-surface h-32 animate-pulse rounded-2xl bg-white/50" />
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="glass-surface h-80 animate-pulse rounded-2xl bg-white/50 lg:col-span-8" />
          <div className="glass-surface h-80 animate-pulse rounded-2xl bg-white/50 lg:col-span-4" />
        </div>
      </PageTransition>
    );
  }

  if (error || !data) {
    return (
      <PageTransition pageKey="dashboard-error">
        <GlassPanel>
          <p className="text-sm font-medium text-red-700">{error || 'Unable to load dashboard metrics.'}</p>
        </GlassPanel>
      </PageTransition>
    );
  }

  const { kpis, revenueTrend, categoryBreakdown, topDoctors, topTests, recentOrders } = data;
  const maxTrendVal = Math.max(1000, ...revenueTrend.map((d) => Math.max(d.net, d.collected)));
  const maxCatCount = Math.max(1, ...categoryBreakdown.map((c) => c.test_count));

  const kpiCards = [
    {
      label: 'Net Billing',
      value: `Rs. ${kpis.netBilling.toLocaleString()}`,
      sub: `Gross Rs. ${kpis.grossRevenue.toLocaleString()} · Disc Rs. ${kpis.totalDiscount.toLocaleString()}`,
      icon: Banknote,
      accent: 'text-sky-700 bg-sky-50 border-sky-100',
    },
    {
      label: 'Cash Collected',
      value: `Rs. ${kpis.totalCollected.toLocaleString()}`,
      sub: kpis.pendingDue > 0 ? `Rs. ${kpis.pendingDue.toLocaleString()} balance pending` : 'All billed orders settled',
      icon: TrendingUp,
      accent: 'text-emerald-700 bg-emerald-50 border-emerald-100',
    },
    {
      label: 'Diagnostic Orders',
      value: `${kpis.totalOrders}`,
      sub: `${kpis.completedOrders} completed · ${kpis.pendingOrders} pending`,
      icon: Activity,
      accent: 'text-indigo-700 bg-indigo-50 border-indigo-100',
    },
    {
      label: 'Active Catalog & Keys',
      value: `${kpis.totalTestsCatalog} Tests`,
      sub: `${kpis.totalDoctors} doctors · ${kpis.activeKeys} active keys`,
      icon: KeyRound,
      accent: 'text-amber-700 bg-amber-50 border-amber-100',
    },
  ];

  // SVG area/line geometry
  const chartW = 640;
  const chartH = 210;
  const padX = 28;
  const padY = 22;
  const innerW = chartW - padX * 2;
  const innerH = chartH - padY * 2;

  const points = revenueTrend.map((pt, i) => {
    const x = revenueTrend.length <= 1 ? padX + innerW / 2 : padX + (i / (revenueTrend.length - 1)) * innerW;
    const yNet = padY + innerH - (pt.net / maxTrendVal) * innerH;
    const yCol = padY + innerH - (pt.collected / maxTrendVal) * innerH;
    return { ...pt, x, yNet, yCol };
  });

  const linePath = points.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.yNet.toFixed(1)}`).join(' ');
  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padY + innerH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padY + innerH).toFixed(1)} Z`
      : '';

  return (
    <PageTransition pageKey="dashboard">
      <AnimatedPageHeader
        title="Clinical Operations Dashboard"
        subtitle="Real-time diagnostic billing, monthly revenue targets, test distribution, and pending laboratory queue."
        action={
          <TactileButton onClick={() => onNavigate('booking')}>
            <span>New Patient Booking</span>
            <ArrowUpRight className="h-4 w-4" />
          </TactileButton>
        }
      />

      {/* 4-column KPI strip */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpiCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <motion.div
              key={card.label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: idx * 0.04, ease: [0.16, 1, 0.3, 1] }}
              className="glass-surface rounded-2xl p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold tracking-wide text-slate-500">{card.label}</p>
                  <p className="font-mono-num mt-2 text-2xl font-bold tracking-tight text-slate-900">{card.value}</p>
                </div>
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${card.accent}`}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
              <p className="mt-3 text-xs text-slate-600">{card.sub}</p>
            </motion.div>
          );
        })}
      </div>

      {/* Main Analytics Split: Revenue Trend + Target Gauge */}
      <div className="grid gap-6 lg:grid-cols-12">
        <GlassPanel className="lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/70 pb-4">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">Billing & Collection Trend</h2>
              <p className="text-xs text-slate-500">Net billed charges vs. received payments across reporting dates</p>
            </div>
            <div className="flex items-center gap-4 text-xs font-medium text-slate-600">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#0B2545]" />
                Net Billed
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-cyan-500" />
                Collected
              </span>
            </div>
          </div>

          {points.length === 0 ? (
            <div className="flex h-56 items-center justify-center text-sm text-slate-500">
              No order history recorded yet. Create a patient booking to populate charts.
            </div>
          ) : (
            <div className="relative mt-4">
              <svg viewBox={`0 0 ${chartW} ${chartH}`} className="h-56 w-full overflow-visible">
                <defs>
                  <linearGradient id="labRevGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#0284C7" stopOpacity="0.28" />
                    <stop offset="100%" stopColor="#0284C7" stopOpacity="0.01" />
                  </linearGradient>
                </defs>
                {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                  const y = padY + innerH * (1 - t);
                  return (
                    <g key={t}>
                      <line x1={padX} y1={y} x2={chartW - padX} y2={y} stroke="#E2E8F0" strokeDasharray="4 4" />
                      <text x={4} y={y + 3} fontSize="9.5" fill="#64748B" className="font-mono-num">
                        {Math.round((maxTrendVal * t) / 1000)}k
                      </text>
                    </g>
                  );
                })}
                {areaPath ? <path d={areaPath} fill="url(#labRevGrad)" /> : null}
                {linePath ? (
                  <motion.path
                    d={linePath}
                    fill="none"
                    stroke="#0B2545"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                  />
                ) : null}
                {points.map((p, idx) => (
                  <g key={p.date} onMouseEnter={() => setHoveredIdx(idx)} onMouseLeave={() => setHoveredIdx(null)} className="cursor-pointer">
                    <rect
                      x={p.x - 10}
                      y={p.yCol}
                      width={20}
                      height={Math.max(2, padY + innerH - p.yCol)}
                      rx={4}
                      fill="#06B6D4"
                      opacity={hoveredIdx === idx ? 0.55 : 0.28}
                    />
                    <circle cx={p.x} cy={p.yNet} r={hoveredIdx === idx ? 5.5 : 4} fill="#0B2545" stroke="#FFFFFF" strokeWidth="2" />
                    <text x={p.x} y={chartH - 3} textAnchor="middle" fontSize="9.5" fill="#475569" className="font-mono-num">
                      {p.date.slice(0, 5)}
                    </text>
                  </g>
                ))}
              </svg>

              {hoveredIdx !== null && points[hoveredIdx] ? (
                <div className="mt-2 flex flex-wrap items-center justify-between rounded-xl border border-slate-200/80 bg-white/90 px-3.5 py-2 text-xs text-slate-700">
                  <span className="font-semibold text-slate-900">{points[hoveredIdx].date}</span>
                  <div className="font-mono-num flex items-center gap-4">
                    <span>Orders: {points[hoveredIdx].orders}</span>
                    <span>Billed: Rs. {points[hoveredIdx].net.toLocaleString()}</span>
                    <span className="text-emerald-700">Collected: Rs. {points[hoveredIdx].collected.toLocaleString()}</span>
                  </div>
                </div>
              ) : null}
            </div>
          )}
        </GlassPanel>

        {/* Monthly Target & Completion Ratio */}
        <GlassPanel className="flex flex-col justify-between lg:col-span-4">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-slate-900">Monthly Revenue Target</h2>
              <Target className="h-5 w-5 text-sky-700" />
            </div>
            <p className="mt-1 text-xs text-slate-500">Configurable monthly billing benchmark in Lab Settings</p>

            <div className="mt-6 flex items-baseline justify-between">
              <span className="font-mono-num text-3xl font-bold text-slate-900">{kpis.targetProgressPct}%</span>
              <span className="font-mono-num text-xs font-medium text-slate-600">
                Rs. {kpis.netBilling.toLocaleString()} / {kpis.monthlyTarget.toLocaleString()}
              </span>
            </div>

            <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-slate-200/80">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${kpis.targetProgressPct}%` }}
                transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                className="h-full rounded-full bg-gradient-to-r from-[#0B2545] via-sky-600 to-cyan-500"
              />
            </div>
          </div>

          <div className="mt-6 space-y-3 border-t border-slate-200/70 pt-5">
            <div className="flex items-center justify-between text-sm">
              <span className="flex items-center gap-2 text-slate-600">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Completed Reports
              </span>
              <span className="font-mono-num font-semibold text-slate-900">{kpis.completedOrders}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="flex items-center gap-2 text-slate-600">
                <Clock3 className="h-4 w-4 text-amber-600" />
                Pending Result Entry
              </span>
              <span className="font-mono-num font-semibold text-slate-900">{kpis.pendingOrders}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="flex items-center gap-2 text-slate-600">
                <FileSpreadsheet className="h-4 w-4 text-sky-600" />
                Collection Rate
              </span>
              <span className="font-mono-num font-semibold text-slate-900">
                {kpis.netBilling > 0 ? Math.round((kpis.totalCollected / kpis.netBilling) * 100) : 100}%
              </span>
            </div>
          </div>
        </GlassPanel>
      </div>

      {/* Category Distribution & Top Referring Doctors */}
      <div className="grid gap-6 lg:grid-cols-12">
        <GlassPanel className="lg:col-span-6">
          <h2 className="font-display text-base font-bold text-slate-900">Test Volume by Department</h2>
          <p className="mt-0.5 text-xs text-slate-500">Breakdown across Hematology, Biochemistry, Serology & Clinical Pathology</p>
          <div className="mt-5 space-y-3.5">
            {categoryBreakdown.length === 0 ? (
              <p className="text-sm text-slate-500">No ordered tests yet.</p>
            ) : (
              categoryBreakdown.map((cat, idx) => {
                const pct = Math.round((cat.test_count / maxCatCount) * 100);
                return (
                  <div key={cat.category}>
                    <div className="mb-1 flex items-center justify-between text-xs font-medium text-slate-700">
                      <span>{cat.category}</span>
                      <span className="font-mono-num text-slate-900">{cat.test_count} tests</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200/70">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{ duration: 0.55, delay: idx * 0.05 }}
                        className="h-full rounded-full bg-sky-600"
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </GlassPanel>

        <GlassPanel className="lg:col-span-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">Top Ordered Tests & Referrals</h2>
              <p className="mt-0.5 text-xs text-slate-500">Most requested diagnostic panels and referring physicians</p>
            </div>
            <Stethoscope className="h-5 w-5 text-slate-400" />
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <p className="mb-2 text-xs font-semibold text-slate-500">Frequent Tests</p>
              <div className="divide-y divide-slate-200/70">
                {topTests.map((t) => (
                  <div key={t.test_name} className="flex items-center justify-between py-2 text-xs">
                    <span className="truncate pr-2 font-medium text-slate-800">{t.test_name}</span>
                    <span className="font-mono-num shrink-0 font-semibold text-sky-700">{t.order_count}x</span>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-2 text-xs font-semibold text-slate-500">Top Referring Doctors</p>
              <div className="divide-y divide-slate-200/70">
                {topDoctors.map((d) => (
                  <div key={d.name} className="flex items-center justify-between py-2 text-xs">
                    <span className="truncate pr-2 font-medium text-slate-800">{d.name}</span>
                    <span className="font-mono-num shrink-0 text-slate-600">Rs. {d.revenue.toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </GlassPanel>
      </div>

      {/* Recent Orders Quick Table */}
      <GlassPanel>
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">Recent Laboratory Orders</h2>
            <p className="text-xs text-slate-500">Click any patient row to enter test values or print their diagnostic report</p>
          </div>
          <TactileButton variant="secondary" onClick={() => onNavigate('history')}>
            View Full History
          </TactileButton>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                <th className="py-2.5 pr-4">Lab ID</th>
                <th className="py-2.5 pr-4">Patient</th>
                <th className="py-2.5 pr-4">Ref By</th>
                <th className="py-2.5 pr-4">Date</th>
                <th className="py-2.5 pr-4 text-right">Net Fee</th>
                <th className="py-2.5 pr-4">Status</th>
                <th className="py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/60">
              {recentOrders.map((ord) => {
                const net = Math.max(0, Number(ord.total_fee || 0) - Number(ord.discount || 0));
                return (
                  <tr key={ord.id} className="transition-colors hover:bg-white/60">
                    <td className="font-mono-num py-2.5 pr-4 font-semibold text-[#0B2545]">{ord.lab_no}</td>
                    <td className="py-2.5 pr-4 font-medium text-slate-900">{ord.patient_name}</td>
                    <td className="py-2.5 pr-4 text-slate-600">{ord.ref_by || 'Self'}</td>
                    <td className="font-mono-num py-2.5 pr-4 text-xs text-slate-600">{ord.reporting_date}</td>
                    <td className="font-mono-num py-2.5 pr-4 text-right font-medium text-slate-900">Rs. {net.toLocaleString()}</td>
                    <td className="py-2.5 pr-4">
                      <StatusIndicator status={ord.status} />
                    </td>
                    <td className="py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => onOpenOrder(ord.id)}
                        className="cursor-pointer text-xs font-semibold text-sky-700 hover:underline"
                      >
                        Enter Results
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </GlassPanel>
    </PageTransition>
  );
}
