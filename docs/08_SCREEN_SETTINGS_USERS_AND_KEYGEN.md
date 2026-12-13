# 08 — Screens Deep Dive: Settings, Users, Modals & Standalone KeyGen

*(Covers `SCR-10`, `SCR-11`, `SCR-12`, `SCR-13`, `SCR-16`, `SCR-17`)*

---

## SCR-10: Lab Branding, Master Setup & System Diagnostics (`settings`)
**Page Title:** `"Lab Branding, Master Setup & System Diagnostics"`

### Left Panel: Lab Name, Logo, Address, Letterhead & Signers
| Field | Purpose | Access |
| :--- | :--- | :--- |
| **Lab Name** | A4 PDF & 80mm Receipt header brand title | Admin edit |
| **Tagline** | Header subtitle on A4 reports | Admin edit |
| **Address** | Lab street address in PDF letterhead | Admin edit |
| **Phone / WhatsApp** | Contact numbers printed on A4 & Receipt PDFs | Admin edit |
| **Logo Image Path** + **`Browse...`** | PNG/JPG logo placed at top-left of A4 report (`23mm x 23mm`) | Admin edit |
| **Report Footer Note** | Bottom promotional/clinical disclaimer on A4 reports | Admin edit |
| **Top Margin (mm)** | Controls space for pre-printed physical letterheads (min `10mm`) | Admin edit |
| **Monthly Target (Rs.)** | Sets target goal for Dashboard `Total Net Billing` progress ring | Admin edit |
| **Print Digital Letterhead Header** | Checkbox (`1` = digital header on blank paper, `0` = blank top margin for physical pad) | Admin edit |
| **Signer 1, 2, 3 (Name & Degree)** | Up to 3 authorized pathologist/technologist signatures at bottom of A4 report | Admin edit |
| **`SAVE LAB SETTINGS`** | Saves all settings & logs `"settings"` activity | **Admin Only** |

### Right Panel: Master Setup Health & Backup
- **Live System Diagnostics Monitor (`txt_diag`):**
  - Displays SQLite `PRAGMA integrity_check` (`OK`), DB size in KB, stored backups count, row counts for all 8 tables (`users`, `doctors`, `test_catalog`, `test_parameters`, `lab_orders`, `order_results`, `license_keys`, `activity_logs`), and exact runtime `DB_PATH`.
- **Actions:**
  - **`Run Diagnostics`**: Re-runs `get_system_diagnostics()` live.
  - **`Create Full Backup`**: Copies DB into `backups/pathology_lab_backup_YYYYMMDD_HHMMSS.db`.
  - **`Restore From Backup (.db)`** *(Admin Only)*: Validates selected SQLite file contains `lab_orders` & `test_catalog`, auto-backs up current DB first, restores, runs `init_db()` migrations, and refreshes all screens.

---

## SCR-11: Staff Logins & Secret Key Manager (`users` — Admin Only)
**Page Title:** `"Staff Logins & Secret Key Generator"` *(Tab hidden for `Operator` accounts)*

### Top Card: Staff Login IDs & Permissions
- **Create / Reset User Form:** `Login ID`, `Full Name`, `Password`, `Role` (`Admin` or `Operator`), **`+ Add / Reset User`** (`ON CONFLICT(username) DO UPDATE`).
- **Users Table:** `ID`, `USERNAME`, `FULL_NAME`, `ROLE`, `STATUS`.
- **`Delete Selected User`:** Deletes staff account (`admin` user is protected and cannot be deleted).

### Bottom Card: Access Keys Quick Manager (Synced with `SecretKeyGenerator`)
- Quick generate by `Days` + `Client / Note` -> `LAB-{days}D-{HEX}-{HEX}`.
- Quick `Verify Key` validator (`validate_license_key()`).
- Synced table showing `ID`, `KEY`, `CLIENT / NOTE`, `EXPIRES AT`, `STATUS` (`Active`, `Expired`, `Disabled`).

---

## SCR-12 & SCR-13: Global Header Modals

### SCR-12: Clinical Alerts Center (`open_notifications_dialog`)
- `620 x 420` popup listing live alerts from `get_notifications()`:
  - **WARNING:** Up to 5 pending/incomplete lab orders
  - **CRITICAL:** Up to 4 orders containing `HIGH`, `LOW`, or `ABNORMAL` flags
  - **INFO:** Up to 4 orders with unpaid balance (`due > Rs. 0.5`)
- Double-clicking an alert jumps directly to `Result Entry` (for pending/abnormal) or `Patients & Dues` (for due balance).

### SCR-13: Quick Global Search (`open_global_search`, `Ctrl+K`)
- `700 x 460` live search popup querying `lab_orders`, `doctors`, and `test_catalog` simultaneously (`ORDER`, `DOCTOR`, `TEST`).
- Double-clicking jumps straight to Results, Doctor Profile, or Test Catalog.

---

## SCR-16 & SCR-17: Standalone Owner Tool (`secret_key_gen.py` -> `SecretKeyGenerator.exe`)
- **SCR-16:** Dedicated Splash Screen using `key_icon.ico`.
- **SCR-17 (`SecretKeyGeneratorApp`, `880 x 620`):**
  - Header with `lab_emblem.png` + `LivePulseCanvas` ECG wave.
  - 2 animated `HeroGlowCard` KPIs: **Total Keys Issued** + **Active Valid Keys** (with progress ring).
  - Generator Bar: `Days`, `Extra Hours` (for custom short/long trials), `Client / Note`, **`Generate Secret Key`** (`generate_custom_duration_key()`).
  - **`Copy Key`** button to copy generated key to clipboard.
  - Keys Table + **`Disable Key`**, **`Enable Key`**, **`Delete Key`**, and **`Refresh`** controls synced directly with `pathology_lab.db`.
