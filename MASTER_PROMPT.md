# HOMIGO CARE: MASTER BUILD GUIDE (for Google AI Studio)

## 0. Your role
You are a senior desktop product engineer and motion designer. You are upgrading an EXISTING, working pathology laboratory application into "Homigo Care" (tagline: "Because Care Begins at Home"). It is real offline Windows software for daily lab use with real patient data. It is NOT a website, landing page or cloud app.

## 1. Read before writing any code
- Everything in /docs (screens SCR-01 to SCR-18, database schema, roles).
- main.py, database.py, report_pdf.py, ui_effects.py, secret_key_gen.py.
- DESIGN.md (single source of truth for colour, type, radius, motion).
- design/stitch/ (exported HTML and screenshots, the visual target).
- ui/assets/brand/ (transparent logo layers, wordmark, tagline).
If any of these is missing, say which one and ask. Never guess a design.

## 2. Non-negotiable architecture
- UI: plain HTML, CSS, JavaScript in /ui. Shell: pywebview (Edge WebView2). Logic: existing Python 3.11, SQLite, ReportLab.
- Do NOT rewrite the app in React, Node, Electron or a web server. The Node/Vite files already in the repo exist only to preview /ui.
- No CDN, no remote font, icon, script or image at runtime. Vendor everything into ui/vendor and ui/fonts (Figtree, one line icon set, compiled Tailwind or hand-written CSS, GSAP 3).
- Structure: main_web.py (window), api/ (bridge classes per module), core/ or existing database.py and report_pdf.py, ui/index.html (one shared shell), ui/screens/, ui/css/tokens.css, ui/css/components.css, ui/js/bridge.js, ui/js/motion.js, ui/js/charts.js.
- bridge.js calls window.pywebview.api when present and otherwise returns fictional mock data, so every screen previews in the browser. Show a small "PREVIEW DATA" badge in mock mode only.
- Keep the old Tkinter app (main.py) runnable until the new one passes all tests.

## 3. Work in phases. Finish one, report, then STOP and wait for "continue".
P1 Audit: list every screen, field, button, rule and database call; list risks. No code.
P2 Foundation: tokens.css, shared shell, components, bridge with mocks, motion engine, background.
P3 Intro, Sign In, Dashboard.
P4 Booking, Result Entry, Patients and Dues, History.
P5 Test Catalog, Doctors, Settings, Users and Keys, all modals.
P6 Python bridge wiring, PDFs, packaging, GitHub Actions, installer.
P7 Final testing and fixes.

## 4. Fidelity and sizing (match design/stitch exactly)
Design frame 1380x850, minimum 1180x700, open maximized. Must be correct at Windows scaling 100%, 125%, 150%.
- Sidebar 248px; top bar 64px; page padding 24px; grid gap 16px; 8px spacing rhythm.
- Buttons 42px high (compact 34px); inputs 40px; search 40px x 320px; nav item 42px; icons 18-20px; table header 40px, row 44px.
- KPI cards equal width, 148px high; chart cards 300px; right rail 305px (moves below content under 1280px width).
- Radius: input 10, button 14, card 20, modal 28. Card padding 20px.
- Type: page title 20px, KPI number 32px, body 14px, label 12px. Nothing under 12px.
- Modals: alerts 620x420, search 700x460, payment 400x440, quick doctor 520 wide.
Use CSS grid and flex, never absolute positioning for layout. All cards in a row share top and bottom edges; labels, inputs and buttons align to the same columns. No overlap, clipping or horizontal scroll. The Stitch screens may differ slightly from each other: the shared shell and DESIGN.md win.

## 5. Brand intro (first launch screen, 3.2 seconds, click or Esc skips)
Use the PNG layers in ui/assets/brand (roof, hand_left, hand_right, heart, swoosh, wordmark, tagline). All logo layers share one 1600x1600 canvas: stack them at the same position and size and they align perfectly. Do not redraw or recolour the logo.
0-600ms background aurora fades in. 200-900ms roof drops 40px with a soft overshoot. 600-1300ms left and right hands slide in from each side. 1100-1600ms heart scales 0.6 to 1 then beats once. 1500-2000ms gold swoosh reveals bottom to top with a clip-path wipe. 1900-2500ms wordmark letters are revealed left to right. 2300-2800ms tagline fades up. 2800-3200ms the logo travels to its sidebar or sign-in position (shared element transition). Load the database during the intro; never add fake waiting. If assets need more cut-outs, create them with a script and show me the result.

## 6. Motion system (one engine in motion.js, shared by all screens)
- Page change: old fades out 120ms; new cards rise 12px with 40ms stagger, 280ms, cubic-bezier(0.22,1,0.36,1).
- Explore/reveal: cards expand from their own position into detail panels and collapse back; drawers and modals scale from 0.96.
- Text: page titles reveal by mask wipe once per visit; KPI numbers count up 900ms. Never animate text the user is reading or typing.
- Graphs: line charts draw with stroke animation then area fades in; bars grow from the baseline with stagger; donut sweeps; progress ring fills; hover shows a crosshair and tooltip. Values always come from real data, with empty and one-point states.
- Controls: press 0.97 in 100ms; hover lift 2px in 160ms; success tick after save; gentle shake on invalid input; skeleton loading; toast messages.
- Keep existing sounds with the mute toggle.
- Motion must never delay typing, Enter-to-next-field, saving or printing.

## 7. Cursor glow, background and texture
- A soft circular glow (aqua centre to transparent, 220px) follows the pointer or finger with smooth easing (lerp 0.15), grows slightly over buttons and cards, and turns into a brighter halo ring when near the bottom edge of the window. A small coral dot may trail it. It is decoration only: pointer-events none, never covers or tints text or result values, hidden while typing and on Result Entry.
- Background: canvas #F4FAFB, two slow drifting aurora blobs (aqua, coral), very faint 2% noise texture generated locally, subtle ECG line motif. Glass only on sidebar, top bar, popovers, modals and hero cards. Tables and forms stay solid white.
- Performance: animate only transform and opacity; pause loops when the window is hidden; target 60fps on an 8GB laptop with integrated graphics. Add a setting "Visual effects: Full / Light / Off" and honour prefers-reduced-motion.

## 8. Safety rules for data and security
- Do not change existing table meanings or delete columns. Back up pathology_lab.db automatically before any migration.
- Enforce Admin/Operator permissions inside Python, not only by hiding buttons.
- Replace plain SHA-256 with salted hashlib.scrypt and upgrade old hashes at next successful login. Force a password change for default accounts. Remove password hints and quick-fill buttons. New sign-ups stay inactive until an Admin approves.
- Insert patient text with textContent, never innerHTML. Parameterised SQL only. No network calls.
- Keep HIGH/LOW/ABNORMAL logic and PDF output identical unless I ask. Never put coral as an alert colour.

## 9. Final testing (P7) and honest reporting
Test and report PASS, FAIL or NOT TESTED for each:
1. Every item in the P1 audit exists and works.
2. Each screen at 1380x850, 1180x700, 1366x768 and 125% scaling: screenshot, compare with design/stitch, list differences and fix them.
3. No console errors; no network requests; no overflow or overlap.
4. Unit tests for auto_flag, billing (net, paid, due), permissions, login migration, backup/restore.
5. Full flow: sign in, book, receipt, enter results, A4 PDF, collect due, export CSV.
6. 10,000 sample orders: lists stay responsive.
7. Windows EXE and installer built by GitHub Actions on windows-latest; app starts on a clean PC with and without WebView2 (bundle the offline installer).
You may be unable to run Python, pywebview or Windows in this environment. Never claim something was tested when it was not: mark it NOT TESTED and give me exact steps to test it myself.

## 10. After every phase, report
Files changed, what works, what is NOT TESTED, open questions. Do not add features I did not request. Do not leave placeholders, TODOs or fake buttons.

START NOW WITH PHASE 1 ONLY.
