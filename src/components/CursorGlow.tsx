import React, { useEffect, useRef, useState } from 'react';

export function CursorGlow({
  enabled,
  suspended,
}: {
  enabled: boolean;
  suspended: boolean;
}) {
  const glowRef = useRef<HTMLDivElement | null>(null);
  const dotRef = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);
  const [hoverInteractive, setHoverInteractive] = useState(false);
  const stateRef = useRef({
    tx: -300,
    ty: -300,
    gx: -300,
    gy: -300,
    dx: -300,
    dy: -300,
    typing: false,
  });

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
        s.dx += (s.tx - s.dx) * 0.28;
        s.dy += (s.ty - s.dy) * 0.28;
        if (glowRef.current) {
          glowRef.current.style.transform = `translate3d(${s.gx}px, ${s.gy}px, 0) translate(-50%, -50%)`;
        }
        if (dotRef.current) {
          dotRef.current.style.transform = `translate3d(${s.dx}px, ${s.dy}px, 0) translate(-50%, -50%)`;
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

  if (!enabled || suspended) return null;

  return (
    <>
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
      <div
        ref={dotRef}
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-0 z-40 h-[7px] w-[7px] rounded-full bg-[#FD7C41] transition-opacity duration-150"
        style={{ opacity: visible ? 0.75 : 0 }}
      />
    </>
  );
}
