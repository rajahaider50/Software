# 09 — Database Schema, Seeded Data & Backend APIs

**Database File:** `pathology_lab.db` (SQLite 3 with `PRAGMA foreign_keys = ON`)

---

## 1. Complete SQLite Schema (9 Tables)

| # | Table Name | Key Columns | Relationships & Notes |
| :---: | :--- | :--- | :--- |
| 1 | `users` | `id`, `username` (UNIQUE), `full_name`, `password_hash` (SHA-256), `role` (`Admin`/`Operator`), `is_active` | Default users: `admin` (`1234`, Admin), `staff` (`1234`, Operator) |
| 2 | `lab_settings` | `id` (`CHECK id=1`), `lab_name`, `tagline`, `address`, `phone`, `logo_path`, `footer_note`, `show_header`, `top_margin_mm`, `signers_json`, `monthly_target` | Single row storing hospital branding & 3 signers JSON |
| 3 | `doctors` | `id`, `name` (UNIQUE), `specialty`, `phone`, `qualification`, `clinic_name`, `city`, `email`, `pmdc_no`, `commission_pct`, `status`, `notes`, `created_at` | Seeded with 10 entries (`Self` + 9 physicians). Auto-migrated via `_ensure_column()` |
| 4 | `test_catalog` | `id`, `test_code` (UNIQUE), `test_name`, `category`, `fee`, `layout_type`, `default_note` | Seeded with 33 clinical lab tests |
| 5 | `test_parameters` | `id`, `test_id` (FK -> `test_catalog.id` CASCADE), `param_name`, `unit`, `normal_range`, `min_val`, `max_val`, `sort_order` | Seeded with 108 parameters; `min_val`/`max_val` drive Auto-Flagger |
| 6 | `lab_orders` | `id`, `lab_no`, `patient_name`, `age_text`, `gender`, `phone`, `ref_by`, `specimen`, `collection_date`, `reporting_date`, `total_fee`, `discount`, `paid_amount`, `status`, `created_by`, `created_at` | Stores patient bookings & payment ledger (`Pending` / `Completed`) |
| 7 | `order_results` | `id`, `order_id` (FK -> `lab_orders.id` CASCADE), `test_id`, `test_name`, `layout_type`, `test_note`, `param_name`, `result_value`, `unit`, `normal_range`, `flag`, `sort_order` | Stores per-order entered values & `HIGH`/`LOW`/`ABNORMAL` flags |
| 8 | `license_keys` | `id`, `license_key` (UNIQUE), `label`, `days_valid`, `expires_at`, `is_active`, `created_by`, `created_at` | Shared between Admin Tab & `SecretKeyGenerator.exe` |
| 9 | `activity_logs` | `id`, `action_type`, `title`, `detail`, `actor`, `created_at` | Powers Dashboard Live Activity Feed (System Diagnostics reports counts for 8 main tables + `lab_settings` = **9 SQLite tables total**) |

---

## 2. Core Python APIs in `database.py`

- **Path & Connection:** `get_app_dir()`, `_is_writable_dir(d)`, `get_conn()`, `init_db()`, `hash_pw(password)`
- **Authentication & IDs:** `verify_user(username, password)`, `next_lab_no()` (`NN/YY` format)
- **Backup & Diagnostics:** `backup_database(target_dir=None)`, `restore_database(source_path)`, `get_system_diagnostics()`
- **Doctors CRM:**
  - `get_all_doctors(search_q="", status_filter="All")` — aggregates `referral_count`, `total_billed`, `total_paid`, `commission_earned`
  - `get_doctor_profile(doc_id)` — full doctor record + last 50 `orders`
  - `save_doctor_record(...)` — upsert + cascades doctor name updates to `lab_orders.ref_by`
  - `delete_doctor_record(doc_id, actor="admin")` — blocks deleting `'Self'`
- **Patients & Payments:**
  - `get_patients_summary(search_q="", dues_only=False)` — groups visits by `patient_name::phone`
  - `record_order_payment(order_id, add_paid_amount, new_discount=None, actor="admin")`
- **Search, Alerts & Analytics:**
  - `global_search(query)` — returns `{"orders": [...], "doctors": [...], "tests": [...]}`
  - `get_notifications()` — returns pending, abnormal-flagged, and unpaid-due alerts
  - `get_dashboard_metrics()` — returns KPI totals, 10-day `trend` with 3-point `moving_avg`, `categories`, `top_doctors`, `dates_with_orders`, `recent_orders`, `activities`
  - `log_activity(action_type, title, detail="", actor="admin")`
- **License Keys:**
  - `init_license_keys()`, `generate_time_key()`, `list_license_keys()`, `set_license_key_active()`, `delete_license_key()`, `validate_license_key()`

---

## 3. PDF Generation APIs (`report_pdf.py`)

1. **`generate_lab_report_pdf(order_id, output_path)`**:
   - **Page Size:** A4 (`210 x 297 mm`), configurable `top_margin_mm` for pre-printed letterheads.
   - **Header:** Optional digital letterhead (`show_header == 1`) with lab logo, uppercase navy brand title, italic tagline, address/phone.
   - **Patient Grid:** Boxed metadata grid (`ID No`, `Date`, `Name`, `Age/Sex`, `Ref By`, `Spec`).
   - **Test Result Tables:** Grouped per `test_id`, bold centered test heading, columns `TEST | RESULT | UNIT | NORMAL RANGE`. Any `HIGH`/`LOW`/`ABNORMAL` result prints **underlined with flag** (e.g. `<u>19.2 (HIGH)</u>`). Optional per-test note underneath.
   - **Footer:** Collection Date, Reporting Date, Lab Footer Note, and up to 3 Authorized Signers (`signers_json`) side by side.
2. **`generate_receipt_pdf(order_id, output_path, test_items=None)`**:
   - **Page Size:** `80mm x 190mm` thermal printer slip.
   - **Contents:** Lab Name, Phone, `PATIENT TEST RECEIPT`, Lab ID, Date, Patient Name/Age/Gender, Referring Doctor, itemized test charges table, and financial summary (`Gross Total`, `Discount`, `Net Payable`, `Paid Amount`, `Balance Due`).
