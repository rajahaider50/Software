# 06 — Screens Deep Dive: Patients & Dues + Reports History (`SCR-06`, `SCR-07`, `SCR-15`)

---

## SCR-06: Patients Directory & Balance Recovery (`patients`)
**Page Title:** `"Patients Directory & Pending Dues Collector"`  
**Data Source:** `database.get_patients_summary(search_q, dues_only)`

Yeh screen tamam orders ko `patient_name + phone` ke mutabiq group kar ke har patient ki mukammal visit history aur baqaya raqam (dues) dikhati hai.

### Top Filter & Action Bar
- **Live Search Box:** Patient Name, Phone, Lab ID, ya Doctor se instant filter.
- **Checkbox:** `Show Pending Dues Only` — sirf wo patients dikhata hai jin par `pending_due > Rs. 0.01` ho.
- **3 Action Buttons:**
  1. **`Collect Due Payment`** (Emerald) -> **SCR-15 Payment Dialog** kholta hai.
  2. **`Open Latest Results`** (Teal) -> Patient ka latest order Result Entry screen mein kholta hai.
  3. **`Re-Book Patient`** (Royal Blue) -> Patient ka Name, Phone, Age, Gender aur Last Doctor Booking form mein pre-fill kar ke `booking` tab par le jata hai.

### Patients Table Columns
`ID (Latest Order)` | `PATIENT NAME` | `PHONE` | `AGE / SEX` | `VISITS` | `LAST VISIT` | `LAST DOCTOR` | `TOTAL BILLED` | `PAID` | `PENDING DUE`  
*(Double-click on any row opens Latest Results.)*

---

## SCR-15: Collect Payment Dialog (`_open_payment_dialog`)
- **Size:** `400 x 300` centered modal with Royal Blue header showing Patient Name, Lab ID, Net Payable, aur Current Due.
- **Inputs:**
  - `Total Fee` (read-only display)
  - `Discount (Rs.)` (editable if extra concession granted)
  - `Receive Cash Now` (pre-filled with remaining due; supports partial cash entry)
- **`Save Payment`** button -> `record_order_payment()` call karta hai, Patients table + Reports History + Alerts badge refresh karta hai, aur `"payment"` activity log save karta hai.

---

## SCR-07: Reports History, Cash Ledger & CSV Export (`history`)
**Page Title:** `"Reports History, Cash Ledger & CSV Export"`

### Toolbar & Cash Summary Strip
- **Live Search Box:** Name, Lab ID, ya Referring Doctor ke mutabiq live filter.
- **6 Action Buttons:**
  1. **`Open / Edit Results`** -> Selected order Result Entry screen par kholta hai.
  2. **`Print PDF Report`** -> A4 Lab Report PDF banata aur open karta hai.
  3. **`80mm Receipt`** -> 80mm Patient Thermal Receipt PDF banata aur open karta hai.
  4. **`Collect Due`** -> Selected order ke liye **SCR-15** payment modal kholta hai.
  5. **`Backup DB`** -> `backups/pathology_lab_backup_YYYYMMDD_HHMMSS.db` snapshot save karta hai.
  6. **`Export CSV`** -> File Save dialog ke zariye tamam `lab_orders` ka Excel-compatible CSV ledger export karta hai (`ID, Lab No, Patient, Age, Gender, Phone, Doctor, Specimen, Collection Date, Reporting Date, Gross Fee, Discount, Paid, Status`).
- **Live Cash Ledger Summary Bar:**  
  `Total Net Billing: Rs. ... | Total Received: Rs. ... | Pending Due: Rs. ...`

### History Table Columns
`ID` | `LAB_NO` | `DATE` | `PATIENT` | `REF` | `TOTAL` | `PAID` | `STATUS` | `USER`  
*(Double-click on any row opens Results.)*
