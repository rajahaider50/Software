/* Homigo Care — Core Desktop Screens (SCR-02..SCR-07 + Forced Password Change) */

window.HC_SCREENS_CORE = (() => {
  const icons = () => window.HC_ICONS;
  const bridge = () => window.HC_BRIDGE;
  const motion = () => window.HC_MOTION;
  const charts = () => window.HC_CHARTS;

  function h(tag, attrs = {}, children = []) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (k === "class") el.className = v;
      else if (k === "style") el.setAttribute("style", v);
      else if (k === "text") el.textContent = String(v ?? "");
      else if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2).toLowerCase(), v);
      else if (v !== undefined && v !== null) el.setAttribute(k, String(v));
    }
    const list = Array.isArray(children) ? children : [children];
    for (const c of list) {
      if (c === null || c === undefined || c === false) continue;
      el.appendChild(typeof c === "string" || typeof c === "number" ? document.createTextNode(String(c)) : c);
    }
    return el;
  }

  function svgSpan(svgMarkup) {
    const s = document.createElement("span");
    s.style.display = "inline-flex";
    s.style.alignItems = "center";
    s.innerHTML = svgMarkup;
    return s;
  }

  function fmtRs(val) {
    return `Rs. ${Math.round(Number(val || 0)).toLocaleString()}`;
  }

  function flagBadge(flag) {
    const f = String(flag || "").toUpperCase();
    if (f === "HIGH") return h("span", { class: "badge badge-high", text: "HIGH" });
    if (f === "LOW") return h("span", { class: "badge badge-low", text: "LOW" });
    if (f === "ABNORMAL") return h("span", { class: "badge badge-high", text: "ABNORMAL" });
    if (f === "NORMAL") return h("span", { class: "badge badge-success", text: "NORMAL" });
    return h("span", { class: "badge badge-neutral", text: "—" });
  }

  // ── SCR-02: Sign In & Create Account ─────────────────────────
  function renderAuth(container, app) {
    let tab = "signin";
    const screen = h("div", { class: "auth-screen" });
    const win = h("div", { class: "auth-window" });

    const aside = h("aside", { class: "auth-aside" }, [
      h("div", {}, [
        h("div", { style: "display:flex;align-items:center;gap:12px;margin-bottom:20px;background:rgba(255,255,255,0.96);padding:12px 14px;border-radius:16px;box-shadow:0 8px 20px rgba(0,0,0,0.16);" }, [
          h("img", { src: "assets/brand/logo_mark.png", alt: "Homigo Care Logo", style: "width:52px;height:52px;object-fit:contain;flex-shrink:0;" }),
          h("div", { style: "min-width:0;display:flex;flex-direction:column;gap:5px;" }, [
            h("img", { src: "assets/brand/wordmark.png", alt: "HOMIGO CARE", style: "height:18px;width:auto;max-width:100%;object-fit:contain;object-position:left;" }),
            h("img", { src: "assets/brand/tagline.png", alt: "Because Care Begins at Home", style: "height:12px;width:auto;max-width:100%;object-fit:contain;object-position:left;" }),
          ]),
        ]),
        h("h2", { style: "margin:0 0 8px;font-size:21px;font-weight:700;line-height:1.25;color:#fff;", text: "Diagnostic Lab Suite v8.0" }),
        h("p", { style: "margin:0;font-size:13px;line-height:1.55;color:rgba(255,255,255,0.78);", text: "Offline clinical laboratory billing, automated flagging, doctors referral CRM, and high-precision A4 reporting." }),
      ]),
      h("div", { class: "auth-ecg-wrap" }, [
        h("div", { style: "display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;" }, [
          h("span", { style: "font-size:12px;font-weight:600;color:rgba(255,255,255,0.86);", text: "Local SQLite Engine" }),
          h("span", { style: "font-size:12px;font-weight:600;color:#22B3BE;", text: "Offline Ready" }),
        ]),
        svgSpan('<svg width="240" height="32" viewBox="0 0 240 32" fill="none"><path class="ecg-line" d="M0 18 L52 18 L64 18 L72 6 L82 28 L92 4 L100 22 L110 18 L240 18" stroke="#22B3BE" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'),
      ]),
    ]);

    const pane = h("div", { class: "auth-form-pane" });

    function drawForm() {
      pane.innerHTML = "";
      const tabs = h("div", { class: "pill-row", style: "margin-bottom:20px;" }, [
        h("button", { type: "button", class: `filter-pill ${tab === "signin" ? "is-active" : ""}`, text: "Sign In", onclick: () => { tab = "signin"; drawForm(); } }),
        h("button", { type: "button", class: `filter-pill ${tab === "signup" ? "is-active" : ""}`, text: "Create Staff Account", onclick: () => { tab = "signup"; drawForm(); } }),
      ]);

      const notice = h("div", { style: "display:none;padding:10px 12px;border-radius:10px;font-size:13px;font-weight:600;margin-bottom:14px;" });
      const showNotice = (msg, ok = false) => {
        notice.style.display = "block";
        notice.style.background = ok ? "var(--hc-success-soft)" : "var(--hc-high-soft)";
        notice.style.color = ok ? "var(--hc-success)" : "var(--hc-high)";
        notice.textContent = msg;
      };

      if (tab === "signin") {
        const uInput = h("input", { class: "input", type: "text", placeholder: "Enter your username", autocomplete: "username" });
        const pInput = h("input", { class: "input", type: "password", placeholder: "Enter your password", autocomplete: "current-password", style: "padding-right:64px;" });
        const togglePwBtn = h("button", {
          type: "button",
          class: "btn btn-quiet btn-sm",
          style: "position:absolute;right:4px;top:50%;transform:translateY(-50%);height:30px;padding:0 9px;font-size:11px;",
          text: "Show",
          onclick: () => {
            const isHidden = pInput.type === "password";
            pInput.type = isHidden ? "text" : "password";
            togglePwBtn.textContent = isHidden ? "Hide" : "Show";
          },
        });
        const pwWrap = h("div", { style: "position:relative;" }, [pInput, togglePwBtn]);
        const quickRow = h("div", {
          style: "display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 10px;border-radius:10px;background:var(--hc-canvas);border:1px solid var(--hc-border);font-size:12px;",
        }, [
          h("span", { style: "color:var(--hc-ink-soft);" }, [
            "Default Admin: ",
            h("strong", { class: "mono", style: "color:var(--hc-ink);", text: "admin / 1234" }),
          ]),
          h("div", { style: "display:flex;gap:6px;" }, [
            h("button", {
              type: "button", class: "btn btn-quiet btn-sm", style: "height:26px;padding:0 10px;font-size:11px;", text: "Fill Admin",
              onclick: () => { uInput.value = "admin"; pInput.value = "1234"; notice.style.display = "none"; },
            }),
            h("button", {
              type: "button", class: "btn btn-quiet btn-sm", style: "height:26px;padding:0 10px;font-size:11px;", text: "Fill Staff",
              onclick: () => { uInput.value = "staff"; pInput.value = "1234"; notice.style.display = "none"; },
            }),
          ]),
        ]);
        const submitBtn = h("button", { type: "submit", class: "btn btn-primary", style: "width:100%;margin-top:8px;" }, [
          svgSpan(icons().lock(16)),
          h("span", { text: "Sign In to Laboratory" }),
        ]);

        const form = h("form", {
          style: "display:flex;flex-direction:column;gap:14px;",
          onsubmit: async (e) => {
            e.preventDefault();
            submitBtn.disabled = true;
            const res = await bridge().call("login", uInput.value, pInput.value);
            submitBtn.disabled = false;
            if (!res.ok) {
              uInput.classList.add("is-invalid");
              pInput.classList.add("is-invalid");
              setTimeout(() => { uInput.classList.remove("is-invalid"); pInput.classList.remove("is-invalid"); }, 350);
              showNotice(res.error || "Sign in failed.");
              motion().playSound("error");
              return;
            }
            motion().playSound("success");
            app.onAuthenticated(res);
          },
        }, [
          h("div", {}, [
            h("h1", { style: "margin:0 0 4px;font-size:24px;font-weight:700;", text: "Welcome back" }),
            h("p", { style: "margin:0;color:var(--hc-ink-soft);font-size:14px;", text: "Sign in with your assigned laboratory credentials." }),
          ]),
          notice,
          h("div", { class: "field-group" }, [h("label", { class: "field-label", text: "Staff Username" }), uInput]),
          h("div", { class: "field-group" }, [h("label", { class: "field-label", text: "Password" }), pwWrap]),
          quickRow,
          submitBtn,
        ]);

        pane.appendChild(tabs);
        pane.appendChild(form);
        setTimeout(() => uInput.focus(), 60);
      } else {
        const fInput = h("input", { class: "input", type: "text", placeholder: "Full Name (e.g. Bilal Ahmed)" });
        const uInput = h("input", { class: "input", type: "text", placeholder: "Username (min 3 characters)" });
        const pInput = h("input", { class: "input", type: "password", placeholder: "Password (min 6 characters)" });
        const regBtn = h("button", { type: "submit", class: "btn btn-accent", style: "width:100%;margin-top:6px;", text: "Request Staff Account" });

        const form = h("form", {
          style: "display:flex;flex-direction:column;gap:12px;",
          onsubmit: async (e) => {
            e.preventDefault();
            regBtn.disabled = true;
            const res = await bridge().call("register", fInput.value, uInput.value, pInput.value);
            regBtn.disabled = false;
            if (!res.ok) {
              showNotice(res.error || "Registration failed.");
              motion().playSound("error");
              return;
            }
            motion().playSound("notify");
            tab = "signin";
            drawForm();
            const infoBanner = pane.querySelector("form div:nth-child(2)");
            if (infoBanner) {
              infoBanner.style.display = "block";
              infoBanner.style.background = "var(--hc-warning-soft)";
              infoBanner.style.color = "var(--hc-warning)";
              infoBanner.textContent = res.message;
            }
          },
        }, [
          h("div", {}, [
            h("h1", { style: "margin:0 0 4px;font-size:24px;font-weight:700;", text: "Create Staff Account" }),
            h("p", { style: "margin:0;color:var(--hc-ink-soft);font-size:13px;", text: "New Operator accounts remain inactive until an Administrator approves them." }),
          ]),
          notice,
          h("div", { class: "field-group" }, [h("label", { class: "field-label", text: "Full Name" }), fInput]),
          h("div", { class: "field-group" }, [h("label", { class: "field-label", text: "Username" }), uInput]),
          h("div", { class: "field-group" }, [h("label", { class: "field-label", text: "Password" }), pInput]),
          regBtn,
        ]);

        pane.appendChild(tabs);
        pane.appendChild(form);
      }
    }

    drawForm();
    win.appendChild(aside);
    win.appendChild(pane);
    screen.appendChild(win);
    container.innerHTML = "";
    container.appendChild(screen);
  }

  // ── Forced Password Rotation Modal for default '1234' accounts ─
  function showForcePasswordModal(onComplete) {
    const backdrop = h("div", { class: "modal-backdrop" });
    const np1 = h("input", { class: "input", type: "password", placeholder: "New password (min 6 characters)" });
    const np2 = h("input", { class: "input", type: "password", placeholder: "Confirm new password" });
    const err = h("div", { style: "display:none;color:var(--hc-high);font-size:13px;font-weight:600;" });
    const saveBtn = h("button", { type: "submit", class: "btn btn-primary", style: "width:100%;", text: "Update Password & Continue" });

    const box = h("div", { class: "modal-box", style: "width:440px;padding:24px;" }, [
      h("div", { style: "display:flex;align-items:center;gap:10px;margin-bottom:8px;" }, [
        h("span", { class: "badge badge-warning", text: "Security Required" }),
      ]),
      h("h2", { style: "margin:0 0 6px;font-size:20px;font-weight:700;", text: "Change Default Password" }),
      h("p", { style: "margin:0 0 16px;font-size:13px;color:var(--hc-ink-soft);", text: "Default starter accounts must set a new private password before entering patient records." }),
      h("form", {
        style: "display:flex;flex-direction:column;gap:12px;",
        onsubmit: async (e) => {
          e.preventDefault();
          if (np1.value.length < 6) {
            err.style.display = "block";
            err.textContent = "Password must be at least 6 characters.";
            return;
          }
          if (np1.value !== np2.value) {
            err.style.display = "block";
            err.textContent = "Passwords do not match.";
            return;
          }
          saveBtn.disabled = true;
          const res = await bridge().call("change_my_password", np1.value);
          saveBtn.disabled = false;
          if (!res.ok) {
            err.style.display = "block";
            err.textContent = res.error || "Failed to update password.";
            return;
          }
          backdrop.remove();
          motion().toast("Password secured with salted scrypt.");
          onComplete(res.user);
        },
      }, [
        err,
        h("div", { class: "field-group" }, [h("label", { class: "field-label", text: "New Password" }), np1]),
        h("div", { class: "field-group" }, [h("label", { class: "field-label", text: "Confirm Password" }), np2]),
        saveBtn,
      ]),
    ]);
    backdrop.appendChild(box);
    document.body.appendChild(backdrop);
    setTimeout(() => np1.focus(), 60);
  }

  // ── SCR-03: Clinical Dashboard ───────────────────────────────
  async function renderDashboard(container, app) {
    container.innerHTML = "";
    const wrap = h("div", { class: "page-stagger", style: "display:flex;flex-direction:column;gap:16px;" });
    const res = await bridge().call("get_dashboard");
    if (!res.ok) {
      wrap.appendChild(h("div", { class: "solid-card", text: res.error || "Unable to load dashboard." }));
      container.appendChild(wrap);
      return;
    }
    const d = res.data;

    // Row 1: 4 Frosted Glass Hero KPI Cards (148px height)
    const kpiGrid = h("div", { class: "kpi-grid" }, [
      h("div", { class: "kpi-card" }, [
        h("div", { class: "kpi-top" }, [
          h("span", { class: "kpi-lbl", text: "Total Lab Orders" }),
          h("span", { class: "kpi-icon-box" }, [svgSpan(icons().booking(18))]),
        ]),
        h("div", { class: "kpi-val tabular", "data-count-to": d.total_orders, text: "0" }),
        h("div", { class: "kpi-sub" }, [
          h("span", { class: "badge badge-success", text: `${d.completed} Done` }),
          h("span", { text: `${d.pending} Pending` }),
        ]),
      ]),
      h("div", { class: "kpi-card" }, [
        h("div", { class: "kpi-top" }, [
          h("span", { class: "kpi-lbl", text: "Net Billed Revenue" }),
          h("span", { class: "kpi-icon-box" }, [svgSpan(icons().wallet(18))]),
        ]),
        h("div", { class: "kpi-val tabular", "data-count-to": Math.round(d.net_billing), "data-prefix": "Rs. ", text: "Rs. 0" }),
        h("div", { class: "kpi-sub" }, [
          h("span", { class: "badge badge-neutral", text: `${d.target_pct}% of target` }),
        ]),
      ]),
      h("div", { class: "kpi-card" }, [
        h("div", { class: "kpi-top" }, [
          h("span", { class: "kpi-lbl", text: "Collected Cash" }),
          h("span", { class: "kpi-icon-box", style: "background:var(--hc-success-soft);color:var(--hc-success);" }, [svgSpan(icons().check(18))]),
        ]),
        h("div", { class: "kpi-val tabular", "data-count-to": Math.round(d.collected), "data-prefix": "Rs. ", text: "Rs. 0" }),
        h("div", { class: "kpi-sub" }, [
          h("span", { class: d.pending_due > 0 ? "badge badge-warning" : "badge badge-success", text: `Due: ${fmtRs(d.pending_due)}` }),
        ]),
      ]),
      h("div", { class: "kpi-card" }, [
        h("div", { class: "kpi-top" }, [
          h("span", { class: "kpi-lbl", text: "Clinical Flags & CRM" }),
          h("span", { class: "kpi-icon-box", style: d.abnormal_flags > 0 ? "background:var(--hc-high-soft);color:var(--hc-high);" : "" }, [svgSpan(icons().alert(18))]),
        ]),
        h("div", { class: "kpi-val tabular", "data-count-to": d.abnormal_flags, text: "0" }),
        h("div", { class: "kpi-sub" }, [
          h("span", { text: `${d.active_doctors} Active Doctors · ${d.tests_count} Tests` }),
        ]),
      ]),
    ]);
    wrap.appendChild(kpiGrid);

    // Row 2: Main 2-column content + 305px Right Rail
    const split = h("div", { class: "dash-split" });
    const leftCol = h("div", { style: "display:flex;flex-direction:column;gap:16px;" });

    const chartsRow = h("div", { class: "grid-2" });
    const revBox = h("div", { class: "chart-card" }, [
      h("div", { style: "display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;" }, [
        h("div", {}, [
          h("h3", { style: "margin:0;font-size:16px;font-weight:700;", text: "10-Day Revenue & Moving Avg" }),
          h("div", { style: "font-size:12px;color:var(--hc-ink-soft);", text: "Hover points for daily summary" }),
        ]),
        h("span", { class: "badge badge-neutral", text: "Real DB" }),
      ]),
    ]);
    const revPlot = h("div", {});
    revBox.appendChild(revPlot);

    const catBox = h("div", { class: "chart-card" }, [
      h("div", { style: "display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;" }, [
        h("div", {}, [
          h("h3", { style: "margin:0;font-size:16px;font-weight:700;", text: "Top Test Categories" }),
          h("div", { style: "font-size:12px;color:var(--hc-ink-soft);", text: "By completed & active orders" }),
        ]),
        h("span", { class: "badge badge-neutral", text: `${d.tests_count} Catalog` }),
      ]),
    ]);
    const catPlot = h("div", {});
    catBox.appendChild(catPlot);
    chartsRow.appendChild(revBox);
    chartsRow.appendChild(catBox);
    leftCol.appendChild(chartsRow);

    // Recent Orders Table (Solid white)
    const tableCard = h("div", { class: "solid-card", style: "padding:16px 20px;" }, [
      h("div", { style: "display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;" }, [
        h("h3", { style: "margin:0;font-size:16px;font-weight:700;", text: "Recent Laboratory Orders" }),
        h("button", { type: "button", class: "btn btn-quiet btn-sm", text: "Open Ledger", onclick: () => app.navigate("history") }),
      ]),
    ]);
    const tblWrap = h("div", { class: "table-wrap" });
    const tbl = h("table", { class: "data-table" }, [
      h("thead", {}, [
        h("tr", {}, [
          h("th", { text: "Lab ID" }),
          h("th", { text: "Patient" }),
          h("th", { text: "Referred By" }),
          h("th", { text: "Net Fee" }),
          h("th", { text: "Status" }),
          h("th", { text: "Action" }),
        ]),
      ]),
      h("tbody", {}, (d.recent_orders || []).length === 0
        ? [h("tr", {}, [h("td", { colspan: "6", style: "text-align:center;color:var(--hc-ink-soft);", text: "No orders recorded yet. Click + New Booking to start." })])]
        : d.recent_orders.map((o) => {
          const net = Math.max(0, Number(o.total_fee || 0) - Number(o.discount || 0));
          return h("tr", {}, [
            h("td", { class: "mono", style: "font-weight:600;", text: o.lab_no }),
            h("td", { style: "font-weight:600;", text: o.patient_name }),
            h("td", { style: "color:var(--hc-ink-soft);", text: o.ref_by || "Self" }),
            h("td", { class: "mono", text: fmtRs(net) }),
            h("td", {}, [h("span", { class: `badge ${o.status === "Completed" ? "badge-success" : "badge-warning"}`, text: o.status })]),
            h("td", {}, [
              h("button", { type: "button", class: "btn btn-quiet btn-sm", text: "Results", onclick: () => app.openOrderResults(o.id) }),
            ]),
          ]);
        })
      ),
    ]);
    tblWrap.appendChild(tbl);
    tableCard.appendChild(tblWrap);
    leftCol.appendChild(tableCard);

    // Right Rail (305px)
    const rail = h("div", { style: "display:flex;flex-direction:column;gap:16px;" });
    const donutCard = h("div", { class: "solid-card" }, [
      h("h3", { style: "margin:0 0 12px;font-size:16px;font-weight:700;", text: "Order Delivery Status" }),
    ]);
    const donutPlot = h("div", {});
    donutCard.appendChild(donutPlot);
    donutCard.appendChild(h("div", { style: "display:flex;justify-content:space-around;margin-top:12px;font-size:13px;" }, [
      h("span", { text: `Completed: ${d.completed}` }),
      h("span", { text: `Pending: ${d.pending}` }),
    ]));

    const calCard = h("div", { class: "solid-card" });
    const docCard = h("div", { class: "solid-card" }, [
      h("h3", { style: "margin:0 0 10px;font-size:16px;font-weight:700;", text: "Top Referring Doctors" }),
      h("div", { style: "display:flex;flex-direction:column;gap:10px;" }, (d.top_doctors || []).slice(0, 4).map((doc) =>
        h("div", { style: "display:flex;justify-content:space-between;align-items:center;font-size:13px;padding:6px 0;border-bottom:1px solid #EEF5F7;" }, [
          h("div", {}, [
            h("div", { style: "font-weight:600;", text: doc.name }),
            h("div", { style: "font-size:12px;color:var(--hc-ink-soft);", text: `${doc.count} referrals` }),
          ]),
          h("span", { class: "mono", style: "font-weight:600;", text: fmtRs(doc.revenue) }),
        ])
      )),
    ]);

    const actCard = h("div", { class: "solid-card" }, [
      h("h3", { style: "margin:0 0 10px;font-size:16px;font-weight:700;", text: "Live Lab Activity" }),
      h("div", { style: "display:flex;flex-direction:column;gap:8px;" }, (d.activities || []).slice(0, 5).map((a) =>
        h("div", { style: "font-size:12px;padding:6px 8px;border-radius:10px;background:var(--hc-canvas);" }, [
          h("div", { style: "font-weight:600;color:var(--hc-ink);", text: a.title }),
          h("div", { style: "color:var(--hc-ink-soft);", text: a.detail || a.actor }),
        ])
      )),
    ]);

    rail.appendChild(donutCard);
    rail.appendChild(calCard);
    rail.appendChild(docCard);
    rail.appendChild(actCard);

    split.appendChild(leftCol);
    split.appendChild(rail);
    wrap.appendChild(split);
    container.appendChild(wrap);

    charts().renderRevenueChart(revPlot, d.trend);
    charts().renderCategoryBars(catPlot, d.categories);
    charts().renderDonut(donutPlot, d.completed, d.pending);
    charts().renderCalendar(calCard, d.dates_with_orders);
    motion().animateNumbers(wrap);
  }

  // ── SCR-04: Patient Booking ──────────────────────────────────
  async function renderBooking(container, app, prefill = {}) {
    container.innerHTML = "";
    const [labRes, docRes, tstRes] = await Promise.all([
      bridge().call("next_lab_no"),
      bridge().call("list_doctors", "", "All"),
      bridge().call("list_tests"),
    ]);
    const doctors = (docRes.doctors || []);
    const catalog = (tstRes.tests || []);
    const selectedIds = new Set();
    const customFees = new Map();
    let catFilter = "All";
    let searchQ = "";
    let genderVal = prefill.gender || "Male";
    let specimenVal = "Blood";

    const today = new Date();
    const dmy = `${String(today.getDate()).padStart(2, "0")}-${String(today.getMonth() + 1).padStart(2, "0")}-${today.getFullYear()}`;

    const labNoIn = h("input", { class: "input mono", value: labRes.lab_no || "01/26" });
    const nameIn = h("input", { class: "input", placeholder: "Full patient name", value: prefill.patient_name || "" });
    const ageIn = h("input", { class: "input", placeholder: "e.g. 34 Y", value: prefill.age_text || "" });
    const phoneIn = h("input", { class: "input", placeholder: "0300-0000000", value: prefill.phone || "" });
    const colDateIn = h("input", { class: "input mono", value: dmy });
    const repDateIn = h("input", { class: "input mono", value: dmy });

    const docSelect = h("select", { class: "select" });
    function populateDocs(pickName) {
      docSelect.innerHTML = "";
      doctors.forEach((d) => {
        const opt = h("option", { value: d.name, text: d.name });
        if (pickName && d.name === pickName) opt.selected = true;
        docSelect.appendChild(opt);
      });
    }
    populateDocs(prefill.ref_by || "Self");

    const genderRow = h("div", { class: "pill-row" });
    ["Male", "Female", "Child"].forEach((g) => {
      const btn = h("button", {
        type: "button", class: `filter-pill ${genderVal === g ? "is-active" : ""}`, text: g,
        onclick: () => {
          genderVal = g;
          genderRow.querySelectorAll(".filter-pill").forEach((b) => b.classList.toggle("is-active", b.textContent === g));
        },
      });
      genderRow.appendChild(btn);
    });

    const specRow = h("div", { class: "pill-row" });
    ["Blood", "Urine", "Stool", "Semen", "Sputum", "Pus", "Swab"].forEach((s) => {
      const btn = h("button", {
        type: "button", class: `filter-pill ${specimenVal === s ? "is-active" : ""}`, text: s,
        onclick: () => {
          specimenVal = s;
          specRow.querySelectorAll(".filter-pill").forEach((b) => b.classList.toggle("is-active", b.textContent === s));
        },
      });
      specRow.appendChild(btn);
    });

    const discIn = h("input", { class: "input mono", type: "number", min: "0", value: "0" });
    const paidIn = h("input", { class: "input mono", type: "number", min: "0", value: "0" });
    let paidManuallyEdited = false;
    paidIn.addEventListener("input", () => { paidManuallyEdited = true; updateTotals(false); });
    discIn.addEventListener("input", () => updateTotals(false));

    const grossLbl = h("strong", { class: "mono", text: "Rs. 0" });
    const netLbl = h("strong", { class: "mono", style: "font-size:18px;color:var(--hc-primary);", text: "Rs. 0" });
    const dueLbl = h("strong", { class: "mono", text: "Rs. 0" });
    const selListEl = h("div", { style: "display:flex;flex-direction:column;gap:8px;max-height:220px;overflow-y:auto;" });
    const selCountHdr = h("h3", { style: "margin:0;font-size:15px;font-weight:700;", text: "Selected Tests (0)" });

    function getPickedTests() {
      return catalog.filter((t) => selectedIds.has(t.id)).map((t) => ({
        id: t.id,
        test_name: t.test_name,
        fee: Math.max(0, customFees.has(t.id) ? Number(customFees.get(t.id) || 0) : Number(t.fee || 0)),
      }));
    }

    function updateTotals(rebuildList = true) {
      const picked = getPickedTests();
      const gross = picked.reduce((s, t) => s + t.fee, 0);
      const disc = Math.max(0, Math.min(gross, Number(discIn.value || 0)));
      const net = Math.max(0, gross - disc);
      if (!paidManuallyEdited) paidIn.value = String(Math.round(net));
      const paid = Math.max(0, Math.min(net, Number(paidIn.value || 0)));
      const due = Math.max(0, net - paid);
      grossLbl.textContent = fmtRs(gross);
      netLbl.textContent = fmtRs(net);
      dueLbl.textContent = fmtRs(due);
      dueLbl.style.color = due > 0 ? "var(--hc-high)" : "var(--hc-success)";
      selCountHdr.textContent = `Selected Tests (${picked.length})`;

      if (!rebuildList) return;
      selListEl.innerHTML = "";
      if (picked.length === 0) {
        selListEl.appendChild(h("div", { style: "color:var(--hc-ink-soft);font-size:13px;padding:12px 0;", text: "Click tests from the catalog on the right to add them." }));
      } else {
        picked.forEach((t) => {
          const feeEdit = h("input", {
            class: "input mono",
            type: "number",
            min: "0",
            value: String(Math.round(t.fee)),
            style: "width:96px;height:30px;text-align:right;font-weight:700;",
          });
          feeEdit.addEventListener("input", () => {
            customFees.set(t.id, Math.max(0, Number(feeEdit.value || 0)));
            updateTotals(false);
          });
          selListEl.appendChild(h("div", { style: "display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 10px;border:1px solid var(--hc-border);border-radius:10px;background:var(--hc-canvas);" }, [
            h("div", { style: "font-size:13px;font-weight:600;flex:1;", text: t.test_name }),
            feeEdit,
            h("button", { type: "button", class: "btn btn-quiet btn-sm", text: "Remove", onclick: () => { selectedIds.delete(t.id); customFees.delete(t.id); renderCatalogList(); updateTotals(true); } }),
          ]));
        });
      }
    }

    const searchIn = h("input", { class: "input", placeholder: "Search tests by name or code..." });
    const catRow = h("div", { class: "pill-row" });
    const cats = ["All", ...Array.from(new Set(catalog.map((t) => t.category || "General")))];
    const catalogContainer = h("div", { style: "display:flex;flex-direction:column;gap:8px;max-height:460px;overflow-y:auto;" });

    function renderCategoryChips() {
      catRow.innerHTML = "";
      cats.forEach((c) => {
        catRow.appendChild(h("button", {
          type: "button", class: `filter-pill ${catFilter === c ? "is-active" : ""}`, text: c,
          onclick: () => { catFilter = c; renderCategoryChips(); renderCatalogList(); },
        }));
      });
    }

    function renderCatalogList() {
      catalogContainer.innerHTML = "";
      const lq = searchQ.toLowerCase().trim();
      const filtered = catalog.filter((t) =>
        (catFilter === "All" || (t.category || "General") === catFilter) &&
        (!lq || `${t.test_code} ${t.test_name} ${t.category}`.toLowerCase().includes(lq))
      );
      filtered.forEach((t) => {
        const picked = selectedIds.has(t.id);
        catalogContainer.appendChild(h("div", {
          style: `display:flex;justify-content:space-between;align-items:center;padding:10px 12px;border-radius:12px;border:1px solid ${picked ? "var(--hc-primary)" : "var(--hc-border)"};background:${picked ? "var(--hc-aqua-soft)" : "var(--hc-surface)"};cursor:pointer;`,
          onclick: () => {
            if (picked) { selectedIds.delete(t.id); customFees.delete(t.id); }
            else { selectedIds.add(t.id); customFees.set(t.id, Number(t.fee || 0)); }
            renderCatalogList();
            updateTotals(true);
          },
        }, [
          h("div", {}, [
            h("div", { style: "font-weight:600;font-size:14px;", text: t.test_name }),
            h("div", { style: "font-size:12px;color:var(--hc-ink-soft);", text: `${t.test_code} · ${t.category} · ${(t.parameters || []).length} params` }),
          ]),
          h("div", { style: "display:flex;align-items:center;gap:10px;" }, [
            h("span", { class: "mono", style: "font-weight:700;", text: fmtRs(t.fee) }),
            h("span", { class: `badge ${picked ? "badge-success" : "badge-neutral"}`, text: picked ? "Added" : "Add" }),
          ]),
        ]));
      });
    }

    searchIn.addEventListener("input", () => { searchQ = searchIn.value; renderCatalogList(); });

    const leftForm = h("div", { class: "solid-card", style: "display:flex;flex-direction:column;gap:14px;" }, [
      h("div", { style: "display:flex;justify-content:space-between;align-items:center;" }, [
        h("h3", { style: "margin:0;font-size:16px;font-weight:700;", text: "Patient & Specimen Details" }),
        h("button", {
          type: "button", class: "btn btn-quiet btn-sm", text: "+ Quick Doctor",
          onclick: () => window.HC_SCREENS_ADMIN.openQuickDoctorModal((newName) => {
            doctors.push({ name: newName });
            populateDocs(newName);
          }),
        }),
      ]),
      h("div", { class: "grid-2" }, [
        h("div", { class: "field-group" }, [h("label", { class: "field-label", text: "Lab ID" }), labNoIn]),
        h("div", { class: "field-group" }, [h("label", { class: "field-label", text: "Patient Name *" }), nameIn]),
      ]),
      h("div", { class: "grid-3" }, [
        h("div", { class: "field-group" }, [h("label", { class: "field-label", text: "Age" }), ageIn]),
        h("div", { class: "field-group" }, [h("label", { class: "field-label", text: "Phone" }), phoneIn]),
        h("div", { class: "field-group" }, [h("label", { class: "field-label", text: "Referred By" }), docSelect]),
      ]),
      h("div", { class: "grid-2" }, [
        h("div", { class: "field-group" }, [h("label", { class: "field-label", text: "Gender" }), genderRow]),
        h("div", { class: "field-group" }, [h("label", { class: "field-label", text: "Specimen" }), specRow]),
      ]),
      h("div", { class: "grid-2" }, [
        h("div", { class: "field-group" }, [h("label", { class: "field-label", text: "Collection Date" }), colDateIn]),
        h("div", { class: "field-group" }, [h("label", { class: "field-label", text: "Reporting Date" }), repDateIn]),
      ]),
      selCountHdr,
      selListEl,
      h("div", { style: "border-top:1px solid var(--hc-border);padding-top:12px;display:grid;grid-template-columns:repeat(3,1fr);gap:10px;" }, [
        h("div", {}, [h("div", { class: "field-label", text: "Gross Fee" }), grossLbl]),
        h("div", { class: "field-group" }, [h("label", { class: "field-label", text: "Discount (Rs.)" }), discIn]),
        h("div", { class: "field-group" }, [h("label", { class: "field-label", text: "Paid Today (Rs.)" }), paidIn]),
      ]),
      h("div", { style: "display:flex;justify-content:space-between;align-items:center;padding:12px 14px;background:var(--hc-canvas);border-radius:12px;" }, [
        h("div", {}, [h("span", { class: "field-label", text: "Net Payable: " }), netLbl]),
        h("div", {}, [h("span", { class: "field-label", text: "Balance Due: " }), dueLbl]),
      ]),
      h("div", { style: "display:flex;gap:10px;flex-wrap:wrap;" }, [
        h("button", {
          type: "button", class: "btn btn-accent", style: "flex:1;", text: "Save Booking & Open Results",
          onclick: async () => {
            if (!nameIn.value.trim()) { nameIn.classList.add("is-invalid"); motion().toast("Enter patient name.", "error"); return; }
            if (selectedIds.size === 0) { motion().toast("Select at least 1 test.", "error"); return; }
            const pickedPayload = getPickedTests();
            const res = await bridge().call("create_order", {
              lab_no: labNoIn.value.trim(), patient_name: nameIn.value.trim(), age_text: ageIn.value.trim(),
              gender: genderVal, phone: phoneIn.value.trim(), ref_by: docSelect.value, specimen: specimenVal,
              collection_date: colDateIn.value.trim(), reporting_date: repDateIn.value.trim(),
              discount: Number(discIn.value || 0), paid_amount: Number(paidIn.value || 0),
              test_ids: pickedPayload.map((x) => x.id),
              tests: pickedPayload.map((x) => ({ id: x.id, fee: x.fee })),
            });
            if (!res.ok) { motion().toast(res.error || "Failed to save booking.", "error"); return; }
            motion().toast(`Booking saved (${res.data.lab_no})`);
            app.openOrderResults(res.data.id);
          },
        }),
        h("button", {
          type: "button", class: "btn btn-primary", text: "Save & 80mm Receipt",
          onclick: async () => {
            if (!nameIn.value.trim() || selectedIds.size === 0) { motion().toast("Patient name and tests required.", "error"); return; }
            const pickedPayload = getPickedTests();
            const res = await bridge().call("create_order", {
              lab_no: labNoIn.value.trim(), patient_name: nameIn.value.trim(), age_text: ageIn.value.trim(),
              gender: genderVal, phone: phoneIn.value.trim(), ref_by: docSelect.value, specimen: specimenVal,
              collection_date: colDateIn.value.trim(), reporting_date: repDateIn.value.trim(),
              discount: Number(discIn.value || 0), paid_amount: Number(paidIn.value || 0),
              test_ids: pickedPayload.map((x) => x.id),
              tests: pickedPayload.map((x) => ({ id: x.id, fee: x.fee })),
            });
            if (!res.ok) { motion().toast(res.error || "Failed.", "error"); return; }
            await bridge().call("generate_receipt_pdf", res.data.id);
            motion().toast(`Booked ${res.data.lab_no} & Receipt generated`);
            app.navigate("booking");
          },
        }),
      ]),
    ]);

    const rightPicker = h("div", { class: "solid-card", style: "display:flex;flex-direction:column;gap:12px;" }, [
      h("h3", { style: "margin:0;font-size:16px;font-weight:700;", text: "Select Diagnostic Tests" }),
      searchIn,
      catRow,
      catalogContainer,
    ]);

    const grid = h("div", { class: "page-stagger grid-2", style: "align-items:start;" }, [leftForm, rightPicker]);
    renderCategoryChips();
    renderCatalogList();
    updateTotals();
    container.appendChild(grid);
  }

  // ── SCR-05: Result Entry & PDF Report ────────────────────────
  async function renderResults(container, app, initialOrderId = null) {
    container.innerHTML = "";
    const listRes = await bridge().call("list_orders", "", "ALL");
    const orders = listRes.orders || [];
    let selectedId = initialOrderId || (orders[0] && orders[0].id) || null;
    let onlyPending = false;
    let searchQ = "";

    const layout = h("div", { class: "page-stagger", style: "display:grid;grid-template-columns:310px minmax(0,1fr);gap:16px;align-items:start;" });
    const leftPane = h("div", { class: "solid-card", style: "padding:16px;display:flex;flex-direction:column;gap:10px;" });
    const rightPane = h("div", { class: "solid-card", style: "display:flex;flex-direction:column;gap:14px;" });

    const searchIn = h("input", { class: "input", placeholder: "Search Lab ID or patient..." });
    const pendChk = h("button", { type: "button", class: "filter-pill", text: "Pending Only", onclick: () => { onlyPending = !onlyPending; pendChk.classList.toggle("is-active", onlyPending); drawOrderList(); } });
    const orderListBox = h("div", { style: "display:flex;flex-direction:column;gap:8px;max-height:540px;overflow-y:auto;" });

    function drawOrderList() {
      orderListBox.innerHTML = "";
      const lq = searchQ.toLowerCase().trim();
      const filtered = orders.filter((o) =>
        (!onlyPending || o.status !== "Completed") &&
        (!lq || `${o.lab_no} ${o.patient_name} ${o.phone}`.toLowerCase().includes(lq))
      );
      if (filtered.length === 0) {
        orderListBox.appendChild(h("div", { style: "padding:16px;text-align:center;color:var(--hc-ink-soft);font-size:13px;", text: "No matching orders." }));
        return;
      }
      filtered.forEach((o) => {
        const active = o.id === selectedId;
        orderListBox.appendChild(h("div", {
          style: `padding:10px 12px;border-radius:12px;border:1px solid ${active ? "var(--hc-primary)" : "var(--hc-border)"};background:${active ? "var(--hc-aqua-soft)" : "var(--hc-surface)"};cursor:pointer;`,
          onclick: () => { selectedId = o.id; drawOrderList(); loadDetail(o.id); },
        }, [
          h("div", { style: "display:flex;justify-content:space-between;align-items:center;" }, [
            h("span", { class: "mono", style: "font-weight:700;font-size:13px;", text: o.lab_no }),
            h("span", { class: `badge ${o.status === "Completed" ? "badge-success" : "badge-warning"}`, text: o.status }),
          ]),
          h("div", { style: "font-weight:600;margin-top:3px;", text: o.patient_name }),
          h("div", { style: "font-size:12px;color:var(--hc-ink-soft);", text: `${o.ref_by || "Self"} · ${o.reporting_date || ""}` }),
        ]));
      });
    }

    searchIn.addEventListener("input", () => { searchQ = searchIn.value; drawOrderList(); });
    leftPane.appendChild(h("div", { style: "display:flex;justify-content:space-between;align-items:center;" }, [
      h("h3", { style: "margin:0;font-size:15px;font-weight:700;", text: "Lab Orders Queue" }),
      pendChk,
    ]));
    leftPane.appendChild(searchIn);
    leftPane.appendChild(orderListBox);

    async function loadDetail(oid) {
      rightPane.innerHTML = "";
      if (!oid) {
        rightPane.appendChild(h("div", { style: "padding:32px;text-align:center;color:var(--hc-ink-soft);", text: "Select an order from the left to enter clinical results." }));
        return;
      }
      const det = await bridge().call("get_order_detail", oid);
      if (!det.ok) {
        rightPane.appendChild(h("div", { text: det.error || "Unable to load order." }));
        return;
      }
      const { order, results } = det.data;
      const net = Math.max(0, Number(order.total_fee || 0) - Number(order.discount || 0));
      const due = Math.max(0, net - Number(order.paid_amount || 0));

      const hdr = h("div", { style: "display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:12px;padding-bottom:12px;border-bottom:1px solid var(--hc-border);" }, [
        h("div", {}, [
          h("div", { style: "display:flex;align-items:center;gap:8px;" }, [
            h("span", { class: "mono badge badge-neutral", text: order.lab_no }),
            h("h2", { style: "margin:0;font-size:20px;font-weight:700;", text: order.patient_name }),
            h("span", { class: `badge ${order.status === "Completed" ? "badge-success" : "badge-warning"}`, text: order.status }),
          ]),
          h("div", { style: "font-size:13px;color:var(--hc-ink-soft);margin-top:4px;", text: `${order.age_text || "-"} / ${order.gender || "-"} · Ref: ${order.ref_by || "Self"} · Specimen: ${order.specimen || "Blood"} · Due: ${fmtRs(due)}` }),
        ]),
        h("div", { style: "display:flex;gap:8px;flex-wrap:wrap;" }, [
          h("button", {
            type: "button", class: "btn btn-quiet btn-sm",
            onclick: () => {
              const summary = `*HOMIGO CARE LAB*\nLab ID: ${order.lab_no}\nPatient: ${order.patient_name}\n` +
                results.map((r) => `- ${r.param_name}: ${r.result_value || "Pending"} ${r.unit || ""} ${r.flag ? `[${r.flag}]` : ""}`).join("\n");
              if (navigator.clipboard) navigator.clipboard.writeText(summary).catch(() => {});
              motion().toast("WhatsApp result summary copied.");
            },
          }, [svgSpan(icons().share(15)), h("span", { text: "Copy WhatsApp Summary" })]),
          h("button", {
            type: "button", class: "btn btn-quiet btn-sm",
            onclick: () => window.HC_SCREENS_ADMIN.openPrintPreviewModal(order, results),
          }, [svgSpan(icons().printer(15)), h("span", { text: "Preview Report" })]),
        ]),
      ]);
      rightPane.appendChild(hdr);

      const inputEls = [];
      const rowState = results.map((r) => ({ ...r }));
      const statsBar = h("div", { style: "display:flex;justify-content:space-between;align-items:center;padding:8px 12px;border-radius:10px;background:var(--hc-canvas);font-size:12px;" });
      const updateEntryStats = () => {
        const filled = rowState.filter((x) => String(x.result_value || "").trim() !== "").length;
        const flagged = rowState.filter((x) => ["HIGH", "LOW", "ABNORMAL"].includes(String(x.flag || "").toUpperCase())).length;
        statsBar.innerHTML = "";
        statsBar.appendChild(h("span", { class: "mono", style: "font-weight:600;", text: `Entry Progress: ${filled} / ${rowState.length} parameters filled` }));
        statsBar.appendChild(h("span", { class: `badge ${flagged > 0 ? "badge-high" : "badge-success"}`, text: flagged > 0 ? `${flagged} Abnormal Flagged` : "0 Flags" }));
      };
      updateEntryStats();
      rightPane.appendChild(statsBar);

      const tblWrap = h("div", { class: "table-wrap" });
      const tbody = h("tbody", {});
      rowState.forEach((r, idx) => {
        const flagCell = h("td", {}, [flagBadge(r.flag)]);
        const valInput = h("input", {
          class: "input mono",
          style: "height:34px;font-weight:600;",
          value: r.result_value || "",
          placeholder: "Enter value...",
        });
        valInput.addEventListener("input", () => {
          r.result_value = valInput.value;
          r.flag = bridge().autoFlag(r.result_value, r.min_val, r.max_val);
          flagCell.innerHTML = "";
          flagCell.appendChild(flagBadge(r.flag));
          updateEntryStats();
        });
        valInput.addEventListener("keydown", (e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            const nxt = inputEls[idx + 1];
            if (nxt) { nxt.focus(); nxt.select(); }
          }
        });
        inputEls.push(valInput);

        tbody.appendChild(h("tr", {}, [
          h("td", { style: "font-weight:600;" }, [
            h("div", { text: r.param_name }),
            h("div", { style: "font-size:12px;color:var(--hc-ink-soft);", text: r.test_name }),
          ]),
          h("td", { style: "width:170px;" }, [valInput]),
          h("td", { class: "mono", style: "color:var(--hc-ink-soft);", text: r.unit || "—" }),
          h("td", { style: "font-size:12px;color:var(--hc-ink-soft);", text: r.normal_range || "—" }),
          flagCell,
        ]));
      });

      const tbl = h("table", { class: "data-table" }, [
        h("thead", {}, [
          h("tr", {}, [
            h("th", { text: "Parameter / Test" }),
            h("th", { text: "Result Value (Enter)" }),
            h("th", { text: "Unit" }),
            h("th", { text: "Normal Range" }),
            h("th", { text: "Auto Flag" }),
          ]),
        ]),
        tbody,
      ]);
      tblWrap.appendChild(tbl);
      rightPane.appendChild(tblWrap);

      const saveAction = async (targetStatus, openPdf) => {
        const res = await bridge().call("save_results", order.id, rowState.map((x) => ({ id: x.id, result_value: x.result_value, flag: x.flag })), targetStatus);
        if (!res.ok) { motion().toast(res.error || "Save failed.", "error"); return; }
        const localOrd = orders.find((x) => x.id === order.id);
        if (localOrd) localOrd.status = targetStatus;
        drawOrderList();
        if (openPdf) {
          await bridge().call("generate_report_pdf", order.id);
          motion().toast("Results saved & A4 PDF generated!");
        } else {
          motion().toast(`Results saved (${targetStatus})`);
        }
        loadDetail(order.id);
      };

      rightPane.appendChild(h("div", { style: "display:flex;justify-content:flex-end;gap:10px;flex-wrap:wrap;" }, [
        h("button", { type: "button", class: "btn btn-quiet", text: "Save Draft (Pending)", onclick: () => saveAction("Pending", false) }),
        h("button", { type: "button", class: "btn btn-primary", text: "Save Results & Complete", onclick: () => saveAction("Completed", false) }),
        h("button", { type: "button", class: "btn btn-accent", text: "Save & Generate A4 PDF", onclick: () => saveAction("Completed", true) }),
      ]));
    }

    drawOrderList();
    await loadDetail(selectedId);
    layout.appendChild(leftPane);
    layout.appendChild(rightPane);
    container.appendChild(layout);
  }

  // ── SCR-06: Patients & Pending Dues ──────────────────────────
  async function renderPatients(container, app) {
    container.innerHTML = "";
    let duesOnly = false;
    let q = "";
    const wrap = h("div", { class: "page-stagger", style: "display:flex;flex-direction:column;gap:16px;" });
    const searchIn = h("input", { class: "input", style: "max-width:340px;", placeholder: "Search patient name, phone, or Lab ID..." });
    const allBtn = h("button", { type: "button", class: "filter-pill is-active", text: "All Patients", onclick: () => { duesOnly = false; allBtn.classList.add("is-active"); duesBtn.classList.remove("is-active"); load(); } });
    const duesBtn = h("button", { type: "button", class: "filter-pill", text: "With Pending Dues", onclick: () => { duesOnly = true; duesBtn.classList.add("is-active"); allBtn.classList.remove("is-active"); load(); } });

    const toolbar = h("div", { class: "solid-card", style: "padding:14px 18px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;" }, [
      h("div", { class: "pill-row" }, [allBtn, duesBtn]),
      searchIn,
    ]);
    const tblCard = h("div", { class: "solid-card", style: "padding:16px;" });

    async function load() {
      const res = await bridge().call("get_patients", q, duesOnly);
      const pts = res.patients || [];
      tblCard.innerHTML = "";
      const tw = h("div", { class: "table-wrap" });
      tw.appendChild(h("table", { class: "data-table" }, [
        h("thead", {}, [
          h("tr", {}, [
            h("th", { text: "Patient" }),
            h("th", { text: "Phone" }),
            h("th", { text: "Visits" }),
            h("th", { text: "Last Visit" }),
            h("th", { text: "Billed" }),
            h("th", { text: "Paid" }),
            h("th", { text: "Pending Due" }),
            h("th", { text: "Actions" }),
          ]),
        ]),
        h("tbody", {}, pts.length === 0
          ? [h("tr", {}, [h("td", { colspan: "8", style: "text-align:center;color:var(--hc-ink-soft);", text: "No patients found matching filter." })])]
          : pts.map((p) => h("tr", {}, [
            h("td", {}, [
              h("div", { style: "font-weight:600;", text: p.patient_name }),
              h("div", { style: "font-size:12px;color:var(--hc-ink-soft);", text: `${p.age_text} / ${p.gender} · Ref: ${p.ref_by}` }),
            ]),
            h("td", { class: "mono", text: p.phone }),
            h("td", { class: "mono", text: String(p.visits) }),
            h("td", { class: "mono", text: p.last_visit }),
            h("td", { class: "mono", text: fmtRs(p.total_billed) }),
            h("td", { class: "mono", text: fmtRs(p.total_paid) }),
            h("td", {}, [
              h("span", { class: `badge ${p.pending_due > 0.5 ? "badge-high" : "badge-success"}`, text: p.pending_due > 0.5 ? fmtRs(p.pending_due) : "Cleared" }),
            ]),
            h("td", {}, [
              h("div", { style: "display:flex;gap:6px;" }, [
                p.pending_due > 0.5 ? h("button", {
                  type: "button", class: "btn btn-accent btn-sm", text: "Collect Due",
                  onclick: () => {
                    const dueOrd = (p.orders || []).find((o) => Math.max(0, (o.total_fee - o.discount) - o.paid_amount) > 0.5) || p.orders[0];
                    if (dueOrd) window.HC_SCREENS_ADMIN.openCollectPaymentModal(dueOrd, load);
                  },
                }) : null,
                h("button", { type: "button", class: "btn btn-quiet btn-sm", text: "Latest Results", onclick: () => app.openOrderResults(p.latest_order_id) }),
                h("button", { type: "button", class: "btn btn-quiet btn-sm", text: "Re-Book", onclick: () => app.navigate("booking", { patient_name: p.patient_name, phone: p.phone === "-" ? "" : p.phone, age_text: p.age_text, gender: p.gender, ref_by: p.ref_by }) }),
              ]),
            ]),
          ]))
        ),
      ]));
      tblCard.appendChild(tw);
    }

    searchIn.addEventListener("input", () => { q = searchIn.value; load(); });
    wrap.appendChild(toolbar);
    wrap.appendChild(tblCard);
    container.appendChild(wrap);
    load();
  }

  // ── SCR-07: Reports History & Cash Ledger ────────────────────
  async function renderHistory(container, app) {
    container.innerHTML = "";
    let status = "ALL";
    let q = "";
    const wrap = h("div", { class: "page-stagger", style: "display:flex;flex-direction:column;gap:16px;" });
    const searchIn = h("input", { class: "input", style: "max-width:300px;", placeholder: "Filter by Lab ID, patient, doctor..." });

    const filters = h("div", { class: "pill-row" });
    ["ALL", "Pending", "Completed"].forEach((st) => {
      const b = h("button", {
        type: "button", class: `filter-pill ${status === st ? "is-active" : ""}`, text: st === "ALL" ? "All Orders" : st,
        onclick: () => {
          status = st;
          filters.querySelectorAll(".filter-pill").forEach((x) => x.classList.toggle("is-active", x === b));
          load();
        },
      });
      filters.appendChild(b);
    });

    const toolbar = h("div", { class: "solid-card", style: "padding:14px 18px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;" }, [
      filters,
      h("div", { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap;" }, [
        searchIn,
        h("button", {
          type: "button", class: "btn btn-quiet btn-sm",
          onclick: async () => {
            const res = await bridge().call("export_orders_csv", q, status);
            motion().toast(res.ok ? `Exported CSV (${res.path || "ready"})` : res.error, res.ok ? "success" : "error");
          },
        }, [svgSpan(icons().download(15)), h("span", { text: "Export CSV" })]),
        h("button", {
          type: "button", class: "btn btn-quiet btn-sm", text: "Backup DB",
          onclick: async () => {
            const res = await bridge().call("create_backup");
            motion().toast(res.ok ? "Database backup saved." : res.error, res.ok ? "success" : "error");
          },
        }),
      ]),
    ]);
    const tblCard = h("div", { class: "solid-card", style: "padding:16px;" });

    async function load() {
      const res = await bridge().call("list_orders", q, status);
      const list = res.orders || [];
      tblCard.innerHTML = "";
      const tw = h("div", { class: "table-wrap" });
      const isAdmin = app.getUser()?.role === "Admin";
      tw.appendChild(h("table", { class: "data-table" }, [
        h("thead", {}, [
          h("tr", {}, [
            h("th", { text: "Lab ID" }),
            h("th", { text: "Patient" }),
            h("th", { text: "Date" }),
            h("th", { text: "Net Fee" }),
            h("th", { text: "Paid / Due" }),
            h("th", { text: "Status" }),
            h("th", { text: "Actions" }),
          ]),
        ]),
        h("tbody", {}, list.length === 0
          ? [h("tr", {}, [h("td", { colspan: "7", style: "text-align:center;color:var(--hc-ink-soft);", text: "No orders in history." })])]
          : list.map((o) => {
            const net = Math.max(0, Number(o.total_fee || 0) - Number(o.discount || 0));
            const due = Math.max(0, net - Number(o.paid_amount || 0));
            return h("tr", {}, [
              h("td", { class: "mono", style: "font-weight:700;", text: o.lab_no }),
              h("td", {}, [
                h("div", { style: "font-weight:600;", text: o.patient_name }),
                h("div", { style: "font-size:12px;color:var(--hc-ink-soft);", text: `${o.ref_by || "Self"} · ${o.phone || "-"}` }),
              ]),
              h("td", { class: "mono", text: o.reporting_date || "-" }),
              h("td", { class: "mono", text: fmtRs(net) }),
              h("td", {}, [
                h("span", { class: `badge ${due > 0.5 ? "badge-warning" : "badge-success"}`, text: due > 0.5 ? `Due ${fmtRs(due)}` : `Paid ${fmtRs(o.paid_amount)}` }),
              ]),
              h("td", {}, [h("span", { class: `badge ${o.status === "Completed" ? "badge-success" : "badge-warning"}`, text: o.status })]),
              h("td", {}, [
                h("div", { style: "display:flex;gap:6px;flex-wrap:wrap;" }, [
                  h("button", { type: "button", class: "btn btn-quiet btn-sm", text: "Results", onclick: () => app.openOrderResults(o.id) }),
                  h("button", { type: "button", class: "btn btn-quiet btn-sm", text: "A4 PDF", onclick: async () => { await bridge().call("generate_report_pdf", o.id); motion().toast(`A4 PDF ready for ${o.lab_no}`); } }),
                  h("button", { type: "button", class: "btn btn-quiet btn-sm", text: "80mm", onclick: async () => { await bridge().call("generate_receipt_pdf", o.id); motion().toast(`80mm Receipt ready for ${o.lab_no}`); } }),
                  due > 0.5 ? h("button", { type: "button", class: "btn btn-accent btn-sm", text: "Collect Due", onclick: () => window.HC_SCREENS_ADMIN.openCollectPaymentModal(o, load) }) : null,
                  isAdmin ? h("button", { type: "button", class: "btn btn-danger btn-sm", text: "Delete", onclick: async () => { const r = await bridge().call("delete_order", o.id); if (r.ok) { motion().toast("Order deleted"); load(); } } }) : null,
                ]),
              ]),
            ]);
          })
        ),
      ]));
      tblCard.appendChild(tw);
    }

    searchIn.addEventListener("input", () => { q = searchIn.value; load(); });
    wrap.appendChild(toolbar);
    wrap.appendChild(tblCard);
    container.appendChild(wrap);
    load();
  }

  return { h, svgSpan, fmtRs, renderAuth, showForcePasswordModal, renderDashboard, renderBooking, renderResults, renderPatients, renderHistory };
})();
