# 03 — Screens Deep Dive: Splash Screen & Authentication

## SCR-01: Animated Splash Screen (`SplashScreen`)
- **Size & Placement:** `560 x 340` borderless centered window (`overrideredirect(True)`), crisp `#FFFFFF` surface with Royal Medical Blue (`#155EEF`) border and dual-tone Blue/Teal top header band.
- **Visual Animations & Audio:**
  - Dual counter-rotating orbital arcs (`_arc_outer` aur `_arc_inner`) around a hospital medical cross emblem.
  - Real-time animated ECG waveform (`_ecg_id`) jo boot progress ke sath move karti hai.
  - Typewriter title reveal (`PATHOLOGY LAB PRO` ya `SECRET KEY GENERATOR`).
  - Smooth rounded progress bar (`0%` to `100%`) aur dynamic status messages (`Loading hospital SQLite database...`, `Initializing Referring Doctors CRM & Auto-Flagger...`, `Preparing clinical charts & reports...`, `Ready!`).
  - Plays `assets/sounds/startup.wav` on launch (non-blocking).
- **Stability Note:** Transparency (`-alpha`) hacks hata diye gaye hain taake Windows 10/11 par koi blank layered window glitch na aaye.

---

## SCR-02: Hospital Sign In & Create Account Window (`LoginWindow`)
- **Size & Title:** `780 x 470` fixed centered window (`Pathology Lab Pro - Hospital Sign In`) with custom `app_icon.ico` window icon.
- **Two-Column Layout:**

### Left Column (`295px`, Deep Hospital Royal Blue `#0F4C81`)
- Lab emblem (`lab_emblem.png`), Title **"PATHOLOGY LAB PRO"**, subtitle **"Hospital Clinical & Diagnostic Suite"**.
- Live animated `LivePulseCanvas` ECG monitor (`#38BDF8`).
- 4 key clinical feature bullets with green checkmarks:
  - Patient Intake & 80mm Receipts
  - Auto-Flagged Lab Results (A4 PDF)
  - Referring Doctors CRM & Profiles
  - Pending Dues & Cash Analytics
- Bottom hint showing default test logins: `Default: admin / 1234 or staff / 1234`.

### Right Column (`#FFFFFF` Clean Hospital Auth Area)
- **Tab Switcher Bar:**
  1. **Sign In Tab** (`_switch_auth_tab("in")`)
  2. **Create Account (Sign Up) Tab** (`_switch_auth_tab("up")`)

#### Mode 1: Sign In Form
- **User ID (Username)** field (default pre-filled `admin`, bordered `#F8FAFC` input).
- **Password** field (masked with `*`, Enter key triggers `do_login()`).
- **Show Password** checkbox (toggles `*` vs plain text).
- **Primary CTA Button:** `LOGIN TO HOSPITAL SUITE` (Royal Blue `#155EEF`, hover `#0F4C81`).
- **Quick Demo Fill Buttons:**
  - `Fill Admin (1234)` -> fills `admin` / `1234`
  - `Fill Staff (1234)` -> fills `staff` / `1234`

#### Mode 2: Create Account (Sign Up) Form
- **New User ID \*** field
- **Full Name \*** field
- **Password \*** field (masked)
- **Primary CTA Button:** `CREATE ACCOUNT & SIGN IN` (Surgical Teal `#0D9488`).
- **Behavior (`do_signup`):**
  - Validates that all 3 fields are non-empty.
  - Checks `users` table for duplicate `username`; shows clear error if already taken.
  - Inserts new user with SHA-256 `hash_pw(pw)`, `role = 'Operator'`, `is_active = 1`.
  - Logs `"signup"` into `activity_logs`, plays `success.wav`, and immediately signs the user into `LabSoftwareApp`.
