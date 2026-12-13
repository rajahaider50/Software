# 07 — Screens Deep Dive: Test Catalog & Referring Doctors CRM (`SCR-08`, `SCR-09`)

---

## SCR-08: Test Catalog & Reference Ranges (`tests`)
**Page Title:** `"Test Catalog & Reference Ranges"`  
**Permissions:** Sab users tests dekh sakte hain; naya test banana ya edit/save karna **sirf Admin** ke liye enabled hai.

### Left Panel: All Lab Tests List
- Treeview (`ID`, `CODE`, `NAME`, `FEE`) — pre-seeded with **33 clinical tests** and **108 parameters** across Hematology, Biochemistry, Serology, Lipid Profile, Blood Bank, ELISA/MEIA, Clinical Pathology.
- Row click karne par right side par poora test aur uske parameters load ho jate hain.
- **`+ Create New Test`** button *(Admin Only)* editor clear karta hai.

### Right Panel: Test & Parameters Builder
- **Test Metadata:**
  - `Test Code (Unique)` (e.g. `CP_ESR`, `LFTS`, `ALT`)
  - `Report Heading / Test Name`
  - `Category` (default `Biochemistry`)
  - `Test Fee (Rs.)`
  - `Bottom Test Note` (A4 report par table ke niche print hota hai)
- **Parameters Table (`PARAM | UNIT | RANGE | MIN | MAX`):**
  - Admin inline builder bar se naya parameter add (`+ Add`) ya select kar ke delete (`- Del`) kar sakta hai:
    - `Param` (Parameter name)
    - `Unit` (e.g. `mg/dl`, `U/l`, `%`)
    - `Normal Range` (report par print hone wali string)
    - `Min` & `Max` (numeric bounds jo Result Entry par automatic `LOW` / `HIGH` flag lagate hain)
- **`SAVE TEST TO DATABASE`** *(Admin Only)* -> `test_catalog` aur `test_parameters` update kar ke Booking list refresh karta hai.

---

## SCR-09: Referring Doctors CRM & Commission Profiling (`doctors`)
**Page Title:** `"Referring Doctors CRM & Commission Profiling"`  
**Data APIs:** `get_all_doctors()`, `get_doctor_profile()`, `save_doctor_record()`, `delete_doctor_record()`

### Left Panel: Doctors & Professionals Directory
- **Filter Controls:**
  - Live search input (Name, Specialty, Qualification, Clinic, City, Phone, PMDC No mein search karta hai).
  - Status dropdown filter: `All`, `Active`, `VIP`, `On Leave`.
  - **`+ New Doctor`** button.
- **Directory Table (`ID`, `DOCTOR NAME`, `SPECIALTY`, `CLINIC / HOSPITAL`, `REFS`, `BILLED`, `COMM.`, `STATUS`):**
  - SQL `LEFT JOIN` ke zariye har doctor ke total referrals (`REFS`), net billed revenue (`BILLED`), aur calculated commission (`COMM.`) live dikhata hai.
- **Bottom Buttons:**
  - **`Export Doctors CSV`**: Complete 13-column Doctors & Commission report CSV file mein export karta hai.
  - **`Delete Selected`**: Doctor delete karta hai (`Self` walk-in doctor protected hai aur delete nahi ho sakta).

### Right Column (`480px`): Doctor Profile Hero, Editor & Referral History
1. **Selected Doctor Profile & Commission Hero Card (`HeroGlowCard`):**
   - Selected doctor ki earned commission (`Rs. ...`), total billed revenue, commission %, aur total referral badge (`N REFS`) dikhata hai.
2. **Doctor Profile Setup / Editor (11 Fields):**
   - `Doctor Name *` (update karne par purane `lab_orders.ref_by` bhi automatically rename ho jate hain)
   - `Qualification` (e.g. `MBBS, FCPS`)
   - `Specialty` (e.g. `General Medicine`, `Gynecology`)
   - `Clinic / Hospital`
   - `Phone` & `City`
   - `PMDC / Reg No` & `Email`
   - `Commission (%)` (0–100%)
   - `Notes`
   - `Status` (`Active`, `VIP`, `On Leave`)
   - **`Clear`** & **`Save Doctor Profile`** buttons.
3. **Referred Patients History Table:**
   - Selected doctor ke bheje hue aakhri 50 orders (`ID`, `LAB`, `DATE`, `PATIENT`, `FEE`, `STATUS`).
   - Kisi bhi patient order par **Double-Click** karne se seedha **Result Entry** screen khul jati hai.
