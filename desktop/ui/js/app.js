/* Homigo Care — Main Application Shell & Screen Coordinator */

(() => {
  const icons = () => window.HC_ICONS;
  const bridge = () => window.HC_BRIDGE;
  const motion = () => window.HC_MOTION;
  const core = () => window.HC_SCREENS_CORE;
  const admin = () => window.HC_SCREENS_ADMIN;
  const { h, svgSpan } = core();

  let currentUser = null;
  let currentSettings = {};
  let currentRoute = "dashboard";
  let soundOn = true;

  const NAV_ITEMS = [
    { id: "dashboard", label: "Dashboard", icon: "dashboard", section: "Workspace" },
    { id: "booking", label: "New Booking", icon: "booking", section: "Workspace" },
    { id: "results", label: "Result Entry", icon: "results", section: "Workspace" },
    { id: "patients", label: "Patients & Dues", icon: "patients", section: "Records" },
    { id: "history", label: "Reports History", icon: "history", section: "Records" },
    { id: "tests", label: "Test Catalog", icon: "tests", section: "Clinical Setup" },
    { id: "doctors", label: "Doctors CRM", icon: "doctors", section: "Clinical Setup" },
    { id: "settings", label: "Lab Settings", icon: "settings", section: "System" },
    { id: "keys", label: "Users & Keys", icon: "keys", section: "System", adminOnly: true },
  ];

  const TITLES = {
    dashboard: "Clinical Dashboard",
    booking: "Patient Booking",
    results: "Result Entry & PDF Report",
    patients: "Patients & Pending Dues",
    history: "Reports History & Cash Ledger",
    tests: "Test Catalog & Reference Ranges",
    doctors: "Referring Doctors CRM",
    settings: "Lab Branding & Master Setup",
    keys: "Staff Logins & Secret Keys",
  };

  const appApi = {
    getUser: () => currentUser,
    isSoundOn: () => soundOn,
    navigate: (route, extra = null) => renderRoute(route, extra),
    openOrderResults: (orderId) => renderRoute("results", { orderId }),
    onAuthenticated: (authPayload) => {
      currentUser = authPayload.user;
      currentSettings = authPayload.settings || currentSettings;
      motion().setVfxMode(currentSettings.visual_effects || "Full");
      soundOn = currentSettings.sound_enabled !== 0;
      motion().setSoundEnabled(soundOn);

      if (currentUser && currentUser.must_change_password) {
        core().showForcePasswordModal((updatedUser) => {
          currentUser = updatedUser;
          mountShell();
          renderRoute("dashboard");
        });
      } else {
        mountShell();
        renderRoute("dashboard");
      }
    },
  };

  function mountAuth() {
    motion().setActiveScreen("auth");
    const root = document.getElementById("app-root");
    core().renderAuth(root, appApi);
  }

  function mountShell() {
    const root = document.getElementById("app-root");
    root.innerHTML = "";

    const shell = h("div", { class: "app-shell" });
    const sidebar = h("aside", { class: "sidebar" });

    // Brand header
    sidebar.appendChild(h("div", { class: "sidebar-brand" }, [
      h("div", { class: "sidebar-brand-mark" }, [
        h("img", { src: "assets/brand/logo_mark.png", alt: "Homigo Care", style: "width:100%;height:100%;object-fit:contain;" }),
      ]),
      h("div", {}, [
        h("div", { class: "sidebar-brand-title", text: "HOMIGO CARE" }),
        h("div", { class: "sidebar-brand-sub", text: "Diagnostic Suite v8.0" }),
      ]),
    ]));

    // Nav items
    const navList = h("nav", { class: "sidebar-nav", "aria-label": "Main Navigation" });
    let lastSection = "";
    NAV_ITEMS.forEach((item) => {
      if (item.adminOnly && currentUser?.role !== "Admin") return;
      if (item.section !== lastSection) {
        lastSection = item.section;
        navList.appendChild(h("div", { class: "nav-section-lbl", text: item.section }));
      }
      const btn = h("button", {
        type: "button",
        class: "nav-item",
        "data-route": item.id,
        onclick: () => renderRoute(item.id),
      }, [
        svgSpan(icons()[item.icon](18)),
        h("span", { text: item.label }),
      ]);
      navList.appendChild(btn);
    });
    sidebar.appendChild(navList);

    // Sidebar user footer
    const initials = String(currentUser?.full_name || currentUser?.username || "U").slice(0, 2).toUpperCase();
    sidebar.appendChild(h("div", { class: "sidebar-footer" }, [
      h("div", { class: "user-pill" }, [
        h("div", { style: "display:flex;align-items:center;gap:9px;min-width:0;" }, [
          h("div", { class: "user-avatar", text: initials }),
          h("div", { style: "min-width:0;" }, [
            h("div", { style: "font-size:13px;font-weight:700;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;", text: currentUser?.full_name || "User" }),
            h("div", { style: "font-size:12px;color:rgba(255,255,255,0.7);", text: currentUser?.role || "Operator" }),
          ]),
        ]),
        h("button", {
          type: "button",
          class: "icon-btn",
          style: "width:32px;height:32px;background:rgba(255,255,255,0.12);border-color:rgba(255,255,255,0.2);color:#fff;",
          "aria-label": "Sign Out",
          onclick: async () => {
            await bridge().call("logout");
            currentUser = null;
            mountAuth();
          },
        }, [svgSpan(icons().logout(15))]),
      ]),
    ]));

    // Main column: Top Bar + Page Viewport
    const mainCol = h("div", { class: "main-column" });
    const titleSpan = h("span", { id: "page-title-text", class: "title-wipe", text: TITLES.dashboard });
    const previewBadge = bridge().isPreviewMode()
      ? h("span", { class: "preview-badge", text: "PREVIEW DATA" })
      : null;

    const alertCountSpan = h("span", { class: "badge-count", id: "alert-count", style: "display:none;", text: "0" });
    const soundBtn = h("button", {
      type: "button",
      class: "icon-btn",
      "aria-label": "Toggle Sound",
      onclick: async () => {
        soundOn = !soundOn;
        motion().setSoundEnabled(soundOn);
        soundBtn.innerHTML = "";
        soundBtn.appendChild(svgSpan(soundOn ? icons().volume(18) : icons().mute(18)));
        await bridge().call("save_visual_preferences", currentSettings.visual_effects || "Full", soundOn);
      },
    }, [svgSpan(soundOn ? icons().volume(18) : icons().mute(18))]);

    const topbar = h("header", { class: "topbar" }, [
      h("div", { class: "topbar-left" }, [
        h("div", { class: "page-title-wrap" }, [
          h("h1", { class: "page-title" }, [titleSpan]),
        ]),
        previewBadge,
      ]),
      h("div", { class: "topbar-right" }, [
        h("button", {
          type: "button", class: "search-trigger", "aria-label": "Global Search",
          onclick: () => admin().openSearchModal(appApi),
        }, [
          h("span", { style: "display:inline-flex;align-items:center;gap:8px;" }, [svgSpan(icons().search(16)), h("span", { text: "Quick search..." })]),
          h("span", { class: "kbd-hint", text: "Ctrl+K" }),
        ]),
        h("button", {
          type: "button", class: "icon-btn", "aria-label": "Clinical Alerts",
          onclick: () => admin().openAlertsModal(appApi),
        }, [svgSpan(icons().bell(18)), alertCountSpan]),
        soundBtn,
        h("button", {
          type: "button", class: "btn btn-accent",
          onclick: () => renderRoute("booking"),
        }, [svgSpan(icons().plus(16)), h("span", { text: "New Booking" })]),
      ]),
    ]);

    const viewport = h("main", { id: "page-viewport", class: "page-viewport" });
    mainCol.appendChild(topbar);
    mainCol.appendChild(viewport);

    shell.appendChild(sidebar);
    shell.appendChild(mainCol);
    root.appendChild(shell);

    refreshAlertCount();
  }

  async function refreshAlertCount() {
    const res = await bridge().call("get_notifications");
    const badge = document.getElementById("alert-count");
    if (!badge) return;
    const n = (res.alerts || []).length;
    badge.style.display = n > 0 ? "inline-flex" : "none";
    badge.textContent = String(n);
  }

  async function renderRoute(route, extra = null) {
    currentRoute = route;
    motion().setActiveScreen(route);
    motion().playSound("click");

    document.querySelectorAll(".nav-item").forEach((el) => {
      el.classList.toggle("is-active", el.getAttribute("data-route") === route);
    });

    const tEl = document.getElementById("page-title-text");
    if (tEl) {
      tEl.classList.remove("title-wipe");
      void tEl.offsetWidth;
      tEl.textContent = TITLES[route] || "Homigo Care";
      tEl.classList.add("title-wipe");
    }

    const vp = document.getElementById("page-viewport");
    if (!vp) return;

    switch (route) {
      case "dashboard": await core().renderDashboard(vp, appApi); break;
      case "booking": await core().renderBooking(vp, appApi, extra || {}); break;
      case "results": await core().renderResults(vp, appApi, extra?.orderId || null); break;
      case "patients": await core().renderPatients(vp, appApi); break;
      case "history": await core().renderHistory(vp, appApi); break;
      case "tests": await admin().renderTests(vp, appApi); break;
      case "doctors": await admin().renderDoctors(vp, appApi); break;
      case "settings": await admin().renderSettings(vp, appApi); break;
      case "keys": await admin().renderUsersKeys(vp, appApi); break;
      default: await core().renderDashboard(vp, appApi); break;
    }
    refreshAlertCount();
  }

  // Global keyboard shortcut: Ctrl+K for Search
  window.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      if (currentUser) {
        e.preventDefault();
        admin().openSearchModal(appApi);
      }
    }
  });

  // Boot sequence: load DB during 3.2s brand intro
  window.addEventListener("DOMContentLoaded", async () => {
    motion().initCursorGlow();
    const bootPromise = bridge().call("get_bootstrap_state");

    motion().runIntro(async () => {
      const boot = await bootPromise;
      if (boot && boot.settings) {
        currentSettings = boot.settings;
        motion().setVfxMode(currentSettings.visual_effects || "Full");
        soundOn = currentSettings.sound_enabled !== 0;
        motion().setSoundEnabled(soundOn);
      }
      if (boot && boot.user) {
        appApi.onAuthenticated(boot);
      } else {
        mountAuth();
      }
    });
  });
})();
