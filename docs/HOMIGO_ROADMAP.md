# Homigo Care Desktop Suite — Upgrade Roadmap & Architecture Plan

**Product Name:** Homigo Care — Diagnostic Lab Suite (*"Because Care Begins at Home"*)  
**Target Architecture:**
1. **Windows Desktop App (`pywebview` + Edge WebView2 + Python 3.11 + SQLite + ReportLab):**
   - `main_web.py` (maximized WebView2 desktop shell, zero browser address bar)
   - `secret_key_web.py` (standalone Owner Secret Key Generator WebView2 app)
   - `api/bridge.py` (Python API bridge enforcing Admin/Operator RBAC, salted `scrypt`, parameterized SQL, lazy-imported ReportLab PDFs, CSV exports)
   - `database.py` (auto-backup before migration, `scrypt` password upgrade, pending user approval, forced default password rotation, license validation)
   - `ui/` (100% offline HTML + CSS + Vanilla JS + vendored Figtree & JetBrains Mono fonts + PNG brand layers + inline SVG line icons — zero CDN calls)
2. **TypeScript + React + Express + Tailwind Web Preview (`src/` & `server.ts`):**
   - Upgraded to match the **Homigo Care** `DESIGN.md` & Stitch visual design system, 3.2s layered brand intro (`BrandIntro.tsx`), cursor aqua glow (`CursorGlow.tsx`), responsive glass shell (`1180px` -> `1366px` -> `1440px` -> `1920px+`), full clinical/CRM/billing/admin feature parity, and cross-compatible `scrypt` authentication.
3. **Packaging & Windows Installer (`PyInstaller` + `Inno Setup 6` + GitHub Actions):**
   - `PathologyLabPro.spec` & `SecretKeyGenerator.spec` bundling `ui/`, `api/`, `assets/`, `reportlab`, `webview`
   - `installer/PathologyLabPro_MasterSetup.iss` with Desktop/Start Menu shortcuts + conditional Microsoft Edge WebView2 Evergreen Bootstrapper install + upgrades preserving existing `pathology_lab.db`
   - `.github/workflows/build-windows-exe.yml` building all Windows binaries & Master Setup installer on `windows-latest`

---

## Phased Execution Roadmap

| Phase | Milestone | Key Deliverables | Status |
| :---: | :--- | :--- | :---: |
| **P1** | **Complete Audit, Rules & Feature Registry** | Read `DESIGN.md`, `MASTER_PROMPT.md`, 20 Stitch screens, brand PNG layers, `database.py`, `main.py`, `report_pdf.py`; publish `docs/HOMIGO_ROADMAP.md` & `docs/HOMIGO_FEATURES_STATUS.md` | **Done** |
| **P2** | **Security, Database & Python Bridge Upgrade** | Auto-backup pre-migration, `hashlib.scrypt` + legacy SHA-256 upgrade-on-login, forced password change on default `admin`/`staff`, pending approval for new signups, Python-side RBAC enforcement, `api/bridge.py`, `main_web.py`, `secret_key_web.py` | **Done** |
| **P3** | **Offline Homigo Care `/ui` Foundation & Core Screens** | `tokens.css`, `components.css`, `motion.js`, `charts.js`, `bridge.js`, `icons.js`, 3.2s layered PNG intro (`SCR-01`), Auth (`SCR-02`), License Activation (`SCR-19`), Executive Dashboard (`SCR-03`) | **Done** |
| **P4** | **Clinical Operations & CRM Screens (`/ui`)** | Patient Booking (`SCR-04`), Result Entry (`SCR-05`), Patients & Dues (`SCR-06`), Reports History (`SCR-07`), Test Catalog (`SCR-08`), Doctors CRM (`SCR-09`), Settings (`SCR-10`), Users & Keys (`SCR-11`), All 4 Modals (`SCR-12`..`15`), KeyGen (`SCR-16`..`17`) | **Done (WebView2/PDF runtime Windows-only)** |
| **P5** | **TypeScript + React + Express Design Upgrade** | Upgrade `src/index.css`, `src/App.tsx`, all `src/components/*`, and `server.ts` routes to Homigo Care glass design, responsive scaling, Patients & Dues (`SCR-06`), Alerts (`SCR-12`), Global Search (`Ctrl+K`, `SCR-13`), Collect Payment (`SCR-15`), Brand Intro, and `scrypt` parity | **Done** |
| **P6** | **Packaging, Installer & GitHub Actions CI** | Updated `PathologyLabPro.spec`, `SecretKeyGenerator.spec`, `installer/PathologyLabPro_MasterSetup.iss`, `build_exes.bat`, `.github/workflows/build-windows-exe.yml`, and `/desktop/` mirror | **Done (CI execution on Windows runner)** |
| **P7** | **Verification, Performance & Honest QA Report** | Python `py_compile`, `scrypt` Node<->Python cross-parity, unit tests (migration backup, legacy upgrade, forced rotation, pending approval, RBAC, `auto_flag_value`, billing/payment, backup API, 10k-order benchmark `0.048s` insert / `0.256s` query), zero-CDN scan, TS/Vite `compile_applet` + `lint_applet` | **Done (Linux checks PASS; Windows GUI/.exe/ReportLab marked `NOT TESTED (Windows)`)** |
