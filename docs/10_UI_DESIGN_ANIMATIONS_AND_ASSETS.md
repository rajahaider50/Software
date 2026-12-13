# 10 — UI Design System, Animations & Media Assets

---

## 1. Hospital & Doctor Clinical Color Palette (`ui_effects.COLORS`)

| Token Key | Hex | Visual Role |
| :--- | :---: | :--- |
| `navy_deep` | `#0F4C81` | Deep Hospital Royal Blue (Login welcome panel, modal headers, active highlights) |
| `navy` | `#155EEF` | Primary Medical Blue (Main CTAs, active nav text, spline curve, target ring) |
| `navy_mid` | `#1D4ED8` | Hover / secondary royal blue |
| `sidebar_bg` | `#FFFFFF` | Crisp Hospital Porcelain White Sidebar & Top Bar |
| `sidebar_active` | `#EFF6FF` | Soft Ice Blue active navigation pill |
| `sidebar_hover` | `#F4F8FD` | Subtle clinical hover fill |
| `teal` | `#0D9488` | Surgical Scrub Teal (Secondary CTAs, Sign Up tab, Collected spline, ECG pulse) |
| `cyan` | `#0284C7` | Clinical Sky Blue |
| `cyan_soft` | `#E0F2FE` | Soft ice highlights |
| `bg_canvas` | `#F2F7FB` | Clean Hospital workspace background |
| `card_bg` | `#FFFFFF` | Porcelain White card surface |
| `border` | `#D7E3F0` | Hairline medical slate border |
| `text_dark` | `#0F2942` | Deep Clinical Slate headings & primary text |
| `text_muted` | `#475569` | Secondary labels |
| `text_soft` | `#64748B` | Captions & section headers |
| `green` / `green_soft` | `#059669` / `#DCFCE7` | Emerald cash/completed/active badges |
| `amber` / `amber_soft` | `#D97706` / `#FEF3C7` | Moving average / pending warning badges |
| `red` / `red_soft` | `#DC2626` / `#FEE2E2` | Alerts / Sign Out / Delete / Flagged accents |
| `purple` | `#7C3AED` | Results Delivered KPI & activity accents |

---

## 2. Reusable UI Components & Zero-Flicker Animations (`ui_effects.py`)

| Component | Behavior & Animation Technique |
| :--- | :--- |
| **`apply_window_icon(win, ico_name)`** | Applies uncompressed 32-bit BGRA `.ico` to window title bar & taskbar (`iconbitmap`), falling back to `iconphoto` |
| **`HoverButton`** | Flat rounded-feel button with smooth `<Enter>`/`<Leave>` color transition + `click.wav` trigger |
| **`GlassCard`** | Porcelain white frame with `#D7E3F0` hairline border, `3px` top category color accent, title & subtitle |
| **`AnimatedTextLabel`** | Typewriter text reveal on screen navigation (`animate_text()`) |
| **`LivePulseCanvas`** | Live ECG heartbeat monitor (`_tick` every 55ms) updated solely via `canvas.coords()` (zero `delete("all")` flicker!) |
| **`HeroGlowCard`** | KPI card with soft drop shadow, cubic ease-out number count-up, pill badge, optional Target % ring + orbiting dot |
| **`LiveSplineChart`** | Catmull-Rom spline curve reveal (`Net Billed`, `Collected`, `Moving Avg`), continuous scanner bead via `coords()`, and interactive mouse-hover inspection tooltip |
| **`CapsuleBarChart`** | Staggered rising rounded-capsule department bars with hover highlight glow |
| **`DonutStatCanvas`** | Smooth arc-sweep clinical status breakdown with center total |
| **`MiniCalendarWidget`** | Interactive month navigator highlighting today & dates with lab orders |
| **`SplashScreen`** | Rotating dual orbital arcs, live ECG pulse, typewriter title, smooth progress bar |

**Important Windows Stability Rules Built Into Code:**
- No `window.attributes("-alpha", ...)` layered transparency hacks on `Tk` root windows (prevents Windows white-screen paint glitches).
- Integer-only font sizes (`Segoe UI`, `Consolas`) to prevent `_tkinter.TclError: expected integer but got "8.5"`.

---

## 3. Bundled Visual & Audio Assets (`/assets/`)

### Icons (`assets/icons/` — 16 files)
- **Windows Multi-Size `.ico` (16px, 32px, 48px, 64px 32-bit DIB):**
  - `app_icon.ico` — Royal Blue hospital medical cross shield
  - `key_icon.ico` — Surgical Teal owner key emblem
- **Emblem & UI Icons (`.png`):**
  - `lab_emblem.png` (`64x64`)
  - Sidebar Icons (`22x22`): `nav_dashboard.png`, `nav_booking.png`, `nav_results.png`, `nav_patients.png`, `nav_history.png`, `nav_tests.png`, `nav_doctors.png`, `nav_settings.png`, `nav_keys.png`
  - Top Bar Icons: `icon_search.png`, `icon_bell.png`, `sound_on.png`, `sound_off.png`

### Sound Effects (`assets/sounds/` — 5 WAV files)
`startup.wav` | `click.wav` | `success.wav` | `error.wav` | `notify.wav`  
*(Played asynchronously via Windows `winsound.PlaySound` with Top Bar ON/OFF toggle.)*
