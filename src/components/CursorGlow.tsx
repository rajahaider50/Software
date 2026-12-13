import React, { useEffect, useRef, useState } from 'react';

interface ClickBurst {
  id: number;
  x: number;
  y: number;
}

export function CursorGlow({
  enabled,
  suspended,
  clicksEnabled = true,
}: {
  enabled: boolean;
  suspended: boolean;
  clicksEnabled?: boolean;
}) {
  const glowRef = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);
  const [hoverInteractive, setHoverInteractive] = useState(false);
  const [bursts, setBursts] = useState<ClickBurst[]>([]);
  const nextIdRef = useRef(1);
  const stateRef = useRef({
    tx: -300,
    ty: -300,
    gx: -300,
    gy: -300,
    typing: false,
  });

  useEffect(() => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduced || !clicksEnabled) return;

    const timers = new Set<number>();
    function onPointerDown(e: PointerEvent) {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      const id = nextIdRef.current++;
      setBursts((prev) => [...prev.slice(-5), { id, x: e.clientX, y: e.clientY }]);
      const t = window.setTimeout(() => {
        timers.delete(t);
        setBursts((prev) => prev.filter((b) => b.id !== id));
      }, 540);
      timers.add(t);
    }

    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [clicksEnabled]);

  useEffect(() => {
    if (!enabled || suspended) {
      setVisible(false);
      return;
    }
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setVisible(false);
      return;
    }

    let typingTimer: number | undefined;
    let rafId = 0;

    function onMove(e: PointerEvent) {
      stateRef.current.tx = e.clientX;
      stateRef.current.ty = e.clientY;
      const el = e.target as HTMLElement | null;
      const isInteractive = Boolean(el?.closest('button, a, [role="button"]'));
      setHoverInteractive(isInteractive);
      if (!stateRef.current.typing) setVisible(true);
    }

    function onKeyDown() {
      const active = document.activeElement?.tagName;
      if (active === 'INPUT' || active === 'TEXTAREA' || active === 'SELECT') {
        stateRef.current.typing = true;
        setVisible(false);
        window.clearTimeout(typingTimer);
        typingTimer = window.setTimeout(() => {
          stateRef.current.typing = false;
        }, 900);
      }
    }

    function tick() {
      const s = stateRef.current;
      if (!document.hidden && !s.typing) {
        s.gx += (s.tx - s.gx) * 0.15;
        s.gy += (s.ty - s.gy) * 0.15;
        if (glowRef.current) {
          glowRef.current.style.transform = `translate3d(${s.gx}px, ${s.gy}px, 0) translate(-50%, -50%)`;
        }
      }
      rafId = window.requestAnimationFrame(tick);
    }

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('keydown', onKeyDown, { passive: true });
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('keydown', onKeyDown);
      window.clearTimeout(typingTimer);
      window.cancelAnimationFrame(rafId);
    };
  }, [enabled, suspended]);

  return (
    <>
      {enabled && !suspended ? (
        <div
          ref={glowRef}
          aria-hidden="true"
          className="pointer-events-none fixed top-0 left-0 z-40 rounded-full transition-opacity duration-150"
          style={{
            width: hoverInteractive ? 256 : 220,
            height: hoverInteractive ? 256 : 220,
            opacity: visible ? 1 : 0,
            background:
              'radial-gradient(circle, rgba(34, 179, 190, 0.22) 0%, rgba(34, 179, 190, 0.06) 45%, rgba(34, 179, 190, 0) 72%)',
          }}
        />
      ) : null}

      {bursts.map((b) => (
        <div
          key={b.id}
          aria-hidden="true"
          className="hc-click-burst"
          style={{ left: b.x, top: b.y }}
        >
          <span className="hc-click-halo" />
          <span className="hc-click-ring-outer" />
          <span className="hc-click-ring-inner" />
        </div>
      ))}
    </>
  );
}
