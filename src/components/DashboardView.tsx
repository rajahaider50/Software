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
  AlertTriangle,
  CalendarDays,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import type { DashboardData } from '../types/lab';
import {
  AnimatedNumber,
  AnimatedPageHeader,
  GlassPanel,
  PageTransition,
  StatusIndicator,
  TactileButton,
} from './MotionPrimitives';

export function DashboardView({
  onOpenOrder,
  onNavigate,
}: {
  onOpenOrder: (orderId: number) => void;
  onNavigate: (tab: 'booking' | 'history' | 'access' | 'patients') => void;
}) {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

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
            <div key={idx} className="glass-surface h-[148px] animate-pulse rounded-[20px]" />
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="glass-surface h-80 animate-pulse rounded-[20px] lg:col-span-8" />
          <div className="glass-surface h-80 animate-pulse rounded-[20px] lg:col-span-4" />
        </div>
      </PageTransition>
    );
  }

  if (error || !data) {
    return (
      <PageTransition pageKey="dashboard-error">
        <GlassPanel>
          <p className="text-sm font-semibold text-[#B42318]">{error || 'Unable to load dashboard metrics.'}</p>
        </GlassPanel>
      </PageTransition>
    );
  }

  const { kpis, revenueTrend, categoryBreakdown, topDoctors, topTests, recentOrders, activities, datesWithOrders } = data;
  const maxTrendVal = Math.max(1000, ...revenueTrend.map((d) => Math.max(d.net, d.collected, d.movingAvg || 0)));
  const maxCatCount = Math.max(1, ...categoryBreakdown.map((c) => c.test_count));
  const now = new Date();
  const calYear = now.getFullYear();
  const calMonth = now.getMonth();
  const calMonthLabel = now.toLocaleString('en-US', { month: 'long', year: 'numeric' });
  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  const firstWeekday = new Date(calYear, calMonth, 1).getDay();
  const totalOrdersCount = Math.max(1, kpis.completedOrders + kpis.pendingOrders);
  const completedArc = (kpis.completedOrders / totalOrdersCount) * 251.2;

  const kpiCards = [
    {
      label: 'Net Billing',
      rawValue: kpis.netBilling,
      prefix: 'Rs. ',
      suffix: '',
      sub: `Gross Rs. ${kpis.grossRevenue.toLocaleString()} · Disc Rs. ${kpis.totalDiscount.toLocaleString()}`,
      icon: Banknote,
      accent: 'text-[#09677E] bg-[#E3F6F8] border-[#D6E8EB]',
    },
    {
      label: 'Cash Collected',
      rawValue: kpis.totalCollected,
      prefix: 'Rs. ',
      suffix: '',
      sub: kpis.pendingDue > 0 ? `Rs. ${kpis.pendingDue.toLocaleString()} balance due` : 'All billed orders settled',
      icon: TrendingUp,
      accent: 'text-[#067647] bg-[#E6F6EE] border-[#067647]/20',
    },
    {
      label: 'Diagnostic Orders',
      rawValue: kpis.totalOrders,
      prefix: '',
      suffix: '',
      sub: `${kpis.completedOrders} completed · ${kpis.pendingOrders} pending`,
      icon: Activity,
      accent: 'text-[#09677E] bg-[#E3F6F8] border-[#D6E8EB]',
    },
    {
      label: 'Abnormal Flags & Catalog',
      rawValue: kpis.abnormalFlags,
      prefix: '',
      suffix: ' Flags',
      sub: `${kpis.totalTestsCatalog} tests · ${kpis.activeDoctors} active doctors`,
      icon: kpis.abnormalFlags > 0 ? AlertTriangle : KeyRound,
      accent:
        kpis.abnormalFlags > 0
          ? 'text-[#B42318] bg-[#FEECEB] border-[#B42318]/20'
          : 'text-[#8A5300] bg-[#FFF4DB] border-[#8A5300]/20',
    },
  ];

  const chartW = 640;
  const chartH = 210;
  const padX = 28;
  const padY = 22;
  const innerW = chartW - padX * 2;
  const innerH = chartH - padY * 2;

  const points = revenueTrend.map((pt, i) => {
    const x = revenueTrend.length <= 1 ? padX + innerW / 2 : padX + (i / (revenueTrend.length - 1)) * innerW;
    const yNet = padY + innerH - (pt.net / maxTrendVal) * innerH;
    const yAvg = padY + innerH - ((pt.movingAvg || 0) / maxTrendVal) * innerH;
    const yCol = padY + innerH - (pt.collected / maxTrendVal) * innerH;
    return { ...pt, x, yNet, yAvg, yCol };
  });

  const linePath = points.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.yNet.toFixed(1)}`).join(' ');
  const avgPath = points.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.yAvg.toFixed(1)}`).join(' ');
  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padY + innerH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padY + innerH).toFixed(1)} Z`
      : '';

  return (
    <PageTransition pageKey="dashboard">
      <AnimatedPageHeader
        title="Clinical Operations Dashboard"
        subtitle="Real-time diagnostic billing, 10-day revenue spline, monthly benchmark, and clinical queue."
        action={
          <div className="flex flex-wrap items-center gap-2.5">
            <TactileButton variant="secondary" onClick={() => onNavigate('patients')}>
              <span>Patients & Dues</span>
            </TactileButton>
            <TactileButton variant="accent" onClick={() => onNavigate('booking')}>
              <span>New Patient Booking</span>
              <ArrowUpRight className="h-4 w-4" />
            </TactileButton>
          </div>
        }
      />

      {/* 4-column Glass Hero KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpiCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <motion.div
              key={card.label}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.24, delay: idx * 0.04, ease: [0.22, 1, 0.36, 1] }}
              className="glass-surface flex min-h-[148px] flex-col justify-between rounded-[20px] p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold tracking-wide text-[#4A6670]">{card.label}</p>
                  <p className="font-mono-num mt-2 text-2xl font-bold tracking-tight text-[#0B3B45]">
                    <AnimatedNumber value={card.rawValue} prefix={card.prefix} suffix={card.suffix} />
                  </p>
                </div>
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border ${card.accent}`}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
              <p className="mt-3 text-xs text-[#4A6670]">{card.sub}</p>
            </motion.div>
          );
        })}
      </div>

      {/* Main Analytics Split: 10-Day Trend + Monthly Target */}
      <div className="grid gap-6 lg:grid-cols-12">
        <GlassPanel solid className="lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D6E8EB] pb-4">
            <div>
              <h2 className="font-display text-base font-bold text-[#0B3B45]">Billing, Moving Average & Collection Trend</h2>
              <p className="text-xs text-[#4A6670]">Last 10 reporting days · hover points to inspect exact totals</p>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-[#4A6670]">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#09677E]" />
                Net Billed
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#22B3BE]" />
                Collected
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-0.5 w-4 bg-[#F8BC3C]" />
                Moving Avg
              </span>
            </div>
          </div>

          {points.length === 0 ? (
            <div className="flex h-56 items-center justify-center text-sm text-[#4A6670]">
              No order history recorded yet. Create a patient booking to populate charts.
            </div>
          ) : (
            <div className="relative mt-4">
              <svg viewBox={`0 0 ${chartW} ${chartH}`} className="h-56 w-full overflow-visible">
                <defs>
                  <linearGradient id="hcRevGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#22B3BE" stopOpacity="0.32" />
                    <stop offset="100%" stopColor="#22B3BE" stopOpacity="0.02" />
                  </linearGradient>
                </defs>
                {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                  const y = padY + innerH * (1 - t);
                  return (
                    <g key={t}>
                      <line x1={padX} y1={y} x2={chartW - padX} y2={y} stroke="#D6E8EB" strokeDasharray="4 4" />
                      <text x={4} y={y + 3} fontSize="9.5" fill="#4A6670" className="font-mono-num">
                        {Math.round((maxTrendVal * t) / 1000)}k
                      </text>
                    </g>
                  );
                })}
                {areaPath ? <path d={areaPath} fill="url(#hcRevGrad)" /> : null}
                {avgPath ? (
                  <path d={avgPath} fill="none" stroke="#F8BC3C" strokeWidth="2" strokeDasharray="5 4" strokeLinecap="round" />
                ) : null}
                {linePath ? (
                  <motion.path
                    d={linePath}
                    fill="none"
                    stroke="#09677E"
                    strokeWidth="2.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                  />
                ) : null}
                {points.map((p, idx) => (
                  <g
                    key={p.date}
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    className="cursor-pointer"
                  >
                    {hoveredIdx === idx ? (
                      <line x1={p.x} y1={padY} x2={p.x} y2={padY + innerH} stroke="#22B3BE" strokeDasharray="3 3" />
                    ) : null}
                    <rect
                      x={p.x - 10}
                      y={p.yCol}
                      width={20}
                      height={Math.max(2, padY + innerH - p.yCol)}
                      rx={4}
                      fill="#22B3BE"
                      opacity={hoveredIdx === idx ? 0.55 : 0.28}
                    />
                    <circle
                      cx={p.x}
                      cy={p.yNet}
                      r={hoveredIdx === idx ? 6 : 4}
                      fill="#09677E"
                      stroke="#FFFFFF"
                      strokeWidth="2"
                    />
                    <text x={p.x} y={chartH - 3} textAnchor="middle" fontSize="9.5" fill="#4A6670" className="font-mono-num">
                      {p.date.slice(0, 5)}
                    </text>
                  </g>
                ))}
              </svg>

              {hoveredIdx !== null && points[hoveredIdx] ? (
                <div className="mt-2 flex flex-wrap items-center justify-between rounded-[12px] border border-[#D6E8EB] bg-[#F4FAFB] px-3.5 py-2 text-xs text-[#0B3B45]">
                  <span className="font-semibold">{points[hoveredIdx].date}</span>
                  <div className="font-mono-num flex flex-wrap items-center gap-4">
                    <span>Orders: {points[hoveredIdx].orders}</span>
                    <span>Billed: Rs. {points[hoveredIdx].net.toLocaleString()}</span>
                    <span className="text-[#067647]">Collected: Rs. {points[hoveredIdx].collected.toLocaleString()}</span>
                    <span className="text-[#8A5300]">Avg: Rs. {points[hoveredIdx].movingAvg.toLocaleString()}</span>
                  </div>
                </div>
              ) : null}
            </div>
          )}
        </GlassPanel>

        <GlassPanel solid className="flex flex-col justify-between lg:col-span-4">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#0B3B45]">Monthly Revenue Target</h2>
              <Target className="h-5 w-5 text-[#09677E]" />
            </div>
            <p className="mt-1 text-xs text-[#4A6670]">Configurable billing benchmark in Lab Setup</p>

            <div className="mt-6 flex items-baseline justify-between">
              <span className="font-mono-num text-3xl font-bold text-[#0B3B45]">{kpis.targetProgressPct}%</span>
              <span className="font-mono-num text-xs font-medium text-[#4A6670]">
                Rs. {kpis.netBilling.toLocaleString()} / {kpis.monthlyTarget.toLocaleString()}
              </span>
            </div>

            <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-[#E3F6F8]">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${kpis.targetProgressPct}%` }}
                transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                className="h-full rounded-full bg-gradient-to-r from-[#06333F] via-[#09677E] to-[#22B3BE]"
              />
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 items-center gap-4 border-t border-[#D6E8EB] pt-4">
            <div className="flex items-center justify-center">
              <svg viewBox="0 0 100 100" className="h-24 w-24">
                <circle cx="50" cy="50" r="40" fill="none" stroke="#FFF4DB" strokeWidth="12" />
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  fill="none"
                  stroke="#067647"
                  strokeWidth="12"
                  strokeDasharray={`${completedArc.toFixed(1)} 251.2`}
                  strokeLinecap="round"
                  transform="rotate(-90 50 50)"
                />
                <text x="50" y="53" textAnchor="middle" fontSize="16" fontWeight="700" fill="#0B3B45" className="font-mono-num">
                  {kpis.deliveredPct}%
                </text>
              </svg>
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-[#4A6670]">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#067647]" />
                  Completed
                </span>
                <span className="font-mono-num font-bold text-[#0B3B45]">{kpis.completedOrders}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-[#4A6670]">
                  <Clock3 className="h-3.5 w-3.5 text-[#8A5300]" />
                  Pending
                </span>
                <span className="font-mono-num font-bold text-[#0B3B45]">{kpis.pendingOrders}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-[#4A6670]">
                  <FileSpreadsheet className="h-3.5 w-3.5 text-[#09677E]" />
                  Patients
                </span>
                <span className="font-mono-num font-bold text-[#0B3B45]">{kpis.uniquePatients}</span>
              </div>
            </div>
          </div>
        </GlassPanel>
      </div>

      {/* Diagnostic Calendar + Category Distribution + Top Doctors + Live Feed */}
      <div className="grid gap-6 lg:grid-cols-12">
        <GlassPanel solid className="lg:col-span-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-bold text-[#0B3B45]">Diagnostic Calendar</h2>
              <p className="mt-0.5 text-xs text-[#4A6670]">{calMonthLabel}</p>
            </div>
            <CalendarDays className="h-4 w-4 text-[#09677E]" />
          </div>
          <div className="mt-3 grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-[#4A6670]">
            {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((wd) => (
              <span key={wd}>{wd}</span>
            ))}
          </div>
          <div className="mt-1.5 grid grid-cols-7 gap-1 text-center text-xs">
            {Array.from({ length: firstWeekday }).map((_, i) => (
              <span key={`empty-${i}`} />
            ))}
            {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((day) => {
              const dmyKey = `${String(day).padStart(2, '0')}-${String(calMonth + 1).padStart(2, '0')}-${calYear}`;
              const ymdKey = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              const count = (datesWithOrders?.[dmyKey] || 0) + (datesWithOrders?.[ymdKey] || 0);
              const isToday = day === now.getDate();
              const isSel = selectedDay === dmyKey;
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => setSelectedDay(dmyKey)}
                  className={`font-mono-num flex h-7 cursor-pointer items-center justify-center rounded-lg text-[11px] font-semibold transition-colors ${
                    isSel
                      ? 'bg-[#FD7C41] text-[#3A1605]'
                      : count > 0
                        ? 'bg-[#09677E] text-white'
                        : isToday
                          ? 'border border-[#09677E] bg-[#E3F6F8] text-[#09677E]'
                          : 'text-[#0B3B45] hover:bg-[#F4FAFB]'
                  }`}
                  title={count > 0 ? `${dmyKey}: ${count} orders` : dmyKey}
                >
                  {day}
                </button>
              );
            })}
          </div>
          <div className="mt-3 rounded-xl bg-[#F4FAFB] px-3 py-2 text-[11px] text-[#4A6670]">
            {selectedDay ? (
              <span>
                <strong className="font-mono-num text-[#0B3B45]">{selectedDay}:</strong>{' '}
                {(datesWithOrders?.[selectedDay] || 0) +
                  (datesWithOrders?.[
                    `${selectedDay.slice(6, 10)}-${selectedDay.slice(3, 5)}-${selectedDay.slice(0, 2)}`
                  ] || 0)}{' '}
                recorded orders
              </span>
            ) : (
              'Teal dates indicate active reporting days. Click any date to inspect.'
            )}
          </div>
        </GlassPanel>

        <GlassPanel solid className="lg:col-span-3">
          <h2 className="font-display text-base font-bold text-[#0B3B45]">Test Volume by Department</h2>
          <p className="mt-0.5 text-xs text-[#4A6670]">Diagnostic workload distribution</p>
          <div className="mt-5 space-y-3.5">
            {categoryBreakdown.length === 0 ? (
              <p className="text-sm text-[#4A6670]">No ordered tests yet.</p>
            ) : (
              categoryBreakdown.map((cat, idx) => {
                const pct = Math.round((cat.test_count / maxCatCount) * 100);
                return (
                  <div key={cat.category}>
                    <div className="mb-1 flex items-center justify-between text-xs font-medium text-[#0B3B45]">
                      <span>{cat.category}</span>
                      <span className="font-mono-num">{cat.test_count} tests</span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#E3F6F8]">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{ duration: 0.55, delay: idx * 0.05 }}
                        className="h-full rounded-full bg-[#09677E]"
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </GlassPanel>

        <GlassPanel solid className="lg:col-span-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-bold text-[#0B3B45]">Top Doctors & Tests</h2>
              <p className="mt-0.5 text-xs text-[#4A6670]">Leading referral volume</p>
            </div>
            <Stethoscope className="h-5 w-5 text-[#09677E]" />
          </div>

          <div className="mt-4 space-y-4">
            <div>
              <p className="mb-1.5 text-xs font-semibold text-[#4A6670]">Top Referring Doctors</p>
              <div className="divide-y divide-[#D6E8EB]/70">
                {topDoctors.slice(0, 4).map((d) => (
                  <div key={d.name} className="flex items-center justify-between py-2 text-xs">
                    <span className="truncate pr-2 font-semibold text-[#0B3B45]">{d.name}</span>
                    <span className="font-mono-num shrink-0 text-[#09677E]">Rs. {d.revenue.toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-1.5 text-xs font-semibold text-[#4A6670]">Most Ordered Panels</p>
              <div className="divide-y divide-[#D6E8EB]/70">
                {topTests.slice(0, 3).map((t) => (
                  <div key={t.test_name} className="flex items-center justify-between py-2 text-xs">
                    <span className="truncate pr-2 font-medium text-[#0B3B45]">{t.test_name}</span>
                    <span className="font-mono-num shrink-0 font-bold text-[#067647]">{t.order_count}x</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </GlassPanel>

        <GlassPanel solid className="lg:col-span-3">
          <h2 className="font-display text-base font-bold text-[#0B3B45]">Live Laboratory Activity</h2>
          <p className="mt-0.5 text-xs text-[#4A6670]">Audit log of recent clinical & billing events</p>
          <div className="mt-4 space-y-2.5">
            {(activities || []).length === 0 ? (
              <p className="text-xs text-[#4A6670]">Activity events will appear as orders and results are saved.</p>
            ) : (
              activities.slice(0, 6).map((act) => (
                <div key={act.id} className="rounded-[12px] border border-[#D6E8EB] bg-[#F4FAFB] px-3 py-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate font-semibold text-[#0B3B45]">{act.title}</span>
                    <span className="font-mono-num shrink-0 text-[11px] text-[#4A6670]">{act.created_at.slice(11, 16)}</span>
                  </div>
                  {act.detail ? <p className="truncate text-[11px] text-[#4A6670]">{act.detail}</p> : null}
                </div>
              ))
            )}
          </div>
        </GlassPanel>
      </div>

      {/* Recent Orders Solid White Table */}
      <GlassPanel solid>
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
          <div>
            <h2 className="font-display text-base font-bold text-[#0B3B45]">Recent Laboratory Orders</h2>
            <p className="text-xs text-[#4A6670]">Click any patient row to enter test values or export their A4 PDF report</p>
          </div>
          <TactileButton variant="secondary" onClick={() => onNavigate('history')}>
            View Full History
          </TactileButton>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#D6E8EB] text-xs font-semibold text-[#4A6670]">
                <th className="py-2.5 pr-4">Lab ID</th>
                <th className="py-2.5 pr-4">Patient</th>
                <th className="py-2.5 pr-4">Ref By</th>
                <th className="py-2.5 pr-4">Date</th>
                <th className="py-2.5 pr-4 text-right">Net Fee</th>
                <th className="py-2.5 pr-4">Status</th>
                <th className="py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D6E8EB]/60">
              {recentOrders.map((ord) => {
                const net = Math.max(0, Number(ord.total_fee || 0) - Number(ord.discount || 0));
                return (
                  <tr key={ord.id} className="h-11 transition-colors hover:bg-[#F4FAFB]">
                    <td className="font-mono-num py-2.5 pr-4 font-semibold text-[#09677E]">{ord.lab_no}</td>
                    <td className="py-2.5 pr-4 font-semibold text-[#0B3B45]">{ord.patient_name}</td>
                    <td className="py-2.5 pr-4 text-[#4A6670]">{ord.ref_by || 'Self'}</td>
                    <td className="font-mono-num py-2.5 pr-4 text-xs text-[#4A6670]">{ord.reporting_date}</td>
                    <td className="font-mono-num py-2.5 pr-4 text-right font-semibold text-[#0B3B45]">Rs. {net.toLocaleString()}</td>
                    <td className="py-2.5 pr-4">
                      <StatusIndicator status={ord.status} />
                    </td>
                    <td className="py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => onOpenOrder(ord.id)}
                        className="cursor-pointer text-xs font-semibold text-[#09677E] hover:underline"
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
