# Homigo Care — Diagnostic Lab Suite (Android)

Native Android (Kotlin + Jetpack Compose + Material 3 + Room SQLite) rewrite of **Homigo Care — Diagnostic Lab Suite**.

## Features Ported
- **Animated Brand Intro** (`BrandIntroScreen`): Layered Homigo Care logo reveal with startup audio chime and tap-to-skip.
- **Sign In & Staff Registration** (`LoginScreen`): Local PBKDF2-HMAC-SHA256 authentication with seeded `admin` (`1234`) and `staff` (`1234`) accounts, quick-fill buttons, password visibility toggle, and Admin-approved Operator registration.
- **Clinical Operations Dashboard** (`DashboardScreen`): Animated KPI cards, 10-day billing/collection/moving-average spline chart, monthly revenue target progress, completion donut, diagnostic calendar, department workload bars, live activity feed, and recent orders.
- **Patient Booking & Billing** (`BookingScreen`): Auto `NN/YY` Lab IDs, specimen & gender chips, referring doctor dropdown with inline quick-add, catalog search/category filters, custom per-test fees, discount/net/paid calculations, and 80mm thermal receipt PDF sharing.
- **Result Entry & A4 PDF Reports** (`ResultsScreen`): Order queue with Pending filter, live numeric & qualitative auto-flagging (`NORMAL` / `HIGH` / `LOW` / `ABNORMAL`), manual overrides, WhatsApp report summary copy, print preview modal, and native Android `PdfDocument` A4 PDF generation & sharing.
- **Patients Directory & Pending Dues** (`PatientsScreen`): Grouped patient ledger, balance filtering, re-book prefill, and Collect Payment dialog.
- **Reports History & Cash Ledger** (`HistoryScreen`): Search & status filters, A4/80mm PDF export, payment collection, Admin order deletion, and CSV export.
- **Test Catalog & Parameters Builder** (`TestCatalogScreen`): Pre-seeded with 18 clinical diagnostic tests and reference ranges; Admin CRUD for panels and auto-flagging min/max thresholds.
- **Doctors CRM** (`DoctorsCrmScreen`): Referral & commission analytics, status filters (`Active`, `VIP`, `On Leave`), upsert/delete (protecting `Self`), and CSV export.
- **Lab & Master Setup** (`SettingsScreen`): Letterhead branding, report margin, monthly target, up to 3 authorized signers, ambient visual effects (`Full` / `Light` / `Off`), sound toggle, and SQLite diagnostics.
- **Admin Keys & Staff Approvals** (`AdminAccessScreen`): Time-bound license key generator (`LAB-XXD-...`), verification/activation/toggle/delete, and staff approval/management.
- **Global Search & Clinical Alerts** (`Modals`): Top-bar quick search across orders, doctors, and tests, plus clinical alerts center for abnormal flags, pending results, and unpaid balances.
- **Adaptive Navigation**: Edge-to-edge layout with `ModalNavigationDrawer` + bottom `NavigationBar` on phones and `NavigationRail` on wide screens.
