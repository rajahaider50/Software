# 11 — Build Pipeline, Windows Installer & Upgrade Readiness Guide

---

## 1. Two Ways to Run & Distribute on Windows

### Method 1: Standalone Portable EXEs (`dist\`)
- `dist\PathologyLabPro.exe` (Built from `PathologyLabPro.spec`)
- `dist\SecretKeyGenerator.exe` (Built from `SecretKeyGenerator.spec`)
- `dist\pathology_lab.db` (Pre-seeded SQLite database)
- **How it works:** Extract folder anywhere on Windows and double-click `.exe` directly — no Python installation required.

### Method 2: Real Windows PC Installer (`PathologyLabPro_MasterSetup.exe`)
- Script: `installer/PathologyLabPro_MasterSetup.iss` (Inno Setup 6 Modern Wizard).
- **Installer Flow:**
  1. Welcome & Install Folder selection (default: `%LOCALAPPDATA%\PathologyLabPro`, non-admin friendly).
  2. Additional Tasks: Desktop shortcut for **Pathology Lab Pro** (checked by default) + optional Desktop shortcut for **Secret Key Generator**.
  3. Copies `PathologyLabPro.exe`, `SecretKeyGenerator.exe`, and `pathology_lab.db` (`onlyifdoesntexist uninsneveruninstall` so upgrades never wipe existing patient data!).
  4. Creates Start Menu folder (`Pathology Lab Pro`, `Secret Key Generator`, `Uninstall`).
  5. Finish page with **"Launch Pathology Lab Pro"** checkbox.

---

## 2. Automated GitHub Actions Build (`.github/workflows/build-windows-exe.yml`)

Triggered automatically on push to `main`/`master` or manually via `workflow_dispatch`:
1. Checks out repository on `windows-latest` with Python `3.11`.
2. Installs `pyinstaller` and `reportlab`.
3. Builds `dist\SecretKeyGenerator.exe` and `dist\PathologyLabPro.exe` using `.spec` files (embedding `assets/` + `.ico` icons).
4. Copies `pathology_lab.db` into `dist\`.
5. Checks for Inno Setup 6 (`ISCC.exe`); installs via `choco install innosetup -y --no-progress` if missing, then compiles `dist\PathologyLabPro_MasterSetup.exe`.
6. Uploads `PathologyLabPro-Windows-Dist` workflow artifact (containing all 4 files) and commits updated binaries back to `dist/`.

*(Local Windows build option: run `build_exes.bat`.)*

---

## 3. Current Technical Boundaries & Future Upgrade Ideas

To help craft your next **Upgrade Master Prompt**, here are the exact facts about what exists today vs. what can be added next:

### Already Implemented & Working
- 18 total UI surfaces (Splash, Sign In/Sign Up, 9 Main Workspace Tabs, 4 Modals, 2 KeyGen windows, 1 Setup Wizard).
- Hospital Royal Blue & Porcelain White UI with zero-flicker `coords()` ECG/spline/ring animations and WAV sounds.
- 33 Lab Tests + 108 Parameters with automatic `HIGH`/`LOW` clinical flagging.
- 80mm Thermal Receipt PDF + A4 Multi-Test Lab Report PDF + WhatsApp text summary copier.
- Referring Doctors CRM (11 profile fields, commission calculation, referral history, CSV export).
- Grouped Patients Directory, Pending Dues Recovery, Full CSV Ledger, Backup & Restore, Master Diagnostics.
- License Key generator & validator (`SecretKeyGenerator.exe` + Admin tab).

### Great Candidates for Next Upgrade Master Prompt
1. **Barcode / QR Code on A4 Reports & Receipts:** Add scannable QR verification code containing Lab ID, Patient Name, and Date on `report_pdf.py`.
2. **Direct WhatsApp Cloud / Web Launch & SMS Alerts:** One-click button opening `https://wa.me/{phone}?text=...` alongside clipboard copy.
3. **Lab License Gate Enforcement on Startup:** Optional activation screen requiring a valid `SecretKeyGenerator` key when trial expires.
4. **Urdu / Bilingual Support & Thermal Printer Direct Print:** Silent/one-click print routing to default Windows thermal printer + Urdu instructions/notes option.
5. **Doctor Commission Payout Ledger:** Dedicated settlement tracking (`Paid` vs `Unpaid` doctor commission) inside Doctors CRM.
6. **Custom Test Templates (Widal, Semen Analysis, Culture & Sensitivity, Urine RE):** Specialized multi-section PDF layouts utilizing `layout_type` column in `test_catalog` (`standard` / `compact` / `culture` / `urine_re`).
7. **Automated Daily Scheduled Backups & Cloud Sync:** Auto-backup on app close + optional Google Drive / Firebase cloud sync.
