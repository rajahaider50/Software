import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';

export function PageTransition({ children, pageKey }: { children: React.ReactNode; pageKey: string }) {
  return (
    <motion.div
      key={pageKey}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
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
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
          className="font-display text-2xl font-bold tracking-tight text-[#0B3B45] sm:text-[26px]"
        >
          {title}
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, delay: 0.04, ease: [0.22, 1, 0.36, 1] }}
          className="mt-1 text-sm text-[#4A6670]"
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
  variant?: 'primary' | 'accent' | 'secondary' | 'danger' | 'success' | 'ghost';
}) {
  const styles: Record<string, string> = {
    primary: 'bg-[#09677E] text-white hover:bg-[#06333F] shadow-sm shadow-[#09677E]/15',
    accent: 'bg-[#FD7C41] text-[#3A1605] font-bold hover:bg-[#f66f32] shadow-sm shadow-[#FD7C41]/20',
    secondary: 'bg-white text-[#0B3B45] border border-[#D6E8EB] hover:bg-[#F4FAFB] shadow-xs',
    danger: 'bg-white text-[#B42318] border border-[#B42318]/40 hover:bg-[#FEECEB]',
    success: 'bg-[#067647] text-white hover:bg-[#055b37] shadow-sm',
    ghost: 'text-[#4A6670] hover:text-[#0B3B45] hover:bg-white/70',
  };

  return (
    <motion.button
      whileHover={disabled ? undefined : { y: -1 }}
      whileTap={disabled ? undefined : { scale: 0.97 }}
      transition={{ duration: 0.1 }}
      disabled={disabled}
      className={`inline-flex h-[42px] items-center justify-center gap-2 rounded-[14px] px-4 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#22B3BE] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer ${styles[variant]} ${className}`}
      {...(props as Record<string, unknown>)}
    >
      {children}
    </motion.button>
  );
}

export function GlassPanel({
  children,
  className = '',
  solid = false,
}: {
  children: React.ReactNode;
  className?: string;
  solid?: boolean;
}) {
  return (
    <div className={`${solid ? 'solid-panel' : 'glass-surface'} rounded-[20px] p-5 sm:p-6 ${className}`}>
      {children}
    </div>
  );
}

export function AnimatedNumber({
  value,
  prefix = '',
  suffix = '',
}: {
  value: number;
  prefix?: string;
  suffix?: string;
}) {
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setDisplay(value);
      return;
    }
    const start = performance.now();
    const duration = 900;
    let raf = 0;
    function step(now: number) {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(value * eased));
      if (t < 1) raf = window.requestAnimationFrame(step);
    }
    raf = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(raf);
  }, [value]);

  return (
    <>
      {prefix}
      {display.toLocaleString()}
      {suffix}
    </>
  );
}

export function StatusIndicator({
  status,
}: {
  status: 'Completed' | 'Pending' | 'Active' | 'Disabled' | 'Expired' | 'HIGH' | 'LOW' | 'ABNORMAL' | 'NORMAL' | string;
}) {
  const map: Record<string, { style: string; label: string }> = {
    Completed: { style: 'bg-[#E6F6EE] text-[#067647]', label: 'Completed' },
    Active: { style: 'bg-[#E6F6EE] text-[#067647]', label: 'Active' },
    NORMAL: { style: 'bg-[#E6F6EE] text-[#067647]', label: 'Normal' },
    Pending: { style: 'bg-[#FFF4DB] text-[#8A5300]', label: 'Pending' },
    Disabled: { style: 'bg-[#F4FAFB] text-[#4A6670] border border-[#D6E8EB]', label: 'Disabled' },
    Expired: { style: 'bg-[#FEECEB] text-[#B42318]', label: 'Expired' },
    HIGH: { style: 'bg-[#FEECEB] text-[#B42318]', label: 'HIGH' },
    LOW: { style: 'bg-[#EAF0FF] text-[#1D4ED8]', label: 'LOW' },
    ABNORMAL: { style: 'bg-[#FEECEB] text-[#B42318]', label: 'ABNORMAL' },
  };
  const cfg = map[status] || { style: 'bg-[#E6F6EE] text-[#067647]', label: status || 'Normal' };
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold tracking-wide ${cfg.style}`}>
      {cfg.label}
    </span>
  );
}
