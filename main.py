import os
import json
import subprocess
import sys
from datetime import datetime
import tkinter as tk
from tkinter import ttk, messagebox, filedialog

from database import (
    APP_DIR,
    init_db,
    init_license_keys,
    get_conn,
    next_lab_no,
    backup_database,
    verify_user,
    hash_pw,
    get_all_doctors,
    save_doctor_record,
    delete_doctor_record,
    generate_time_key,
    list_license_keys,
    set_license_key_active,
    validate_license_key,
    get_dashboard_metrics,
)
from report_pdf import generate_lab_report_pdf, generate_receipt_pdf
from ui_effects import (
    COLORS,
    SoundEngine,
    SplashScreen,
    HoverButton,
    GlassCard,
    AnimatedTextLabel,
    configure_modern_ttk_style,
    load_icon,
    draw_target_gauge,
    draw_revenue_chart,
    draw_category_bars,
)

REPORTS_DIR = os.path.join(APP_DIR, "generated_reports")
os.makedirs(REPORTS_DIR, exist_ok=True)


def open_file(path):
    if sys.platform.startswith("win"):
        os.startfile(path)
    elif sys.platform == "darwin":
        subprocess.call(["open", path])
    else:
        subprocess.call(["xdg-open", path])


class LoginWindow(tk.Tk):
    def __init__(self, sound=None):
        super().__init__()
        init_db()
        init_license_keys()
        self.sound = sound or SoundEngine()
        self._icons = {}

        self.title("Pathology Lab Pro - Sign In")
        w, h = 700, 400
        sw = self.winfo_screenwidth()
        sh = self.winfo_screenheight()
        self.geometry(f"{w}x{h}+{max(0, (sw - w) // 2)}+{max(0, (sh - h) // 2)}")
        self.resizable(False, False)
        self.configure(bg=COLORS["navy_deep"])
        configure_modern_ttk_style(self)

        try:
            self.attributes("-alpha", 0.0)
            self._fade_in(0.0)
        except Exception:
            pass

        shell = tk.Frame(self, bg="#FFFFFF", highlightbackground=COLORS["cyan"], highlightthickness=1)
        shell.place(relx=0.5, rely=0.5, anchor="center", width=650, height=352)

        # Left Brand Panel
        left = tk.Frame(shell, bg=COLORS["navy"], width=265, padx=24, pady=24)
        left.pack(side="left", fill="y")
        left.pack_propagate(False)

        emblem = load_icon("lab_emblem.png", self._icons)
        if emblem:
            tk.Label(left, image=emblem, bg=COLORS["navy"]).pack(anchor="w", pady=(4, 12))

        tk.Label(
            left,
            text="PATHOLOGY LAB PRO",
            font=("Segoe UI", 14, "bold"),
            bg=COLORS["navy"],
            fg="#FFFFFF",
        ).pack(anchor="w")
        tk.Label(
            left,
            text="Clinical Diagnostic & Reporting Suite",
            font=("Segoe UI", 9),
            bg=COLORS["navy"],
            fg="#67E8F9",
        ).pack(anchor="w", pady=(2, 16))
        tk.Label(
            left,
            text="Manage patient bookings, automated parameter flags, A4 reports, thermal receipts, and billing analytics.",
            font=("Segoe UI", 9),
            bg=COLORS["navy"],
            fg="#CBD5E1",
            wraplength=215,
            justify="left",
        ).pack(anchor="w")
        tk.Label(
            left,
            text="Default: admin / 1234  or  staff / 1234",
            font=("Segoe UI", 8),
            bg=COLORS["navy"],
            fg="#94A3B8",
        ).pack(side="bottom", anchor="w")

        # Right Sign-in Form
        right = tk.Frame(shell, bg="#FFFFFF", padx=32, pady=28)
        right.pack(side="right", fill="both", expand=True)

        tk.Label(right, text="Sign in to Workspace", font=("Segoe UI", 16, "bold"), bg="#FFFFFF", fg=COLORS["navy"]).pack(anchor="w")
        tk.Label(right, text="Enter your User ID and password to continue.", font=("Segoe UI", 9), bg="#FFFFFF", fg=COLORS["text_soft"]).pack(anchor="w", pady=(2, 18))

        tk.Label(right, text="User ID (Username)", font=("Segoe UI", 9, "bold"), bg="#FFFFFF", fg=COLORS["text_dark"]).pack(anchor="w")
        self.var_user = tk.StringVar(value="admin")
        ttk.Entry(right, textvariable=self.var_user, font=("Segoe UI", 10)).pack(fill="x", pady=(4, 12))

        tk.Label(right, text="Password", font=("Segoe UI", 9, "bold"), bg="#FFFFFF", fg=COLORS["text_dark"]).pack(anchor="w")
        self.var_pass = tk.StringVar(value="1234")
        ent_p = ttk.Entry(right, textvariable=self.var_pass, show="*", font=("Segoe UI", 10))
        ent_p.pack(fill="x", pady=(4, 18))
        ent_p.bind("<Return>", lambda e: self.do_login())

        HoverButton(
            right,
            text="LOGIN TO DASHBOARD",
            command=self.do_login,
            bg=COLORS["navy"],
            hover_bg=COLORS["navy_mid"],
            font=("Segoe UI", 10, "bold"),
            pady=9,
            sound=self.sound,
        ).pack(fill="x")

        quick = tk.Frame(right, bg="#FFFFFF")
        quick.pack(fill="x", pady=(14, 0))
        tk.Button(
            quick,
            text="Fill Admin",
            bg="#F1F5F9",
            fg=COLORS["navy"],
            relief="flat",
            font=("Segoe UI", 8, "bold"),
            padx=10,
            pady=4,
            cursor="hand2",
            command=lambda: (self.var_user.set("admin"), self.var_pass.set("1234")),
        ).pack(side="left")
        tk.Button(
            quick,
            text="Fill Staff",
            bg="#F1F5F9",
            fg=COLORS["text_muted"],
            relief="flat",
            font=("Segoe UI", 8, "bold"),
            padx=10,
            pady=4,
            cursor="hand2",
            command=lambda: (self.var_user.set("staff"), self.var_pass.set("1234")),
        ).pack(side="left", padx=8)

    def _fade_in(self, a):
        nxt = min(1.0, a + 0.14)
        try:
            self.attributes("-alpha", nxt)
        except Exception:
            return
        if nxt < 1.0:
            self.after(22, lambda: self._fade_in(nxt))

    def do_login(self):
        user = verify_user(self.var_user.get(), self.var_pass.get())
        if not user:
            self.sound.play("error")
            messagebox.showerror("Login Failed", "Ghalat User ID ya Password!")
            return
        self.sound.play("success")
        self.destroy()
        app = LabSoftwareApp(user, sound=self.sound)
        app.mainloop()


class LabSoftwareApp(tk.Tk):
    def __init__(self, current_user, sound=None):
        super().__init__()
        self.current_user = current_user
        self.is_admin = current_user["role"] == "Admin"
        self.sound = sound or SoundEngine()
        self._icons = {}

        self.title(f"Pathology Lab Pro  |  {current_user['full_name']} ({current_user['role']})")
        self.geometry("1320x820")
        self.minsize(1140, 680)
        self.configure(bg=COLORS["bg_canvas"])
        configure_modern_ttk_style(self)

        self.selected_tests = []
        self.current_result_order_id = None
        self.result_entries = {}
        self.nav_buttons = {}
        self.pages = {}
        self.active_page_key = None

        # Root layout: Left Sidebar + Right Workspace
        self.sidebar = tk.Frame(self, bg=COLORS["navy"], width=236)
        self.sidebar.pack(side="left", fill="y")
        self.sidebar.pack_propagate(False)

        self.main_col = tk.Frame(self, bg=COLORS["bg_canvas"])
        self.main_col.pack(side="right", fill="both", expand=True)

        self._build_sidebar()
        self._build_topbar()

        self.content_area = tk.Frame(self.main_col, bg=COLORS["bg_canvas"], padx=20, pady=16)
        self.content_area.pack(fill="both", expand=True)

        # Build pages
        self._create_pages()
        self.switch_page("dashboard", animate_text=True)

    def _build_sidebar(self):
        brand = tk.Frame(self.sidebar, bg=COLORS["navy_deep"], padx=16, pady=16)
        brand.pack(fill="x")
        emblem = load_icon("lab_emblem.png", self._icons)
        if emblem:
            tk.Label(brand, image=emblem, bg=COLORS["navy_deep"]).pack(side="left", padx=(0, 10))
        btxt = tk.Frame(brand, bg=COLORS["navy_deep"])
        btxt.pack(side="left", fill="x")
        tk.Label(btxt, text="Pathology Lab Pro", font=("Segoe UI", 11, "bold"), bg=COLORS["navy_deep"], fg="#FFFFFF").pack(anchor="w")
        tk.Label(btxt, text="Diagnostic Suite", font=("Segoe UI", 8), bg=COLORS["navy_deep"], fg="#67E8F9").pack(anchor="w")

        nav_wrap = tk.Frame(self.sidebar, bg=COLORS["navy"], padx=10, pady=12)
        nav_wrap.pack(fill="both", expand=True)

        nav_items = [
            ("dashboard", "Dashboard", "nav_dashboard.png"),
            ("booking", "Patient Booking", "nav_booking.png"),
            ("results", "Result Entry & PDF", "nav_results.png"),
            ("history", "Reports History", "nav_history.png"),
            ("tests", "Test Catalog", "nav_tests.png"),
            ("settings", "Lab Branding", "nav_settings.png"),
            ("doctors", "Doctors (Ref By)", "nav_doctors.png"),
        ]
        if self.is_admin:
            nav_items.append(("users", "Users & Secret Keys", "nav_keys.png"))

        for key, label, icon_file in nav_items:
            ic = load_icon(icon_file, self._icons)
            btn = tk.Button(
                nav_wrap,
                text=f"  {label}",
                image=ic,
                compound="left" if ic else "none",
                anchor="w",
                bg=COLORS["navy"],
                fg="#E2E8F0",
                activebackground=COLORS["navy_mid"],
                activeforeground="#FFFFFF",
                font=("Segoe UI", 10, "bold"),
                relief="flat",
                bd=0,
                padx=12,
                pady=10,
                cursor="hand2",
                command=lambda k=key: self.switch_page(k),
            )
            btn.pack(fill="x", pady=2)
            btn.bind("<Enter>", lambda _e, b=btn, k=key: b.configure(bg=COLORS["navy_mid"]) if self.active_page_key != k else None)
            btn.bind("<Leave>", lambda _e, b=btn, k=key: b.configure(bg=COLORS["navy"]) if self.active_page_key != k else None)
            self.nav_buttons[key] = btn

        # Bottom User Profile & Logout
        footer = tk.Frame(self.sidebar, bg=COLORS["navy_deep"], padx=14, pady=14)
        footer.pack(side="bottom", fill="x")
        tk.Label(
            footer,
            text=self.current_user["full_name"],
            font=("Segoe UI", 9, "bold"),
            bg=COLORS["navy_deep"],
            fg="#FFFFFF",
        ).pack(anchor="w")
        tk.Label(
            footer,
            text=f"{self.current_user['username']}  |  {self.current_user['role']}",
            font=("Segoe UI", 8),
            bg=COLORS["navy_deep"],
            fg="#94A3B8",
        ).pack(anchor="w", pady=(1, 10))
        HoverButton(
            footer,
            text="Sign Out",
            command=self.logout,
            bg="#B91C1C",
            hover_bg="#DC2626",
            font=("Segoe UI", 9, "bold"),
            pady=6,
            sound=self.sound,
        ).pack(fill="x")

    def _build_topbar(self):
        topbar = tk.Frame(self.main_col, bg="#FFFFFF", height=60, highlightbackground=COLORS["border"], highlightthickness=1)
        topbar.pack(fill="x")
        topbar.pack_propagate(False)

        left = tk.Frame(topbar, bg="#FFFFFF", padx=20)
        left.pack(side="left", fill="y")
        self.lbl_page_title = AnimatedTextLabel(left, text="Executive Dashboard", font=("Segoe UI", 14, "bold"), bg="#FFFFFF", fg=COLORS["navy"])
        self.lbl_page_title.pack(side="left", pady=14)

        right = tk.Frame(topbar, bg="#FFFFFF", padx=20)
        right.pack(side="right", fill="y")

        HoverButton(
            right,
            text="+ New Booking",
            command=lambda: self.switch_page("booking"),
            bg=COLORS["navy"],
            hover_bg=COLORS["navy_mid"],
            font=("Segoe UI", 9, "bold"),
            padx=14,
            pady=6,
            sound=self.sound,
        ).pack(side="right", pady=12)

        self.btn_sound = tk.Button(
            right,
            text=" Sound: ON",
            image=load_icon("sound_on.png", self._icons),
            compound="left",
            bg="#F1F5F9",
            fg=COLORS["text_dark"],
            relief="flat",
            font=("Segoe UI", 8, "bold"),
            padx=10,
            pady=6,
            cursor="hand2",
            command=self.toggle_sound,
        )
        self.btn_sound.pack(side="right", padx=10, pady=12)

    def toggle_sound(self):
        self.sound.enabled = not self.sound.enabled
        if self.sound.enabled:
            self.btn_sound.configure(text=" Sound: ON", image=load_icon("sound_on.png", self._icons))
            self.sound.play("click")
        else:
            self.btn_sound.configure(text=" Sound: OFF", image=load_icon("sound_off.png", self._icons))

    def _create_pages(self):
        keys = ["dashboard", "booking", "results", "history", "tests", "settings", "doctors"]
        if self.is_admin:
            keys.append("users")
        for k in keys:
            frm = tk.Frame(self.content_area, bg=COLORS["bg_canvas"])
            self.pages[k] = frm

        self.build_dashboard_tab()
        self.build_booking_tab()
        self.build_results_tab()
        self.build_history_tab()
        self.build_tests_tab()
        self.build_settings_tab()
        self.build_doctors_tab()
        if self.is_admin:
            self.build_users_tab()

    def switch_page(self, key, animate_text=True):
        if key not in self.pages:
            return
        if self.active_page_key and self.active_page_key != key:
            self.sound.play("click")
        self.active_page_key = key

        for k, frm in self.pages.items():
            if k == key:
                frm.pack(fill="both", expand=True)
            else:
                frm.pack_forget()

        for k, btn in self.nav_buttons.items():
            if k == key:
                btn.configure(bg=COLORS["teal"], fg="#FFFFFF")
            else:
                btn.configure(bg=COLORS["navy"], fg="#E2E8F0")

        titles = {
            "dashboard": "Executive Clinical Dashboard",
            "booking": "Patient Booking & 80mm Receipt",
            "results": "Diagnostic Result Entry & A4 PDF Report",
            "history": "Reports History & Cash Ledger",
            "tests": "Test Catalog & Reference Ranges",
            "settings": "Lab Branding, Letterhead & Signers",
            "doctors": "Referring Doctors Directory",
            "users": "Staff Logins & Secret Key Generator",
        }
        title_str = titles.get(key, "Pathology Lab Pro")
        if animate_text:
            self.lbl_page_title.animate_text(title_str)
        else:
            self.lbl_page_title.configure(text=title_str)

        if key == "dashboard":
            self.refresh_dashboard()
        elif key == "history":
            self.refresh_history()

    def logout(self):
        self.sound.play("click")
        self.destroy()
        LoginWindow(sound=self.sound).mainloop()

    # ---------------- TAB 0: EXECUTIVE DASHBOARD ----------------
    def build_dashboard_tab(self):
        tab = self.pages["dashboard"]

        kpi_row = tk.Frame(tab, bg=COLORS["bg_canvas"])
        kpi_row.pack(fill="x", pady=(0, 12))
        self.kpi_labels = {}
        kpi_defs = [
            ("net", "Net Billing", COLORS["navy"]),
            ("collected", "Cash Collected", COLORS["green"]),
            ("due", "Pending Balance", COLORS["amber"]),
            ("orders", "Diagnostic Orders", COLORS["teal"]),
        ]
        for idx, (k, title, accent) in enumerate(kpi_defs):
            card = GlassCard(kpi_row, padx=16, pady=12)
            card.pack(side="left", fill="both", expand=True, padx=(0 if idx == 0 else 10, 0))
            tk.Label(card, text=title, font=("Segoe UI", 9, "bold"), bg=COLORS["card_bg"], fg=COLORS["text_soft"]).pack(anchor="w")
            val_lbl = tk.Label(card, text="0", font=("Consolas", 18, "bold"), bg=COLORS["card_bg"], fg=accent)
            val_lbl.pack(anchor="w", pady=(4, 2))
            sub_lbl = tk.Label(card, text="", font=("Segoe UI", 8), bg=COLORS["card_bg"], fg=COLORS["text_muted"])
            sub_lbl.pack(anchor="w")
            self.kpi_labels[k] = (val_lbl, sub_lbl)

        # Charts Row
        charts_row = tk.Frame(tab, bg=COLORS["bg_canvas"])
        charts_row.pack(fill="x", pady=(0, 12))

        rev_card = GlassCard(charts_row, title="Billing & Collection Trend", subtitle="Net billed vs. received cash across reporting dates")
        rev_card.pack(side="left", fill="both", expand=True, padx=(0, 10))
        self.cv_rev_chart = tk.Canvas(rev_card, height=210, bg="#FFFFFF", highlightthickness=0)
        self.cv_rev_chart.pack(fill="x", expand=True)

        right_col = tk.Frame(charts_row, bg=COLORS["bg_canvas"], width=410)
        right_col.pack(side="right", fill="y")
        right_col.pack_propagate(False)

        target_card = GlassCard(right_col, title="Monthly Revenue Target", padx=14, pady=10)
        target_card.pack(fill="x", pady=(0, 10))
        self.cv_target = tk.Canvas(target_card, height=54, bg="#FFFFFF", highlightthickness=0)
        self.cv_target.pack(fill="x")

        cat_card = GlassCard(right_col, title="Department Test Volume", padx=14, pady=10)
        cat_card.pack(fill="both", expand=True)
        self.cv_cats = tk.Canvas(cat_card, height=160, bg="#FFFFFF", highlightthickness=0)
        self.cv_cats.pack(fill="both", expand=True)

        # Recent Orders Table
        recent_card = GlassCard(tab, title="Recent Laboratory Orders (Double-Click to Enter Results)")
        recent_card.pack(fill="both", expand=True)
        cols = ("id", "lab_no", "date", "patient", "ref", "net", "status")
        self.tree_dash_recent = ttk.Treeview(recent_card, columns=cols, show="headings", height=6)
        for c, w, lbl in [
            ("id", 45, "ID"),
            ("lab_no", 85, "LAB ID"),
            ("date", 105, "DATE"),
            ("patient", 230, "PATIENT"),
            ("ref", 180, "REFERRED BY"),
            ("net", 100, "NET FEE"),
            ("status", 100, "STATUS"),
        ]:
            self.tree_dash_recent.heading(c, text=lbl)
            self.tree_dash_recent.column(c, width=w)
        self.tree_dash_recent.pack(fill="both", expand=True)
        self.tree_dash_recent.bind("<Double-1>", lambda _e: self._open_recent_order())

    def _open_recent_order(self):
        sel = self.tree_dash_recent.selection()
        if not sel:
            return
        oid = int(self.tree_dash_recent.item(sel[0], "values")[0])
        self.load_order_for_results(oid)
        self.switch_page("results")

    def refresh_dashboard(self):
        m = get_dashboard_metrics()
        self.kpi_labels["net"][0].configure(text=f"Rs. {m['net_billing']:,.0f}")
        self.kpi_labels["net"][1].configure(text=f"Gross Rs. {m['gross']:,.0f} | Disc Rs. {m['discount']:,.0f}")

        self.kpi_labels["collected"][0].configure(text=f"Rs. {m['collected']:,.0f}")
        self.kpi_labels["collected"][1].configure(text="Total received cash")

        self.kpi_labels["due"][0].configure(text=f"Rs. {m['pending_due']:,.0f}")
        self.kpi_labels["due"][1].configure(text="Outstanding receivable")

        self.kpi_labels["orders"][0].configure(text=f"{m['total_orders']}")
        self.kpi_labels["orders"][1].configure(text=f"{m['completed']} completed | {m['pending']} pending")

        for item in self.tree_dash_recent.get_children():
            self.tree_dash_recent.delete(item)
        for o in m["recent_orders"]:
            net = max(0.0, float(o.get("total_fee") or 0) - float(o.get("discount") or 0))
            self.tree_dash_recent.insert(
                "",
                "end",
                values=(o["id"], o["lab_no"], o["reporting_date"], o["patient_name"], o["ref_by"], f"Rs. {net:,.0f}", o["status"]),
            )

        self.after(60, lambda: self._render_dashboard_canvases(m))

    def _render_dashboard_canvases(self, m):
        draw_target_gauge(self.cv_target, m["net_billing"], m["monthly_target"])
        draw_revenue_chart(self.cv_rev_chart, m["trend"])
        draw_category_bars(self.cv_cats, m["categories"])

    # ---------------- TAB 1: BOOKING & BILLING ----------------
    def build_booking_tab(self):
        tab = self.pages["booking"]

        left = GlassCard(tab, title="Patient Details", subtitle="Clinical intake & specimen metadata", padx=16, pady=14)
        left.pack(side="left", fill="y", padx=(0, 12))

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

        form = tk.Frame(left, bg=COLORS["card_bg"])
        form.pack(fill="both", expand=True)

        fields = [
            ("Lab ID No:", self.var_lab_no),
            ("Patient Name *:", self.var_pname),
            ("Age (e.g. 4Yrs / 03 Days):", self.var_age),
            ("Phone:", self.var_phone),
            ("Collection Date:", self.var_col_date),
            ("Reporting Date:", self.var_rep_date),
        ]
        for r, (lbl, var) in enumerate(fields):
            tk.Label(form, text=lbl, font=("Segoe UI", 9, "bold"), bg=COLORS["card_bg"], fg=COLORS["text_dark"]).grid(row=r, column=0, sticky="w", pady=6)
            ttk.Entry(form, textvariable=var, width=26).grid(row=r, column=1, pady=6, padx=(8, 0))

        tk.Label(form, text="Gender:", font=("Segoe UI", 9, "bold"), bg=COLORS["card_bg"], fg=COLORS["text_dark"]).grid(row=6, column=0, sticky="w", pady=6)
        ttk.Combobox(form, textvariable=self.var_gender, values=["Male", "Female", "Child"], width=24).grid(row=6, column=1, pady=6, padx=(8, 0))

        tk.Label(form, text="Specimen:", font=("Segoe UI", 9, "bold"), bg=COLORS["card_bg"], fg=COLORS["text_dark"]).grid(row=7, column=0, sticky="w", pady=6)
        ttk.Combobox(form, textvariable=self.var_spec, values=["Blood", "Urine", "Stool", "Semen", "Sputum", "Pus"], width=24).grid(row=7, column=1, pady=6, padx=(8, 0))

        tk.Label(form, text="Referred By Doctor:", font=("Segoe UI", 9, "bold"), bg=COLORS["card_bg"], fg=COLORS["text_dark"]).grid(row=8, column=0, sticky="w", pady=6)
        self.cmb_doctors = ttk.Combobox(form, textvariable=self.var_ref, width=24)
        self.cmb_doctors.grid(row=8, column=1, pady=6, padx=(8, 0))
        self.reload_doctors()

        right = tk.Frame(tab, bg=COLORS["bg_canvas"])
        right.pack(side="right", fill="both", expand=True)

        top_r = GlassCard(right, title="Select Tests for Patient (Double-Click to Add)", padx=14, pady=12)
        top_r.pack(fill="both", expand=True)

        search_row = tk.Frame(top_r, bg=COLORS["card_bg"])
        search_row.pack(fill="x", pady=(0, 6))
        tk.Label(search_row, text="Search Test:", font=("Segoe UI", 9, "bold"), bg=COLORS["card_bg"]).pack(side="left", padx=(0, 8))
        self.var_test_search = tk.StringVar()
        self.var_test_search.trace_add("write", lambda *a: self.filter_booking_tests())
        ttk.Entry(search_row, textvariable=self.var_test_search, width=36).pack(side="left")
        HoverButton(search_row, text="+ Add Selected", command=self.add_test_to_order, bg=COLORS["teal"], hover_bg="#0369A1", pady=5, sound=self.sound).pack(side="right")

        self.tree_avail_tests = ttk.Treeview(top_r, columns=("id", "code", "name", "cat", "fee"), show="headings", height=7)
        for col, w in [("id", 40), ("code", 100), ("name", 260), ("cat", 130), ("fee", 80)]:
            self.tree_avail_tests.heading(col, text=col.upper())
            self.tree_avail_tests.column(col, width=w)
        self.tree_avail_tests.pack(fill="x")
        self.tree_avail_tests.bind("<Double-1>", lambda e: self.add_test_to_order())

        self.tree_chosen = ttk.Treeview(top_r, columns=("id", "name", "fee"), show="headings", height=5)
        for col, w, lbl in [("id", 45, "ID"), ("name", 320, "SELECTED TEST"), ("fee", 110, "CHARGES (RS.)")]:
            self.tree_chosen.heading(col, text=lbl)
            self.tree_chosen.column(col, width=w)
        self.tree_chosen.pack(fill="x", pady=(8, 4))
        self.tree_chosen.bind("<<TreeviewSelect>>", lambda e: self.on_select_chosen_test())

        edit_fee_row = tk.Frame(top_r, bg=COLORS["card_bg"])
        edit_fee_row.pack(fill="x", pady=4)
        HoverButton(edit_fee_row, text="- Remove Test", command=self.remove_chosen_test, bg="#DC2626", hover_bg="#B91C1C", font=("Segoe UI", 8, "bold"), padx=10, pady=4, sound=self.sound).pack(side="left")
        tk.Label(edit_fee_row, text="   Selected:", bg=COLORS["card_bg"], font=("Segoe UI", 9)).pack(side="left", padx=(8, 2))
        self.lbl_edit_test_name = tk.Label(edit_fee_row, text="None", font=("Segoe UI", 9, "bold"), bg=COLORS["card_bg"], fg=COLORS["navy"])
        self.lbl_edit_test_name.pack(side="left", padx=4)
        tk.Label(edit_fee_row, text="Charges:", bg=COLORS["card_bg"], font=("Segoe UI", 9)).pack(side="left", padx=(8, 2))
        self.var_item_fee = tk.StringVar(value="0")
        ent_item_fee = ttk.Entry(edit_fee_row, textvariable=self.var_item_fee, width=10)
        ent_item_fee.pack(side="left", padx=4)
        ent_item_fee.bind("<Return>", lambda e: self.update_chosen_test_fee())
        HoverButton(edit_fee_row, text="Update Rate", command=self.update_chosen_test_fee, bg=COLORS["navy_mid"], hover_bg=COLORS["navy"], font=("Segoe UI", 8, "bold"), padx=10, pady=4, sound=self.sound).pack(side="left", padx=4)

        bill = GlassCard(right, title="Billing, Discount & Save", padx=14, pady=12)
        bill.pack(fill="x", pady=(10, 0))
        bill_grid = tk.Frame(bill, bg=COLORS["card_bg"])
        bill_grid.pack(fill="x")

        self.var_total = tk.StringVar(value="0")
        self.var_disc = tk.StringVar(value="0")
        self.var_net = tk.StringVar(value="0")
        self.var_paid = tk.StringVar(value="0")
        self._user_edited_paid = False

        tk.Label(bill_grid, text="Total Fee:", bg=COLORS["card_bg"], font=("Segoe UI", 9, "bold")).grid(row=0, column=0, padx=4)
        ttk.Entry(bill_grid, textvariable=self.var_total, width=10, state="readonly").grid(row=0, column=1, padx=4)
        tk.Label(bill_grid, text="Discount:", bg=COLORS["card_bg"], font=("Segoe UI", 9, "bold")).grid(row=0, column=2, padx=4)
        ttk.Entry(bill_grid, textvariable=self.var_disc, width=10).grid(row=0, column=3, padx=4)
        tk.Label(bill_grid, text="Net Payable:", bg=COLORS["card_bg"], font=("Segoe UI", 9, "bold")).grid(row=0, column=4, padx=4)
        ttk.Entry(bill_grid, textvariable=self.var_net, width=10, state="readonly").grid(row=0, column=5, padx=4)
        tk.Label(bill_grid, text="Paid:", bg=COLORS["card_bg"], font=("Segoe UI", 9, "bold")).grid(row=0, column=6, padx=4)
        ent_paid = ttk.Entry(bill_grid, textvariable=self.var_paid, width=10)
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

        btn_row = tk.Frame(bill, bg=COLORS["card_bg"])
        btn_row.pack(fill="x", pady=(10, 0))
        HoverButton(btn_row, text="Save & Enter Results ->", command=lambda: self.save_order(open_results=True), bg=COLORS["navy"], hover_bg=COLORS["navy_mid"], sound=self.sound).pack(side="right", padx=(8, 0))
        HoverButton(btn_row, text="Save & Print Receipt", command=lambda: self.save_order(print_slip=True), bg=COLORS["teal"], hover_bg="#0369A1", sound=self.sound).pack(side="right")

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
            self.sound.play("error")
            messagebox.showwarning("Missing Info", "Patient ka naam aur kam az kam 1 test select karein.")
            return

        conn = get_conn()
        cur = conn.cursor()
        ref = self.var_ref.get().strip() or "Self"
        cur.execute("INSERT OR IGNORE INTO doctors (name) VALUES (?)", (ref,))
        cur.execute(
            """
            INSERT INTO lab_orders (lab_no, patient_name, age_text, gender, phone, ref_by, specimen,
                collection_date, reporting_date, total_fee, discount, paid_amount, status, created_by, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending', ?, ?)
            """,
            (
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
                datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            ),
        )
        order_id = cur.lastrowid

        for t in self.selected_tests:
            tinfo = cur.execute("SELECT * FROM test_catalog WHERE id = ?", (t["id"],)).fetchone()
            params = cur.execute("SELECT * FROM test_parameters WHERE test_id = ? ORDER BY sort_order", (t["id"],)).fetchall()
            for p in params:
                cur.execute(
                    """
                    INSERT INTO order_results (order_id, test_id, test_name, layout_type, test_note,
                        param_name, result_value, unit, normal_range, sort_order)
                    VALUES (?, ?, ?, ?, ?, ?, '', ?, ?, ?)
                    """,
                    (
                        order_id,
                        t["id"],
                        tinfo["test_name"],
                        tinfo["layout_type"],
                        tinfo["default_note"],
                        p["param_name"],
                        p["unit"],
                        p["normal_range"],
                        p["sort_order"],
                    ),
                )

        conn.commit()
        conn.close()

        self.sound.play("success")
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
            self.switch_page("results")

    # ---------------- TAB 2: RESULT ENTRY & PDF ----------------
    def build_results_tab(self):
        tab = self.pages["results"]

        top_card = GlassCard(tab, padx=16, pady=12)
        top_card.pack(fill="x", pady=(0, 10))
        top = tk.Frame(top_card, bg=COLORS["card_bg"])
        top.pack(fill="x")

        self.lbl_res_header = tk.Label(
            top,
            text="Select a patient from 'Reports History' or book a new patient.",
            font=("Segoe UI", 11, "bold"),
            bg=COLORS["card_bg"],
            fg=COLORS["navy"],
        )
        self.lbl_res_header.pack(side="left")

        HoverButton(top, text="Save & Generate PDF Report", command=self.save_and_print_report, bg=COLORS["navy"], hover_bg=COLORS["navy_mid"], sound=self.sound).pack(side="right", padx=(8, 0))
        HoverButton(top, text="Save Results Only", command=self.save_results_only, bg=COLORS["teal"], hover_bg="#0369A1", sound=self.sound).pack(side="right")

        form_card = GlassCard(tab, padx=12, pady=12)
        form_card.pack(fill="both", expand=True)

        canvas = tk.Canvas(form_card, bg="#FFFFFF", highlightthickness=0)
        scrollbar = ttk.Scrollbar(form_card, orient="vertical", command=canvas.yview)
        self.res_form_frame = tk.Frame(canvas, bg="#FFFFFF", padx=10, pady=8)
        self.res_form_frame.bind("<Configure>", lambda e: canvas.configure(scrollregion=canvas.bbox("all")))
        canvas.create_window((0, 0), window=self.res_form_frame, anchor="nw")
        canvas.configure(yscrollcommand=scrollbar.set)
        canvas.pack(side="left", fill="both", expand=True)
        scrollbar.pack(side="right", fill="y")

    def load_order_for_results(self, order_id):
        self.current_result_order_id = order_id
        self.result_entries.clear()
        for w in self.res_form_frame.winfo_children():
            w.destroy()

        conn = get_conn()
        order = conn.execute("SELECT * FROM lab_orders WHERE id = ?", (order_id,)).fetchone()
        rows = conn.execute(
            """
            SELECT r.*, p.min_val, p.max_val
            FROM order_results r
            LEFT JOIN test_parameters p ON p.test_id = r.test_id AND p.param_name = r.param_name
            WHERE r.order_id = ?
            ORDER BY r.test_id, r.sort_order
            """,
            (order_id,),
        ).fetchall()
        conn.close()

        self.lbl_res_header.config(
            text=f"Lab ID: {order['lab_no']}  |  Patient: {order['patient_name']} ({order['age_text']} / {order['gender']})  |  Ref: {order['ref_by']}"
        )

        headers = ["Parameter", "Result Value", "Unit", "Normal Range", "Flag"]
        for c, h in enumerate(headers):
            tk.Label(self.res_form_frame, text=h, font=("Segoe UI", 9, "bold"), bg="#F1F5F9", fg=COLORS["navy"], padx=10, pady=6).grid(row=0, column=c, padx=4, pady=4, sticky="ew")

        grid_row = 1
        last_test_id = None
        entry_widgets = []

        for r in rows:
            if r["test_id"] != last_test_id:
                last_test_id = r["test_id"]
                tk.Label(
                    self.res_form_frame,
                    text=f"  {r['test_name']}",
                    font=("Segoe UI", 10, "bold"),
                    bg="#E0F2FE",
                    fg=COLORS["navy"],
                    anchor="w",
                    pady=5,
                ).grid(row=grid_row, column=0, columnspan=5, padx=4, pady=(10, 4), sticky="ew")
                grid_row += 1

            tk.Label(self.res_form_frame, text=r["param_name"], font=("Segoe UI", 9, "bold"), bg="#FFFFFF", fg=COLORS["text_dark"]).grid(row=grid_row, column=0, padx=10, pady=4, sticky="w")

            var_val = tk.StringVar(value=r["result_value"] or "")
            var_flag = tk.StringVar(value=r["flag"] or "")

            ent = ttk.Entry(self.res_form_frame, textvariable=var_val, width=22, font=("Segoe UI", 9, "bold"))
            ent.grid(row=grid_row, column=1, padx=8, pady=4)
            entry_widgets.append(ent)

            tk.Label(self.res_form_frame, text=r["unit"] or "", font=("Segoe UI", 9), bg="#FFFFFF", fg=COLORS["text_muted"]).grid(row=grid_row, column=2, padx=8, pady=4)
            tk.Label(self.res_form_frame, text=r["normal_range"] or "", font=("Segoe UI", 9), bg="#FFFFFF", fg=COLORS["text_muted"]).grid(row=grid_row, column=3, padx=8, pady=4, sticky="w")

            cmb_flag = ttk.Combobox(self.res_form_frame, textvariable=var_flag, values=["", "HIGH", "LOW", "ABNORMAL"], width=10)
            cmb_flag.grid(row=grid_row, column=4, padx=8, pady=4)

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
            grid_row += 1

        for i, w_ent in enumerate(entry_widgets):
            if i + 1 < len(entry_widgets):
                nxt = entry_widgets[i + 1]
                w_ent.bind("<Return>", lambda e, target=nxt: (target.focus_set(), "break"))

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
        self.sound.play("success")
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
        tab = self.pages["history"]

        top_card = GlassCard(tab, padx=16, pady=12)
        top_card.pack(fill="x", pady=(0, 10))
        top = tk.Frame(top_card, bg=COLORS["card_bg"])
        top.pack(fill="x")

        self.var_hist_search = tk.StringVar()
        self.var_hist_search.trace_add("write", lambda *a: self.refresh_history())
        tk.Label(top, text="Search (Name / Lab ID / Doctor):", font=("Segoe UI", 9, "bold"), bg=COLORS["card_bg"]).pack(side="left")
        ttk.Entry(top, textvariable=self.var_hist_search, width=28).pack(side="left", padx=8)

        HoverButton(top, text="Open / Edit Results", command=self.open_selected_history, bg=COLORS["teal"], hover_bg="#0369A1", sound=self.sound).pack(side="left", padx=4)
        HoverButton(top, text="Print PDF Report", command=self.print_selected_history, bg=COLORS["navy"], hover_bg=COLORS["navy_mid"], sound=self.sound).pack(side="left", padx=4)
        HoverButton(top, text="Backup Database", command=self.do_backup, bg="#334155", hover_bg="#1E293B", sound=self.sound).pack(side="right")

        self.lbl_cash_summary = tk.Label(top_card, text="", font=("Consolas", 10, "bold"), bg=COLORS["card_bg"], fg=COLORS["navy"])
        self.lbl_cash_summary.pack(anchor="w", pady=(10, 0))

        tbl_card = GlassCard(tab, padx=12, pady=12)
        tbl_card.pack(fill="both", expand=True)
        cols = ("id", "lab_no", "date", "patient", "ref", "total", "paid", "status", "user")
        self.tree_hist = ttk.Treeview(tbl_card, columns=cols, show="headings")
        for c, w in [("id", 45), ("lab_no", 80), ("date", 105), ("patient", 210), ("ref", 180), ("total", 80), ("paid", 80), ("status", 95), ("user", 85)]:
            self.tree_hist.heading(c, text=c.upper())
            self.tree_hist.column(c, width=w)
        self.tree_hist.pack(fill="both", expand=True)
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
                self.tree_hist.insert(
                    "",
                    "end",
                    values=(
                        r["id"],
                        r["lab_no"],
                        r["reporting_date"],
                        r["patient_name"],
                        r["ref_by"],
                        r["total_fee"],
                        r["paid_amount"],
                        r["status"],
                        r["created_by"] or "",
                    ),
                )
        self.lbl_cash_summary.config(
            text=f"Total Net Billing: Rs. {tot_sale:,.0f}   |   Total Received: Rs. {tot_paid:,.0f}   |   Pending Due: Rs. {(tot_sale - tot_paid):,.0f}"
        )

    def open_selected_history(self):
        sel = self.tree_hist.selection()
        if not sel:
            return
        oid = int(self.tree_hist.item(sel[0], "values")[0])
        self.load_order_for_results(oid)
        self.switch_page("results")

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
        self.sound.play("success")
        messagebox.showinfo("Backup Done", f"Database safely backed up to:\n{dest}")

    # ---------------- TAB 4: ADD / EDIT TESTS & RANGES ----------------
    def build_tests_tab(self):
        tab = self.pages["tests"]

        left = GlassCard(tab, title="All Lab Tests (Click to Edit)", padx=12, pady=12)
        left.pack(side="left", fill="y", padx=(0, 12))
        self.tree_all_tests = ttk.Treeview(left, columns=("id", "code", "name", "fee"), show="headings", height=18)
        for c, w in [("id", 40), ("code", 85), ("name", 210), ("fee", 65)]:
            self.tree_all_tests.heading(c, text=c.upper())
            self.tree_all_tests.column(c, width=w)
        self.tree_all_tests.pack(fill="both", expand=True)
        self.tree_all_tests.bind("<<TreeviewSelect>>", lambda e: self.load_test_editor())
        if self.is_admin:
            HoverButton(left, text="+ Create New Test", command=self.clear_test_editor, bg=COLORS["teal"], hover_bg="#0369A1", sound=self.sound).pack(fill="x", pady=(8, 0))

        right = GlassCard(tab, title="Test & Parameters Builder", padx=16, pady=14)
        right.pack(side="right", fill="both", expand=True)
        self.edit_test_id = None
        self.var_tcode = tk.StringVar()
        self.var_tname = tk.StringVar()
        self.var_tcat = tk.StringVar(value="Biochemistry")
        self.var_tfee = tk.StringVar(value="500")
        self.var_tnote = tk.StringVar()

        form = tk.Frame(right, bg=COLORS["card_bg"])
        form.pack(fill="x")
        for idx, (l, v) in enumerate([
            ("Test Code (Unique):", self.var_tcode),
            ("Report Heading / Test Name:", self.var_tname),
            ("Category:", self.var_tcat),
            ("Test Fee (Rs.):", self.var_tfee),
            ("Bottom Test Note:", self.var_tnote),
        ]):
            tk.Label(form, text=l, font=("Segoe UI", 9, "bold"), bg=COLORS["card_bg"]).grid(row=idx, column=0, sticky="w", pady=4)
            ttk.Entry(form, textvariable=v, width=48).grid(row=idx, column=1, pady=4, padx=8)

        tk.Label(right, text="Test Parameters (Parameter | Unit | Normal Range | Min | Max):", font=("Segoe UI", 9, "bold"), bg=COLORS["card_bg"], fg=COLORS["navy"]).pack(anchor="w", pady=(12, 4))
        self.tree_params = ttk.Treeview(right, columns=("param", "unit", "range", "min", "max"), show="headings", height=8)
        for c, w in [("param", 180), ("unit", 80), ("range", 240), ("min", 60), ("max", 60)]:
            self.tree_params.heading(c, text=c.upper())
            self.tree_params.column(c, width=w)
        self.tree_params.pack(fill="x")

        if self.is_admin:
            p_add = tk.Frame(right, bg=COLORS["card_bg"])
            p_add.pack(fill="x", pady=8)
            self.vp_name = tk.StringVar()
            self.vp_unit = tk.StringVar()
            self.vp_range = tk.StringVar()
            self.vp_min = tk.StringVar()
            self.vp_max = tk.StringVar()
            for lbl, var, w in [("Param:", self.vp_name, 16), ("Unit:", self.vp_unit, 8), ("Normal Range:", self.vp_range, 22), ("Min:", self.vp_min, 6), ("Max:", self.vp_max, 6)]:
                tk.Label(p_add, text=lbl, bg=COLORS["card_bg"], font=("Segoe UI", 8, "bold")).pack(side="left", padx=2)
                ttk.Entry(p_add, textvariable=var, width=w).pack(side="left", padx=2)
            HoverButton(p_add, text="+ Add", command=self.add_param_row, bg=COLORS["teal"], hover_bg="#0369A1", font=("Segoe UI", 8, "bold"), padx=10, pady=4, sound=self.sound).pack(side="left", padx=4)
            HoverButton(p_add, text="- Del", command=self.del_param_row, bg="#DC2626", hover_bg="#B91C1C", font=("Segoe UI", 8, "bold"), padx=10, pady=4, sound=self.sound).pack(side="left", padx=2)
            HoverButton(right, text="SAVE TEST TO DATABASE", command=self.save_test_definition, bg=COLORS["navy"], hover_bg=COLORS["navy_mid"], sound=self.sound).pack(anchor="e", pady=10)
        else:
            tk.Label(right, text="Note: Sirf Admin naye tests ya rates edit kar sakta hai.", fg="#DC2626", bg=COLORS["card_bg"]).pack(anchor="w", pady=10)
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
        self.tree_params.insert(
            "",
            "end",
            values=(
                self.vp_name.get().strip(),
                self.vp_unit.get().strip(),
                self.vp_range.get().strip(),
                self.vp_min.get().strip(),
                self.vp_max.get().strip(),
            ),
        )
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
            self.sound.play("error")
            messagebox.showwarning("Required", "Test Code aur Test Name zaroori hain.")
            return
        conn = get_conn()
        cur = conn.cursor()
        if self.edit_test_id:
            cur.execute(
                "UPDATE test_catalog SET test_code=?, test_name=?, category=?, fee=?, default_note=? WHERE id=?",
                (code, name, self.var_tcat.get().strip(), float(self.var_tfee.get() or 0), self.var_tnote.get().strip(), self.edit_test_id),
            )
            tid = self.edit_test_id
            cur.execute("DELETE FROM test_parameters WHERE test_id = ?", (tid,))
        else:
            cur.execute(
                "INSERT INTO test_catalog (test_code, test_name, category, fee, default_note) VALUES (?, ?, ?, ?, ?)",
                (code, name, self.var_tcat.get().strip(), float(self.var_tfee.get() or 0), self.var_tnote.get().strip()),
            )
            tid = cur.lastrowid
        for idx, item in enumerate(self.tree_params.get_children(), start=1):
            pname, unit, rng, mn, mx = self.tree_params.item(item, "values")
            mn_val = float(mn) if str(mn).strip() != "" else None
            mx_val = float(mx) if str(mx).strip() != "" else None
            cur.execute(
                """
                INSERT INTO test_parameters (test_id, param_name, unit, normal_range, min_val, max_val, sort_order)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (tid, pname, unit, rng, mn_val, mx_val, idx),
            )
        conn.commit()
        conn.close()
        self.reload_test_catalog_tree()
        self.filter_booking_tests()
        self.sound.play("success")
        messagebox.showinfo("Saved", f"Test '{name}' save ho gaya!")

    # ---------------- TAB 5: EDITABLE LAB BRANDING ----------------
    def build_settings_tab(self):
        tab = self.pages["settings"]
        card = GlassCard(tab, title="Lab Name, Logo, Address, Letterhead & Signers", padx=18, pady=16)
        card.pack(fill="both", expand=True)
        frm = tk.Frame(card, bg=COLORS["card_bg"])
        frm.pack(fill="both", expand=True)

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
        self.vs_target = tk.StringVar(value=str(int(s.get("monthly_target") or 50000)))

        rows = [
            ("Lab Name:", self.vs_name),
            ("Tagline:", self.vs_tag),
            ("Address:", self.vs_addr),
            ("Phone / WhatsApp:", self.vs_phone),
            ("Logo Image Path:", self.vs_logo),
            ("Report Footer / Promo Note:", self.vs_note),
            ("Top Margin (mm) for Pre-printed Pad:", self.vs_top_margin),
            ("Monthly Revenue Target (Rs.):", self.vs_target),
        ]
        for idx, (lbl, var) in enumerate(rows):
            tk.Label(frm, text=lbl, font=("Segoe UI", 9, "bold"), bg=COLORS["card_bg"]).grid(row=idx, column=0, sticky="w", pady=5)
            ttk.Entry(frm, textvariable=var, width=58).grid(row=idx, column=1, pady=5, padx=8)

        HoverButton(frm, text="Browse Logo...", command=self.browse_logo, bg=COLORS["teal"], hover_bg="#0369A1", font=("Segoe UI", 8, "bold"), padx=10, pady=5, sound=self.sound).grid(row=4, column=2, padx=4)
        ttk.Checkbutton(frm, text="Print Digital Letterhead Header (Uncheck if printing on pre-printed lab pad)", variable=self.vs_show_hdr).grid(row=8, column=1, sticky="w", pady=6)

        signers = json.loads(s.get("signers_json") or "[]")
        while len(signers) < 3:
            signers.append({"name": "", "title": ""})
        self.signer_vars = []
        for i in range(3):
            tk.Label(frm, text=f"Signer {i+1} Name & Degree:", font=("Segoe UI", 9, "bold"), bg=COLORS["card_bg"]).grid(row=9 + i, column=0, sticky="w", pady=4)
            sub = tk.Frame(frm, bg=COLORS["card_bg"])
            sub.grid(row=9 + i, column=1, sticky="w", pady=4, padx=8)
            vn = tk.StringVar(value=signers[i].get("name", ""))
            vt = tk.StringVar(value=signers[i].get("title", "").replace("\n", " | "))
            ttk.Entry(sub, textvariable=vn, width=25).pack(side="left", padx=(0, 6))
            ttk.Entry(sub, textvariable=vt, width=32).pack(side="left")
            self.signer_vars.append((vn, vt))

        if self.is_admin:
            HoverButton(frm, text="SAVE LAB SETTINGS", command=self.save_lab_settings, bg=COLORS["navy"], hover_bg=COLORS["navy_mid"], sound=self.sound).grid(row=13, column=1, sticky="e", pady=14)
        else:
            tk.Label(frm, text="Note: Sirf Admin lab settings change kar sakta hai.", fg="#DC2626", bg=COLORS["card_bg"]).grid(row=13, column=1, sticky="w", pady=14)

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
        conn.execute(
            """
            UPDATE lab_settings
            SET lab_name=?, tagline=?, address=?, phone=?, logo_path=?, footer_note=?, show_header=?, top_margin_mm=?, signers_json=?, monthly_target=?
            WHERE id=1
            """,
            (
                self.vs_name.get().strip(),
                self.vs_tag.get().strip(),
                self.vs_addr.get().strip(),
                self.vs_phone.get().strip(),
                self.vs_logo.get().strip(),
                self.vs_note.get().strip(),
                self.vs_show_hdr.get(),
                int(self.vs_top_margin.get() or 12),
                json.dumps(signers),
                float(self.vs_target.get() or 50000),
            ),
        )
        conn.commit()
        conn.close()
        self.sound.play("success")
        messagebox.showinfo("Updated", "Lab ka naam, logo, address aur signers update ho gaye hain!")

    # ---------------- TAB 6: DOCTORS DIRECTORY ----------------
    def build_doctors_tab(self):
        tab = self.pages["doctors"]
        frm = GlassCard(tab, title="Add / Edit Referring Doctors (Including Self)", padx=16, pady=14)
        frm.pack(fill="both", expand=True)

        self.edit_doc_id = None
        self.vd_name = tk.StringVar()
        self.vd_spec = tk.StringVar()
        self.vd_phone = tk.StringVar()

        edit_box = tk.Frame(frm, bg=COLORS["card_bg"])
        edit_box.pack(fill="x", pady=(0, 10))
        tk.Label(edit_box, text="Doctor / Ref Name:", bg=COLORS["card_bg"], font=("Segoe UI", 9, "bold")).pack(side="left", padx=4)
        ttk.Entry(edit_box, textvariable=self.vd_name, width=24).pack(side="left", padx=4)
        tk.Label(edit_box, text="Specialty / Clinic:", bg=COLORS["card_bg"], font=("Segoe UI", 9, "bold")).pack(side="left", padx=4)
        ttk.Entry(edit_box, textvariable=self.vd_spec, width=22).pack(side="left", padx=4)
        tk.Label(edit_box, text="Phone:", bg=COLORS["card_bg"], font=("Segoe UI", 9, "bold")).pack(side="left", padx=4)
        ttk.Entry(edit_box, textvariable=self.vd_phone, width=16).pack(side="left", padx=4)
        HoverButton(edit_box, text="Save Doctor", command=self.save_doctor_item, bg=COLORS["navy"], hover_bg=COLORS["navy_mid"], font=("Segoe UI", 8, "bold"), pady=5, sound=self.sound).pack(side="left", padx=6)
        HoverButton(edit_box, text="Clear / New", command=self.clear_doctor_form, bg="#475569", hover_bg="#334155", font=("Segoe UI", 8, "bold"), pady=5, sound=self.sound).pack(side="left", padx=3)

        self.tree_doctors = ttk.Treeview(frm, columns=("id", "name", "specialty", "phone"), show="headings", height=14)
        for c, w, lbl in [("id", 50, "ID"), ("name", 260, "DOCTOR / REFERRED BY"), ("specialty", 240, "SPECIALTY"), ("phone", 160, "PHONE")]:
            self.tree_doctors.heading(c, text=lbl)
            self.tree_doctors.column(c, width=w)
        self.tree_doctors.pack(fill="both", expand=True)
        self.tree_doctors.bind("<<TreeviewSelect>>", lambda e: self.select_doctor_row())

        bottom_bar = tk.Frame(frm, bg=COLORS["card_bg"], pady=8)
        bottom_bar.pack(fill="x")
        tk.Label(bottom_bar, text="Tip: Kisi doctor par click karke upar edit karein aur 'Save Doctor' dabayein.", bg=COLORS["card_bg"], fg=COLORS["text_muted"]).pack(side="left")
        HoverButton(bottom_bar, text="Delete Selected Doctor", command=self.delete_doctor_item, bg="#DC2626", hover_bg="#B91C1C", font=("Segoe UI", 8, "bold"), pady=5, sound=self.sound).pack(side="right")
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
            self.sound.play("success")
            messagebox.showinfo("Saved", "Doctor ki detail save/update ho gayi hai!")
        except Exception as ex:
            self.sound.play("error")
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

    # ---------------- TAB 7: USERS & SECRET KEYS (ADMIN ONLY) ----------------
    def build_users_tab(self):
        tab = self.pages["users"]

        frm = GlassCard(tab, title="Staff Login IDs & Permissions", padx=16, pady=12)
        frm.pack(fill="both", expand=True, pady=(0, 12))

        add_box = tk.Frame(frm, bg=COLORS["card_bg"])
        add_box.pack(fill="x", pady=(0, 8))
        self.vu_uname = tk.StringVar()
        self.vu_fname = tk.StringVar()
        self.vu_pass = tk.StringVar()
        self.vu_role = tk.StringVar(value="Operator")

        tk.Label(add_box, text="Login ID:", bg=COLORS["card_bg"], font=("Segoe UI", 9, "bold")).pack(side="left", padx=4)
        ttk.Entry(add_box, textvariable=self.vu_uname, width=15).pack(side="left", padx=4)
        tk.Label(add_box, text="Full Name:", bg=COLORS["card_bg"], font=("Segoe UI", 9, "bold")).pack(side="left", padx=4)
        ttk.Entry(add_box, textvariable=self.vu_fname, width=20).pack(side="left", padx=4)
        tk.Label(add_box, text="Password:", bg=COLORS["card_bg"], font=("Segoe UI", 9, "bold")).pack(side="left", padx=4)
        ttk.Entry(add_box, textvariable=self.vu_pass, width=14).pack(side="left", padx=4)
        tk.Label(add_box, text="Role:", bg=COLORS["card_bg"], font=("Segoe UI", 9, "bold")).pack(side="left", padx=4)
        ttk.Combobox(add_box, textvariable=self.vu_role, values=["Admin", "Operator"], width=10, state="readonly").pack(side="left", padx=4)
        HoverButton(add_box, text="+ Add / Reset User", command=self.save_new_user, bg=COLORS["navy"], hover_bg=COLORS["navy_mid"], font=("Segoe UI", 8, "bold"), pady=5, sound=self.sound).pack(side="left", padx=8)

        self.tree_users = ttk.Treeview(frm, columns=("id", "username", "full_name", "role", "status"), show="headings", height=6)
        for c, w in [("id", 50), ("username", 140), ("full_name", 240), ("role", 110), ("status", 100)]:
            self.tree_users.heading(c, text=c.upper())
            self.tree_users.column(c, width=w)
        self.tree_users.pack(fill="both", expand=True)
        HoverButton(frm, text="Delete Selected User", command=self.delete_selected_user, bg="#DC2626", hover_bg="#B91C1C", font=("Segoe UI", 8, "bold"), pady=5, sound=self.sound).pack(anchor="e", pady=(8, 0))
        self.refresh_users_tree()

        # Integrated Quick License Key Panel
        lic = GlassCard(tab, title="Access Keys Quick Manager (Synced with SecretKeyGenerator)", padx=16, pady=12)
        lic.pack(fill="both", expand=True)

        lrow = tk.Frame(lic, bg=COLORS["card_bg"])
        lrow.pack(fill="x", pady=(0, 8))
        self.vk_days = tk.StringVar(value="30")
        self.vk_label = tk.StringVar()
        self.vk_check = tk.StringVar()
        tk.Label(lrow, text="Days:", bg=COLORS["card_bg"], font=("Segoe UI", 9, "bold")).pack(side="left")
        ttk.Entry(lrow, textvariable=self.vk_days, width=6).pack(side="left", padx=6)
        tk.Label(lrow, text="Note:", bg=COLORS["card_bg"], font=("Segoe UI", 9, "bold")).pack(side="left")
        ttk.Entry(lrow, textvariable=self.vk_label, width=22).pack(side="left", padx=6)
        HoverButton(lrow, text="Generate Key", command=self.quick_gen_key, bg=COLORS["teal"], hover_bg="#0369A1", font=("Segoe UI", 8, "bold"), pady=5, sound=self.sound).pack(side="left", padx=6)

        ttk.Entry(lrow, textvariable=self.vk_check, width=22).pack(side="right", padx=6)
        HoverButton(lrow, text="Verify Key", command=self.quick_verify_key, bg="#334155", hover_bg="#1E293B", font=("Segoe UI", 8, "bold"), pady=5, sound=self.sound).pack(side="right")

        self.tree_keys = ttk.Treeview(lic, columns=("id", "key", "label", "expires", "status"), show="headings", height=5)
        for c, w, lbl in [("id", 45, "ID"), ("key", 200, "KEY"), ("label", 200, "CLIENT / NOTE"), ("expires", 160, "EXPIRES AT"), ("status", 95, "STATUS")]:
            self.tree_keys.heading(c, text=lbl)
            self.tree_keys.column(c, width=w)
        self.tree_keys.pack(fill="both", expand=True)
        self.refresh_keys_tree()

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
            self.sound.play("error")
            messagebox.showwarning("Required", "Login ID, Full Name aur Password lazmi hain.")
            return
        conn = get_conn()
        conn.execute(
            """
            INSERT INTO users (username, full_name, password_hash, role, is_active)
            VALUES (?, ?, ?, ?, 1)
            ON CONFLICT(username) DO UPDATE SET full_name=excluded.full_name, password_hash=excluded.password_hash, role=excluded.role
            """,
            (u, fn, hash_pw(pw), rl),
        )
        conn.commit()
        conn.close()
        self.vu_uname.set("")
        self.vu_fname.set("")
        self.vu_pass.set("")
        self.refresh_users_tree()
        self.sound.play("success")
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

    def refresh_keys_tree(self):
        for i in self.tree_keys.get_children():
            self.tree_keys.delete(i)
        now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        for r in list_license_keys():
            st = "Disabled" if not r["is_active"] else ("Expired" if r["expires_at"] < now_str else "Active")
            self.tree_keys.insert("", "end", values=(r["id"], r["license_key"], r["label"] or "-", r["expires_at"], st))

    def quick_gen_key(self):
        try:
            d = int(self.vk_days.get().strip() or 30)
        except ValueError:
            messagebox.showwarning("Invalid Days", "Days mein number likhein.")
            return
        k, exp = generate_time_key(d, self.vk_label.get(), self.current_user["username"])
        self.vk_label.set("")
        self.vk_check.set(k)
        self.refresh_keys_tree()
        self.sound.play("success")
        messagebox.showinfo("Key Generated", f"Key: {k}\nExpires: {exp}")

    def quick_verify_key(self):
        ok, msg = validate_license_key(self.vk_check.get())
        self.sound.play("success" if ok else "error")
        messagebox.showinfo("Verification", msg)


def launch_app():
    sound = SoundEngine()

    def start_login():
        LoginWindow(sound=sound).mainloop()

    SplashScreen(
        title_text="PATHOLOGY LAB PRO",
        subtitle_text="Clinical Diagnostic & Reporting Suite",
        sound=sound,
        on_done=start_login,
    ).mainloop()


if __name__ == "__main__":
    launch_app()
