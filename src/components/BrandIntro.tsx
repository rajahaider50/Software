import React, { useEffect, useRef } from 'react';

export function BrandIntro({
  onDone,
  soundEnabled = true,
}: {
  onDone: () => void;
  soundEnabled?: boolean;
}) {
  const doneRef = useRef(false);

  useEffect(() => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      if (!doneRef.current) {
        doneRef.current = true;
        onDone();
      }
      return;
    }

    if (soundEnabled) {
      try {
        const audio = new Audio('/sounds/startup.wav');
        audio.volume = 0.22;
        audio.play().catch(() => {});
      } catch {
        // Autoplay policy can block initial sound before gesture
      }
    }

    const timer = window.setTimeout(() => {
      if (!doneRef.current) {
        doneRef.current = true;
        onDone();
      }
    }, 3150);

    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape' && !doneRef.current) {
        doneRef.current = true;
        window.clearTimeout(timer);
        onDone();
      }
    }
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, [onDone, soundEnabled]);

  function skipNow() {
    if (doneRef.current) return;
    doneRef.current = true;
    onDone();
  }

  return (
    <div
      onClick={skipNow}
      role="button"
      tabIndex={0}
      aria-label="Homigo Care brand intro, click or press Escape to continue"
      className="fixed inset-0 z-[120] flex cursor-pointer flex-col items-center justify-center overflow-hidden bg-[#F4FAFB]"
    >
      <div
        className="pointer-events-none absolute -top-28 -right-20 h-[540px] w-[540px] rounded-full blur-[64px]"
        style={{ background: 'radial-gradient(circle, rgba(34,179,190,0.24), transparent 70%)' }}
      />
      <div
        className="pointer-events-none absolute -bottom-32 -left-20 h-[480px] w-[480px] rounded-full blur-[64px]"
        style={{ background: 'radial-gradient(circle, rgba(253,124,65,0.16), transparent 70%)' }}
      />

      <div className="relative h-[320px] w-[320px] select-none sm:h-[340px] sm:w-[340px]">
        <img
          src="/brand/roof.png"
          alt=""
          className="hc-layer-roof pointer-events-none absolute inset-0 h-full w-full object-contain"
        />
        <img
          src="/brand/hand_left.png"
          alt=""
          className="hc-layer-hand-l pointer-events-none absolute inset-0 h-full w-full object-contain"
        />
        <img
          src="/brand/hand_right.png"
          alt=""
          className="hc-layer-hand-r pointer-events-none absolute inset-0 h-full w-full object-contain"
        />
        <img
          src="/brand/heart.png"
          alt=""
          className="hc-layer-heart pointer-events-none absolute inset-0 h-full w-full object-contain"
        />
        <img
          src="/brand/swoosh.png"
          alt=""
          className="hc-layer-swoosh pointer-events-none absolute inset-0 h-full w-full object-contain"
        />
        <img
          src="/brand/wordmark.png"
          alt="Homigo Care"
          className="hc-layer-wordmark pointer-events-none absolute inset-0 h-full w-full object-contain"
        />
        <img
          src="/brand/tagline.png"
          alt="Because Care Begins at Home"
          className="hc-layer-tagline pointer-events-none absolute inset-0 h-full w-full object-contain"
        />
      </div>

      <span className="mt-4 rounded-full border border-[#D6E8EB] bg-white/80 px-4 py-1.5 text-xs font-semibold text-[#4A6670]">
        Click anywhere or press Esc to continue
      </span>
    </div>
  );
}
