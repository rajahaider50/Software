# 04 — Screen Deep Dive: Hospital Clinical Dashboard (`SCR-03`)

**Tab Key:** `dashboard` | **Page Title:** `"Hospital Clinical Dashboard"`  
**Data Source:** `database.get_dashboard_metrics()`

Dashboard do main columns mein taqseem hai: **Left Main Analytics Canvas** aur **Right Clinical Rail (`305px`)**.

---

## 1. Row 1 — 4 Animated Hospital KPI Hero Cards (`HeroGlowCard`)

Har card soft drop-shadow, crisp `#FFFFFF` surface, top color strip, pill badge, aur smooth **cubic ease-out count-up animation** dikhata hai:

1. **Total Net Billing** (Royal Blue `#155EEF`)
   - Value: `Rs. {net_billing}` (`gross - discount`).
   - Animated **Target Progress Ring** (`ring_pct`) jis par ek moving teal orbital dot (`_tick_orb`) ghoomta rehta hai.
   - Subtitle: `Goal: Rs. {monthly_target}` | Badge: `{target_pct}% GOAL`.
2. **Patients & Orders** (Surgical Teal `#0D9488`)
   - Value: `{total_orders}`.
   - Subtitle: `{unique_patients} unique | {active_doctors} doctors` | Badge: `{tests_count} TESTS`.
3. **Cash Collected** (Medical Emerald `#059669`)
   - Value: `Rs. {collected}`.
   - Subtitle: `Due: Rs. {pending_due}` | Badge: `CASH IN`.
4. **Results Delivered** (Clinical Purple `#7C3AED`)
   - Value: `{delivered_pct}%`.
   - Subtitle: `{completed} done | {pending} pending` | Badge: `{abnormal_flags} FLAGS`.

---

## 2. Row 2 — Live Charts (`LiveSplineChart` + `CapsuleBarChart`)

### A. Hospital Revenue & Moving Average Wave (`LiveSplineChart`)
- Last 10 reporting dates ka data **Catmull-Rom smooth spline curves** ke zariye dikhata hai:
  - **Net Billed** (Royal Blue solid thick spline + soft blue fill)
  - **Collected** (Surgical Teal spline + soft teal fill)
  - **Moving Avg** (3-point rolling moving average, dashed Amber curve)
- **Live Moving Scanner Bead:** Amber moving scanner dot (`_tick_scanner`) moving-average spline par smoothly travel karta rehta hai (`canvas.coords()` se zero flicker).
- **Interactive Hover Tooltip:** Mouse kisi bhi date point par le jane se vertical dashed crosshair aur floating rounded tooltip card khulta hai jo dikhata hai:
  - Date + Order count
  - `Net: Rs. ...`
  - `Paid: Rs. ...`
  - `Mov Avg: Rs. ...`

### B. Test Distribution (`CapsuleBarChart`)
- Top 6 diagnostic categories (`Biochemistry`, `Hematology`, `Serology`, `Lipid Profile`, etc.) ke test volume ko rounded capsule pillars aur white specular highlights ke sath animate karta hai.
- Mouse hover par pillar blue glow frame mein highlight hota hai.

---

## 3. Row 3 — Status Mix & Recent Orders

### A. Clinical Status Mix (`DonutStatCanvas`)
- Animated circular arc sweep with center counter (`Total Orders`):
  - **Completed** (Green)
  - **Pending** (Amber)
  - **Flagged** (Red — `HIGH` / `LOW` / `ABNORMAL` parameters)

### B. Recent Laboratory Orders Table
- Columns: `ID`, `LAB ID`, `DATE`, `PATIENT`, `DOCTOR`, `NET FEE`, `STATUS`.
- **Action:** Kisi bhi row par **Double-Click** karne par seedha **Result Entry & PDF** (`results`) screen khul jati hai us order ke sath.

---

## 4. Right Rail (`305px`) — Calendar, Top Doctors & Activity Feed

1. **Diagnostic Calendar (`MiniCalendarWidget`)**:
   - Interactive monthly calendar (`<` / `>` month arrows).
   - Aaj ki tarikh Royal Blue mein aur jin tarikhon par orders hon wo soft Blue (`#DBEAFE`) mein highlight hoti hain.
   - Kisi date par click karne se `Reports History` khulti hai aur us tarikh ke orders ka count bataya jata hai.
2. **Top Referring Doctors**:
   - Top 4 referring doctors ranked by referral volume, har row mein `Doctor Name`, `Count`, aur `Rs. Revenue`.
3. **Live Activity Feed**:
   - Latest 5 events (`activity_logs`) with color-coded dots (Green = result/payment, Blue = booking, Purple = doctor/settings/key/signup) aur timestamp.
