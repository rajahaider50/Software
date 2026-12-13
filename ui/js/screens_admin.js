/* Homigo Care — Catalog, Doctors CRM, Settings, Users & Keys, and Shared Modals (SCR-08..SCR-20) */

window.HC_SCREENS_ADMIN = (() => {
  const { h, svgSpan, fmtRs } = window.HC_SCREENS_CORE;
  const icons = () => window.HC_ICONS;
  const bridge = () => window.HC_BRIDGE;
  const motion = () => window.HC_MOTION;

  // ── SCR-08: Test Catalog & Reference Ranges ──────────────────
  async function renderTests(container, app) {
    container.innerHTML = "";
    const isAdmin = app.getUser()?.role === "Admin";
    let catFilter = "All";
    let q = "";
    let editingTest = null;
    let tests = [];

    const layout = h("div", { class: "page-stagger grid-2", style: "align-items:start;" });
    const leftCard = h("div", { class: "solid-card", style: "display:flex;flex-direction:column;gap:12px;" });
    const rightCard = h("div", { class: "solid-card", style: "display:flex;flex-direction:column;gap:12px;" });

    const searchIn = h("input", { class: "input", placeholder: "Search test code or name..." });
    const catRow = h("div", { class: "pill-row" });
    const listBox = h("div", { style: "display:flex;flex-direction:column;gap:8px;max-height:500px;overflow-y:auto;" });

    function blankTest() {
      return { id: null, test_code: "", test_name: "", category: "Biochemistry", fee: 500, layout_type: "standard", default_note: "", parameters: [{ param_name: "", unit: "", normal_range: "", min_val: "", max_val: "" }] };
    }

    function drawList() {
      const cats = ["All", ...Array.from(new Set(tests.map((t) => t.category || "General")))];
      catRow.innerHTML = "";
      cats.forEach((c) => {
        catRow.appendChild(h("button", {
          type: "button", class: `filter-pill ${catFilter === c ? "is-active" : ""}`, text: c,
          onclick: () => { catFilter = c; drawList(); },
        }));
      });
      listBox.innerHTML = "";
      const lq = q.toLowerCase().trim();
      tests.filter((t) => (catFilter === "All" || (t.category || "General") === catFilter) && (!lq || `${t.test_code} ${t.test_name}`.toLowerCase().includes(lq))).forEach((t) => {
        const active = editingTest && editingTest.id === t.id;
        listBox.appendChild(h("div", {
          style: `padding:10px 12px;border-radius:12px;border:1px solid ${active ? "var(--hc-primary)" : "var(--hc-border)"};background:${active ? "var(--hc-aqua-soft)" : "var(--hc-surface)"};cursor:pointer;display:flex;justify-content:space-between;align-items:center;`,
          onclick: () => { editingTest = JSON.parse(JSON.stringify(t)); drawList(); drawEditor(); },
        }, [
          h("div", {}, [
            h("div", { style: "font-weight:600;", text: t.test_name }),
            h("div", { style: "font-size:12px;color:var(--hc-ink-soft);", text: `${t.test_code} · ${t.category} · ${(t.parameters || []).length} params` }),
          ]),
          h("span", { class: "mono", style: "font-weight:700;", text: fmtRs(t.fee) }),
        ]));
      });
    }

    function drawEditor() {
      rightCard.innerHTML = "";
      const t = editingTest || blankTest();
      editingTest = t;
      const codeIn = h("input", { class: "input mono", value: t.test_code || "", placeholder: "e.g. LFT" });
      const nameIn = h("input", { class: "input", value: t.test_name || "", placeholder: "Test name" });
      const catIn = h("input", { class: "input", value: t.category || "General" });
      const feeIn = h("input", { class: "input mono", type: "number", value: String(t.fee || 0) });
      const noteIn = h("input", { class: "input", value: t.default_note || "", placeholder: "Optional clinical note" });

      const paramRowsEl = h("div", { style: "display:flex;flex-direction:column;gap:8px;" });
      function drawParams() {
        paramRowsEl.innerHTML = "";
        (t.parameters || []).forEach((p, idx) => {
          const pn = h("input", { class: "input", value: p.param_name || "", placeholder: "Parameter" });
          const un = h("input", { class: "input", value: p.unit || "", placeholder: "Unit" });
          const nr = h("input", { class: "input", value: p.normal_range || "", placeholder: "Reference text" });
          const mn = h("input", { class: "input mono", type: "number", step: "any", value: p.min_val ?? "", placeholder: "Min" });
          const mx = h("input", { class: "input mono", type: "number", step: "any", value: p.max_val ?? "", placeholder: "Max" });
          pn.addEventListener("input", () => { p.param_name = pn.value; });
          un.addEventListener("input", () => { p.unit = un.value; });
          nr.addEventListener("input", () => { p.normal_range = nr.value; });
          mn.addEventListener("input", () => { p.min_val = mn.value; });
          mx.addEventListener("input", () => { p.max_val = mx.value; });

          paramRowsEl.appendChild(h("div", { style: "display:grid;grid-template-columns:1.3fr 0.7fr 1.3fr 0.6fr 0.6fr auto;gap:6px;align-items:center;" }, [
            pn, un, nr, mn, mx,
            isAdmin ? h("button", { type: "button", class: "btn btn-danger btn-sm", text: "Del", onclick: () => { t.parameters.splice(idx, 1); drawParams(); } }) : null,
          ]));
        });
      }
      drawParams();

      rightCard.appendChild(h("div", { style: "display:flex;justify-content:space-between;align-items:center;" }, [
        h("h3", { style: "margin:0;font-size:16px;font-weight:700;", text: t.id ? "Edit Test & Reference Ranges" : "Create New Test" }),
        !isAdmin ? h("span", { class: "badge badge-neutral", text: "Read-only (Operator)" }) : null,
      ]));
      rightCard.appendChild(h("div", { class: "grid-2" }, [
        h("div", { class: "field-group" }, [h("label", { class: "field-label", text: "Test Code *" }), codeIn]),
        h("div", { class: "field-group" }, [h("label", { class: "field-label", text: "Test Name *" }), nameIn]),
      ]));
      rightCard.appendChild(h("div", { class: "grid-3" }, [
        h("div", { class: "field-group" }, [h("label", { class: "field-label", text: "Category" }), catIn]),
        h("div", { class: "field-group" }, [h("label", { class: "field-label", text: "Fee (Rs.)" }), feeIn]),
        h("div", { class: "field-group" }, [h("label", { class: "field-label", text: "Default Note" }), noteIn]),
      ]));
      rightCard.appendChild(h("div", { style: "display:flex;justify-content:space-between;align-items:center;margin-top:4px;" }, [
        h("strong", { style: "font-size:13px;", text: "Parameters & Reference Ranges" }),
        isAdmin ? h("button", { type: "button", class: "btn btn-quiet btn-sm", text: "+ Add Parameter", onclick: () => { t.parameters.push({ param_name: "", unit: "", normal_range: "", min_val: "", max_val: "" }); drawParams(); } }) : null,
      ]));
      rightCard.appendChild(paramRowsEl);

      if (isAdmin) {
        rightCard.appendChild(h("div", { style: "display:flex;justify-content:flex-end;gap:10px;margin-top:8px;" }, [
          t.id ? h("button", {
            type: "button", class: "btn btn-danger", text: "Delete Test",
            onclick: async () => {
              const res = await bridge().call("delete_test", t.id);
              if (res.ok) { motion().toast("Test deleted"); reload(null); } else motion().toast(res.error, "error");
            },
          }) : null,
          h("button", {
            type: "button", class: "btn btn-primary", text: "Save Test Definition",
            onclick: async () => {
              const payload = { test_code: codeIn.value, test_name: nameIn.value, category: catIn.value, fee: Number(feeIn.value || 0), default_note: noteIn.value, parameters: t.parameters };
              const res = await bridge().call("save_test", t.id, payload);
              if (!res.ok) { motion().toast(res.error || "Save failed", "error"); return; }
              motion().toast("Test catalog saved");
              reload(res.data.id);
            },
          }),
        ]));
      }
    }

    async function reload(selectId) {
      const res = await bridge().call("list_tests");
      tests = res.tests || [];
      editingTest = selectId ? JSON.parse(JSON.stringify(tests.find((x) => x.id === selectId) || blankTest())) : JSON.parse(JSON.stringify(tests[0] || blankTest()));
      drawList();
      drawEditor();
    }

    searchIn.addEventListener("input", () => { q = searchIn.value; drawList(); });
    leftCard.appendChild(h("div", { style: "display:flex;justify-content:space-between;align-items:center;" }, [
      h("h3", { style: "margin:0;font-size:16px;font-weight:700;", text: "Test Catalog" }),
      isAdmin ? h("button", { type: "button", class: "btn btn-accent btn-sm", text: "+ New Test", onclick: () => { editingTest = blankTest(); drawList(); drawEditor(); } }) : null,
    ]));
    leftCard.appendChild(searchIn);
    leftCard.appendChild(catRow);
    leftCard.appendChild(listBox);

    layout.appendChild(leftCard);
    layout.appendChild(rightCard);
    container.appendChild(layout);
    await reload(null);
  }

  // ── SCR-09: Referring Doctors CRM ────────────────────────────
  async function renderDoctors(container, app) {
    container.innerHTML = "";
    const isAdmin = app.getUser()?.role === "Admin";
    let statusFilter = "All";
    let q = "";
    let doctors = [];
    let selectedDoc = { id: null, name: "", specialty: "", qualification: "", clinic_name: "", city: "", phone: "", pmdc_no: "", commission_pct: 10, status: "Active", notes: "" };

    const layout = h("div", { class: "page-stagger grid-2", style: "align-items:start;" });
    const leftCard = h("div", { class: "solid-card", style: "display:flex;flex-direction:column;gap:12px;" });
    const rightCard = h("div", { class: "solid-card", style: "display:flex;flex-direction:column;gap:12px;" });

    const searchIn = h("input", { class: "input", placeholder: "Search doctor name, clinic, city..." });
    const pills = h("div", { class: "pill-row" });
    const listBox = h("div", { style: "display:flex;flex-direction:column;gap:8px;max-height:500px;overflow-y:auto;" });

    function drawPills() {
      pills.innerHTML = "";
      ["All", "Active", "VIP", "On Leave"].forEach((s) => {
        pills.appendChild(h("button", {
          type: "button", class: `filter-pill ${statusFilter === s ? "is-active" : ""}`, text: s,
          onclick: () => { statusFilter = s; drawPills(); loadDoctors(); },
        }));
      });
    }

    function drawList() {
      listBox.innerHTML = "";
      doctors.forEach((d) => {
        const active = selectedDoc && selectedDoc.id === d.id;
        listBox.appendChild(h("div", {
          style: `padding:10px 12px;border-radius:12px;border:1px solid ${active ? "var(--hc-primary)" : "var(--hc-border)"};background:${active ? "var(--hc-aqua-soft)" : "var(--hc-surface)"};cursor:pointer;display:flex;justify-content:space-between;align-items:center;`,
          onclick: async () => {
            const p = await bridge().call("get_doctor_profile", d.id);
            selectedDoc = p.ok ? p.doctor : { ...d };
            drawList();
            drawEditor();
          },
        }, [
          h("div", {}, [
            h("div", { style: "font-weight:600;", text: d.name }),
            h("div", { style: "font-size:12px;color:var(--hc-ink-soft);", text: `${d.specialty || "General"} · ${d.clinic_name || "-"} · ${d.referral_count || 0} referrals` }),
          ]),
          h("span", { class: `badge ${d.status === "VIP" ? "badge-warning" : "badge-success"}`, text: d.status || "Active" }),
        ]));
      });
    }

    function drawEditor() {
      rightCard.innerHTML = "";
      const d = selectedDoc;
      const nIn = h("input", { class: "input", value: d.name || "" });
      const spIn = h("input", { class: "input", value: d.specialty || "" });
      const qIn = h("input", { class: "input", value: d.qualification || "" });
      const clIn = h("input", { class: "input", value: d.clinic_name || "" });
      const ctIn = h("input", { class: "input", value: d.city || "" });
      const phIn = h("input", { class: "input", value: d.phone || "" });
      const pmIn = h("input", { class: "input mono", value: d.pmdc_no || "" });
      const cmIn = h("input", { class: "input mono", type: "number", value: String(d.commission_pct || 0) });
      const stIn = h("select", { class: "select" }, ["Active", "VIP", "On Leave"].map((st) => {
        const o = h("option", { value: st, text: st });
        if ((d.status || "Active") === st) o.selected = true;
        return o;
      }));

      rightCard.appendChild(h("h3", { style: "margin:0;font-size:16px;font-weight:700;", text: d.id ? `Doctor Profile: ${d.name}` : "Add Referring Doctor" }));
      rightCard.appendChild(h("div", { class: "grid-2" }, [
        h("div", { class: "field-group" }, [h("label", { class: "field-label", text: "Doctor Name *" }), nIn]),
        h("div", { class: "field-group" }, [h("label", { class: "field-label", text: "Specialty" }), spIn]),
      ]));
      rightCard.appendChild(h("div", { class: "grid-2" }, [
        h("div", { class: "field-group" }, [h("label", { class: "field-label", text: "Qualification" }), qIn]),
        h("div", { class: "field-group" }, [h("label", { class: "field-label", text: "Clinic / Hospital" }), clIn]),
      ]));
      rightCard.appendChild(h("div", { class: "grid-3" }, [
        h("div", { class: "field-group" }, [h("label", { class: "field-label", text: "City" }), ctIn]),
        h("div", { class: "field-group" }, [h("label", { class: "field-label", text: "Phone" }), phIn]),
        h("div", { class: "field-group" }, [h("label", { class: "field-label", text: "PMDC No" }), pmIn]),
      ]));
      rightCard.appendChild(h("div", { class: "grid-2" }, [
        h("div", { class: "field-group" }, [h("label", { class: "field-label", text: "Commission %" }), cmIn]),
        h("div", { class: "field-group" }, [h("label", { class: "field-label", text: "Status" }), stIn]),
      ]));
      if (d.id) {
        rightCard.appendChild(h("div", { style: "padding:14px;border-radius:14px;background:linear-gradient(135deg,#06333F,#09677E);color:#fff;display:flex;justify-content:space-between;align-items:center;gap:12px;" }, [
          h("div", {}, [
            h("div", { style: "font-size:11px;opacity:0.8;text-transform:uppercase;letter-spacing:0.06em;", text: "Earned Commission" }),
            h("div", { class: "mono", style: "font-size:22px;font-weight:700;", text: fmtRs(d.commission_earned || 0) }),
          ]),
          h("div", { style: "text-align:right;font-size:12px;" }, [
            h("div", { class: "mono", style: "font-weight:700;", text: `${d.referral_count || 0} Referrals` }),
            h("div", { class: "mono", style: "opacity:0.85;", text: `Billed: ${fmtRs(d.total_billed || 0)}` }),
          ]),
        ]));
        if (Array.isArray(d.orders) && d.orders.length > 0) {
          const rWrap = h("div", { class: "table-wrap", style: "max-height:190px;overflow-y:auto;" });
          rWrap.appendChild(h("table", { class: "data-table" }, [
            h("thead", {}, [h("tr", {}, [h("th", { text: "Lab ID" }), h("th", { text: "Patient" }), h("th", { text: "Date" }), h("th", { text: "Net Fee" }), h("th", { text: "Status" })])]),
            h("tbody", {}, d.orders.map((ord) => {
              const net = Math.max(0, Number(ord.total_fee || 0) - Number(ord.discount || 0));
              return h("tr", { style: "cursor:pointer;", onclick: () => app.openOrderResults(ord.id) }, [
                h("td", { class: "mono", style: "font-weight:600;", text: ord.lab_no }),
                h("td", { text: ord.patient_name }),
                h("td", { class: "mono", style: "font-size:12px;", text: ord.reporting_date || "-" }),
                h("td", { class: "mono", text: fmtRs(net) }),
                h("td", {}, [h("span", { class: `badge ${ord.status === "Completed" ? "badge-success" : "badge-warning"}`, text: ord.status })]),
              ]);
            })),
          ]));
          rightCard.appendChild(h("div", { style: "margin-top:4px;" }, [
            h("div", { style: "font-size:12px;font-weight:700;color:var(--hc-ink-soft);margin-bottom:6px;", text: `Referral Order History (${d.orders.length})` }),
            rWrap,
          ]));
        }
      }
      rightCard.appendChild(h("div", { style: "display:flex;justify-content:flex-end;gap:10px;" }, [
        (d.id && isAdmin && d.name !== "Self") ? h("button", {
          type: "button", class: "btn btn-danger", text: "Delete",
          onclick: async () => { const r = await bridge().call("delete_doctor", d.id); if (r.ok) { motion().toast("Doctor removed"); selectedDoc = { id: null, name: "", status: "Active", commission_pct: 10 }; loadDoctors(); drawEditor(); } else motion().toast(r.error, "error"); },
        }) : null,
        h("button", {
          type: "button", class: "btn btn-primary", text: "Save Doctor Profile",
          onclick: async () => {
            const res = await bridge().call("save_doctor", { id: d.id, name: nIn.value, specialty: spIn.value, qualification: qIn.value, clinic_name: clIn.value, city: ctIn.value, phone: phIn.value, pmdc_no: pmIn.value, commission_pct: Number(cmIn.value || 0), status: stIn.value });
            if (!res.ok) { motion().toast(res.error, "error"); return; }
            motion().toast("Doctor profile saved");
            loadDoctors();
          },
        }),
      ]));
    }

    async function loadDoctors() {
      const res = await bridge().call("list_doctors", q, statusFilter);
      doctors = res.doctors || [];
      drawList();
    }

    searchIn.addEventListener("input", () => { q = searchIn.value; loadDoctors(); });
    leftCard.appendChild(h("div", { style: "display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;" }, [
      h("h3", { style: "margin:0;font-size:16px;font-weight:700;", text: "Referring Doctors" }),
      h("div", { style: "display:flex;gap:8px;" }, [
        h("button", { type: "button", class: "btn btn-quiet btn-sm", text: "Export CSV", onclick: async () => { const r = await bridge().call("export_doctors_csv"); motion().toast(r.ok ? "Doctors CSV exported" : r.error); } }),
        h("button", { type: "button", class: "btn btn-accent btn-sm", text: "+ New Doctor", onclick: () => { selectedDoc = { id: null, name: "", status: "Active", commission_pct: 10 }; drawList(); drawEditor(); } }),
      ]),
    ]));
    leftCard.appendChild(searchIn);
    leftCard.appendChild(pills);
    leftCard.appendChild(listBox);

    layout.appendChild(leftCard);
    layout.appendChild(rightCard);
    container.appendChild(layout);
    drawPills();
    await loadDoctors();
    drawEditor();
  }

  // ── SCR-10: Lab Branding & Master Setup ──────────────────────
  async function renderSettings(container, app) {
    container.innerHTML = "";
    const isAdmin = app.getUser()?.role === "Admin";
    const res = await bridge().call("get_settings");
    const s = res.settings || {};
    const diag = res.diagnostics || {};

    const nameIn = h("input", { class: "input", value: s.lab_name || "" });
    const tagIn = h("input", { class: "input", value: s.tagline || "" });
    const addrIn = h("input", { class: "input", value: s.address || "" });
    const phoneIn = h("input", { class: "input", value: s.phone || "" });
    const logoIn = h("input", { class: "input", value: s.logo_path || "" });
    const footIn = h("textarea", { class: "textarea" }, [s.footer_note || ""]);
    const marginIn = h("input", { class: "input mono", type: "number", value: String(s.top_margin_mm || 12) });
    const targetIn = h("input", { class: "input mono", type: "number", value: String(s.monthly_target || 50000) });
    const headerChk = h("input", { type: "checkbox", ...(s.show_header !== 0 ? { checked: "checked" } : {}) });
    const vfxSel = h("select", { class: "select" }, ["Full", "Light", "Off"].map((v) => {
      const o = h("option", { value: v, text: `Visual Effects: ${v}` });
      if ((s.visual_effects || "Full") === v) o.selected = true;
      return o;
    }));

    const signers = (s.signers && s.signers.length ? s.signers : [{ name: "", title: "" }, { name: "", title: "" }, { name: "", title: "" }]).slice(0, 3);
    while (signers.length < 3) signers.push({ name: "", title: "" });
    const sigInputs = signers.map((sg) => {
      const sn = h("input", { class: "input", value: sg.name || "", placeholder: "Signer Name" });
      const st = h("input", { class: "input", value: sg.title || "", placeholder: "Qualification / Title" });
      return { sn, st };
    });

    const tblCounts = diag.tables || {};
    const countGrid = h("div", { style: "display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-top:8px;" }, [
      ["Orders", tblCounts.orders ?? "-"],
      ["Results", tblCounts.order_results ?? "-"],
      ["Catalog", tblCounts.tests_catalog ?? "-"],
      ["Doctors", tblCounts.doctors ?? "-"],
      ["Users", tblCounts.users ?? "-"],
      ["Keys", tblCounts.license_keys ?? "-"],
      ["Params", tblCounts.test_parameters ?? "-"],
      ["Logs", tblCounts.activity_log ?? "-"],
    ].map(([lbl, val]) => h("div", { style: "padding:6px 8px;border-radius:8px;background:#fff;border:1px solid var(--hc-border);text-align:center;" }, [
      h("div", { style: "font-size:10px;color:var(--hc-ink-soft);", text: lbl }),
      h("div", { class: "mono", style: "font-size:13px;font-weight:700;", text: String(val) }),
    ])));

    const diagBox = h("div", { style: "font-size:13px;padding:12px;border-radius:12px;background:var(--hc-canvas);" }, [
      h("div", { class: "mono", style: "word-break:break-all;", text: `DB Path: ${diag.db_path || "-"}` }),
      h("div", { style: "margin-top:4px;", text: `Integrity: ${diag.integrity || "ok"} · Size: ${diag.db_size_kb || 0} KB · Backups: ${diag.backups_count || 0}` }),
      countGrid,
    ]);

    // Live A4 Letterhead Preview (SCR-10)
    const previewCard = h("div", { class: "solid-card", style: "display:flex;flex-direction:column;gap:8px;" });
    const renderPreviewHeader = () => {
      previewCard.innerHTML = "";
      previewCard.appendChild(h("div", { style: "display:flex;justify-content:space-between;align-items:center;" }, [
        h("h3", { style: "margin:0;font-size:15px;font-weight:700;", text: "Live A4 Letterhead Preview" }),
        h("span", { class: "badge badge-neutral", text: headerChk.checked ? "Digital Banner ON" : "Pre-printed Pad" }),
      ]));
      const sheet = h("div", { style: "background:#fff;border:1px solid var(--hc-border);border-radius:12px;padding:14px;text-align:center;" });
      if (headerChk.checked) {
        sheet.appendChild(h("div", { style: "display:flex;align-items:center;justify-content:center;gap:10px;" }, [
          h("img", { src: "assets/brand/logo_mark.png", alt: "Logo", style: "width:38px;height:38px;object-fit:contain;" }),
          h("div", { style: "text-align:left;" }, [
            h("div", { style: "font-weight:700;color:var(--hc-primary);font-size:15px;", text: nameIn.value || "HOMIGO CARE DIAGNOSTIC LABORATORY" }),
            h("div", { style: "font-size:11px;color:var(--hc-ink-soft);", text: tagIn.value || "Because Care Begins at Home" }),
          ]),
        ]));
        sheet.appendChild(h("div", { style: "font-size:11px;color:var(--hc-ink-soft);margin-top:6px;border-top:2px solid var(--hc-primary);padding-top:6px;", text: `${addrIn.value || "-"} · ${phoneIn.value || "-"}` }));
      } else {
        sheet.appendChild(h("div", { style: "padding:14px;font-size:12px;color:var(--hc-ink-soft);border:1px dashed var(--hc-border);border-radius:8px;", text: `Blank Top Space (${marginIn.value || 12}mm) reserved for Pre-Printed Lab Pad` }));
      }
      previewCard.appendChild(sheet);
    };
    [nameIn, tagIn, addrIn, phoneIn, marginIn].forEach((el) => el.addEventListener("input", renderPreviewHeader));
    headerChk.addEventListener("change", renderPreviewHeader);
    renderPreviewHeader();

    const grid = h("div", { class: "page-stagger grid-2", style: "align-items:start;" }, [
      h("div", { class: "solid-card", style: "display:flex;flex-direction:column;gap:12px;" }, [
        h("div", { style: "display:flex;justify-content:space-between;align-items:center;" }, [
          h("h3", { style: "margin:0;font-size:16px;font-weight:700;", text: "Laboratory Identity & A4 Header" }),
          !isAdmin ? h("span", { class: "badge badge-neutral", text: "View Only" }) : null,
        ]),
        h("div", { class: "field-group" }, [h("label", { class: "field-label", text: "Laboratory Name" }), nameIn]),
        h("div", { class: "grid-2" }, [
          h("div", { class: "field-group" }, [h("label", { class: "field-label", text: "Tagline" }), tagIn]),
          h("div", { class: "field-group" }, [h("label", { class: "field-label", text: "Phone Numbers" }), phoneIn]),
        ]),
        h("div", { class: "field-group" }, [h("label", { class: "field-label", text: "Address" }), addrIn]),
        h("div", { class: "field-group" }, [
          h("label", { class: "field-label", text: "Header Logo Path" }),
          h("div", { style: "display:flex;gap:8px;" }, [
            logoIn,
            isAdmin ? h("button", { type: "button", class: "btn btn-quiet", text: "Browse", onclick: async () => { const r = await bridge().call("pick_logo_file"); if (r.ok && r.path) logoIn.value = r.path; } }) : null,
          ]),
        ]),
        h("div", { class: "grid-2" }, [
          h("div", { class: "field-group" }, [h("label", { class: "field-label", text: "Top Margin (mm)" }), marginIn]),
          h("div", { class: "field-group" }, [h("label", { class: "field-label", text: "Monthly Target (Rs.)" }), targetIn]),
        ]),
        h("label", { style: "display:flex;align-items:center;gap:8px;font-size:13px;font-weight:600;cursor:pointer;" }, [headerChk, h("span", { text: "Print Lab Header Banner on A4 Reports" })]),
        h("div", { class: "field-group" }, [h("label", { class: "field-label", text: "Footer Note" }), footIn]),
        h("strong", { style: "font-size:13px;", text: "Authorized Report Signers (3 Columns)" }),
        ...sigInputs.map((si) => h("div", { class: "grid-2" }, [si.sn, si.st])),
        isAdmin ? h("button", {
          type: "button", class: "btn btn-primary", text: "Save Lab Settings",
          onclick: async () => {
            const payload = {
              lab_name: nameIn.value, tagline: tagIn.value, address: addrIn.value, phone: phoneIn.value,
              logo_path: logoIn.value, footer_note: footIn.value, top_margin_mm: Number(marginIn.value || 12),
              monthly_target: Number(targetIn.value || 50000), show_header: headerChk.checked ? 1 : 0,
              visual_effects: vfxSel.value, sound_enabled: app.isSoundOn() ? 1 : 0,
              signers: sigInputs.map((x) => ({ name: x.sn.value, title: x.st.value })),
            };
            const r = await bridge().call("save_settings", payload);
            if (!r.ok) { motion().toast(r.error, "error"); return; }
            motion().setVfxMode(vfxSel.value);
            motion().toast("Laboratory settings saved");
          },
        }) : null,
      ]),

      h("div", { style: "display:flex;flex-direction:column;gap:16px;" }, [
        previewCard,
        h("div", { class: "solid-card", style: "display:flex;flex-direction:column;gap:12px;" }, [
          h("h3", { style: "margin:0;font-size:16px;font-weight:700;", text: "Performance & Visual Effects" }),
          h("div", { class: "field-group" }, [h("label", { class: "field-label", text: "Cursor Glow & Aurora Mode" }), vfxSel]),
          h("button", {
            type: "button", class: "btn btn-quiet", text: "Apply Visual Mode",
            onclick: async () => {
              motion().setVfxMode(vfxSel.value);
              await bridge().call("save_visual_preferences", vfxSel.value, app.isSoundOn());
              motion().toast(`Visual effects set to ${vfxSel.value}`);
            },
          }),
        ]),
        h("div", { class: "solid-card", style: "display:flex;flex-direction:column;gap:12px;" }, [
          h("h3", { style: "margin:0;font-size:16px;font-weight:700;", text: "Database Health & Backups" }),
          diagBox,
          h("div", { style: "display:flex;gap:8px;flex-wrap:wrap;" }, [
            h("button", { type: "button", class: "btn btn-quiet", text: "Run Diagnostics", onclick: async () => { const d = await bridge().call("run_diagnostics"); if (d.ok) motion().toast(`Integrity: ${d.diagnostics.integrity}`); } }),
            h("button", { type: "button", class: "btn btn-primary", text: "Create Full Backup", onclick: async () => { const b = await bridge().call("create_backup"); motion().toast(b.ok ? "Full backup created" : b.error); } }),
            isAdmin ? h("button", { type: "button", class: "btn btn-danger", text: "Restore Backup (.db)", onclick: async () => { const r = await bridge().call("restore_backup"); if (r.ok) motion().toast("Database restored"); else if (!r.cancelled) motion().toast(r.error, "error"); } }) : null,
          ]),
        ]),
        h("div", { class: "solid-card", style: "display:flex;justify-content:space-between;align-items:center;" }, [
          h("div", {}, [
            h("h3", { style: "margin:0;font-size:16px;font-weight:700;", text: "Master Setup v8.0 & License" }),
            h("div", { style: "font-size:13px;color:var(--hc-ink-soft);", text: "Unified Standalone Desktop Suite · Enter key from Secret Key Manager." }),
          ]),
          h("button", { type: "button", class: "btn btn-accent", text: "Activate License", onclick: () => openLicenseModal() }),
        ]),
      ]),
    ]);
    container.appendChild(grid);
  }

  // ── SCR-11: Users & Secret Keys (Admin Only) ─────────────────
  async function renderUsersKeys(container, app) {
    container.innerHTML = "";
    if (app.getUser()?.role !== "Admin") {
      container.appendChild(h("div", { class: "solid-card", text: "Administrator permission is required to view Users & Secret Keys." }));
      return;
    }

    const wrap = h("div", { class: "page-stagger grid-2", style: "align-items:start;" });
    const usersCard = h("div", { class: "solid-card", style: "display:flex;flex-direction:column;gap:12px;" });
    const keysCard = h("div", { class: "solid-card", style: "display:flex;flex-direction:column;gap:12px;" });

    async function loadUsers() {
      const res = await bridge().call("list_users");
      const users = res.users || [];
      usersCard.innerHTML = "";
      usersCard.appendChild(h("h3", { style: "margin:0;font-size:16px;font-weight:700;", text: "Staff Accounts & Pending Approvals" }));

      const uName = h("input", { class: "input", placeholder: "Username" });
      const fName = h("input", { class: "input", placeholder: "Full Name" });
      const uPass = h("input", { class: "input", type: "password", placeholder: "Password (min 6 chars)" });
      const uRole = h("select", { class: "select" }, [h("option", { value: "Operator", text: "Operator" }), h("option", { value: "Admin", text: "Admin" })]);

      usersCard.appendChild(h("div", { style: "display:grid;grid-template-columns:1fr 1fr;gap:8px;" }, [uName, fName, uPass, uRole]));
      usersCard.appendChild(h("button", {
        type: "button", class: "btn btn-primary", text: "+ Save / Reset Staff User",
        onclick: async () => {
          const r = await bridge().call("save_user", { username: uName.value, full_name: fName.value, password: uPass.value, role: uRole.value });
          if (!r.ok) { motion().toast(r.error, "error"); return; }
          motion().toast("User saved with salted scrypt");
          loadUsers();
        },
      }));

      const tw = h("div", { class: "table-wrap" });
      tw.appendChild(h("table", { class: "data-table" }, [
        h("thead", {}, [h("tr", {}, [h("th", { text: "User" }), h("th", { text: "Role" }), h("th", { text: "Status" }), h("th", { text: "Actions" })])]),
        h("tbody", {}, users.map((u) => h("tr", {}, [
          h("td", {}, [h("div", { style: "font-weight:600;", text: u.full_name }), h("div", { class: "mono", style: "font-size:12px;color:var(--hc-ink-soft);", text: u.username })]),
          h("td", {}, [h("span", { class: `badge ${u.role === "Admin" ? "badge-warning" : "badge-neutral"}`, text: u.role })]),
          h("td", {}, [h("span", { class: `badge ${u.is_active ? "badge-success" : "badge-high"}`, text: u.is_active ? "Active" : "Pending / Disabled" })]),
          h("td", {}, [
            h("div", { style: "display:flex;gap:6px;" }, [
              !u.is_active ? h("button", { type: "button", class: "btn btn-accent btn-sm", text: "Approve", onclick: async () => { const r = await bridge().call("approve_user", u.id); if (r.ok) { motion().toast(`${u.username} approved`); loadUsers(); } } }) : null,
              u.username !== "admin" ? h("button", { type: "button", class: "btn btn-quiet btn-sm", text: u.is_active ? "Disable" : "Enable", onclick: async () => { await bridge().call("toggle_user", u.id); loadUsers(); } }) : null,
              u.username !== "admin" ? h("button", { type: "button", class: "btn btn-danger btn-sm", text: "Delete", onclick: async () => { await bridge().call("delete_user", u.id); loadUsers(); } }) : null,
            ]),
          ]),
        ]))),
      ]));
      usersCard.appendChild(tw);
    }

    async function loadKeys() {
      const res = await bridge().call("list_license_keys");
      const keys = res.keys || [];
      const lic = res.license || {};
      keysCard.innerHTML = "";
      keysCard.appendChild(h("h3", { style: "margin:0;font-size:16px;font-weight:700;", text: "Secret Access & License Keys" }));

      const licBanner = h("div", {
        style: "display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;padding:10px 12px;border-radius:10px;background:var(--hc-canvas);border:1px solid var(--hc-border);font-size:12px;",
      }, [
        h("div", { style: "display:flex;align-items:center;gap:8px;" }, [
          h("span", { class: `badge ${lic.activated ? "badge-success" : "badge-warning"}`, text: lic.activated ? "Licensed" : "Demo Mode" }),
          h("span", { class: "mono", style: "font-weight:600;", text: lic.key ? `${lic.key} · ${lic.message}` : (lic.message || "No key activated") }),
        ]),
        lic.activated ? h("button", {
          type: "button", class: "btn btn-quiet btn-sm", text: "Deactivate",
          onclick: async () => { await bridge().call("deactivate_license"); motion().toast("License deactivated"); loadKeys(); },
        }) : null,
      ]);
      keysCard.appendChild(licBanner);

      const verifyIn = h("input", { class: "input mono", placeholder: "Verify Key (LAB-30D-...)" });
      const verifyMsg = h("div", { style: "display:none;font-size:12px;font-weight:600;padding:8px 10px;border-radius:8px;" });
      keysCard.appendChild(h("div", { style: "display:flex;gap:8px;" }, [
        verifyIn,
        h("button", {
          type: "button", class: "btn btn-quiet", text: "Verify Key",
          onclick: async () => {
            const vr = await bridge().call("validate_license_key", verifyIn.value);
            verifyMsg.style.display = "block";
            verifyMsg.style.background = vr.valid ? "var(--hc-success-soft)" : "var(--hc-high-soft)";
            verifyMsg.style.color = vr.valid ? "var(--hc-success)" : "var(--hc-high)";
            verifyMsg.textContent = vr.message || "Checked";
          },
        }),
      ]));
      keysCard.appendChild(verifyMsg);

      const daysIn = h("input", { class: "input mono", type: "number", value: "30" });
      const hrsIn = h("input", { class: "input mono", type: "number", value: "0" });
      const lblIn = h("input", { class: "input", placeholder: "Client / Branch Label" });
      const latestBox = h("div", { class: "mono", style: "display:none;padding:10px 12px;border-radius:10px;background:var(--hc-aqua-soft);color:var(--hc-ink);font-weight:700;" });

      keysCard.appendChild(h("div", { class: "grid-3" }, [
        h("div", { class: "field-group" }, [h("label", { class: "field-label", text: "Days" }), daysIn]),
        h("div", { class: "field-group" }, [h("label", { class: "field-label", text: "Hours" }), hrsIn]),
        h("div", { class: "field-group" }, [h("label", { class: "field-label", text: "Client Label" }), lblIn]),
      ]));
      keysCard.appendChild(h("button", {
        type: "button", class: "btn btn-accent", text: "Generate Timed Secret Key",
        onclick: async () => {
          const r = await bridge().call("generate_license_key", Number(daysIn.value || 0), Number(hrsIn.value || 0), lblIn.value);
          if (!r.ok) { motion().toast(r.error, "error"); return; }
          latestBox.style.display = "block";
          latestBox.textContent = `Generated: ${r.license_key} (Expires: ${r.expires_at})`;
          verifyIn.value = r.license_key;
          motion().toast(`Key generated: ${r.license_key}`);
          loadKeys();
        },
      }));
      keysCard.appendChild(latestBox);

      const tw = h("div", { class: "table-wrap" });
      tw.appendChild(h("table", { class: "data-table" }, [
        h("thead", {}, [h("tr", {}, [h("th", { text: "Key" }), h("th", { text: "Expires" }), h("th", { text: "Status" }), h("th", { text: "Actions" })])]),
        h("tbody", {}, keys.map((k) => h("tr", {}, [
          h("td", {}, [h("div", { class: "mono", style: "font-weight:700;font-size:12px;", text: k.license_key }), h("div", { style: "font-size:12px;color:var(--hc-ink-soft);", text: k.label || "Client" })]),
          h("td", { class: "mono", style: "font-size:12px;", text: String(k.expires_at || "").slice(0, 16) }),
          h("td", {}, [h("span", { class: `badge ${k.computed_status === "Active" ? "badge-success" : "badge-high"}`, text: k.computed_status })]),
          h("td", {}, [
            h("div", { style: "display:flex;gap:6px;flex-wrap:wrap;" }, [
              k.computed_status === "Active" ? h("button", { type: "button", class: "btn btn-primary btn-sm", text: "Activate", onclick: async () => { const r = await bridge().call("activate_license", k.license_key); if (r.ok) { motion().toast("License activated!"); loadKeys(); } else motion().toast(r.message || r.error, "error"); } }) : null,
              h("button", { type: "button", class: "btn btn-quiet btn-sm", text: "Copy", onclick: () => { if (navigator.clipboard) navigator.clipboard.writeText(k.license_key).catch(() => {}); motion().toast("Key copied"); } }),
              h("button", { type: "button", class: "btn btn-quiet btn-sm", text: k.is_active ? "Disable" : "Enable", onclick: async () => { await bridge().call("toggle_license_key", k.id, !k.is_active); loadKeys(); } }),
              h("button", { type: "button", class: "btn btn-danger btn-sm", text: "Del", onclick: async () => { await bridge().call("delete_license_key", k.id); loadKeys(); } }),
            ]),
          ]),
        ]))),
      ]));
      keysCard.appendChild(tw);
    }

    wrap.appendChild(usersCard);
    wrap.appendChild(keysCard);
    container.appendChild(wrap);
    loadUsers();
    loadKeys();
  }

  // ── SCR-12: Clinical Alerts Center Modal (620x420) ───────────
  async function openAlertsModal(app) {
    const backdrop = h("div", { class: "modal-backdrop", onclick: (e) => { if (e.target === backdrop) backdrop.remove(); } });
    const box = h("div", { class: "modal-box", style: "width:620px;max-height:460px;padding:22px;display:flex;flex-direction:column;gap:12px;" });
    const hdr = h("div", { style: "display:flex;justify-content:space-between;align-items:center;" }, [
      h("h2", { style: "margin:0;font-size:18px;font-weight:700;", text: "Clinical Alerts Center" }),
      h("button", { type: "button", class: "icon-btn", onclick: () => backdrop.remove() }, [svgSpan(icons().close(18))]),
    ]);
    const list = h("div", { style: "overflow-y:auto;display:flex;flex-direction:column;gap:8px;" });
    const res = await bridge().call("get_notifications");
    const alerts = res.alerts || [];
    if (alerts.length === 0) {
      list.appendChild(h("div", { style: "padding:28px;text-align:center;color:var(--hc-success);font-weight:600;", text: "All Clear — No pending critical alerts." }));
    } else {
      alerts.forEach((a) => {
        const bCls = a.level === "critical" ? "badge-high" : a.level === "warning" ? "badge-warning" : "badge-low";
        list.appendChild(h("div", {
          style: "padding:12px;border-radius:12px;background:var(--hc-surface);border:1px solid var(--hc-border);display:flex;justify-content:space-between;align-items:center;cursor:pointer;",
          onclick: () => {
            backdrop.remove();
            if (a.page === "results" && a.order_id) app.openOrderResults(a.order_id);
            else app.navigate(a.page || "patients");
          },
        }, [
          h("div", {}, [
            h("div", { style: "font-weight:600;", text: a.title }),
            h("div", { style: "font-size:12px;color:var(--hc-ink-soft);", text: a.detail }),
          ]),
          h("span", { class: `badge ${bCls}`, text: a.level.toUpperCase() }),
        ]));
      });
    }
    box.appendChild(hdr);
    box.appendChild(list);
    backdrop.appendChild(box);
    document.body.appendChild(backdrop);
  }

  // ── SCR-13: Quick Global Search Modal (700x460, Ctrl+K) ──────
  function openSearchModal(app) {
    const backdrop = h("div", { class: "modal-backdrop", onclick: (e) => { if (e.target === backdrop) backdrop.remove(); } });
    const box = h("div", { class: "modal-box", style: "width:700px;max-height:480px;padding:20px;display:flex;flex-direction:column;gap:12px;" });
    const sIn = h("input", { class: "input", placeholder: "Type patient name, Lab ID, doctor, or test code..." });
    const out = h("div", { style: "overflow-y:auto;display:flex;flex-direction:column;gap:10px;min-height:240px;" });

    async function runSearch() {
      const r = await bridge().call("global_search", sIn.value);
      const data = r.results || { orders: [], doctors: [], tests: [] };
      out.innerHTML = "";
      if (!sIn.value.trim()) {
        out.appendChild(h("div", { style: "padding:24px;text-align:center;color:var(--hc-ink-soft);", text: "Search across patients, lab orders, doctors, and tests." }));
        return;
      }
      (data.orders || []).forEach((o) => {
        out.appendChild(h("div", {
          style: "padding:10px 12px;border-radius:10px;background:#fff;border:1px solid var(--hc-border);display:flex;justify-content:space-between;cursor:pointer;",
          onclick: () => { backdrop.remove(); app.openOrderResults(o.id); },
        }, [
          h("span", { style: "font-weight:600;", text: `${o.lab_no} — ${o.patient_name}` }),
          h("span", { class: "badge badge-neutral", text: o.status }),
        ]));
      });
      (data.doctors || []).forEach((d) => {
        out.appendChild(h("div", {
          style: "padding:10px 12px;border-radius:10px;background:#fff;border:1px solid var(--hc-border);display:flex;justify-content:space-between;cursor:pointer;",
          onclick: () => { backdrop.remove(); app.navigate("doctors"); },
        }, [
          h("span", { style: "font-weight:600;", text: `${d.name} (${d.specialty || "Doctor"})` }),
          h("span", { class: "badge badge-success", text: "Doctor" }),
        ]));
      });
      (data.tests || []).forEach((t) => {
        out.appendChild(h("div", {
          style: "padding:10px 12px;border-radius:10px;background:#fff;border:1px solid var(--hc-border);display:flex;justify-content:space-between;cursor:pointer;",
          onclick: () => { backdrop.remove(); app.navigate("tests"); },
        }, [
          h("span", { style: "font-weight:600;", text: `${t.test_name} (${t.test_code})` }),
          h("span", { class: "mono", text: fmtRs(t.fee) }),
        ]));
      });
    }

    sIn.addEventListener("input", runSearch);
    box.appendChild(h("div", { style: "display:flex;justify-content:space-between;align-items:center;" }, [
      h("h2", { style: "margin:0;font-size:17px;font-weight:700;", text: "Quick Global Search" }),
      h("button", { type: "button", class: "icon-btn", onclick: () => backdrop.remove() }, [svgSpan(icons().close(18))]),
    ]));
    box.appendChild(sIn);
    box.appendChild(out);
    backdrop.appendChild(box);
    document.body.appendChild(backdrop);
    runSearch();
    setTimeout(() => sIn.focus(), 50);
  }

  // ── SCR-14: Quick Add Doctor Modal (520w) ────────────────────
  function openQuickDoctorModal(onSaved) {
    const backdrop = h("div", { class: "modal-backdrop", onclick: (e) => { if (e.target === backdrop) backdrop.remove(); } });
    const nameIn = h("input", { class: "input", placeholder: "Dr. Full Name" });
    const spIn = h("input", { class: "input", placeholder: "Specialty" });
    const phIn = h("input", { class: "input", placeholder: "Phone" });
    const clIn = h("input", { class: "input", placeholder: "Clinic / Hospital" });
    const box = h("div", { class: "modal-box", style: "width:520px;padding:24px;display:flex;flex-direction:column;gap:12px;" }, [
      h("h2", { style: "margin:0;font-size:18px;font-weight:700;", text: "Quick Add Referring Doctor" }),
      h("div", { class: "field-group" }, [h("label", { class: "field-label", text: "Doctor Name *" }), nameIn]),
      h("div", { class: "grid-2" }, [
        h("div", { class: "field-group" }, [h("label", { class: "field-label", text: "Specialty" }), spIn]),
        h("div", { class: "field-group" }, [h("label", { class: "field-label", text: "Phone" }), phIn]),
      ]),
      h("div", { class: "field-group" }, [h("label", { class: "field-label", text: "Clinic / Hospital" }), clIn]),
      h("div", { style: "display:flex;justify-content:flex-end;gap:10px;margin-top:6px;" }, [
        h("button", { type: "button", class: "btn btn-quiet", text: "Cancel", onclick: () => backdrop.remove() }),
        h("button", {
          type: "button", class: "btn btn-primary", text: "Save & Select Doctor",
          onclick: async () => {
            if (!nameIn.value.trim()) { motion().toast("Doctor name required", "error"); return; }
            const r = await bridge().call("save_doctor", { name: nameIn.value.trim(), specialty: spIn.value, phone: phIn.value, clinic_name: clIn.value });
            if (!r.ok) { motion().toast(r.error, "error"); return; }
            backdrop.remove();
            motion().toast("Doctor added");
            if (onSaved) onSaved(nameIn.value.trim());
          },
        }),
      ]),
    ]);
    backdrop.appendChild(box);
    document.body.appendChild(backdrop);
    setTimeout(() => nameIn.focus(), 50);
  }

  // ── SCR-15: Collect Payment Modal (400w) ─────────────────────
  function openCollectPaymentModal(order, onSaved) {
    const net = Math.max(0, Number(order.total_fee || 0) - Number(order.discount || 0));
    const currentDue = Math.max(0, net - Number(order.paid_amount || 0));
    const backdrop = h("div", { class: "modal-backdrop", onclick: (e) => { if (e.target === backdrop) backdrop.remove(); } });
    const amtIn = h("input", { class: "input mono", type: "number", value: String(Math.round(currentDue)) });
    const discIn = h("input", { class: "input mono", type: "number", value: String(Math.round(Number(order.discount || 0))) });
    const box = h("div", { class: "modal-box", style: "width:420px;padding:24px;display:flex;flex-direction:column;gap:12px;" }, [
      h("h2", { style: "margin:0;font-size:18px;font-weight:700;", text: order.patient_name }),
      h("div", { class: "mono", style: "font-size:13px;color:var(--hc-ink-soft);", text: `Lab ID: ${order.lab_no} · Current Due: ${fmtRs(currentDue)}` }),
      h("div", { class: "field-group" }, [h("label", { class: "field-label", text: "Receive Cash Now (Rs.)" }), amtIn]),
      h("div", { class: "field-group" }, [h("label", { class: "field-label", text: "Total Discount (Rs.)" }), discIn]),
      h("div", { style: "display:flex;justify-content:flex-end;gap:10px;margin-top:6px;" }, [
        h("button", { type: "button", class: "btn btn-quiet", text: "Cancel", onclick: () => backdrop.remove() }),
        h("button", {
          type: "button", class: "btn btn-accent", text: "Save Payment",
          onclick: async () => {
            const r = await bridge().call("collect_payment", order.id, Number(amtIn.value || 0), Number(discIn.value || 0));
            if (!r.ok) { motion().toast(r.error, "error"); return; }
            backdrop.remove();
            motion().toast(`Payment saved! Remaining Due: ${fmtRs(r.remaining_due)}`);
            if (onSaved) onSaved();
          },
        }),
      ]),
    ]);
    backdrop.appendChild(box);
    document.body.appendChild(backdrop);
  }

  // ── SCR-19: License Activation Modal ─────────────────────────
  function openLicenseModal() {
    const backdrop = h("div", { class: "modal-backdrop", onclick: (e) => { if (e.target === backdrop) backdrop.remove(); } });
    const keyIn = h("input", { class: "input mono", placeholder: "LAB-365D-XXXX-XXXX" });
    const msgBox = h("div", { style: "font-size:13px;font-weight:600;display:none;" });
    const box = h("div", { class: "modal-box", style: "width:460px;padding:24px;display:flex;flex-direction:column;gap:12px;" }, [
      h("h2", { style: "margin:0;font-size:18px;font-weight:700;", text: "Activate Homigo Care License" }),
      h("p", { style: "margin:0;font-size:13px;color:var(--hc-ink-soft);", text: "Enter a secret key issued by Secret Key Manager." }),
      msgBox,
      keyIn,
      h("div", { style: "display:flex;justify-content:space-between;gap:10px;" }, [
        h("button", {
          type: "button", class: "btn btn-quiet", text: "Deactivate",
          onclick: async () => {
            const r = await bridge().call("deactivate_license");
            msgBox.style.display = "block";
            msgBox.style.color = r.ok ? "var(--hc-ink)" : "var(--hc-high)";
            msgBox.textContent = r.message || r.error;
            if (r.ok) motion().toast("Switched to Demo Mode");
          },
        }),
        h("div", { style: "display:flex;gap:8px;" }, [
          h("button", { type: "button", class: "btn btn-quiet", text: "Close", onclick: () => backdrop.remove() }),
          h("button", {
            type: "button", class: "btn btn-accent", text: "Activate",
            onclick: async () => {
              const r = await bridge().call("activate_license", keyIn.value);
              msgBox.style.display = "block";
              msgBox.style.color = r.ok ? "var(--hc-success)" : "var(--hc-high)";
              msgBox.textContent = r.message || r.error;
              if (r.ok) motion().toast("License activated!");
            },
          }),
        ]),
      ]),
    ]);
    backdrop.appendChild(box);
    document.body.appendChild(backdrop);
    setTimeout(() => keyIn.focus(), 50);
  }

  // ── SCR-20: A4 Report & 80mm Receipt Print Preview ───────────
  function openPrintPreviewModal(order, results) {
    let previewMode = "a4";
    const backdrop = h("div", { class: "modal-backdrop", onclick: (e) => { if (e.target === backdrop) backdrop.remove(); } });
    const box = h("div", { class: "modal-box", style: "width:780px;max-height:90vh;padding:24px;display:flex;flex-direction:column;gap:14px;" });
    const sheetHost = h("div", { style: "overflow-y:auto;display:flex;justify-content:center;" });
    const net = Math.max(0, Number(order.total_fee || 0) - Number(order.discount || 0));
    const due = Math.max(0, net - Number(order.paid_amount || 0));

    function drawSheet() {
      sheetHost.innerHTML = "";
      if (previewMode === "a4") {
        sheetHost.appendChild(h("div", { style: "width:100%;background:#fff;border:1px solid #cbd5e1;border-radius:12px;padding:24px;" }, [
          h("div", { style: "display:flex;align-items:center;justify-content:center;gap:12px;border-bottom:2px solid var(--hc-primary);padding-bottom:10px;margin-bottom:14px;" }, [
            h("img", { src: "assets/brand/logo_mark.png", alt: "Homigo Care", style: "width:42px;height:42px;object-fit:contain;" }),
            h("div", { style: "text-align:center;" }, [
              h("h2", { style: "margin:0;color:var(--hc-primary);font-size:18px;font-weight:700;", text: "HOMIGO CARE DIAGNOSTIC LABORATORY" }),
              h("div", { style: "font-size:12px;color:var(--hc-ink-soft);", text: "Because Care Begins at Home" }),
            ]),
          ]),
          h("div", { style: "display:grid;grid-template-columns:1fr 1fr;gap:8px;border:1px solid #1e293b;padding:10px;font-size:13px;margin-bottom:14px;" }, [
            h("div", { text: `Lab ID: ${order.lab_no}` }),
            h("div", { text: `Date: ${order.reporting_date || "-"}` }),
            h("div", { text: `Patient: ${order.patient_name}` }),
            h("div", { text: `Age/Sex: ${order.age_text || "-"} / ${order.gender || "-"}` }),
            h("div", { text: `Ref By: ${order.ref_by || "Self"}` }),
            h("div", { text: `Specimen: ${order.specimen || "Blood"}` }),
          ]),
          h("div", { class: "table-wrap" }, [
            h("table", { class: "data-table" }, [
              h("thead", {}, [h("tr", {}, [h("th", { text: "Test Parameter" }), h("th", { text: "Result" }), h("th", { text: "Unit" }), h("th", { text: "Normal Range" })])]),
              h("tbody", {}, (results || []).map((r) => {
                const abn = ["HIGH", "LOW", "ABNORMAL"].includes(String(r.flag || "").toUpperCase());
                return h("tr", {}, [
                  h("td", { text: r.param_name }),
                  h("td", { class: "mono", style: `font-weight:700;${abn ? "text-decoration:underline;color:#B42318;" : ""}`, text: `${r.result_value || "-"} ${r.flag && r.flag !== "NORMAL" ? `(${r.flag})` : ""}` }),
                  h("td", { text: r.unit || "" }),
                  h("td", { text: r.normal_range || "" }),
                ]);
              })),
            ]),
          ]),
        ]));
      } else {
        sheetHost.appendChild(h("div", { class: "mono", style: "width:320px;background:#fff;border:1px dashed #64748b;border-radius:8px;padding:18px;font-size:12px;" }, [
          h("div", { style: "text-align:center;border-bottom:1px dashed #94a3b8;padding-bottom:8px;margin-bottom:8px;" }, [
            h("img", { src: "assets/brand/logo_mark.png", alt: "Logo", style: "width:32px;height:32px;object-fit:contain;margin:0 auto 4px;" }),
            h("div", { style: "font-weight:700;font-size:13px;", text: "HOMIGO CARE LAB" }),
            h("div", { style: "font-size:11px;color:#475569;", text: "80mm Official Cash Receipt" }),
          ]),
          h("div", { style: "margin-bottom:8px;" }, [
            h("div", { text: `Lab ID: ${order.lab_no}` }),
            h("div", { text: `Date: ${order.reporting_date || "-"}` }),
            h("div", { text: `Patient: ${order.patient_name}` }),
            h("div", { text: `Ref By: ${order.ref_by || "Self"}` }),
          ]),
          h("div", { style: "border-top:1px dashed #94a3b8;border-bottom:1px dashed #94a3b8;padding:6px 0;margin:8px 0;" }, [
            h("div", { style: "display:flex;justify-content:space-between;", text: "" }, [h("span", { text: "Gross Total:" }), h("span", { text: fmtRs(order.total_fee) })]),
            h("div", { style: "display:flex;justify-content:space-between;", text: "" }, [h("span", { text: "Discount:" }), h("span", { text: fmtRs(order.discount) })]),
            h("div", { style: "display:flex;justify-content:space-between;font-weight:700;", text: "" }, [h("span", { text: "Net Payable:" }), h("span", { text: fmtRs(net) })]),
            h("div", { style: "display:flex;justify-content:space-between;", text: "" }, [h("span", { text: "Paid:" }), h("span", { text: fmtRs(order.paid_amount) })]),
            h("div", { style: "display:flex;justify-content:space-between;font-weight:700;", text: "" }, [h("span", { text: "Balance Due:" }), h("span", { text: fmtRs(due) })]),
          ]),
          h("div", { style: "text-align:center;font-size:11px;color:#475569;", text: "Thank you for choosing Homigo Care v8.0" }),
        ]));
      }
    }

    const a4Tab = h("button", { type: "button", class: "filter-pill is-active", text: "A4 Clinical Report", onclick: () => { previewMode = "a4"; a4Tab.classList.add("is-active"); rcTab.classList.remove("is-active"); drawSheet(); } });
    const rcTab = h("button", { type: "button", class: "filter-pill", text: "80mm Thermal Receipt", onclick: () => { previewMode = "receipt"; rcTab.classList.add("is-active"); a4Tab.classList.remove("is-active"); drawSheet(); } });

    box.appendChild(h("div", { style: "display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;" }, [
      h("div", { class: "pill-row" }, [a4Tab, rcTab]),
      h("div", { style: "display:flex;gap:8px;" }, [
        h("button", { type: "button", class: "btn btn-primary btn-sm", text: "Export A4 PDF", onclick: async () => { await bridge().call("generate_report_pdf", order.id); motion().toast("A4 PDF generated"); } }),
        h("button", { type: "button", class: "btn btn-quiet btn-sm", text: "80mm Receipt PDF", onclick: async () => { await bridge().call("generate_receipt_pdf", order.id); motion().toast("80mm Receipt generated"); } }),
        h("button", { type: "button", class: "btn btn-quiet btn-sm", text: "Close", onclick: () => backdrop.remove() }),
      ]),
    ]));
    drawSheet();
    box.appendChild(sheetHost);
    backdrop.appendChild(box);
    document.body.appendChild(backdrop);
  }

  return {
    renderTests,
    renderDoctors,
    renderSettings,
    renderUsersKeys,
    openAlertsModal,
    openSearchModal,
    openQuickDoctorModal,
    openCollectPaymentModal,
    openLicenseModal,
    openPrintPreviewModal,
  };
})();
