import os
import json
import subprocess
import sys
from datetime import datetime
import tkinter as tk
from tkinter import ttk, messagebox, filedialog

from database import init_db, get_conn, next_lab_no, backup_database, verify_user, hash_pw, get_all_doctors, save_doctor_record, delete_doctor_record
from report_pdf import generate_lab_report_pdf, generate_receipt_pdf

REPORTS_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "generated_reports")
os.makedirs(REPORTS_DIR, exist_ok=True)


def open_file(path):
    if sys.platform.startswith("win"):
        os.startfile(path)
    elif sys.platform == "darwin":
        subprocess.call(["open", path])
    else:
        subprocess.call(["xdg-open", path])


class LoginWindow(tk.Tk):
    def __init__(self):
        super().__init__()
        init_db()
        self.title("Lab Software Login")
        self.geometry("420x310")
        self.resizable(False, False)
        self.configure(bg="#0F2942")

        card = tk.Frame(self, bg="white", padx=25, pady=22)
        card.place(relx=0.5, rely=0.5, anchor="center", width=360, height=255)

        tk.Label(card, text="PATHOLOGY LAB PRO", font=("Segoe UI", 14, "bold"), bg="white", fg="#0F2942").pack(pady=(0, 4))
        tk.Label(card, text="Sign in with your User ID & Password", font=("Segoe UI", 9), bg="white", fg="#64748B").pack(pady=(0, 14))

        tk.Label(card, text="User ID (Username):", font=("Segoe UI", 9, "bold"), bg="white").pack(anchor="w")
        self.var_user = tk.StringVar(value="admin")
        ttk.Entry(card, textvariable=self.var_user, font=("Segoe UI", 10)).pack(fill="x", pady=(2, 10))

        tk.Label(card, text="Password:", font=("Segoe UI", 9, "bold"), bg="white").pack(anchor="w")
        self.var_pass = tk.StringVar(value="1234")
        ent_p = ttk.Entry(card, textvariable=self.var_pass, show="*", font=("Segoe UI", 10))
        ent_p.pack(fill="x", pady=(2, 14))
        ent_p.bind("<Return>", lambda e: self.do_login())

        btn = tk.Button(card, text="LOGIN", bg="#0F2942", fg="white", font=("Segoe UI", 10, "bold"), relief="flat", pady=6, command=self.do_login)
        btn.pack(fill="x")

        tk.Label(card, text="Default: admin / 1234  or  staff / 1234", font=("Segoe UI", 8), bg="white", fg="#94A3B8").pack(pady=(8, 0))

    def do_login(self):
        user = verify_user(self.var_user.get(), self.var_pass.get())
        if not user:
            messagebox.showerror("Login Failed", "Ghalat User ID ya Password!")
            return

        self.destroy()
        app = LabSoftwareApp(user)
        app.mainloop()


class LabSoftwareApp(tk.Tk):
    def __init__(self, current_user):
        super().__init__()
        self.current_user = current_user
        self.is_admin = (current_user["role"] == "Admin")

        self.title(f"Pathology Lab Pro  |  User: {current_user['full_name']} ({current_user['role']})")
        self.geometry("1240x760")
        self.configure(bg="#F1F5F9")

        style = ttk.Style(self)
        style.theme_use("clam")
        style.configure("TNotebook.Tab", font=("Segoe UI", 10, "bold"), padding=[12, 7])
        style.configure("Treeview", rowheight=26, font=("Segoe UI", 9))
        style.configure("Treeview.Heading", font=("Segoe UI", 9, "bold"))

        topbar = tk.Frame(self, bg="#0F2942", height=38)
        topbar.pack(fill="x")
        tk.Label(topbar, text=f"  Logged in as: {current_user['full_name']} [{current_user['username']}]  |  Role: {current_user['role']}",
                 bg="#0F2942", fg="white", font=("Segoe UI", 9, "bold")).pack(side="left", pady=7)
        tk.Button(topbar, text="Logout", bg="#DC2626", fg="white", font=("Segoe UI", 8, "bold"), relief="flat", padx=12,
                  command=self.logout).pack(side="right", padx=10, pady=5)

        self.notebook = ttk.Notebook(self)
        self.notebook.pack(fill="both", expand=True, padx=10, pady=10)

        self.tab_booking = ttk.Frame(self.notebook)
        self.tab_results = ttk.Frame(self.notebook)
        self.tab_history = ttk.Frame(self.notebook)
        self.tab_tests = ttk.Frame(self.notebook)
        self.tab_settings = ttk.Frame(self.notebook)
        self.tab_doctors = ttk.Frame(self.notebook)
        self.tab_users = ttk.Frame(self.notebook)

        self.notebook.add(self.tab_booking, text="1. Patient Booking & Receipt")
        self.notebook.add(self.tab_results, text="2. Result Entry & PDF Report")
        self.notebook.add(self.tab_history, text="3. Reports History")
        self.notebook.add(self.tab_tests, text="4. Add / Edit Tests")
        self.notebook.add(self.tab_settings, text="5. Lab Logo, Name & Signers")
        self.notebook.add(self.tab_doctors, text="6. Doctors (Ref By)")
        if self.is_admin:
            self.notebook.add(self.tab_users, text="7. Users & Login IDs")

        self.selected_tests = []
        self.current_result_order_id = None
        self.result_entries = {}

        self.build_booking_tab()
        self.build_results_tab()
        self.build_history_tab()
        self.build_tests_tab()
        self.build_settings_tab()
        self.build_doctors_tab()
        if self.is_admin:
            self.build_users_tab()

    def logout(self):
        self.destroy()
        LoginWindow().mainloop()

    # ---------------- TAB 1: BOOKING & BILLING ----------------
    def build_booking_tab(self):
        left = ttk.LabelFrame(self.tab_booking, text="Patient Details", padding=12)
        left.pack(side="left", fill="y", padx=8, pady=8)

        today_str = datetime.now().strftime("%d-%m-%Y")
        self.var_lab_no = tk.StringVar(value=next_lab_no())
        self.var_pname = tk.StringVar()
        self.var_age = tk.StringVar(value="25 Yrs")
        self.var_gender = tk.StringVar(value="Male")
        self.var_phone = tk.StringVar()
        self.var_ref = tk.StringVar(value="Self")
        self.var_spec = tk.StringVar(value="Blood")
        self.var_col_date = tk.StringVar(value=today_str)
        self.var_rep_date = tk.StringVar(value=today_str)

        fields = [
            ("Lab ID No:", self.var_lab_no),
            ("Patient Name *:", self.var_pname),
            ("Age (e.g. 4Yrs / 03 Days):", self.var_age),
            ("Phone:", self.var_phone),
            ("Collection Date:", self.var_col_date),
            ("Reporting Date:", self.var_rep_date),
        ]
        for r, (lbl, var) in enumerate(fields):
            ttk.Label(left, text=lbl).grid(row=r, column=0, sticky="w", pady=4)
            ttk.Entry(left, textvariable=var, width=28).grid(row=r, column=1, pady=4, padx=5)

        ttk.Label(left, text="Gender:").grid(row=6, column=0, sticky="w", pady=4)
        ttk.Combobox(left, textvariable=self.var_gender, values=["Male", "Female", "Child"], width=25).grid(row=6, column=1, pady=4)

        ttk.Label(left, text="Specimen:").grid(row=7, column=0, sticky="w", pady=4)
        ttk.Combobox(left, textvariable=self.var_spec, values=["Blood", "Urine", "Stool", "Semen", "Sputum", "Pus"], width=25).grid(row=7, column=1, pady=4)

        ttk.Label(left, text="Referred By Doctor:").grid(row=8, column=0, sticky="w", pady=4)
        self.cmb_doctors = ttk.Combobox(left, textvariable=self.var_ref, width=25)
        self.cmb_doctors.grid(row=8, column=1, pady=4)
        self.reload_doctors()

        right = ttk.Frame(self.tab_booking)
        right.pack(side="right", fill="both", expand=True, padx=8, pady=8)

        top_r = ttk.LabelFrame(right, text="Select Tests for Patient (Double-Click to Add)", padding=10)
        top_r.pack(fill="both", expand=True)

        self.var_test_search = tk.StringVar()
        self.var_test_search.trace_add("write", lambda *a: self.filter_booking_tests())
        ttk.Entry(top_r, textvariable=self.var_test_search, width=40).pack(anchor="w", pady=(0, 6))

        self.tree_avail_tests = ttk.Treeview(top_r, columns=("id", "code", "name", "cat", "fee"), show="headings", height=8)
        for col, w in [("id", 40), ("code", 110), ("name", 260), ("cat", 120), ("fee", 80)]:
            self.tree_avail_tests.heading(col, text=col.upper())
            self.tree_avail_tests.column(col, width=w)
        self.tree_avail_tests.pack(fill="x")
        self.tree_avail_tests.bind("<Double-1>", lambda e: self.add_test_to_order())

        ttk.Button(top_r, text="+ Add Selected Test", command=self.add_test_to_order).pack(anchor="w", pady=5)

        self.tree_chosen = ttk.Treeview(top_r, columns=("id", "name", "fee"), show="headings", height=5)
        for col, w, lbl in [("id", 45, "ID"), ("name", 300, "SELECTED TEST"), ("fee", 100, "CHARGES (RS.)")]:
            self.tree_chosen.heading(col, text=lbl)
            self.tree_chosen.column(col, width=w)
        self.tree_chosen.pack(fill="x", pady=4)
        self.tree_chosen.bind("<<TreeviewSelect>>", lambda e: self.on_select_chosen_test())

        edit_fee_row = ttk.Frame(top_r)
        edit_fee_row.pack(fill="x", pady=3)
        ttk.Button(edit_fee_row, text="- Remove Test", command=self.remove_chosen_test).pack(side="left")

        ttk.Label(edit_fee_row, text="   Selected Test:").pack(side="left", padx=(10, 2))
        self.lbl_edit_test_name = ttk.Label(edit_fee_row, text="None", font=("Segoe UI", 9, "bold"))
        self.lbl_edit_test_name.pack(side="left", padx=4)

        ttk.Label(edit_fee_row, text="Charges:").pack(side="left", padx=(8, 2))
        self.var_item_fee = tk.StringVar(value="0")
        ent_item_fee = ttk.Entry(edit_fee_row, textvariable=self.var_item_fee, width=10)
        ent_item_fee.pack(side="left", padx=3)
        ent_item_fee.bind("<Return>", lambda e: self.update_chosen_test_fee())
        ttk.Button(edit_fee_row, text="Update Rate", command=self.update_chosen_test_fee).pack(side="left", padx=4)

        bill = ttk.LabelFrame(right, text="Billing, Discount & Save", padding=10)
        bill.pack(fill="x", pady=8)

        self.var_total = tk.StringVar(value="0")
        self.var_disc = tk.StringVar(value="0")
        self.var_net = tk.StringVar(value="0")
        self.var_paid = tk.StringVar(value="0")
        self._user_edited_paid = False

        ttk.Label(bill, text="Total Fee:").grid(row=0, column=0, padx=4)
        ttk.Entry(bill, textvariable=self.var_total, width=10, state="readonly").grid(row=0, column=1, padx=4)

        ttk.Label(bill, text="Discount:").grid(row=0, column=2, padx=4)
        ent_disc = ttk.Entry(bill, textvariable=self.var_disc, width=10)
        ent_disc.grid(row=0, column=3, padx=4)

        ttk.Label(bill, text="Net Payable:").grid(row=0, column=4, padx=4)
        ttk.Entry(bill, textvariable=self.var_net, width=10, state="readonly").grid(row=0, column=5, padx=4)

        ttk.Label(bill, text="Paid:").grid(row=0, column=6, padx=4)
        ent_paid = ttk.Entry(bill, textvariable=self.var_paid, width=10)
        ent_paid.grid(row=0, column=7, padx=4)

        def on_disc_or_total_change(*_):
            try:
                tot = float(self.var_total.get() or 0)
            except ValueError:
                tot = 0.0
            try:
                disc = float(self.var_disc.get() or 0)
            except ValueError:
                disc = 0.0
            net = max(0.0, tot - disc)
            self.var_net.set(f"{net:.0f}")
            if not self._user_edited_paid:
                self.var_paid.set(f"{net:.0f}")

        def on_paid_type(*_):
            self._user_edited_paid = True

        self.var_disc.trace_add("write", on_disc_or_total_change)
        ent_paid.bind("<KeyRelease>", on_paid_type)
        self._recalc_billing = on_disc_or_total_change

        ttk.Button(bill, text="Save & Enter Results ->", command=lambda: self.save_order(open_results=True)).grid(row=1, column=0, columnspan=3, pady=10, sticky="ew", padx=5)
        ttk.Button(bill, text="Save & Print Receipt", command=lambda: self.save_order(print_slip=True)).grid(row=1, column=3, columnspan=3, pady=10, sticky="ew", padx=5)

        self.filter_booking_tests()

    def reload_doctors(self):
        conn = get_conn()
        docs = [r["name"] for r in conn.execute("SELECT name FROM doctors ORDER BY name").fetchall()]
        conn.close()
        self.cmb_doctors["values"] = docs

    def filter_booking_tests(self):
        q = self.var_test_search.get().strip().lower()
        for item in self.tree_avail_tests.get_children():
            self.tree_avail_tests.delete(item)
        conn = get_conn()
        rows = conn.execute("SELECT id, test_code, test_name, category, fee FROM test_catalog ORDER BY test_name").fetchall()
        conn.close()
        for r in rows:
            if q in r["test_name"].lower() or q in (r["test_code"] or "").lower():
                self.tree_avail_tests.insert("", "end", values=(r["id"], r["test_code"], r["test_name"], r["category"], r["fee"]))

    def add_test_to_order(self):
        sel = self.tree_avail_tests.selection()
        if not sel:
            return
        vals = self.tree_avail_tests.item(sel[0], "values")
        tid, name, fee = int(vals[0]), vals[2], float(vals[4])
        if any(t["id"] == tid for t in self.selected_tests):
            return
        self.selected_tests.append({"id": tid, "name": name, "fee": fee})
        self.refresh_chosen_tests()

    def remove_chosen_test(self):
        sel = self.tree_chosen.selection()
        if not sel:
            return
        tid = int(self.tree_chosen.item(sel[0], "values")[0])
        self.selected_tests = [t for t in self.selected_tests if t["id"] != tid]
        self.refresh_chosen_tests()

    def on_select_chosen_test(self):
        sel = self.tree_chosen.selection()
        if not sel:
            return
        vals = self.tree_chosen.item(sel[0], "values")
        self.lbl_edit_test_name.config(text=str(vals[1]))
        self.var_item_fee.set(f"{float(vals[2]):.0f}")

    def update_chosen_test_fee(self):
        sel = self.tree_chosen.selection()
        if not sel:
            messagebox.showwarning("Select Test", "Pehle neeche selected tests list mein se koi test select karein.")
            return
        tid = int(self.tree_chosen.item(sel[0], "values")[0])
        try:
            new_fee = max(0.0, float(self.var_item_fee.get().strip()))
        except ValueError:
            messagebox.showwarning("Invalid Rate", "Charges mein durust number likhein.")
            return
        for t in self.selected_tests:
            if t["id"] == tid:
                t["fee"] = new_fee
                break
        self.refresh_chosen_tests()

    def refresh_chosen_tests(self):
        for i in self.tree_chosen.get_children():
            self.tree_chosen.delete(i)
        total = 0.0
        for t in self.selected_tests:
            self.tree_chosen.insert("", "end", values=(t["id"], t["name"], f"{float(t['fee']):.0f}"))
            total += float(t["fee"])
        self.var_total.set(f"{total:.0f}")
        self._user_edited_paid = False
        self._recalc_billing()

    def save_order(self, open_results=False, print_slip=False):
        pname = self.var_pname.get().strip()
        if not pname or not self.selected_tests:
            messagebox.showwarning("Missing Info", "Patient ka naam aur kam az kam 1 test select karein.")
            return

        conn = get_conn()
        cur = conn.cursor()
        ref = self.var_ref.get().strip() or "Self"
        cur.execute("INSERT OR IGNORE INTO doctors (name) VALUES (?)", (ref,))

        cur.execute("""
            INSERT INTO lab_orders (lab_no, patient_name, age_text, gender, phone, ref_by, specimen,
                collection_date, reporting_date, total_fee, discount, paid_amount, status, created_by, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending', ?, ?)
        """, (
            self.var_lab_no.get().strip(),
            pname,
            self.var_age.get().strip(),
            self.var_gender.get().strip(),
            self.var_phone.get().strip(),
            ref,
            self.var_spec.get().strip(),
            self.var_col_date.get().strip(),
            self.var_rep_date.get().strip(),
            float(self.var_total.get() or 0),
            float(self.var_disc.get() or 0),
            float(self.var_paid.get() or 0),
            self.current_user["username"],
            datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        ))
        order_id = cur.lastrowid

        for t in self.selected_tests:
            tinfo = cur.execute("SELECT * FROM test_catalog WHERE id = ?", (t["id"],)).fetchone()
            params = cur.execute("SELECT * FROM test_parameters WHERE test_id = ? ORDER BY sort_order", (t["id"],)).fetchall()
            for p in params:
                cur.execute("""
                    INSERT INTO order_results (order_id, test_id, test_name, layout_type, test_note,
                        param_name, result_value, unit, normal_range, sort_order)
                    VALUES (?, ?, ?, ?, ?, ?, '', ?, ?, ?)
                """, (
                    order_id, t["id"], tinfo["test_name"], tinfo["layout_type"], tinfo["default_note"],
                    p["param_name"], p["unit"], p["normal_range"], p["sort_order"]
                ))

        conn.commit()
        conn.close()

        saved_items = list(self.selected_tests)
        self.selected_tests = []
        self.var_disc.set("0")
        self.lbl_edit_test_name.config(text="None")
        self.var_item_fee.set("0")
        self.refresh_chosen_tests()
        self.var_pname.set("")
        self.var_lab_no.set(next_lab_no())
        self.reload_doctors()
        self.refresh_history()

        if print_slip:
            slip_path = os.path.join(REPORTS_DIR, f"Receipt_{order_id}.pdf")
            generate_receipt_pdf(order_id, slip_path, test_items=saved_items)
            open_file(slip_path)

        if open_results:
            self.load_order_for_results(order_id)
            self.notebook.select(self.tab_results)

    # ---------------- TAB 2: RESULT ENTRY & PDF ----------------
    def build_results_tab(self):
        top = ttk.Frame(self.tab_results, padding=8)
        top.pack(fill="x")
        self.lbl_res_header = ttk.Label(top, text="Select a patient from 'Reports History' or book a new patient.", font=("Segoe UI", 11, "bold"))
        self.lbl_res_header.pack(side="left")

        ttk.Button(top, text="Save & Generate PDF Report", command=self.save_and_print_report).pack(side="right", padx=5)
        ttk.Button(top, text="Save Results Only", command=self.save_results_only).pack(side="right", padx=5)

        canvas = tk.Canvas(self.tab_results, bg="white")
        scrollbar = ttk.Scrollbar(self.tab_results, orient="vertical", command=canvas.yview)
        self.res_form_frame = ttk.Frame(canvas, padding=12)

        self.res_form_frame.bind("<Configure>", lambda e: canvas.configure(scrollregion=canvas.bbox("all")))
        canvas.create_window((0, 0), window=self.res_form_frame, anchor="nw")
        canvas.configure(yscrollcommand=scrollbar.set)

        canvas.pack(side="left", fill="both", expand=True, padx=8, pady=8)
        scrollbar.pack(side="right", fill="y")

    def load_order_for_results(self, order_id):
        self.current_result_order_id = order_id
        self.result_entries.clear()
        for w in self.res_form_frame.winfo_children():
            w.destroy()

        conn = get_conn()
        order = conn.execute("SELECT * FROM lab_orders WHERE id = ?", (order_id,)).fetchone()
        rows = conn.execute("""
            SELECT r.*, p.min_val, p.max_val
            FROM order_results r
            LEFT JOIN test_parameters p ON p.test_id = r.test_id AND p.param_name = r.param_name
            WHERE r.order_id = ?
            ORDER BY r.test_id, r.sort_order
        """, (order_id,)).fetchall()
        conn.close()

        self.lbl_res_header.config(text=f"Lab ID: {order['lab_no']}  |  Patient: {order['patient_name']} ({order['age_text']} / {order['gender']})  |  Ref: {order['ref_by']}")

        headers = ["Parameter", "Result Value", "Unit", "Normal Range", "Flag"]
        for c, h in enumerate(headers):
            ttk.Label(self.res_form_frame, text=h, font=("Segoe UI", 9, "bold")).grid(row=0, column=c, padx=8, pady=5, sticky="w")

        grid_row = 1
        last_test_id = None
        entry_widgets = []

        for r in rows:
            if r["test_id"] != last_test_id:
                last_test_id = r["test_id"]
                ttk.Label(
                    self.res_form_frame,
                    text=f"--- {r['test_name']} ---",
                    font=("Segoe UI", 9, "bold"),
                    foreground="#0F2942"
                ).grid(row=grid_row, column=0, columnspan=5, padx=8, pady=(8, 3), sticky="w")
                grid_row += 1

            ttk.Label(self.res_form_frame, text=r["param_name"], font=("Segoe UI", 9, "bold")).grid(row=grid_row, column=0, padx=14, pady=2, sticky="w")

            var_val = tk.StringVar(value=r["result_value"] or "")
            var_flag = tk.StringVar(value=r["flag"] or "")

            ent = ttk.Entry(self.res_form_frame, textvariable=var_val, width=22, font=("Segoe UI", 9, "bold"))
            ent.grid(row=grid_row, column=1, padx=8, pady=2)
            entry_widgets.append(ent)

            ttk.Label(self.res_form_frame, text=r["unit"] or "").grid(row=grid_row, column=2, padx=8, pady=2)
            ttk.Label(self.res_form_frame, text=r["normal_range"] or "").grid(row=grid_row, column=3, padx=8, pady=2, sticky="w")
            cmb_flag = ttk.Combobox(self.res_form_frame, textvariable=var_flag, values=["", "HIGH", "LOW", "ABNORMAL"], width=10)
            cmb_flag.grid(row=grid_row, column=4, padx=8, pady=2)
            grid_row += 1

        for i, w_ent in enumerate(entry_widgets):
            if i + 1 < len(entry_widgets):
                nxt = entry_widgets[i + 1]
                w_ent.bind("<Return>", lambda e, target=nxt: (target.focus_set(), "break"))

            def auto_flag(*_, v=var_val, f=var_flag, mn=r["min_val"], mx=r["max_val"]):
                try:
                    num = float(v.get().strip())
                    if mn is not None and num < float(mn):
                        f.set("LOW")
                    elif mx is not None and num > float(mx):
                        f.set("HIGH")
                    else:
                        f.set("")
                except ValueError:
                    pass

            var_val.trace_add("write", auto_flag)
            self.result_entries[r["id"]] = (var_val, var_flag)

    def save_results_only(self):
        if not self.current_result_order_id:
            return
        conn = get_conn()
        cur = conn.cursor()
        for res_id, (v_val, v_flag) in self.result_entries.items():
            cur.execute("UPDATE order_results SET result_value = ?, flag = ? WHERE id = ?", (v_val.get().strip(), v_flag.get().strip(), res_id))
        cur.execute("UPDATE lab_orders SET status = 'Completed' WHERE id = ?", (self.current_result_order_id,))
        conn.commit()
        conn.close()
        self.refresh_history()
        messagebox.showinfo("Saved", "Results save ho gaye hain!")

    def save_and_print_report(self):
        if not self.current_result_order_id:
            return
        self.save_results_only()
        pdf_path = os.path.join(REPORTS_DIR, f"Lab_Report_{self.current_result_order_id}.pdf")
        generate_lab_report_pdf(self.current_result_order_id, pdf_path)
        open_file(pdf_path)

    # ---------------- TAB 3: HISTORY & CASH ----------------
    def build_history_tab(self):
        top = ttk.Frame(self.tab_history, padding=8)
        top.pack(fill="x")

        self.var_hist_search = tk.StringVar()
        self.var_hist_search.trace_add("write", lambda *a: self.refresh_history())
        ttk.Label(top, text="Search (Name / Lab ID / Doctor):").pack(side="left")
        ttk.Entry(top, textvariable=self.var_hist_search, width=30).pack(side="left", padx=6)

        ttk.Button(top, text="Open / Edit Results", command=self.open_selected_history).pack(side="left", padx=5)
        ttk.Button(top, text="Print PDF Report", command=self.print_selected_history).pack(side="left", padx=5)
        ttk.Button(top, text="Backup Database", command=self.do_backup).pack(side="right", padx=5)

        self.lbl_cash_summary = ttk.Label(self.tab_history, text="", font=("Segoe UI", 10, "bold"), foreground="#0F2942")
        self.lbl_cash_summary.pack(anchor="w", padx=12, pady=4)

        cols = ("id", "lab_no", "date", "patient", "ref", "total", "paid", "status", "user")
        self.tree_hist = ttk.Treeview(self.tab_history, columns=cols, show="headings")
        for c, w in [("id", 45), ("lab_no", 80), ("date", 105), ("patient", 210), ("ref", 180), ("total", 75), ("paid", 75), ("status", 90), ("user", 80)]:
            self.tree_hist.heading(c, text=c.upper())
            self.tree_hist.column(c, width=w)
        self.tree_hist.pack(fill="both", expand=True, padx=10, pady=8)
        self.tree_hist.bind("<Double-1>", lambda e: self.open_selected_history())
        self.refresh_history()

    def refresh_history(self):
        q = self.var_hist_search.get().strip().lower()
        for i in self.tree_hist.get_children():
            self.tree_hist.delete(i)
        conn = get_conn()
        rows = conn.execute("SELECT * FROM lab_orders ORDER BY id DESC").fetchall()
        conn.close()

        tot_sale, tot_paid = 0.0, 0.0
        for r in rows:
            tot_sale += float(r["total_fee"] or 0) - float(r["discount"] or 0)
            tot_paid += float(r["paid_amount"] or 0)
            if q in r["patient_name"].lower() or q in r["lab_no"].lower() or q in (r["ref_by"] or "").lower():
                self.tree_hist.insert("", "end", values=(
                    r["id"], r["lab_no"], r["reporting_date"], r["patient_name"], r["ref_by"],
                    r["total_fee"], r["paid_amount"], r["status"], r["created_by"] or ""
                ))
        self.lbl_cash_summary.config(text=f"Total Net Billing: Rs. {tot_sale:,.0f}   |   Total Received: Rs. {tot_paid:,.0f}   |   Pending Due: Rs. {(tot_sale - tot_paid):,.0f}")

    def open_selected_history(self):
        sel = self.tree_hist.selection()
        if not sel:
            return
        oid = int(self.tree_hist.item(sel[0], "values")[0])
        self.load_order_for_results(oid)
        self.notebook.select(self.tab_results)

    def print_selected_history(self):
        sel = self.tree_hist.selection()
        if not sel:
            return
        oid = int(self.tree_hist.item(sel[0], "values")[0])
        pdf_path = os.path.join(REPORTS_DIR, f"Lab_Report_{oid}.pdf")
        generate_lab_report_pdf(oid, pdf_path)
        open_file(pdf_path)

    def do_backup(self):
        dest = backup_database()
        messagebox.showinfo("Backup Done", f"Database safely backed up to:\n{dest}")

    # ---------------- TAB 4: ADD / EDIT TESTS & RANGES ----------------
    def build_tests_tab(self):
        left = ttk.LabelFrame(self.tab_tests, text="All Lab Tests (Click to Edit)", padding=8)
        left.pack(side="left", fill="y", padx=8, pady=8)

        self.tree_all_tests = ttk.Treeview(left, columns=("id", "code", "name", "fee"), show="headings", height=20)
        for c, w in [("id", 40), ("code", 90), ("name", 210), ("fee", 65)]:
            self.tree_all_tests.heading(c, text=c.upper())
            self.tree_all_tests.column(c, width=w)
        self.tree_all_tests.pack(fill="y", expand=True)
        self.tree_all_tests.bind("<<TreeviewSelect>>", lambda e: self.load_test_editor())
        if self.is_admin:
            ttk.Button(left, text="+ Create New Test", command=self.clear_test_editor).pack(fill="x", pady=5)

        right = ttk.LabelFrame(self.tab_tests, text="Test & Parameters Builder", padding=12)
        right.pack(side="right", fill="both", expand=True, padx=8, pady=8)

        self.edit_test_id = None
        self.var_tcode = tk.StringVar()
        self.var_tname = tk.StringVar()
        self.var_tcat = tk.StringVar(value="Biochemistry")
        self.var_tfee = tk.StringVar(value="500")
        self.var_tnote = tk.StringVar()

        form = ttk.Frame(right)
        form.pack(fill="x")
        for idx, (l, v) in enumerate([
            ("Test Code (Unique):", self.var_tcode),
            ("Report Heading / Test Name:", self.var_tname),
            ("Category:", self.var_tcat),
            ("Test Fee (Rs.):", self.var_tfee),
            ("Bottom Test Note:", self.var_tnote),
        ]):
            ttk.Label(form, text=l).grid(row=idx, column=0, sticky="w", pady=3)
            ttk.Entry(form, textvariable=v, width=45).grid(row=idx, column=1, pady=3, padx=6)

        ttk.Label(right, text="Test Parameters (Parameter | Unit | Normal Range | Min | Max):", font=("Segoe UI", 9, "bold")).pack(anchor="w", pady=(10, 4))

        self.tree_params = ttk.Treeview(right, columns=("param", "unit", "range", "min", "max"), show="headings", height=9)
        for c, w in [("param", 180), ("unit", 80), ("range", 240), ("min", 60), ("max", 60)]:
            self.tree_params.heading(c, text=c.upper())
            self.tree_params.column(c, width=w)
        self.tree_params.pack(fill="x")

        if self.is_admin:
            p_add = ttk.Frame(right)
            p_add.pack(fill="x", pady=6)
            self.vp_name = tk.StringVar()
            self.vp_unit = tk.StringVar()
            self.vp_range = tk.StringVar()
            self.vp_min = tk.StringVar()
            self.vp_max = tk.StringVar()

            for lbl, var, w in [("Param:", self.vp_name, 18), ("Unit:", self.vp_unit, 8), ("Normal Range:", self.vp_range, 24), ("Min:", self.vp_min, 6), ("Max:", self.vp_max, 6)]:
                ttk.Label(p_add, text=lbl).pack(side="left", padx=2)
                ttk.Entry(p_add, textvariable=var, width=w).pack(side="left", padx=2)

            ttk.Button(p_add, text="+ Add Row", command=self.add_param_row).pack(side="left", padx=4)
            ttk.Button(p_add, text="- Del Row", command=self.del_param_row).pack(side="left", padx=2)
            ttk.Button(right, text="SAVE TEST TO DATABASE", command=self.save_test_definition).pack(anchor="e", pady=10)
        else:
            ttk.Label(right, text="Note: Sirf Admin naye tests ya rates edit kar sakta hai.", foreground="#DC2626").pack(anchor="w", pady=10)

        self.reload_test_catalog_tree()

    def reload_test_catalog_tree(self):
        for i in self.tree_all_tests.get_children():
            self.tree_all_tests.delete(i)
        conn = get_conn()
        rows = conn.execute("SELECT id, test_code, test_name, fee FROM test_catalog ORDER BY test_name").fetchall()
        conn.close()
        for r in rows:
            self.tree_all_tests.insert("", "end", values=(r["id"], r["test_code"], r["test_name"], r["fee"]))

    def clear_test_editor(self):
        self.edit_test_id = None
        self.var_tcode.set("")
        self.var_tname.set("")
        self.var_tfee.set("500")
        self.var_tnote.set("")
        for i in self.tree_params.get_children():
            self.tree_params.delete(i)

    def load_test_editor(self):
        sel = self.tree_all_tests.selection()
        if not sel:
            return
        tid = int(self.tree_all_tests.item(sel[0], "values")[0])
        self.edit_test_id = tid
        conn = get_conn()
        t = conn.execute("SELECT * FROM test_catalog WHERE id = ?", (tid,)).fetchone()
        params = conn.execute("SELECT * FROM test_parameters WHERE test_id = ? ORDER BY sort_order", (tid,)).fetchall()
        conn.close()

        self.var_tcode.set(t["test_code"] or "")
        self.var_tname.set(t["test_name"] or "")
        self.var_tcat.set(t["category"] or "")
        self.var_tfee.set(str(t["fee"] or 0))
        self.var_tnote.set(t["default_note"] or "")

        for i in self.tree_params.get_children():
            self.tree_params.delete(i)
        for p in params:
            self.tree_params.insert("", "end", values=(p["param_name"], p["unit"] or "", p["normal_range"] or "", p["min_val"] or "", p["max_val"] or ""))

    def add_param_row(self):
        if not self.vp_name.get().strip():
            return
        self.tree_params.insert("", "end", values=(
            self.vp_name.get().strip(),
            self.vp_unit.get().strip(),
            self.vp_range.get().strip(),
            self.vp_min.get().strip(),
            self.vp_max.get().strip(),
        ))
        self.vp_name.set("")
        self.vp_unit.set("")
        self.vp_range.set("")
        self.vp_min.set("")
        self.vp_max.set("")

    def del_param_row(self):
        for s in self.tree_params.selection():
            self.tree_params.delete(s)

    def save_test_definition(self):
        code = self.var_tcode.get().strip().upper()
        name = self.var_tname.get().strip()
        if not code or not name:
            messagebox.showwarning("Required", "Test Code aur Test Name zaroori hain.")
            return

        conn = get_conn()
        cur = conn.cursor()
        if self.edit_test_id:
            cur.execute("""
                UPDATE test_catalog SET test_code=?, test_name=?, category=?, fee=?, default_note=? WHERE id=?
            """, (code, name, self.var_tcat.get().strip(), float(self.var_tfee.get() or 0), self.var_tnote.get().strip(), self.edit_test_id))
            tid = self.edit_test_id
            cur.execute("DELETE FROM test_parameters WHERE test_id = ?", (tid,))
        else:
            cur.execute("""
                INSERT INTO test_catalog (test_code, test_name, category, fee, default_note)
                VALUES (?, ?, ?, ?, ?)
            """, (code, name, self.var_tcat.get().strip(), float(self.var_tfee.get() or 0), self.var_tnote.get().strip()))
            tid = cur.lastrowid

        for idx, item in enumerate(self.tree_params.get_children(), start=1):
            pname, unit, rng, mn, mx = self.tree_params.item(item, "values")
            mn_val = float(mn) if str(mn).strip() != "" else None
            mx_val = float(mx) if str(mx).strip() != "" else None
            cur.execute("""
                INSERT INTO test_parameters (test_id, param_name, unit, normal_range, min_val, max_val, sort_order)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            """, (tid, pname, unit, rng, mn_val, mx_val, idx))

        conn.commit()
        conn.close()
        self.reload_test_catalog_tree()
        self.filter_booking_tests()
        messagebox.showinfo("Saved", f"Test '{name}' save ho gaya!")

    # ---------------- TAB 5: EDITABLE LAB BRANDING ----------------
    def build_settings_tab(self):
        frm = ttk.LabelFrame(self.tab_settings, text="Edit Lab Name, Logo, Address, Letterhead & Signers", padding=15)
        frm.pack(fill="both", expand=True, padx=12, pady=12)

        conn = get_conn()
        s = dict(conn.execute("SELECT * FROM lab_settings WHERE id = 1").fetchone())
        conn.close()

        self.vs_name = tk.StringVar(value=s["lab_name"])
        self.vs_tag = tk.StringVar(value=s["tagline"] or "")
        self.vs_addr = tk.StringVar(value=s["address"] or "")
        self.vs_phone = tk.StringVar(value=s["phone"] or "")
        self.vs_logo = tk.StringVar(value=s["logo_path"] or "")
        self.vs_note = tk.StringVar(value=s["footer_note"] or "")
        self.vs_show_hdr = tk.IntVar(value=s["show_header"])
        self.vs_top_margin = tk.StringVar(value=str(s["top_margin_mm"] or 12))

        rows = [
            ("Lab Name:", self.vs_name),
            ("Tagline:", self.vs_tag),
            ("Address:", self.vs_addr),
            ("Phone / WhatsApp:", self.vs_phone),
            ("Logo Image Path:", self.vs_logo),
            ("Report Footer / Promo Note:", self.vs_note),
            ("Top Margin (mm) for Pre-printed Pad:", self.vs_top_margin),
        ]
        for idx, (lbl, var) in enumerate(rows):
            ttk.Label(frm, text=lbl).grid(row=idx, column=0, sticky="w", pady=4)
            ttk.Entry(frm, textvariable=var, width=60).grid(row=idx, column=1, pady=4, padx=6)

        ttk.Button(frm, text="Browse Logo...", command=self.browse_logo).grid(row=4, column=2, padx=4)
        ttk.Checkbutton(frm, text="Print Digital Letterhead Header (Uncheck if printing on pre-printed lab pad)", variable=self.vs_show_hdr).grid(row=7, column=1, sticky="w", pady=6)

        signers = json.loads(s.get("signers_json") or "[]")
        while len(signers) < 3:
            signers.append({"name": "", "title": ""})

        self.signer_vars = []
        for i in range(3):
            ttk.Label(frm, text=f"Signer {i+1} Name & Degree:").grid(row=8 + i, column=0, sticky="w", pady=4)
            sub = ttk.Frame(frm)
            sub.grid(row=8 + i, column=1, sticky="w", pady=4, padx=6)
            vn = tk.StringVar(value=signers[i].get("name", ""))
            vt = tk.StringVar(value=signers[i].get("title", "").replace("\n", " | "))
            ttk.Entry(sub, textvariable=vn, width=25).pack(side="left", padx=(0, 6))
            ttk.Entry(sub, textvariable=vt, width=32).pack(side="left")
            self.signer_vars.append((vn, vt))

        if self.is_admin:
            ttk.Button(frm, text="SAVE LAB SETTINGS", command=self.save_lab_settings).grid(row=12, column=1, sticky="e", pady=14)
        else:
            ttk.Label(frm, text="Note: Sirf Admin lab settings change kar sakta hai.", foreground="#DC2626").grid(row=12, column=1, sticky="w", pady=14)

    def browse_logo(self):
        p = filedialog.askopenfilename(filetypes=[("Image Files", "*.png *.jpg *.jpeg")])
        if p:
            self.vs_logo.set(p)

    def save_lab_settings(self):
        signers = []
        for vn, vt in self.signer_vars:
            if vn.get().strip():
                signers.append({"name": vn.get().strip(), "title": vt.get().strip().replace(" | ", "\n")})

        conn = get_conn()
        conn.execute("""
            UPDATE lab_settings
            SET lab_name=?, tagline=?, address=?, phone=?, logo_path=?, footer_note=?, show_header=?, top_margin_mm=?, signers_json=?
            WHERE id=1
        """, (
            self.vs_name.get().strip(),
            self.vs_tag.get().strip(),
            self.vs_addr.get().strip(),
            self.vs_phone.get().strip(),
            self.vs_logo.get().strip(),
            self.vs_note.get().strip(),
            self.vs_show_hdr.get(),
            int(self.vs_top_margin.get() or 12),
            json.dumps(signers)
        ))
        conn.commit()
        conn.close()
        messagebox.showinfo("Updated", "Lab ka naam, logo, address aur signers update ho gaye hain!")


    # ---------------- TAB 6: DOCTORS DIRECTORY & EDIT ----------------
    def build_doctors_tab(self):
        frm = ttk.LabelFrame(self.tab_doctors, text="Add / Edit Referring Doctors (Including Self)", padding=12)
        frm.pack(fill="both", expand=True, padx=12, pady=12)

        self.edit_doc_id = None
        self.vd_name = tk.StringVar()
        self.vd_spec = tk.StringVar()
        self.vd_phone = tk.StringVar()

        edit_box = ttk.Frame(frm)
        edit_box.pack(fill="x", pady=(0, 10))

        ttk.Label(edit_box, text="Doctor / Ref Name:").pack(side="left", padx=4)
        ttk.Entry(edit_box, textvariable=self.vd_name, width=26).pack(side="left", padx=4)

        ttk.Label(edit_box, text="Specialty / Clinic:").pack(side="left", padx=4)
        ttk.Entry(edit_box, textvariable=self.vd_spec, width=24).pack(side="left", padx=4)

        ttk.Label(edit_box, text="Phone:").pack(side="left", padx=4)
        ttk.Entry(edit_box, textvariable=self.vd_phone, width=18).pack(side="left", padx=4)

        ttk.Button(edit_box, text="Save Doctor", command=self.save_doctor_item).pack(side="left", padx=6)
        ttk.Button(edit_box, text="Clear / New", command=self.clear_doctor_form).pack(side="left", padx=3)

        self.tree_doctors = ttk.Treeview(frm, columns=("id", "name", "specialty", "phone"), show="headings", height=14)
        for c, w, lbl in [("id", 50, "ID"), ("name", 260, "DOCTOR / REFERRED BY"), ("specialty", 240, "SPECIALTY"), ("phone", 160, "PHONE")]:
            self.tree_doctors.heading(c, text=lbl)
            self.tree_doctors.column(c, width=w)
        self.tree_doctors.pack(fill="both", expand=True)
        self.tree_doctors.bind("<<TreeviewSelect>>", lambda e: self.select_doctor_row())

        bottom_bar = ttk.Frame(frm)
        bottom_bar.pack(fill="x", pady=8)
        ttk.Label(bottom_bar, text="Tip: Kisi doctor par click karke upar name/specialty/phone edit karein aur 'Save Doctor' dabayein.").pack(side="left")
        ttk.Button(bottom_bar, text="Delete Selected Doctor", command=self.delete_doctor_item).pack(side="right")

        self.refresh_doctors_table()

    def refresh_doctors_table(self):
        for i in self.tree_doctors.get_children():
            self.tree_doctors.delete(i)
        for d in get_all_doctors():
            self.tree_doctors.insert("", "end", values=(d["id"], d["name"], d["specialty"], d["phone"]))
        self.reload_doctors()

    def clear_doctor_form(self):
        self.edit_doc_id = None
        self.vd_name.set("")
        self.vd_spec.set("")
        self.vd_phone.set("")

    def select_doctor_row(self):
        sel = self.tree_doctors.selection()
        if not sel:
            return
        vals = self.tree_doctors.item(sel[0], "values")
        self.edit_doc_id = int(vals[0])
        self.vd_name.set(vals[1])
        self.vd_spec.set(vals[2])
        self.vd_phone.set(vals[3])

    def save_doctor_item(self):
        try:
            save_doctor_record(self.edit_doc_id, self.vd_name.get(), self.vd_spec.get(), self.vd_phone.get())
            self.clear_doctor_form()
            self.refresh_doctors_table()
            messagebox.showinfo("Saved", "Doctor ki detail save/update ho gayi hai!")
        except Exception as ex:
            messagebox.showerror("Error", str(ex))

    def delete_doctor_item(self):
        sel = self.tree_doctors.selection()
        if not sel:
            return
        did = int(self.tree_doctors.item(sel[0], "values")[0])
        try:
            delete_doctor_record(did)
            self.clear_doctor_form()
            self.refresh_doctors_table()
        except Exception as ex:
            messagebox.showwarning("Notice", str(ex))


    # ---------------- TAB 6: USERS & LOGIN IDs (ADMIN ONLY) ----------------
    def build_users_tab(self):
        frm = ttk.LabelFrame(self.tab_users, text="Create / Manage Login IDs & Staff Users", padding=12)
        frm.pack(fill="both", expand=True, padx=12, pady=12)

        add_box = ttk.Frame(frm)
        add_box.pack(fill="x", pady=(0, 10))

        self.vu_uname = tk.StringVar()
        self.vu_fname = tk.StringVar()
        self.vu_pass = tk.StringVar()
        self.vu_role = tk.StringVar(value="Operator")

        ttk.Label(add_box, text="Login ID:").pack(side="left", padx=4)
        ttk.Entry(add_box, textvariable=self.vu_uname, width=16).pack(side="left", padx=4)
        ttk.Label(add_box, text="Full Name:").pack(side="left", padx=4)
        ttk.Entry(add_box, textvariable=self.vu_fname, width=22).pack(side="left", padx=4)
        ttk.Label(add_box, text="Password:").pack(side="left", padx=4)
        ttk.Entry(add_box, textvariable=self.vu_pass, width=16).pack(side="left", padx=4)
        ttk.Label(add_box, text="Role:").pack(side="left", padx=4)
        ttk.Combobox(add_box, textvariable=self.vu_role, values=["Admin", "Operator"], width=12, state="readonly").pack(side="left", padx=4)
        ttk.Button(add_box, text="+ Add / Reset User", command=self.save_new_user).pack(side="left", padx=8)

        self.tree_users = ttk.Treeview(frm, columns=("id", "username", "full_name", "role", "status"), show="headings", height=12)
        for c, w in [("id", 50), ("username", 140), ("full_name", 240), ("role", 110), ("status", 100)]:
            self.tree_users.heading(c, text=c.upper())
            self.tree_users.column(c, width=w)
        self.tree_users.pack(fill="both", expand=True)

        ttk.Button(frm, text="Delete Selected User", command=self.delete_selected_user).pack(anchor="e", pady=8)
        self.refresh_users_tree()

    def refresh_users_tree(self):
        for i in self.tree_users.get_children():
            self.tree_users.delete(i)
        conn = get_conn()
        rows = conn.execute("SELECT id, username, full_name, role, is_active FROM users ORDER BY id").fetchall()
        conn.close()
        for r in rows:
            self.tree_users.insert("", "end", values=(r["id"], r["username"], r["full_name"], r["role"], "Active" if r["is_active"] else "Disabled"))

    def save_new_user(self):
        u = self.vu_uname.get().strip()
        fn = self.vu_fname.get().strip()
        pw = self.vu_pass.get().strip()
        rl = self.vu_role.get().strip()
        if not u or not fn or not pw:
            messagebox.showwarning("Required", "Login ID, Full Name aur Password lazmi hain.")
            return
        conn = get_conn()
        conn.execute("""
            INSERT INTO users (username, full_name, password_hash, role, is_active)
            VALUES (?, ?, ?, ?, 1)
            ON CONFLICT(username) DO UPDATE SET full_name=excluded.full_name, password_hash=excluded.password_hash, role=excluded.role
        """, (u, fn, hash_pw(pw), rl))
        conn.commit()
        conn.close()
        self.vu_uname.set("")
        self.vu_fname.set("")
        self.vu_pass.set("")
        self.refresh_users_tree()
        messagebox.showinfo("Saved", f"User '{u}' save/update ho gaya!")

    def delete_selected_user(self):
        sel = self.tree_users.selection()
        if not sel:
            return
        uid, uname = self.tree_users.item(sel[0], "values")[0], self.tree_users.item(sel[0], "values")[1]
        if uname == "admin":
            messagebox.showwarning("Protected", "Main 'admin' account delete nahi ho sakta.")
            return
        conn = get_conn()
        conn.execute("DELETE FROM users WHERE id = ?", (uid,))
        conn.commit()
        conn.close()
        self.refresh_users_tree()


if __name__ == "__main__":
    LoginWindow().mainloop()
