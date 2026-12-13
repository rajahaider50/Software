import React from 'react';
import { motion } from 'motion/react';

export function PageTransition({ children, pageKey }: { children: React.ReactNode; pageKey: string }) {
  return (
    <motion.div
      key={pageKey}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-6"
    >
      {children}
    </motion.div>
  );
}

export function AnimatedPageHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <motion.h1
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[26px]"
        >
          {title}
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, delay: 0.04, ease: [0.16, 1, 0.3, 1] }}
          className="mt-1 text-sm text-slate-600"
        >
          {subtitle}
        </motion.p>
      </div>
      {action ? <div className="flex shrink-0 items-center gap-2.5">{action}</div> : null}
    </div>
  );
}

export function TactileButton({
  children,
  variant = 'primary',
  className = '',
  disabled,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'danger' | 'success' | 'ghost';
}) {
  const styles: Record<string, string> = {
    primary: 'bg-[#0B2545] text-white hover:bg-[#133863] shadow-sm shadow-[#0B2545]/15',
    secondary: 'bg-white/90 text-slate-800 border border-slate-200 hover:bg-slate-50 shadow-xs',
    danger: 'bg-red-600 text-white hover:bg-red-700 shadow-sm shadow-red-600/15',
    success: 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm shadow-emerald-600/15',
    ghost: 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80',
  };

  return (
    <motion.button
      whileHover={disabled ? undefined : { y: -1 }}
      whileTap={disabled ? undefined : { scale: 0.97 }}
      transition={{ duration: 0.14 }}
      disabled={disabled}
      className={`inline-flex h-10 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer ${styles[variant]} ${className}`}
      {...(props as Record<string, unknown>)}
    >
      {children}
    </motion.button>
  );
}

export function GlassPanel({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={`glass-surface rounded-2xl p-5 sm:p-6 ${className}`}>{children}</div>;
}

export function StatusIndicator({
  status,
}: {
  status: 'Completed' | 'Pending' | 'Active' | 'Disabled' | 'Expired' | 'HIGH' | 'LOW' | 'ABNORMAL' | string;
}) {
  const map: Record<string, { color: string; label: string }> = {
    Completed: { color: 'text-emerald-700', label: 'Completed' },
    Active: { color: 'text-emerald-700', label: 'Active' },
    Pending: { color: 'text-amber-700', label: 'Pending' },
    Disabled: { color: 'text-slate-500', label: 'Disabled' },
    Expired: { color: 'text-red-700', label: 'Expired' },
    HIGH: { color: 'text-red-700', label: 'HIGH' },
    LOW: { color: 'text-amber-700', label: 'LOW' },
    ABNORMAL: { color: 'text-red-700', label: 'ABNORMAL' },
  };
  const cfg = map[status] || { color: 'text-slate-700', label: status || 'Normal' };
  return <span className={`text-xs font-semibold tracking-wide ${cfg.color}`}>{cfg.label}</span>;
}
