# 02 — Complete Screens Index, Navigation & Permissions

Is software mein kul **18 distinct UI screens/surfaces** hain (Windows + Tabs + Modals + KeyGen + Installer).

---

## 1. Master Inventory of All 18 Screens

### A. Entry & Authentication Screens (2)

| ID | Screen / Class Name | File | Purpose |
| :--- | :--- | :--- | :--- |
| **SCR-01** | **Splash Screen** (`SplashScreen`) | `ui_effects.py` + `main.py` | Animated clinical cross orbital rings, ECG heartbeat wave, typewriter title, boot progress bar + startup chime |
| **SCR-02** | **Hospital Sign In & Sign Up** (`LoginWindow`) | `main.py` | Two-tab auth screen: **Sign In** (with Show Password & quick-fill Admin/Staff) + **Create Account (Sign Up)** for new Operator registration |

### B. Main Workspace Screens — `LabSoftwareApp` Sidebar Pages (9)

| ID | Key | Sidebar Label | Section | Role Access |
| :--- | :--- | :--- | :--- | :--- |
| **SCR-03** | `dashboard` | **Dashboard** | MAIN MENU | Admin & Operator |
| **SCR-04** | `booking` | **Patient Booking** | MAIN MENU | Admin & Operator |
| **SCR-05** | `results` | **Result Entry & PDF** | MAIN MENU | Admin & Operator |
| **SCR-06** | `patients` | **Patients & Dues** | CLINICAL RECORDS | Admin & Operator |
| **SCR-07** | `history` | **Reports History** | CLINICAL RECORDS | Admin & Operator |
| **SCR-08** | `tests` | **Test Catalog** | CLINICAL RECORDS | View: All / Edit & Save: **Admin Only** |
| **SCR-09** | `doctors` | **Doctors CRM** | DIRECTORY & SETUP | Admin & Operator |
| **SCR-10** | `settings` | **Lab & Master Setup** | DIRECTORY & SETUP | Diagnostics & Backup: All / Save Settings & Restore: **Admin Only** |
| **SCR-11** | `users` | **Users & Secret Keys** | DIRECTORY & SETUP | **Admin Only** (hidden for Operator) |

### C. Pop-up Modal Dialogs Inside Main App (4)

| ID | Modal Window | Trigger Location | Purpose |
| :--- | :--- | :--- | :--- |
| **SCR-12** | **Clinical Alerts Center** | Top Bar -> `Alerts (N)` button | Lists Pending Results, Abnormal `HIGH`/`LOW` flags, and Unpaid Due Balances; double-click jumps straight to order |
| **SCR-13** | **Quick Global Search** | Top Bar search box or `Ctrl+K` | Real-time search across Orders, Doctors, and Lab Tests with double-click jump |
| **SCR-14** | **Quick Add Referring Doctor** | Patient Booking -> `+ Dr` button | Add a new doctor inline without leaving patient intake |
| **SCR-15** | **Collect Payment Dialog** | Patients & Dues or History -> `Collect Due` | Adjust discount, receive full/partial cash payment, update `lab_orders` & log activity |

### D. Standalone Utility & Windows Setup Installer (3)

| ID | Window / Executable | File | Purpose |
| :--- | :--- | :--- | :--- |
| **SCR-16** | **KeyGen Splash Screen** (`SplashScreen`) | `secret_key_gen.py` | Animated startup screen with `key_icon.ico` |
| **SCR-17** | **Secret Key Generator** (`SecretKeyGeneratorApp`) | `secret_key_gen.py` | Standalone Master Owner tool to issue time-bound keys (Days + Extra Hours), copy, enable/disable, or delete keys |
| **SCR-18** | **Master Setup Installer Wizard** | `PathologyLabPro_MasterSetup.iss` | Windows installer wizard (Folder choice, Desktop/Start Menu shortcuts, Launch app) |

---

## 2. Persistent Workspace Shell (`LabSoftwareApp`)

Main application window (`1380x850`, minimum `1180x700`) hamesha do hisson par mushtamil rehta hai:

### Left Fixed Sidebar (`248px`, Porcelain White `#FFFFFF`)
- **Brand Header:** Lab emblem icon (`lab_emblem.png`), title **"Pathology Lab Pro"**, subtitle **"HOSPITAL SUITE v5.0"**.
- **3 Grouped Navigation Sections:** `MAIN MENU`, `CLINICAL RECORDS`, `DIRECTORY & SETUP` — har button mein PNG icon (`22x22`), hover highlight (`#F4F8FD`), aur active pill state (`#EFF6FF` with Royal Blue `#155EEF` text).
- **Bottom User Profile Footer:** Circular initials avatar with green online status dot, user full name, `username | role`, aur red **Sign Out** button.

### Top Bar (`64px`, Pure White `#FFFFFF`)
- **Animated Page Title:** Typewriter `AnimatedTextLabel` jo tab badalne par screen ka unwan animate karta hai.
- **Live ECG Status Badge:** Real-time moving `LivePulseCanvas` ECG wave + `ACTIVE` emerald label.
- **Global Search Bar + `Ctrl+K` Shortcut Button:** Fori search across Orders, Doctors, and Tests.
- **Clinical Alerts Bell (`Alerts (N)`):** Dynamic count badge (Red jab pending/flagged/due alerts hon, Green jab 0 alerts hon).
- **Sound Toggle (`Sound: ON / OFF`):** Click/success/error/notify WAV sounds ko mute/unmute karne ke liye.
- **Primary Quick CTA (`+ New Booking`):** Kisi bhi screen se 1 click mein Patient Booking par le jata hai.

---

## 3. Role-Based Permissions Matrix (Admin vs Operator)

| Capability | `Admin` Role | `Operator` Role |
| :--- | :---: | :---: |
| Login & Self-Registration (`Sign Up`) | Yes | Yes (Sign Up creates `Operator`) |
| View Dashboard, KPIs, Charts, Calendar, Activity Feed | Yes | Yes |
| Patient Booking, Billing, Custom Item Fee, 80mm Receipt | Yes | Yes |
| Result Entry, Live Auto-Flagging, A4 PDF, WhatsApp Copy | Yes | Yes |
| Patients Directory, Dues Recovery, Re-Book Patient | Yes | Yes |
| Reports History, CSV Export, Create Backup `.db` | Yes | Yes |
| Referring Doctors CRM (Add, Edit, Delete, Commission, CSV) | Yes | Yes |
| Test Catalog (View Tests & Normal Ranges) | Yes | Yes |
| Test Catalog (Create / Edit Tests, Fees & Parameters) | **Yes** | No (Read-only notice) |
| Lab Branding, Letterhead Signers, Monthly Target Save | **Yes** | No (Read-only notice) |
| Restore Database From `.db` Backup | **Yes** | No (Hidden) |
| Users Management & Secret Key Generator Tab | **Yes** | No (Tab hidden) |
