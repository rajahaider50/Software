# Pathology Lab Pro — Complete Software Documentation (`/docs`)

**Version:** Hospital Clinical & Diagnostic Suite (`v5.0 / v6.0 Installer`)  
**Primary Purpose:** End-to-end offline Windows desktop management software for clinical pathology laboratories, diagnostic centers, and hospital labs in Pakistan.

---

## Quick Overview (خلاصہ)

**Pathology Lab Pro** ek complete **Windows Desktop Clinical Software** hai jo **Python**, **Tkinter (Custom Hospital UI Engine)**, **SQLite**, aur **ReportLab PDF Engine** par mabni hai. Isay bina internet ke local PC par tezi se chalane ke liye banaya gaya hai, aur is mein **2 standalone Windows applications** + **1 full PC Setup Installer** shamil hain:

1. **`PathologyLabPro.exe`** — Main Hospital Laboratory Software (Booking, 80mm Thermal Receipts, Result Entry with Auto-Flagging, A4 PDF Reports, Patients & Dues Recovery, Referring Doctors CRM, Cash Ledger, Lab Branding, Diagnostics, Staff & License Key Control).
2. **`SecretKeyGenerator.exe`** — Owner-only License Key & Client Access Manager tool (`pathology_lab.db` ke sath live synced).
3. **`PathologyLabPro_MasterSetup.exe`** — Real Windows Installer Wizard (Inno Setup 6) jo Desktop icon, Start Menu shortcuts, writable `%LOCALAPPDATA%\PathologyLabPro` database folder, aur Uninstaller banata hai.

---

## Total Screens & Modules Count (کل اسکرینز اور ونڈوز)

| Category | Count | Details |
| :--- | :---: | :--- |
| **Main App Windows** | **2** | Splash Screen (`SplashScreen`) + Sign In / Sign Up Window (`LoginWindow`) |
| **Main Workspace Pages (Tabs)** | **9** | Dashboard, Patient Booking, Result Entry & PDF, Patients & Dues, Reports History, Test Catalog, Doctors CRM, Lab & Master Setup, Users & Secret Keys *(Admin Only)* |
| **Pop-up / Modal Windows** | **4** | Clinical Alerts Center, Quick Global Search (`Ctrl+K`), Quick Add Referring Doctor, Collect Due Payment Dialog |
| **Standalone KeyGen Tool** | **2** | KeyGen Splash Screen + `SecretKeyGeneratorApp` Main Window |
| **Windows Setup Wizard** | **1** | `PathologyLabPro_MasterSetup.exe` (Inno Setup Modern Wizard) |
| **Total Distinct UI Surfaces** | **18** | Tamam windows, workspace screens, modals aur installer mila kar **18 screens** |

---

## Documentation Directory Index

Har file alag topic ko detail se cover karti hai taake aap asani se software ko samajh sakein aur agla **Upgrade Master Prompt** tayyar kar sakein:

| # | File | Topic Covered |
| :--- | :--- | :--- |
| 1 | [`01_TECH_STACK_AND_ARCHITECTURE.md`](./01_TECH_STACK_AND_ARCHITECTURE.md) | Languages, libraries, PyInstaller packaging, writable DB architecture, file sizes |
| 2 | [`02_SCREENS_INDEX_AND_NAVIGATION.md`](./02_SCREENS_INDEX_AND_NAVIGATION.md) | All 18 screens master table, Sidebar, Top Bar, Global Search, Role Permissions (Admin vs Operator) |
| 3 | [`03_SCREEN_SPLASH_AND_AUTH.md`](./03_SCREEN_SPLASH_AND_AUTH.md) | Splash ECG intro, Sign In screen, Create Account (Sign Up), password security & login quick-fill |
| 4 | [`04_SCREEN_DASHBOARD.md`](./04_SCREEN_DASHBOARD.md) | Hospital Clinical Dashboard: 4 Hero KPI cards, Moving-Average Spline Chart, Capsule Bars, Donut, Calendar, Top Doctors, Activity Feed |
| 5 | [`05_SCREEN_BOOKING_AND_RESULTS.md`](./05_SCREEN_BOOKING_AND_RESULTS.md) | Patient Booking, custom fee editing, 80mm Receipt PDF, Result Entry, Live `HIGH`/`LOW` Auto-Flagger, WhatsApp summary & A4 PDF |
| 6 | [`06_SCREEN_PATIENTS_AND_HISTORY.md`](./06_SCREEN_PATIENTS_AND_HISTORY.md) | Patients Directory, Pending Dues Filter, Due Payment Collector Modal, Reports History, Cash Summary, CSV Export, Backup |
| 7 | [`07_SCREEN_TESTS_AND_DOCTORS_CRM.md`](./07_SCREEN_TESTS_AND_DOCTORS_CRM.md) | 33 Pre-loaded Tests (108 Parameters) Builder + Referring Doctors CRM (11 fields, Commission %, Status, Referral History) |
| 8 | [`08_SCREEN_SETTINGS_USERS_AND_KEYGEN.md`](./08_SCREEN_SETTINGS_USERS_AND_KEYGEN.md) | Lab Branding, Letterhead Signers, Master Diagnostics, Backup/Restore, User Management & Standalone `SecretKeyGenerator` |
| 9 | [`09_DATABASE_SCHEMA_AND_API.md`](./09_DATABASE_SCHEMA_AND_API.md) | Complete SQLite schema (8 tables), seeded clinical data & every function in `database.py` and `report_pdf.py` |
| 10 | [`10_UI_DESIGN_ANIMATIONS_AND_ASSETS.md`](./10_UI_DESIGN_ANIMATIONS_AND_ASSETS.md) | Hospital color tokens, custom `ui_effects.py` widgets, zero-flicker Canvas animations, 16 PNG/ICO icons & 5 WAV sounds |
| 11 | [`11_BUILD_INSTALLER_AND_UPGRADE_GUIDE.md`](./11_BUILD_INSTALLER_AND_UPGRADE_GUIDE.md) | Build pipelines (`build_exes.bat`, `.spec`, Inno Setup, GitHub Actions), technical limits & Upgrade Master Prompt checklist |
