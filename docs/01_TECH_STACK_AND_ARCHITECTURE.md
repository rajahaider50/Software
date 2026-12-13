# 01 — Tech Stack, Architecture & Codebase Inventory

## 1. Core Languages & Technologies Used

| Layer | Technology / Library | Purpose in Software |
| :--- | :--- | :--- |
| **Primary Language** | **Python 3.11** | Complete business logic, UI orchestration, database operations, PDF generation, key management |
| **Desktop GUI Framework** | **Tkinter + `ttk` (`clam` theme)** | Native Windows desktop interface, responsive grid/pack layouts, custom Canvas charts & animations |
| **Database Engine** | **SQLite 3 (`sqlite3`)** | Local, zero-config relational database (`pathology_lab.db`) with Foreign Keys & PRAGMA integrity checks |
| **PDF & Thermal Slip Engine** | **ReportLab (`reportlab.platypus`)** | Generates A4 clinical lab reports (multi-test, auto-flagged, 3 signers) & 80mm thermal patient receipts |
| **Audio Feedback Engine** | **Windows `winsound` + `.wav` assets** | Plays non-blocking async UI feedback (`startup`, `click`, `success`, `error`, `notify`) |
| **Security & Keys** | **Python `hashlib` (SHA-256) + `secrets`** | Password hashing (`sha256`) and cryptographically random time-limited access keys (`LAB-{days}D-{HEX}-{HEX}`) |
| **EXE Bundler** | **PyInstaller (`.spec` files)** | Compiles `main.py` -> `PathologyLabPro.exe` and `secret_key_gen.py` -> `SecretKeyGenerator.exe` (`console=False`, custom `.ico`) |
| **Windows PC Installer** | **Inno Setup 6 (`ISCC.exe`)** | Packages EXEs + initial database into `PathologyLabPro_MasterSetup.exe` with Desktop/Start Menu shortcuts & Uninstaller |
| **CI/CD Automation** | **GitHub Actions (`windows-latest`)** | Automatically compiles Windows EXEs + Inno Setup Installer on every push to `main` / `master` |

---

## 2. Codebase Structure & Exact File Sizes

### Core Python Desktop Source (Root & Synced `/desktop/` Mirror)

| File | Size (Approx.) | Responsibility |
| :--- | :---: | :--- |
| `main.py` | ~116 KB (2,403 lines) | Main app entry, `LoginWindow`, `LabSoftwareApp` shell, all 9 workspace tabs & 4 pop-up modals |
| `database.py` | ~40 KB (1,052 lines) | Writable path resolution, SQLite schema (8 tables), seeding (10 doctors, 33 tests, 108 params), CRM/Analytics/Search/Diagnostics APIs |
| `ui_effects.py` | ~39 KB (1,001 lines) | Hospital color tokens (`COLORS`), `SplashScreen`, `HeroGlowCard`, `LiveSplineChart`, `CapsuleBarChart`, `DonutStatCanvas`, `MiniCalendarWidget`, `LivePulseCanvas`, `HoverButton`, `GlassCard`, `SoundEngine` |
| `report_pdf.py` | ~12 KB (282 lines) | `generate_lab_report_pdf` (A4 clinical report) and `generate_receipt_pdf` (80mm thermal receipt) |
| `secret_key_gen.py` | ~11 KB (273 lines) | Standalone Owner License Key Generator app (`SecretKeyGenerator.exe`) |
| `pathology_lab.db` | ~90 KB (88 KB) | Pre-seeded SQLite database shipped alongside EXEs |

### Packaging, Installer & Assets

| File / Folder | Size / Count | Purpose |
| :--- | :---: | :--- |
| `PathologyLabPro.spec` | ~946 B | PyInstaller spec bundling `assets/`, `reportlab`, and `assets/icons/app_icon.ico` |
| `SecretKeyGenerator.spec` | ~959 B | PyInstaller spec bundling `assets/`, `reportlab`, and `assets/icons/key_icon.ico` |
| `installer/PathologyLabPro_MasterSetup.iss` | ~2.2 KB | Inno Setup 6 Windows Installer Wizard script |
| `.github/workflows/build-windows-exe.yml` | ~2.9 KB | Automated Windows EXE + Inno Setup CI build workflow |
| `build_exes.bat` | ~1.4 KB | Local Windows one-click batch compiler script |
| `assets/icons/` | 16 files | 14 PNG icons (`nav_*.png`, `lab_emblem.png`, `icon_bell.png`, `icon_search.png`, `sound_*.png`) + 2 multi-res Windows ICOs (`app_icon.ico`, `key_icon.ico`) |
| `assets/sounds/` | 5 files | `startup.wav`, `click.wav`, `success.wav`, `error.wav`, `notify.wav` |
| `desktop/` | Mirror | Identical desktop bundle mirror kept synchronized with root source |

*(Note: Repository mein AI Studio applet runtime files like `src/`, `index.html`, `package.json`, `server.ts`, `vite.config.ts` bhi mojood hain jo workspace environment ke liye hain, jabke asal desktop software Python files se build hota hai.)*

---

## 3. Runtime Storage & Portability Architecture

`database.py` mein `get_app_dir()` function smart writable storage resolve karta hai:
1. **Source Mode (`python main.py`)**: Script ke apne folder mein `pathology_lab.db`, `backups/`, aur `generated_reports/` banata/padhta hai.
2. **Portable EXE Mode (`dist\PathologyLabPro.exe`)**: EXE ke apne folder ko test karta hai (`_is_writable_dir`); agar folder writable hai (e.g. Desktop/Downloads/USB), to wahi `pathology_lab.db` use hota hai.
3. **Installed Program Mode (`PathologyLabPro_MasterSetup.exe`)**:
   - Installer default tor par `{localappdata}\PathologyLabPro` mein install karta hai (`PrivilegesRequired=lowest`) jo writable hota hai.
   - Agar kabhi software kisi read-only folder (e.g. `C:\Program Files`) mein copy/install ho jaye, to `get_app_dir()` automatically `%LOCALAPPDATA%\PathologyLabPro` par switch ho kar initial `pathology_lab.db` wahan copy kar leta hai — taake kabhi "read-only database" error na aaye.
4. **Bundled Asset Resolution (`resource_path`)**: PyInstaller `--onefile` build ke andar extract hone wale `sys._MEIPASS` temp directory se `assets/icons/*` aur `assets/sounds/*` load hote hain.
