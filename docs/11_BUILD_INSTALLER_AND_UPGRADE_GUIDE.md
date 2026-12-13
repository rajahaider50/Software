# 11 — Build Pipeline, Windows Installer & Upgrade Readiness Guide

---

## 1. Two Ways to Run & Distribute on Windows

### Method 1: Standalone Portable EXEs (`dist\`)
- `dist\PathologyLabPro.exe` (Built from `PathologyLabPro.spec` — Homigo Care Diagnostic Lab Suite v8.0)
- `dist\SecretKeyGenerator.exe` (Built from `SecretKeyGenerator.spec` — Owner Key Manager v8.0)
- `dist\pathology_lab.db` (Pre-seeded SQLite database)
- **How it works:** Extract folder anywhere on Windows and double-click `.exe` directly — no Python installation required. Runtime DB auto-migrates existing `PathologyLabPro\pathology_lab.db` data into `%LOCALAPPDATA%\HomigoCareLabSuite\pathology_lab.db`.

### Method 2: Unified Real Windows Master Setup (`PathologyLabPro_MasterSetup.exe` v8.0.0)
- Script: `installer/PathologyLabPro_MasterSetup.iss` (Inno Setup 6 Branded Wizard with `wizard_sidebar.bmp`, `wizard_small.bmp`, and `ReleaseNotes_v8.txt`).
- **Real PC Installer Flow:**
  1. Branded Welcome Screen with Homigo Care artwork & icon.
  2. Release Notes (`ReleaseNotes_v8.txt`) showing what's new in v8.0.
  3. Install Folder Chooser (`DisableDirPage=no`, default `%LOCALAPPDATA%\HomigoCareLabSuite`, non-admin friendly).
  4. Components Selection (`main` required Suite + optional `keygen` Secret Key Manager v8.0).
  5. Start Menu Group Chooser & Desktop Shortcuts.
  6. Automatic Microsoft Edge WebView2 Runtime detection & silent bootstrapper if missing.
  7. Copies binaries + assets + preserves existing `pathology_lab.db` (`onlyifdoesntexist uninsneveruninstall`), registers Windows Add/Remove Programs uninstaller, and finishes with **"Launch Homigo Care Diagnostic Lab Suite"** checkbox.

---

## 2. Automated GitHub Actions Build (`.github/workflows/build-windows-exe.yml`)

Triggered automatically on push to `main`/`master` or manually via `workflow_dispatch`:
1. Checks out repository on `windows-latest` with Python `3.11`.
2. Installs `pyinstaller` and `reportlab`.
3. Builds `dist\SecretKeyGenerator.exe` and `dist\PathologyLabPro.exe` using `.spec` files (embedding Homigo Care brand `assets/` + `.ico` icons).
4. Copies `pathology_lab.db` into `dist\`.
5. Checks for Inno Setup 6 (`ISCC.exe`); installs via `choco install innosetup -y --no-progress` if missing, then compiles `dist\PathologyLabPro_MasterSetup.exe` (v8.0.0).
6. Uploads `HomigoCareLabSuite-v8.0-Windows-Dist` workflow artifact (containing all 4 files).

*(Local Windows build option: run `build_exes.bat`.)*

---

## 3. Current Technical Boundaries & Future Upgrade Ideas

To help craft your next **Upgrade Master Prompt**, here are the exact facts about what exists today vs. what can be added next:

### Already Implemented & Working (v8.0)
- All 20 Stitch UI surfaces (`SCR-01`..`SCR-20`): Splash, Sign In/Up + Password Rotation, Dashboard (with Delivery Donut & Calendar), Booking (with custom per-test fees & 7 specimens), Split-Queue Results Entry (with Progress/Flag badge & Preview), Patients & Dues (with Re-Book), Reports History, Test Catalog, Doctors CRM (with Commission Hero + Referral History), Lab Setup (with Live A4 Letterhead Preview & 8-table Diagnostics), Users & Keys, Clinical Alerts, Global Search, Quick Add Doctor, Collect Payment, KeyGen Splash & Window, Master Setup Installer Wizard UI, License Activation, A4/80mm Print Preview & PDFs.
- Authentic Homigo Care brand assets, custom ICO/BMP installer artwork, ECG/spline/ring animations, and WAV audio feedback.
- Salted `scrypt` authentication, pending signup approval, server-side RBAC, collision-safe `next_lab_no()`, and automatic `HIGH`/`LOW` clinical flagging.
- Dual-mode distribution: Live React + Express Web Suite + Offline `pywebview` Desktop `.exe` + Inno Setup Master Installer.

### Great Candidates for Next Upgrade Master Prompt
1. **Barcode / QR Code on A4 Reports & Receipts:** Add scannable QR verification code containing Lab ID, Patient Name, and Date on `report_pdf.py`.
2. **Direct WhatsApp Cloud / Web Launch & SMS Alerts:** One-click button opening `https://wa.me/{phone}?text=...` alongside clipboard copy.
3. **Lab License Gate Enforcement on Startup:** Optional activation screen requiring a valid `SecretKeyGenerator` key when trial expires.
4. **Urdu / Bilingual Support & Thermal Printer Direct Print:** Silent/one-click print routing to default Windows thermal printer + Urdu instructions/notes option.
5. **Doctor Commission Payout Ledger:** Dedicated settlement tracking (`Paid` vs `Unpaid` doctor commission) inside Doctors CRM.
6. **Custom Test Templates (Widal, Semen Analysis, Culture & Sensitivity, Urine RE):** Specialized multi-section PDF layouts utilizing `layout_type` column in `test_catalog` (`standard` / `compact` / `culture` / `urine_re`).
7. **Automated Daily Scheduled Backups & Cloud Sync:** Auto-backup on app close + optional Google Drive / Firebase cloud sync.
