/* Homigo Care — Unified Motion, Intro (3.2s), Cursor Glow & Sound Engine */

window.HC_MOTION = (() => {
  let vfxMode = "Full";
  let soundOn = true;
  let activeScreen = "intro";
  let isTyping = false;
  let typingTimer = null;
  let glowEl = null;
  let tx = -300, ty = -300;
  let gx = -300, gy = -300;
  let rafId = null;
  let clickWired = false;

  const sounds = {
    click: "assets/sounds/click.wav",
    success: "assets/sounds/success.wav",
    error: "assets/sounds/error.wav",
    notify: "assets/sounds/notify.wav",
    startup: "assets/sounds/startup.wav",
  };

  function playSound(name) {
    if (!soundOn) return;
    const src = sounds[name];
    if (!src) return;
    try {
      const a = new Audio(src);
      a.volume = 0.25;
      a.play().catch(() => {});
    } catch (_) {}
  }

  function setSoundEnabled(flag) {
    soundOn = !!flag;
  }

  function setVfxMode(mode) {
    vfxMode = ["Full", "Light", "Off"].includes(mode) ? mode : "Full";
    document.body.setAttribute("data-vfx", vfxMode);
  }

  function setActiveScreen(name) {
    activeScreen = name;
    updateGlowVisibility();
  }

  function updateGlowVisibility() {
    if (!glowEl) return;
    const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const hide = reduced || vfxMode !== "Full" || isTyping || activeScreen === "results";
    glowEl.classList.toggle("is-active", !hide && tx > -100);
  }

  function spawnClickBurst(x, y) {
    const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || vfxMode === "Off") return;
    const burst = document.createElement("div");
    burst.className = "hc-click-burst";
    burst.setAttribute("aria-hidden", "true");
    burst.style.left = `${x}px`;
    burst.style.top = `${y}px`;
    burst.innerHTML = '<span class="hc-click-halo"></span><span class="hc-click-ring-outer"></span><span class="hc-click-ring-inner"></span>';
    document.body.appendChild(burst);
    setTimeout(() => burst.remove(), 550);
  }

  function initCursorGlow() {
    if (!clickWired) {
      clickWired = true;
      window.addEventListener("pointerdown", (e) => {
        if (e.button !== 0 && e.pointerType === "mouse") return;
        spawnClickBurst(e.clientX, e.clientY);
      }, { passive: true });
    }

    glowEl = document.getElementById("cursor-glow");
    if (!glowEl) return;

    window.addEventListener("pointermove", (e) => {
      tx = e.clientX;
      ty = e.clientY;
      const target = e.target;
      const interactive = target && target.closest && target.closest("button, a, .kpi-card, .filter-pill, .nav-item");
      glowEl.classList.toggle("is-hover", !!interactive);
      glowEl.classList.toggle("is-edge", window.innerHeight - ty < 68);
      updateGlowVisibility();
    }, { passive: true });

    window.addEventListener("keydown", () => {
      const el = document.activeElement;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT")) {
        isTyping = true;
        updateGlowVisibility();
        clearTimeout(typingTimer);
        typingTimer = setTimeout(() => {
          isTyping = false;
          updateGlowVisibility();
        }, 900);
      }
    }, { passive: true });

    document.addEventListener("visibilitychange", () => {
      if (document.hidden && rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      } else if (!document.hidden && !rafId) {
        rafId = requestAnimationFrame(tick);
      }
    });

    function tick() {
      if (!document.hidden && vfxMode === "Full" && activeScreen !== "results" && !isTyping) {
        gx += (tx - gx) * 0.15;
        gy += (ty - gy) * 0.15;
        glowEl.style.transform = `translate3d(${gx}px, ${gy}px, 0) translate(-50%, -50%)`;
      }
      rafId = requestAnimationFrame(tick);
    }
    rafId = requestAnimationFrame(tick);
  }

  function runIntro(onDone) {
    const overlay = document.getElementById("intro-overlay");
    if (!overlay) {
      onDone();
      return;
    }
    const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      overlay.remove();
      onDone();
      return;
    }

    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      const stage = overlay.querySelector(".intro-stage");
      if (stage) stage.classList.add("to-corner");
      setTimeout(() => {
        overlay.remove();
        onDone();
      }, 360);
    };

    playSound("startup");
    const timer = setTimeout(finish, 2850);
    overlay.addEventListener("click", () => {
      clearTimeout(timer);
      finish();
    });
    const escHandler = (e) => {
      if (e.key === "Escape") {
        window.removeEventListener("keydown", escHandler);
        clearTimeout(timer);
        finish();
      }
    };
    window.addEventListener("keydown", escHandler);
  }

  function animateNumbers(rootEl) {
    const els = (rootEl || document).querySelectorAll("[data-count-to]");
    const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    els.forEach((el) => {
      const target = Number(el.getAttribute("data-count-to") || 0);
      const prefix = el.getAttribute("data-prefix") || "";
      const suffix = el.getAttribute("data-suffix") || "";
      if (reduced || vfxMode === "Off") {
        el.textContent = `${prefix}${Math.round(target).toLocaleString()}${suffix}`;
        return;
      }
      const start = performance.now();
      const dur = 900;
      function frame(now) {
        const t = Math.min(1, (now - start) / dur);
        const eased = 1 - Math.pow(1 - t, 3);
        el.textContent = `${prefix}${Math.round(target * eased).toLocaleString()}${suffix}`;
        if (t < 1) requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    });
  }

  function toast(message, type = "success") {
    const stack = document.getElementById("toast-stack");
    if (!stack) return;
    const item = document.createElement("div");
    item.className = "toast-item";
    const badge = document.createElement("span");
    badge.className = `badge ${type === "error" ? "badge-high" : type === "warning" ? "badge-warning" : "badge-success"}`;
    badge.textContent = type === "error" ? "Alert" : type === "warning" ? "Note" : "Saved";
    const text = document.createElement("span");
    text.textContent = String(message || "");
    item.appendChild(badge);
    item.appendChild(text);
    stack.appendChild(item);
    playSound(type === "error" ? "error" : type === "warning" ? "notify" : "success");
    setTimeout(() => {
      item.style.opacity = "0";
      item.style.transform = "translateY(8px)";
      item.style.transition = "all 180ms ease-out";
      setTimeout(() => item.remove(), 200);
    }, 3400);
  }

  return {
    initCursorGlow,
    runIntro,
    animateNumbers,
    toast,
    playSound,
    setSoundEnabled,
    setVfxMode,
    setActiveScreen,
  };
})();
