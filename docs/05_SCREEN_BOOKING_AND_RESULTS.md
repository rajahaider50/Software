# 05 — Screens Deep Dive: Patient Booking & Result Entry (`SCR-04`, `SCR-05`, `SCR-14`)

---

## SCR-04: Patient Booking & 80mm Thermal Receipt (`booking`)
**Page Title:** `"Patient Booking & 80mm Thermal Receipt"`

Screen do panels par mushtamil hai:

### Left Panel: Patient Intake & Specimen Form
| Field | Default / Options | Notes |
| :--- | :--- | :--- |
| **Lab ID No** | Auto-generated (`next_lab_no()`, e.g. `12/26`) | Manually editable |
| **Patient Name \*** | Required text | Booking save karne ke liye zaroori |
| **Age** | Default `"25 Yrs"` | Free text e.g. `25 Yrs`, `6 Months` |
| **Phone / WhatsApp** | Optional text | Patients directory grouping mein use hota hai |
| **Collection Date** | Today (`DD-MM-YYYY`) | Editable |
| **Reporting Date** | Today (`DD-MM-YYYY`) | Editable |
| **Gender** | Combobox: `Male`, `Female`, `Child` | |
| **Specimen** | Combobox: `Blood`, `Urine`, `Stool`, `Semen`, `Sputum`, `Pus`, `Swab` | |
| **Referred By Doctor** | Combobox synced with `doctors` table + **`+ Dr` button** | `+ Dr` opens **SCR-14 Quick Add Referring Doctor** modal |

#### SCR-14: Quick Add Referring Doctor Modal
- Fields: `Doctor Name *`, `Qualification` (default `MBBS`), `Specialty`, `Clinic / Hospital`, `Phone`, `Commission (%)` (default `10`).
- **Save & Select Doctor** button doctor ko `doctors` table mein save kar ke foran Booking form mein select kar deta hai.

### Right Panel: Diagnostic Test Selection & Billing
1. **Available Tests Search & Picker:**
   - Live search box (`Search Test:` — code, test name, ya category se filter).
   - Treeview (`id`, `code`, `name`, `cat`, `fee`) — Double-click ya `+ Add Selected` button se test order mein add hota hai (duplicate test block hota hai).
2. **Selected Tests & Custom Fee Editor:**
   - Chosen tests table (`ID`, `SELECTED TEST`, `CHARGES (RS.)`).
   - **`- Remove Test`** button.
   - Row select kar ke **Charges** edit kar ke **`Update Rate`** (ya `Enter`) se is single patient ke liye test rate override kiya ja sakta hai.
3. **Billing, Discount & Save Card:**
   - `Total Fee` (auto-calculated, readonly)
   - `Discount` (editable; auto-updates `Net Payable`)
   - `Net Payable` (`max(0, Total - Discount)`)
   - `Paid` (auto-fills equal to Net Payable unless operator manually edits cash received — allowing partial payments / credit dues!)
4. **Save Actions:**
   - **`Save & Print Receipt`**: Order + empty `order_results` rows DB mein save karta hai, 80mm PDF receipt (`generated_reports/Receipt_{id}.pdf`) generate kar ke default PDF viewer mein kholta hai.
   - **`Save & Enter Results ->`**: Order save kar ke seedha **Result Entry & PDF (`SCR-05`)** screen par load kar deta hai.

---

## SCR-05: Diagnostic Result Entry & A4 PDF Report (`results`)
**Page Title:** `"Diagnostic Result Entry & A4 PDF Report"`

### Top Control Strip
- Patient banner: `Lab ID | Patient Name (Age / Gender) | Ref Doctor`.
- **Entry Progress Bar:** Live counter `Entry Progress: X / Y parameters filled | Flagged Alerts: Z`.
- **3 Action Buttons:**
  1. **`Copy WhatsApp Summary`** (Emerald) — Lab name, patient info, tamam results + `[HIGH/LOW]` flags aur Net/Paid/Due balance clipboard par copy karta hai taake WhatsApp mein paste kiya ja sake.
  2. **`Save Results Only`** (Teal) — Results aur flags DB mein save kar ke order status `Completed` karta hai + activity log likhta hai.
  3. **`Save & Generate PDF Report`** (Royal Blue) — Results save kar ke A4 PDF report (`generated_reports/Lab_Report_{id}.pdf`) banata aur open karta hai.

### Scrollable Multi-Test Result Entry Form
- Order mein shamil har test ka heading banner aur uske niche parameters table:
  - Columns: `Parameter`, `Result Value` (Entry), `Unit`, `Normal Range`, `Flag` (`""`, `HIGH`, `LOW`, `ABNORMAL`).
- **Live Numeric Auto-Flagger (`auto_flag`):**
  - Jaise hi operator numeric result type karta hai, software parameter ke `min_val` aur `max_val` se compare kar ke automatically Flag ko `LOW`, `HIGH`, ya blank (Normal) set kar deta hai. Operator chahe to dropdown se manually `ABNORMAL` bhi choose kar sakta hai.
- **Fast Keyboard Workflow:** `Result Value` box mein **`Enter`** dabane par cursor automatically agle parameter ke box par jump karta hai.
