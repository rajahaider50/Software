/* Homigo Care — Python pywebview Bridge + Realistic Fictional Browser Preview Fallback */

window.HC_BRIDGE = (() => {
  let useMock = false;
  let readyPromise = null;

  // Browser-preview in-memory fictional dataset (strictly marked PREVIEW DATA in UI)
  const mockDb = {
    currentUser: null,
    settings: {
      lab_name: "HOMIGO CARE DIAGNOSTIC LABORATORY",
      tagline: "Because Care Begins at Home",
      address: "Main Hospital Road, City Center",
      phone: "0300-0000000 | 0311-0000000",
      logo_path: "",
      footer_note: "Note: Home Collection facility & special care packages available.",
      show_header: 1,
      top_margin_mm: 12,
      monthly_target: 50000,
      visual_effects: "Full",
      sound_enabled: 1,
      active_license_key: "",
      signers: [
        { name: "Dr. Mahwish Nawaz", title: "MBBS (RMP)" },
        { name: "Umar Shoukat", title: "D MLT & Bsc MLT\nMedical Lab Technologist" },
        { name: "Muhammad Faisal", title: "B S (Hon) Biochem (Hu)\nBiochemist" },
      ],
    },
    users: [
      { id: 1, username: "admin", full_name: "Lab Administrator", role: "Admin", is_active: 1, must_change_password: 0, password_plain: "1234", created_at: "2026-12-01 09:00:00" },
      { id: 2, username: "staff", full_name: "Lab Operator", role: "Operator", is_active: 1, must_change_password: 0, password_plain: "1234", created_at: "2026-12-01 09:00:00" },
      { id: 3, username: "ayesha.tech", full_name: "Ayesha Siddiqui", role: "Operator", is_active: 0, must_change_password: 0, password_plain: "homigo123", created_at: "2026-12-12 14:20:00" },
    ],
    doctors: [
      { id: 1, name: "Self", specialty: "Walk-in / Direct Patient", qualification: "", clinic_name: "Self Referral", city: "", phone: "", pmdc_no: "", commission_pct: 0, status: "Active", notes: "" },
      { id: 2, name: "Dr. Maria Asif", specialty: "Gynecology & Obs", qualification: "MBBS, FCPS", clinic_name: "Maternal Care Hospital", city: "Lahore", phone: "0301-5551102", pmdc_no: "45120-P", commission_pct: 12, status: "VIP", notes: "Priority reporting" },
      { id: 3, name: "Dr. Ashfaq Khan", specialty: "Internal Medicine", qualification: "MBBS, MD", clinic_name: "Ashfaq Clinic", city: "Lahore", phone: "0302-4449911", pmdc_no: "39211-P", commission_pct: 10, status: "Active", notes: "" },
      { id: 4, name: "Dr. M Arif", specialty: "Pediatrics", qualification: "MBBS, DCH", clinic_name: "Children Care Clinic", city: "Rawalpindi", phone: "0333-8882210", pmdc_no: "51029-P", commission_pct: 10, status: "Active", notes: "" },
    ],
    tests: [
      {
        id: 1, test_code: "CP_ESR", test_name: "BLOOD CP & ESR", category: "Hematology", fee: 600, layout_type: "standard", default_note: "",
        parameters: [
          { id: 1, param_name: "WBC", unit: "/cmm", normal_range: "4000 - 10,000", min_val: 4000, max_val: 10000, sort_order: 1 },
          { id: 2, param_name: "Hemoglobin", unit: "g/dL", normal_range: "M (14 - 18) F (12 - 16)", min_val: 12, max_val: 18, sort_order: 2 },
          { id: 3, param_name: "Platelets", unit: "/cmm", normal_range: "150,000 - 450,000", min_val: 150000, max_val: 450000, sort_order: 3 },
          { id: 4, param_name: "ESR", unit: "mm/hr", normal_range: "M (0 - 10) F (0 - 20)", min_val: 0, max_val: 20, sort_order: 4 },
        ],
      },
      {
        id: 2, test_code: "LFTS", test_name: "LIVER FUNCTION TEST (LFTs)", category: "Biochemistry", fee: 1200, layout_type: "standard", default_note: "Performed with quality control.",
        parameters: [
          { id: 5, param_name: "T. Bilirubin", unit: "mg/dL", normal_range: "0.1 - 1.0", min_val: 0.1, max_val: 1.0, sort_order: 1 },
          { id: 6, param_name: "S.G.P.T (ALT)", unit: "U/L", normal_range: "Up to 40 U/L", min_val: 0, max_val: 40, sort_order: 2 },
          { id: 7, param_name: "Alkaline Phosphatase", unit: "U/L", normal_range: "98 - 279 U/L", min_val: 98, max_val: 279, sort_order: 3 },
        ],
      },
      {
        id: 3, test_code: "GLUCOSE", test_name: "GLUCOSE FASTING / RANDOM", category: "Biochemistry", fee: 250, layout_type: "standard", default_note: "",
        parameters: [
          { id: 8, param_name: "Glucose Random", unit: "mg/dL", normal_range: "75 - 160", min_val: 75, max_val: 160, sort_order: 1 },
        ],
      },
      {
        id: 4, test_code: "CRP", test_name: "C-REACTIVE PROTEIN (CRP)", category: "Serology", fee: 800, layout_type: "standard", default_note: "",
        parameters: [
          { id: 9, param_name: "CRP Quantitative", unit: "mg/L", normal_range: "< 6.0", min_val: 0, max_val: 6.0, sort_order: 1 },
        ],
      },
    ],
    orders: [
      {
        id: 1, lab_no: "01/26", patient_name: "Sanaullah Malik (Sample)", age_text: "42 Y", gender: "Male", phone: "0300-1122334",
        ref_by: "Dr. Ashfaq Khan", specimen: "Blood", collection_date: "13-12-2026", reporting_date: "13-12-2026",
        total_fee: 1800, discount: 100, paid_amount: 1200, status: "Completed", created_by: "admin",
        results: [
          { id: 101, order_id: 1, test_id: 1, test_name: "BLOOD CP & ESR", param_name: "WBC", result_value: "11800", unit: "/cmm", normal_range: "4000 - 10,000", min_val: 4000, max_val: 10000, flag: "HIGH" },
          { id: 102, order_id: 1, test_id: 1, test_name: "BLOOD CP & ESR", param_name: "Hemoglobin", result_value: "14.2", unit: "g/dL", normal_range: "12 - 18", min_val: 12, max_val: 18, flag: "NORMAL" },
          { id: 103, order_id: 1, test_id: 2, test_name: "LIVER FUNCTION TEST (LFTs)", param_name: "S.G.P.T (ALT)", result_value: "52", unit: "U/L", normal_range: "Up to 40 U/L", min_val: 0, max_val: 40, flag: "HIGH" },
        ],
      },
      {
        id: 2, lab_no: "02/26", patient_name: "Zainab Bibi (Sample)", age_text: "29 Y", gender: "Female", phone: "0321-8899001",
        ref_by: "Dr. Maria Asif", specimen: "Blood", collection_date: "13-12-2026", reporting_date: "13-12-2026",
        total_fee: 800, discount: 0, paid_amount: 800, status: "Pending", created_by: "staff",
        results: [
          { id: 201, order_id: 2, test_id: 4, test_name: "C-REACTIVE PROTEIN (CRP)", param_name: "CRP Quantitative", result_value: "", unit: "mg/L", normal_range: "< 6.0", min_val: 0, max_val: 6.0, flag: "" },
        ],
      },
    ],
    keys: [
      { id: 1, license_key: "LAB-365D-HC26-991A", label: "Homigo Primary Lab (Demo)", days_valid: 365, expires_at: "2027-12-13 23:59:59", is_active: 1, created_by: "admin", created_at: "2026-12-01 09:00:00", computed_status: "Active" },
    ],
    activities: [
      { id: 1, action_type: "result", title: "Results Saved: 01/26", detail: "Sanaullah Malik (Sample) | 2 HIGH flags", actor: "admin", created_at: "2026-12-13 10:15:00" },
      { id: 2, action_type: "booking", title: "New Booking: 02/26", detail: "Zainab Bibi (Sample) | Net: Rs. 800", actor: "staff", created_at: "2026-12-13 11:05:00" },
    ],
  };

  function autoFlag(valStr, minV, maxV) {
    const s = String(valStr || "").trim();
    if (!s) return "";
    if (minV !== null && minV !== undefined && maxV !== null && maxV !== undefined) {
      const n = Number(s.replace(/,/g, ""));
      if (!Number.isNaN(n)) {
        if (n < Number(minV)) return "LOW";
        if (n > Number(maxV)) return "HIGH";
        return "NORMAL";
      }
    }
    const low = s.toLowerCase();
    if (low.includes("positive") || low.includes("reactive")) return "ABNORMAL";
    if (low.includes("negative")) return "NORMAL";
    return "";
  }

  function waitBridge() {
    if (readyPromise) return readyPromise;
    readyPromise = new Promise((resolve) => {
      if (window.pywebview && window.pywebview.api) {
        useMock = false;
        resolve(window.pywebview.api);
        return;
      }
      let settled = false;
      const onReady = () => {
        if (settled) return;
        settled = true;
        useMock = !(window.pywebview && window.pywebview.api);
        resolve(useMock ? null : window.pywebview.api);
      };
      window.addEventListener("pywebviewready", onReady, { once: true });
      setTimeout(onReady, 320);
    });
    return readyPromise;
  }

  async function callApi(method, ...args) {
    const api = await waitBridge();
    if (api && typeof api[method] === "function") {
      return await api[method](...args);
    }
    useMock = true;
    return mockDispatch(method, ...args);
  }

  function mockRequireAuth() {
    if (!mockDb.currentUser) throw new Error("Please sign in first.");
    return mockDb.currentUser;
  }
  function mockRequireAdmin() {
    const u = mockRequireAuth();
    if (u.role !== "Admin") throw new Error("Administrator permission is required.");
    return u;
  }

  function mockDispatch(method, ...args) {
    try {
      switch (method) {
        case "get_bootstrap_state":
          return { ok: true, mode: "preview", settings: mockDb.settings, license: { activated: false, key: "", message: "Browser Preview Mode" }, user: mockDb.currentUser };
        case "login": {
          const [u, p] = args;
          const cleanU = String(u || "").trim().toLowerCase();
          const found = mockDb.users.find((x) => x.username.toLowerCase() === cleanU);
          if (!found || found.password_plain !== p) return { ok: false, error: "Invalid username or password." };
          if (!found.is_active) return { ok: false, code: "pending_approval", error: "Your account is awaiting Admin approval in Users & Secret Keys." };
          mockDb.currentUser = { id: found.id, username: found.username, full_name: found.full_name, role: found.role, is_active: 1, must_change_password: found.must_change_password };
          return { ok: true, user: mockDb.currentUser, settings: mockDb.settings, license: { activated: !!mockDb.settings.active_license_key, key: mockDb.settings.active_license_key, message: "Preview Mode" } };
        }
        case "register": {
          const [full, uname, pass] = args;
          if (!full || !uname || !pass || pass.length < 6) return { ok: false, error: "Full name, username, and password (min 6 chars) are required." };
          if (mockDb.users.some((x) => x.username.toLowerCase() === String(uname).toLowerCase())) return { ok: false, error: "Username already exists." };
          mockDb.users.push({ id: mockDb.users.length + 1, username: uname, full_name: full, role: "Operator", is_active: 0, must_change_password: 0, password_plain: pass, created_at: "2026-12-13 12:00:00" });
          return { ok: true, status: "pending_approval", message: "Account created! An Admin must approve your account in Users & Secret Keys before sign in." };
        }
        case "change_my_password": {
          const u = mockRequireAuth();
          const [np] = args;
          if (!np || String(np).length < 6 || String(np) === "1234") return { ok: false, error: "Choose at least 6 characters (not '1234')." };
          const rec = mockDb.users.find((x) => x.id === u.id);
          if (rec) { rec.password_plain = np; rec.must_change_password = 0; }
          mockDb.currentUser.must_change_password = 0;
          return { ok: true, user: mockDb.currentUser };
        }
        case "logout":
          mockDb.currentUser = null;
          return { ok: true };
        case "get_dashboard": {
          mockRequireAuth();
          let gross = 0, disc = 0, paid = 0, comp = 0, pend = 0, abn = 0;
          const byDate = {};
          const byDoc = {};
          mockDb.orders.forEach((o) => {
            gross += Number(o.total_fee || 0);
            disc += Number(o.discount || 0);
            paid += Number(o.paid_amount || 0);
            if (o.status === "Completed") comp++; else pend++;
            (o.results || []).forEach((r) => { if (["HIGH", "LOW", "ABNORMAL"].includes(r.flag)) abn++; });
            const dk = o.reporting_date || "13-12-2026";
            if (!byDate[dk]) byDate[dk] = { date: dk, net: 0, collected: 0, orders: 0 };
            byDate[dk].net += Math.max(0, o.total_fee - o.discount);
            byDate[dk].collected += o.paid_amount;
            byDate[dk].orders += 1;
            const ref = o.ref_by || "Self";
            if (!byDoc[ref]) byDoc[ref] = { name: ref, count: 0, revenue: 0 };
            byDoc[ref].count++;
            byDoc[ref].revenue += Math.max(0, o.total_fee - o.discount);
          });
          const net = Math.max(0, gross - disc);
          const due = Math.max(0, net - paid);
          const trend = Object.values(byDate).map((pt) => ({ ...pt, moving_avg: pt.net }));
          return {
            ok: true,
            data: {
              total_orders: mockDb.orders.length,
              unique_patients: mockDb.orders.length,
              completed: comp, pending: pend,
              delivered_pct: mockDb.orders.length ? Math.round((comp / mockDb.orders.length) * 100) : 100,
              abnormal_flags: abn, tests_count: mockDb.tests.length,
              doctors_count: mockDb.doctors.length, active_doctors: mockDb.doctors.filter((d) => d.status === "Active" || d.status === "VIP").length,
              gross, discount: disc, net_billing: net, collected: paid, pending_due: due,
              monthly_target: mockDb.settings.monthly_target,
              target_pct: Math.min(100, Math.round((net / mockDb.settings.monthly_target) * 100)),
              trend, categories: [{ category: "Hematology", test_count: 3 }, { category: "Biochemistry", test_count: 2 }, { category: "Serology", test_count: 1 }],
              top_doctors: Object.values(byDoc).sort((a, b) => b.revenue - a.revenue),
              recent_orders: mockDb.orders.slice(0, 8),
              dates_with_orders: { "13-12-2026": mockDb.orders.length },
              activities: mockDb.activities,
              license: { activated: !!mockDb.settings.active_license_key, key: mockDb.settings.active_license_key, message: "Preview Mode" },
            },
          };
        }
        case "get_notifications": {
          mockRequireAuth();
          const alerts = [];
          mockDb.orders.filter((o) => o.status !== "Completed").forEach((o) => alerts.push({ level: "warning", page: "results", order_id: o.id, title: `Pending Result: ${o.lab_no} (${o.patient_name})`, detail: `Reporting: ${o.reporting_date}` }));
          mockDb.orders.forEach((o) => {
            const net = Math.max(0, o.total_fee - o.discount);
            if (net - o.paid_amount > 0.5) alerts.push({ level: "info", page: "patients", order_id: o.id, title: `Due Balance Rs. ${(net - o.paid_amount).toLocaleString()}: ${o.patient_name}`, detail: `Lab ID: ${o.lab_no}` });
          });
          return { ok: true, alerts };
        }
        case "global_search": {
          mockRequireAuth();
          const q = String(args[0] || "").toLowerCase().trim();
          if (!q) return { ok: true, results: { orders: [], doctors: [], tests: [] } };
          return {
            ok: true,
            results: {
              orders: mockDb.orders.filter((o) => `${o.lab_no} ${o.patient_name} ${o.phone}`.toLowerCase().includes(q)),
              doctors: mockDb.doctors.filter((d) => `${d.name} ${d.specialty} ${d.clinic_name}`.toLowerCase().includes(q)),
              tests: mockDb.tests.filter((t) => `${t.test_code} ${t.test_name} ${t.category}`.toLowerCase().includes(q)),
            },
          };
        }
        case "next_lab_no":
          mockRequireAuth();
          return { ok: true, lab_no: `${String(mockDb.orders.length + 1).padStart(2, "0")}/26` };
        case "list_orders": {
          mockRequireAuth();
          const [q = "", st = "ALL"] = args;
          const lq = q.toLowerCase().trim();
          return { ok: true, orders: mockDb.orders.filter((o) => (st === "ALL" || o.status === st) && (!lq || `${o.lab_no} ${o.patient_name} ${o.phone} ${o.ref_by}`.toLowerCase().includes(lq))) };
        }
        case "get_order_detail": {
          mockRequireAuth();
          const o = mockDb.orders.find((x) => x.id === Number(args[0]));
          if (!o) return { ok: false, error: "Order not found." };
          const seen = new Set();
          const tests = [];
          (o.results || []).forEach((r) => { if (!seen.has(r.test_id)) { seen.add(r.test_id); tests.push({ test_id: r.test_id, test_name: r.test_name, fee: 500 }); } });
          return { ok: true, data: { order: o, results: o.results || [], tests } };
        }
        case "create_order": {
          const u = mockRequireAuth();
          const payload = args[0] || {};
          const ids = payload.test_ids || [];
          const picked = mockDb.tests.filter((t) => ids.includes(t.id));
          if (!payload.patient_name || picked.length === 0) return { ok: false, error: "Patient name and at least 1 test required." };
          const total_fee = picked.reduce((s, t) => s + Number(t.fee || 0), 0);
          const discount = Math.max(0, Math.min(total_fee, Number(payload.discount || 0)));
          const net = Math.max(0, total_fee - discount);
          const paid = payload.paid_amount === undefined ? net : Math.max(0, Math.min(net, Number(payload.paid_amount || 0)));
          const id = mockDb.orders.reduce((m, o) => Math.max(m, o.id), 0) + 1;
          const results = [];
          let rid = id * 100;
          picked.forEach((t) => (t.parameters || []).forEach((p) => {
            results.push({ id: ++rid, order_id: id, test_id: t.id, test_name: t.test_name, param_name: p.param_name, result_value: "", unit: p.unit, normal_range: p.normal_range, min_val: p.min_val, max_val: p.max_val, flag: "" });
          }));
          const newOrder = {
            id, lab_no: payload.lab_no || `${String(id).padStart(2, "0")}/26`,
            patient_name: payload.patient_name, age_text: payload.age_text || "", gender: payload.gender || "Male",
            phone: payload.phone || "", ref_by: payload.ref_by || "Self", specimen: payload.specimen || "Blood",
            collection_date: payload.collection_date || "13-12-2026", reporting_date: payload.reporting_date || "13-12-2026",
            total_fee, discount, paid_amount: paid, status: "Pending", created_by: u.username, results,
          };
          mockDb.orders.unshift(newOrder);
          return { ok: true, data: { id, lab_no: newOrder.lab_no, total_fee, net_fee: net, paid_amount: paid } };
        }
        case "save_results": {
          mockRequireAuth();
          const [oid, list, status] = args;
          const o = mockDb.orders.find((x) => x.id === Number(oid));
          if (!o) return { ok: false, error: "Order not found." };
          list.forEach((it) => {
            const r = o.results.find((x) => x.id === Number(it.id));
            if (r) {
              r.result_value = String(it.result_value || "").trim();
              r.flag = autoFlag(r.result_value, r.min_val, r.max_val) || it.flag || "";
            }
          });
          o.status = status === "Pending" ? "Pending" : "Completed";
          return { ok: true, data: { ok: true, status: o.status } };
        }
        case "delete_order": {
          mockRequireAdmin();
          mockDb.orders = mockDb.orders.filter((x) => x.id !== Number(args[0]));
          return { ok: true };
        }
        case "get_patients": {
          mockRequireAuth();
          const [q = "", duesOnly = false] = args;
          const map = {};
          mockDb.orders.forEach((o) => {
            const k = `${o.patient_name.toLowerCase()}::${o.phone}`;
            const net = Math.max(0, o.total_fee - o.discount);
            const due = Math.max(0, net - o.paid_amount);
            if (!map[k]) map[k] = { patient_name: o.patient_name, phone: o.phone || "-", age_text: o.age_text, gender: o.gender, visits: 0, last_visit: o.reporting_date, latest_lab_no: o.lab_no, latest_order_id: o.id, ref_by: o.ref_by, total_billed: 0, total_paid: 0, pending_due: 0, orders: [] };
            map[k].visits++;
            map[k].total_billed += net;
            map[k].total_paid += o.paid_amount;
            map[k].pending_due += due;
            map[k].orders.push(o);
          });
          const lq = q.toLowerCase().trim();
          return { ok: true, patients: Object.values(map).filter((p) => (!duesOnly || p.pending_due > 0.01) && (!lq || `${p.patient_name} ${p.phone} ${p.latest_lab_no}`.toLowerCase().includes(lq))) };
        }
        case "collect_payment": {
          mockRequireAuth();
          const [oid, addAmt, disc] = args;
          const o = mockDb.orders.find((x) => x.id === Number(oid));
          if (!o) return { ok: false, error: "Order not found." };
          if (disc !== null && disc !== undefined) o.discount = Math.max(0, Math.min(o.total_fee, Number(disc)));
          const net = Math.max(0, o.total_fee - o.discount);
          o.paid_amount = Math.min(net, o.paid_amount + Math.max(0, Number(addAmt || 0)));
          return { ok: true, remaining_due: Math.max(0, net - o.paid_amount) };
        }
        case "list_tests":
          mockRequireAuth();
          return { ok: true, tests: mockDb.tests };
        case "save_test": {
          mockRequireAdmin();
          const [tid, p] = args;
          if (!p.test_code || !p.test_name) return { ok: false, error: "Test code and name are required." };
          if (tid) {
            const idx = mockDb.tests.findIndex((t) => t.id === Number(tid));
            if (idx >= 0) mockDb.tests[idx] = { ...mockDb.tests[idx], ...p, id: Number(tid) };
            return { ok: true, data: { id: Number(tid) } };
          }
          const nid = mockDb.tests.reduce((m, t) => Math.max(m, t.id), 0) + 1;
          mockDb.tests.push({ ...p, id: nid });
          return { ok: true, data: { id: nid } };
        }
        case "delete_test":
          mockRequireAdmin();
          mockDb.tests = mockDb.tests.filter((t) => t.id !== Number(args[0]));
          return { ok: true };
        case "list_doctors": {
          mockRequireAuth();
          const [q = "", st = "All"] = args;
          const lq = q.toLowerCase().trim();
          const out = mockDb.doctors.map((d) => {
            const rel = mockDb.orders.filter((o) => o.ref_by === d.name);
            const total_billed = rel.reduce((s, o) => s + Math.max(0, o.total_fee - o.discount), 0);
            return { ...d, referral_count: rel.length, total_billed, commission_earned: Math.round(total_billed * ((d.commission_pct || 0) / 100)) };
          }).filter((d) => (st === "All" || d.status === st) && (!lq || `${d.name} ${d.specialty} ${d.clinic_name}`.toLowerCase().includes(lq)));
          return { ok: true, doctors: out };
        }
        case "get_doctor_profile": {
          mockRequireAuth();
          const d = mockDb.doctors.find((x) => x.id === Number(args[0]));
          if (!d) return { ok: false, error: "Doctor not found." };
          const rel = mockDb.orders.filter((o) => o.ref_by === d.name);
          const total_billed = rel.reduce((s, o) => s + Math.max(0, o.total_fee - o.discount), 0);
          return { ok: true, doctor: { ...d, orders: rel, referral_count: rel.length, total_billed, commission_earned: Math.round(total_billed * ((d.commission_pct || 0) / 100)) } };
        }
        case "save_doctor": {
          mockRequireAuth();
          const p = args[0] || {};
          if (!p.name) return { ok: false, error: "Doctor name is required." };
          if (p.id) {
            const i = mockDb.doctors.findIndex((x) => x.id === Number(p.id));
            if (i >= 0) mockDb.doctors[i] = { ...mockDb.doctors[i], ...p, id: Number(p.id) };
          } else {
            mockDb.doctors.push({ ...p, id: mockDb.doctors.reduce((m, x) => Math.max(m, x.id), 0) + 1 });
          }
          return { ok: true };
        }
        case "delete_doctor":
          mockRequireAdmin();
          mockDb.doctors = mockDb.doctors.filter((d) => d.id !== Number(args[0]) || d.name === "Self");
          return { ok: true };
        case "get_settings":
          mockRequireAuth();
          return { ok: true, settings: mockDb.settings, diagnostics: { db_path: "Preview Memory Store", db_size_kb: 128, integrity: "ok", backups_count: 1, counts: { lab_orders: mockDb.orders.length, test_catalog: mockDb.tests.length, doctors: mockDb.doctors.length } } };
        case "save_settings":
          mockRequireAdmin();
          mockDb.settings = { ...mockDb.settings, ...(args[0] || {}) };
          return { ok: true, settings: mockDb.settings };
        case "save_visual_preferences":
          mockRequireAuth();
          mockDb.settings.visual_effects = args[0];
          mockDb.settings.sound_enabled = args[1] ? 1 : 0;
          return { ok: true, settings: mockDb.settings };
        case "list_users":
          mockRequireAdmin();
          return { ok: true, users: mockDb.users };
        case "approve_user": {
          mockRequireAdmin();
          const u = mockDb.users.find((x) => x.id === Number(args[0]));
          if (u) u.is_active = 1;
          return { ok: true, users: mockDb.users };
        }
        case "save_user": {
          mockRequireAdmin();
          const p = args[0] || {};
          mockDb.users.push({ id: mockDb.users.length + 1, username: p.username, full_name: p.full_name, role: p.role || "Operator", is_active: 1, must_change_password: 0, password_plain: p.password, created_at: "2026-12-13 12:00:00" });
          return { ok: true, users: mockDb.users };
        }
        case "toggle_user": {
          mockRequireAdmin();
          const u = mockDb.users.find((x) => x.id === Number(args[0]));
          if (u && u.username !== "admin") u.is_active = u.is_active ? 0 : 1;
          return { ok: true, users: mockDb.users };
        }
        case "delete_user":
          mockRequireAdmin();
          mockDb.users = mockDb.users.filter((x) => x.id !== Number(args[0]) || x.username === "admin");
          return { ok: true, users: mockDb.users };
        case "list_license_keys":
          mockRequireAdmin();
          return { ok: true, keys: mockDb.keys, license: { activated: !!mockDb.settings.active_license_key, key: mockDb.settings.active_license_key } };
        case "generate_license_key": {
          mockRequireAdmin();
          const [days, hours, label] = args;
          const k = `LAB-${Math.max(1, Number(days || 30))}D-DEMO-${Math.floor(1000 + Math.random() * 9000)}`;
          mockDb.keys.unshift({ id: mockDb.keys.length + 1, license_key: k, label: label || "Preview Client", days_valid: Number(days || 30), expires_at: "2027-12-13 12:00:00", is_active: 1, created_by: "admin", created_at: "2026-12-13 12:00:00", computed_status: "Active" });
          return { ok: true, license_key: k, expires_at: "2027-12-13 12:00:00" };
        }
        case "toggle_license_key": {
          mockRequireAdmin();
          const k = mockDb.keys.find((x) => x.id === Number(args[0]));
          if (k) { k.is_active = args[1] ? 1 : 0; k.computed_status = k.is_active ? "Active" : "Disabled"; }
          return { ok: true };
        }
        case "delete_license_key":
          mockRequireAdmin();
          mockDb.keys = mockDb.keys.filter((x) => x.id !== Number(args[0]));
          return { ok: true };
        case "activate_license": {
          mockRequireAuth();
          const kStr = String(args[0] || "").trim().toUpperCase();
          const rec = mockDb.keys.find((x) => x.license_key.toUpperCase() === kStr);
          if (!rec || !rec.is_active) return { ok: false, message: "Invalid or disabled key in preview store." };
          mockDb.settings.active_license_key = kStr;
          return { ok: true, message: `Preview license activated (${kStr})`, license: { activated: true, key: kStr, message: "Preview Active" } };
        }
        case "deactivate_license":
          mockRequireAdmin();
          mockDb.settings.active_license_key = "";
          return { ok: true, message: "Demo Mode (No key activated)", license: { activated: false, key: "", message: "Demo Mode" } };
        case "validate_license_key": {
          mockRequireAuth();
          const kStr = String(args[0] || "").trim().toUpperCase();
          const rec = mockDb.keys.find((x) => x.license_key.toUpperCase() === kStr);
          if (!rec) return { ok: true, valid: false, message: "Key not found." };
          if (!rec.is_active) return { ok: true, valid: false, message: "Key is disabled." };
          return { ok: true, valid: true, message: `Valid Key (Expires: ${rec.expires_at})` };
        }
        case "create_backup":
        case "run_diagnostics":
          mockRequireAuth();
          return { ok: true, path: "Preview Backup Created", diagnostics: { db_path: "Preview Memory Store", db_size_kb: 128, integrity: "ok", backups_count: 2, counts: { lab_orders: mockDb.orders.length, test_catalog: mockDb.tests.length, doctors: mockDb.doctors.length } } };
        case "generate_report_pdf":
        case "generate_receipt_pdf":
        case "export_orders_csv":
        case "export_doctors_csv":
          mockRequireAuth();
          return { ok: true, preview_only: true, path: "Export ready in Desktop App" };
        default:
          return { ok: false, error: `Unknown bridge call: ${method}` };
      }
    } catch (err) {
      return { ok: false, error: err.message || String(err) };
    }
  }

  return {
    call: callApi,
    autoFlag,
    isPreviewMode: () => useMock,
  };
})();
