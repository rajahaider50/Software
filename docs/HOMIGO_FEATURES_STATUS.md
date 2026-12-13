# Homigo Care — Feature Registry, Screen Audit & QA Matrix

**Legend:** `DONE (Verified Linux)` | `DONE (NOT TESTED (Windows))` | `PASS` | `NOT TESTED (Windows)`

---

## 1. Master Screen Audit (All 20 Stitch Screens)

| Screen ID | Title | Route / Surface | Target File(s) | Security / Business Rules | Current Status |
| :--- | :--- | :--- | :--- | :--- | :---: |
| **SCR-01** | **Brand Intro / Splash** | Launch overlay (3.2s) | `ui/js/motion.js`, `ui/assets/brand/*.png`, `src/components/BrandIntro.tsx` | Stacked 1600x1600 PNG layers; click or `Esc` skips; DB loads during intro; zero fake delay | **DONE (Verified Web / NOT TESTED WebView2)** |
| **SCR-02** | **Sign In / Sign Up / Password Rotation** | Auth Gate | `ui/index.html`, `src/components/LoginView.tsx`, `api/bridge.py`, `server.ts` | Salted `scrypt`, auto-upgrade legacy SHA-256, NO quick-fill/password hints, new signup = `Pending Approval`, forced password change on default `admin`/`staff` | **DONE (Verified Linux)** |
| **SCR-03** | **Clinical Dashboard** | `dashboard` | `ui/js/screens_core.js`, `ui/js/charts.js`, `src/components/DashboardView.tsx` | 4 glass KPI cards, SVG Moving-Avg Spline + crosshair tooltip, Category Bars, Order Delivery Donut, Diagnostic Calendar, Recent Orders, Top Doctors, Live Activity | **DONE (Verified Linux)** |
| **SCR-04** | **Patient Booking** | `booking` | `ui/js/screens_core.js`, `src/components/BookingView.tsx` | Lab ID auto `NN/YY`, Patient/Specimen intake, Gender & 7-Specimen chips, Referring Doctor + `+ Dr`, Test search, Inline custom item fee override, Billing/Discount/Paid, 80mm Receipt | **DONE (Verified Linux)** |
| **SCR-05** | **Result Entry & PDF** | `results` | `ui/js/screens_core.js`, `src/components/ResultsView.tsx` | Split left Lab Orders Queue (`Pending Only` + search), multi-test parameter table, live `HIGH`/`LOW`/`NORMAL`/`ABNORMAL` auto-flagger, Enter-to-next-field, Progress/Flags bar, Preview, Save Draft / Save & A4 PDF (`report_pdf.py` / `pdfGenerator.ts`), WhatsApp summary copy | **DONE (Bridge/Web Verified; ReportLab Windows NOT TESTED)** |
| **SCR-06** | **Patients & Dues** | `patients` | `ui/js/screens_core.js`, `src/components/PatientsDuesView.tsx` | Grouped by `patient_name::phone`, search, `Show Pending Dues Only` filter, Collect Due Payment, Open Latest Results, Re-Book prefill | **DONE (Verified Linux)** |
| **SCR-07** | **Reports History** | `history` | `ui/js/screens_core.js`, `src/components/HistoryView.tsx` | Search Name/Lab ID/Doctor, Live Cash Ledger (`Net`, `Received`, `Due`), Open Results, A4/80mm Preview, A4 PDF, 80mm Receipt, Collect Due, Backup DB, Export CSV | **DONE (Verified Linux)** |
| **SCR-08** | **Test Catalog** | `tests` | `ui/js/screens_admin.js`, `src/components/TestsCatalogView.tsx` | Category filter pills, Admin-only Create/Edit/Delete Test & Parameters (`+ Add` / `- Del` / `min_val` / `max_val`) enforced in Python & Express | **DONE (Verified Linux)** |
| **SCR-09** | **Doctors CRM** | `doctors` | `ui/js/screens_admin.js`, `src/components/SettingsAndDoctorsView.tsx` | Search + Status filter (`All/Active/VIP/On Leave`), Earned Commission Hero card, full Doctor CRM Editor, Referral History table, Export CSV, `Self` delete protected | **DONE (Verified Linux)** |
| **SCR-10** | **Lab & Master Setup** | `settings` | `ui/js/screens_admin.js`, `src/components/SettingsAndDoctorsView.tsx` | Lab Name/Tagline/Address/Phone/Logo/Footer/Margin/Target/3 Signers + Live A4 Letterhead Preview + `Visual effects: Full / Light / Off`; 8-table DB Diagnostics, Backup & Admin-only `.db` Restore | **DONE (Verified Linux)** |
| **SCR-11** | **Users & Secret Keys** | `users` (Admin Only) | `ui/js/screens_admin.js`, `src/components/AdminAccessView.tsx` | Pending Sign-Up Approvals (`Approve`), Create/Toggle/Delete User (`admin` protected), Generate/Verify/Toggle/Delete License Keys | **DONE (Verified Linux)** |
| **SCR-12** | **Clinical Alerts Center** | Top Bar Modal | `ui/js/app.js`, `src/components/Modals.tsx` | Pending results (Warning), Abnormal `HIGH`/`LOW` orders (Critical), Unpaid due balances (Info); click jumps to order | **DONE (Verified Linux)** |
| **SCR-13** | **Quick Global Search** | Modal (`Ctrl+K`) | `ui/js/app.js`, `src/components/Modals.tsx` | Live search across `ORDER`, `DOCTOR`, `TEST` with keyboard shortcut & instant jump | **DONE (Verified Linux)** |
| **SCR-14** | **Quick Add Doctor** | Modal (`520px`) | `ui/js/screens_core.js`, `src/components/Modals.tsx` | Inline doctor registration from Booking (`Name *`, `Qualification`, `Specialty`, `Clinic`, `Phone`, `Commission %`) | **DONE (Verified Linux)** |
| **SCR-15** | **Collect Payment Modal** | Modal | `ui/js/screens_core.js`, `src/components/Modals.tsx` | Adjust discount, receive full/partial cash, recalculate `paid_amount` & remaining due, write activity log | **DONE (Verified Linux)** |
| **SCR-16** | **KeyGen Splash** | KeyGen Launch | `secret_key_web.py`, `ui/keygen.html` | Homigo Care teal/coral/gold animated PNG layer intro for Owner Key Manager v8.0 | **DONE (NOT TESTED (Windows))** |
| **SCR-17** | **Secret Key Generator** | Standalone Window | `secret_key_web.py`, `ui/keygen.html`, `api/bridge.py` | Total/Active Key KPIs, Days + Extra Hours + Client Note generator, Copy, Enable/Disable/Delete with confirm, Refresh | **DONE (API/JS Verified; WebView2 NOT TESTED (Windows))** |
| **SCR-18** | **Master Setup v8.0 Installer** | Windows Wizard & Preview | `installer/PathologyLabPro_MasterSetup.iss`, `installer/ReleaseNotes_v8.txt`, `src/components/Modals.tsx` | Branded BMP Wizard, Release Notes, Folder Chooser (`%LOCALAPPDATA%\HomigoCareLabSuite`), Optional KeyGen Component, preserves/migrates `pathology_lab.db`, Desktop & Start Menu entries, conditional WebView2 bootstrapper | **DONE (UI Verified; Inno Setup EXE NOT TESTED (Windows))** |
| **SCR-19** | **License Activation** | Activation Modal / View | `ui/js/app.js`, `src/components/Modals.tsx` | Monospace key input (`LAB-30D-XXXX-XXXX`), Paste button, status feedback (`Activated` / `Invalid` / `Expired`) | **DONE (Verified Linux)** |
| **SCR-20** | **A4 Report & 80mm Receipt** | Print Preview + PDF | `report_pdf.py`, `src/lib/pdfGenerator.ts`, `src/components/Modals.tsx` | Pure white print layout, A4/80mm interactive Print Preview modal, embedded Homigo Care logo, bold underlined `(HIGH)`/`(LOW)` flags, 3 signers, 80mm thermal slip | **DONE (`pdfGenerator.ts` Verified; `report_pdf.py` ReportLab NOT TESTED (Windows))** |

---

## 2. Security, Integrity & Performance QA Report

| Rule ID | Requirement | Verification Result | Status |
| :--- | :--- | :--- | :---: |
| **SEC-01** | Salted `scrypt` (`N=16384, r=8, p=1, keylen=32`) + auto-upgrade legacy SHA-256 on login | Verified Node <-> Python cross-parity (`CROSS SCRYPT PARITY PASS`) + SQLite login upgrade test | **PASS** |
| **SEC-02** | Forced password change on default accounts (`admin` / `staff`) | Verified `must_change_password=1` -> `change_my_password` -> `must_change_password=0` | **PASS** |
| **SEC-03** | Zero password hints & zero quick-fill demo buttons in UI | Verified `ui/index.html`, `ui/js/app.js`, and `src/components/LoginView.tsx` | **PASS** |
| **SEC-04** | New signups stay inactive (`is_active=0`) until Admin approves | Verified `register_user` blocked from login until `approve_user` executed by Admin | **PASS** |
| **SEC-05** | Enforce Admin/Operator permissions in Python (`api/bridge.py`) & Express (`server.ts`) | Verified `Operator` blocked on `approve_user`, `save_settings`, admin routes | **PASS** |
| **SEC-06** | Auto-backup `pathology_lab.db` before schema migrations + manual backup | Verified legacy DB migration auto-created backup in `backups/` + `create_backup()` | **PASS** |
| **SEC-07** | Patient text rendered via `textContent` / safe React JSX only | Static grep scan over `/ui` & `/src`: only `= ""` clears & static `icons.js` SVG markup | **PASS** |
| **SEC-08** | Zero CDN / external network calls in `/ui` & `/index.html` at runtime | Static grep scan: zero `cdn.tailwindcss.com` and zero external HTTP URLs | **PASS** |
| **PERF-01** | 10,000-order insert + paginated order list + dashboard metrics benchmark | Python SQLite temp DB benchmark: `10k insert: 0.048s | 10k query+metrics: 0.256s` | **PASS** |
| **WIN-01** | PyInstaller `.exe`, `pywebview` Edge WebView2 GUI, ReportLab PDF, Inno Setup `.exe` | Linux container lacks Windows + Edge WebView2 + `reportlab`; compiled via GitHub Actions `windows-latest` | **NOT TESTED (Windows)** |
