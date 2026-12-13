import csv
import json
import os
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
    restore_database,
    verify_user,
    hash_pw,
    log_activity,
    get_all_doctors,
    get_doctor_profile,
    save_doctor_record,
    delete_doctor_record,
    get_patients_summary,
    record_order_payment,
    global_search,
    get_notifications,
    get_system_diagnostics,
    generate_time_key,
    list_license_keys,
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
    LivePulseCanvas,
    HeroGlowCard,
    LiveSplineChart,
    CapsuleBarChart,
    DonutStatCanvas,
    MiniCalendarWidget,
    apply_window_icon,
    configure_modern_ttk_style,
    load_icon,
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
    """Hospital Royal-Blue & Porcelain-White Sign In / Sign Up Window (100% reliable Windows rendering)."""

    def __init__(self, sound=None):
        super().__init__()
        init_db()
        init_license_keys()
        self.sound = sound or SoundEngine()
        self._icons = {}

        apply_window_icon(self, "app_icon.ico")
        self.title("Homigo Care — Diagnostic Lab Suite v8.0 | Sign In")
        w, h = 780, 470
        sw = self.winfo_screenwidth()
        sh = self.winfo_screenheight()
        self.geometry(f"{w}x{h}+{max(0, (sw - w) // 2)}+{max(0, (sh - h) // 2)}")
        self.resizable(False, False)
        self.configure(bg=COLORS["bg_canvas"])
        configure_modern_ttk_style(self)

        # Main outer container packed cleanly (no alpha/place glitches on Windows)
        container = tk.Frame(self, bg="#FFFFFF", highlightbackground=COLORS["border"], highlightthickness=1)
        container.pack(fill="both", expand=True, padx=18, pady=18)

        # Left Hospital Welcome Panel
        left = tk.Frame(container, bg=COLORS["navy_deep"], width=295, padx=24, pady=24)
        left.pack(side="left", fill="y")
        left.pack_propagate(False)

        emblem = load_icon("lab_emblem.png", self._icons)
        if emblem:
            tk.Label(left, image=emblem, bg=COLORS["navy_deep"]).pack(anchor="w", pady=(0, 12))

        tk.Label(
            left,
            text="PATHOLOGY LAB PRO",
            font=("Segoe UI", 15, "bold"),
            bg=COLORS["navy_deep"],
            fg="#FFFFFF",
        ).pack(anchor="w")
        tk.Label(
            left,
            text="Hospital Clinical & Diagnostic Suite",
            font=("Segoe UI", 9, "bold"),
            bg=COLORS["navy_deep"],
            fg="#93C5FD",
        ).pack(anchor="w", pady=(2, 12))

        LivePulseCanvas(left, width=230, height=32, bg=COLORS["navy_deep"], line_color="#38BDF8").pack(anchor="w", pady=(0, 14))

        features = [
            "Patient Intake & 80mm Receipts",
            "Auto-Flagged Lab Results (A4 PDF)",
            "Referring Doctors CRM & Profiles",
            "Pending Dues & Cash Analytics",
        ]
        for ft in features:
            row = tk.Frame(left, bg=COLORS["navy_deep"])
            row.pack(fill="x", pady=3)
            tk.Label(row, text="✓", font=("Segoe UI", 9, "bold"), bg=COLORS["navy_deep"], fg="#34D399").pack(side="left", padx=(0, 6))
            tk.Label(row, text=ft, font=("Segoe UI", 9), bg=COLORS["navy_deep"], fg="#E2E8F0").pack(side="left")

        tk.Label(
            left,
            text="Default: admin / 1234  or  staff / 1234",
            font=("Segoe UI", 8),
            bg=COLORS["navy_deep"],
            fg="#93C5FD",
        ).pack(side="bottom", anchor="w")

        # Right Auth Area (Sign In + Sign Up switcher)
        right = tk.Frame(container, bg="#FFFFFF", padx=30, pady=22)
        right.pack(side="right", fill="both", expand=True)

        tab_bar = tk.Frame(right, bg="#F1F5F9", padx=4, pady=4)
        tab_bar.pack(fill="x", pady=(0, 16))
        self.btn_tab_in = tk.Button(
            tab_bar, text="Sign In", font=("Segoe UI", 9, "bold"), relief="flat", bd=0, padx=14, pady=6, cursor="hand2",
            command=lambda: self._switch_auth_tab("in"),
        )
        self.btn_tab_in.pack(side="left", fill="x", expand=True)
        self.btn_tab_up = tk.Button(
            tab_bar, text="Create Account (Sign Up)", font=("Segoe UI", 9, "bold"), relief="flat", bd=0, padx=14, pady=6, cursor="hand2",
            command=lambda: self._switch_auth_tab("up"),
        )
        self.btn_tab_up.pack(side="left", fill="x", expand=True, padx=(4, 0))

        self.frm_signin = tk.Frame(right, bg="#FFFFFF")
        self.frm_signup = tk.Frame(right, bg="#FFFFFF")

        # --- Sign In Form ---
        tk.Label(self.frm_signin, text="Welcome Back", font=("Segoe UI", 16, "bold"), bg="#FFFFFF", fg=COLORS["text_dark"]).pack(anchor="w")
        tk.Label(self.frm_signin, text="Enter your hospital credentials to open your workspace.", font=("Segoe UI", 9), bg="#FFFFFF", fg=COLORS["text_soft"]).pack(anchor="w", pady=(2, 14))

        tk.Label(self.frm_signin, text="User ID (Username)", font=("Segoe UI", 9, "bold"), bg="#FFFFFF", fg=COLORS["text_dark"]).pack(anchor="w")
        self.var_user = tk.StringVar(value="admin")
        ent_u = tk.Entry(self.frm_signin, textvariable=self.var_user, font=("Segoe UI", 10), bg="#F8FAFC", fg=COLORS["text_dark"], relief="solid", bd=1)
        ent_u.pack(fill="x", ipady=6, pady=(4, 12))

        tk.Label(self.frm_signin, text="Password", font=("Segoe UI", 9, "bold"), bg="#FFFFFF", fg=COLORS["text_dark"]).pack(anchor="w")
        self.var_pass = tk.StringVar(value="1234")
        self.ent_p = tk.Entry(self.frm_signin, textvariable=self.var_pass, show="*", font=("Segoe UI", 10), bg="#F8FAFC", fg=COLORS["text_dark"], relief="solid", bd=1)
        self.ent_p.pack(fill="x", ipady=6, pady=(4, 8))
        self.ent_p.bind("<Return>", lambda _e: self.do_login())

        self.var_show_pw = tk.IntVar(value=0)
        tk.Checkbutton(
            self.frm_signin, text="Show Password", variable=self.var_show_pw,
            bg="#FFFFFF", fg=COLORS["text_muted"], activebackground="#FFFFFF",
            font=("Segoe UI", 8), cursor="hand2",
            command=lambda: self.ent_p.configure(show="" if self.var_show_pw.get() else "*"),
        ).pack(anchor="w", pady=(0, 12))

        HoverButton(
            self.frm_signin,
            text="LOGIN TO HOSPITAL SUITE",
            command=self.do_login,
            bg=COLORS["navy"],
            hover_bg=COLORS["navy_deep"],
            font=("Segoe UI", 10, "bold"),
            pady=10,
            sound=self.sound,
        ).pack(fill="x")

        quick = tk.Frame(self.frm_signin, bg="#FFFFFF")
        quick.pack(fill="x", pady=(14, 0))
        tk.Button(
            quick, text="Fill Admin (1234)", bg="#EFF6FF", fg=COLORS["navy"], relief="flat",
            font=("Segoe UI", 8, "bold"), padx=12, pady=5, cursor="hand2",
            command=lambda: (self.var_user.set("admin"), self.var_pass.set("1234")),
        ).pack(side="left")
        tk.Button(
            quick, text="Fill Staff (1234)", bg="#F0FDFA", fg=COLORS["teal"], relief="flat",
            font=("Segoe UI", 8, "bold"), padx=12, pady=5, cursor="hand2",
            command=lambda: (self.var_user.set("staff"), self.var_pass.set("1234")),
        ).pack(side="left", padx=8)

        # --- Sign Up Form ---
        tk.Label(self.frm_signup, text="Register Staff / Operator", font=("Segoe UI", 15, "bold"), bg="#FFFFFF", fg=COLORS["text_dark"]).pack(anchor="w")
        tk.Label(self.frm_signup, text="Create a new login account saved in pathology_lab.db.", font=("Segoe UI", 9), bg="#FFFFFF", fg=COLORS["text_soft"]).pack(anchor="w", pady=(2, 12))

        self.var_su_user = tk.StringVar()
        self.var_su_name = tk.StringVar()
        self.var_su_pass = tk.StringVar()
        self.var_su_role = tk.StringVar(value="Operator")

        for lbl, var, is_pw in [
            ("New User ID *:", self.var_su_user, False),
            ("Full Name *:", self.var_su_name, False),
            ("Password *:", self.var_su_pass, True),
        ]:
            tk.Label(self.frm_signup, text=lbl, font=("Segoe UI", 9, "bold"), bg="#FFFFFF", fg=COLORS["text_dark"]).pack(anchor="w")
            tk.Entry(self.frm_signup, textvariable=var, show="*" if is_pw else "", font=("Segoe UI", 10), bg="#F8FAFC", fg=COLORS["text_dark"], relief="solid", bd=1).pack(fill="x", ipady=5, pady=(3, 8))

        HoverButton(
            self.frm_signup,
            text="CREATE ACCOUNT & SIGN IN",
            command=self.do_signup,
            bg=COLORS["teal"],
            hover_bg="#0F766E",
            font=("Segoe UI", 10, "bold"),
            pady=9,
            sound=self.sound,
        ).pack(fill="x", pady=(8, 0))

        self._switch_auth_tab("in")
        self.update_idletasks()
        ent_u.focus_set()

    def _switch_auth_tab(self, which):
        if which == "in":
            self.frm_signup.pack_forget()
            self.frm_signin.pack(fill="both", expand=True)
            self.btn_tab_in.configure(bg=COLORS["navy"], fg="#FFFFFF")
            self.btn_tab_up.configure(bg="#F1F5F9", fg=COLORS["text_muted"])
        else:
            self.frm_signin.pack_forget()
            self.frm_signup.pack(fill="both", expand=True)
            self.btn_tab_up.configure(bg=COLORS["teal"], fg="#FFFFFF")
            self.btn_tab_in.configure(bg="#F1F5F9", fg=COLORS["text_muted"])

    def do_signup(self):
        u = self.var_su_user.get().strip()
        fn = self.var_su_name.get().strip()
        pw = self.var_su_pass.get().strip()
        if not u or not fn or not pw:
            self.sound.play("error")
            messagebox.showwarning("Missing Info", "User ID, Full Name aur Password sab lazmi hain.")
            return
        conn = get_conn()
        exists = conn.execute("SELECT id FROM users WHERE username = ?", (u,)).fetchone()
        if exists:
            conn.close()
            self.sound.play("error")
            messagebox.showerror("Already Exists", f"User ID '{u}' pehle se maujood hai. Koi aur ID chunein.")
            return
        conn.execute(
            "INSERT INTO users (username, full_name, password_hash, role, is_active) VALUES (?, ?, ?, 'Operator', 1)",
            (u, fn, hash_pw(pw)),
        )
        conn.commit()
        conn.close()
        self.sound.play("success")
        user = verify_user(u, pw)
        log_activity("signup", f"New Staff Registered: {fn}", f"Username: {u}", u)
        self.destroy()
        LabSoftwareApp(user, sound=self.sound).mainloop()

    def do_login(self):
        user = verify_user(self.var_user.get(), self.var_pass.get())
        if not user:
            self.sound.play("error")
            messagebox.showerror("Login Failed", "Ghalat User ID ya Password!")
            return
        self.sound.play("success")
        log_activity("login", f"User Signed In: {user['full_name']}", f"Role: {user['role']}", user["username"])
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

        apply_window_icon(self, "app_icon.ico")
        self.title(f"Homigo Care — Diagnostic Lab Suite v8.0  |  {current_user['full_name']} ({current_user['role']})")
        self.geometry("1380x850")
        self.minsize(1180, 700)
        self.configure(bg=COLORS["bg_canvas"])
        configure_modern_ttk_style(self)

        self.selected_tests = []
        self.current_result_order_id = None
        self.result_entries = {}
        self.nav_buttons = {}
        self.pages = {}
        self.active_page_key = None

        # Root layout: Crisp Hospital White Sidebar + Soft Ice Workspace
        self.sidebar = tk.Frame(self, bg=COLORS["sidebar_bg"], width=248, highlightbackground=COLORS["border"], highlightthickness=1)
        self.sidebar.pack(side="left", fill="y")
        self.sidebar.pack_propagate(False)

        self.main_col = tk.Frame(self, bg=COLORS["bg_canvas"])
        self.main_col.pack(side="right", fill="both", expand=True)

        self._build_sidebar()
        self._build_topbar()

        self.content_area = tk.Frame(self.main_col, bg=COLORS["bg_canvas"], padx=18, pady=14)
        self.content_area.pack(fill="both", expand=True)

        self._create_pages()
        self.bind("<Control-k>", lambda _e: self.open_global_search())
        self.switch_page("dashboard", animate_text=True)

    def _build_sidebar(self):
        brand = tk.Frame(self.sidebar, bg=COLORS["sidebar_bg"], padx=16, pady=16)
        brand.pack(fill="x")
        emblem = load_icon("lab_emblem.png", self._icons)
        if emblem:
            tk.Label(brand, image=emblem, bg=COLORS["sidebar_bg"]).pack(side="left", padx=(0, 10))
        btxt = tk.Frame(brand, bg=COLORS["sidebar_bg"])
        btxt.pack(side="left", fill="x")
        tk.Label(btxt, text="Homigo Care", font=("Segoe UI", 12, "bold"), bg=COLORS["sidebar_bg"], fg=COLORS["text_dark"]).pack(anchor="w")
        tk.Label(btxt, text="DIAGNOSTIC SUITE v8.0", font=("Segoe UI", 8, "bold"), bg=COLORS["sidebar_bg"], fg=COLORS["teal"]).pack(anchor="w")

        tk.Frame(self.sidebar, bg=COLORS["border"], height=1).pack(fill="x", padx=14)

        nav_wrap = tk.Frame(self.sidebar, bg=COLORS["sidebar_bg"], padx=10, pady=8)
        nav_wrap.pack(fill="both", expand=True)

        sections = [
            ("MAIN MENU", [
                ("dashboard", "Dashboard", "nav_dashboard.png"),
                ("booking", "Patient Booking", "nav_booking.png"),
                ("results", "Result Entry & PDF", "nav_results.png"),
            ]),
            ("CLINICAL RECORDS", [
                ("patients", "Patients & Dues", "nav_patients.png"),
                ("history", "Reports History", "nav_history.png"),
                ("tests", "Test Catalog", "nav_tests.png"),
            ]),
            ("DIRECTORY & SETUP", [
                ("doctors", "Doctors CRM", "nav_doctors.png"),
                ("settings", "Lab & Master Setup", "nav_settings.png"),
            ]),
        ]
        if self.is_admin:
            sections[-1][1].append(("users", "Users & Secret Keys", "nav_keys.png"))

        for sec_title, items in sections:
            tk.Label(
                nav_wrap,
                text=sec_title,
                font=("Segoe UI", 8, "bold"),
                bg=COLORS["sidebar_bg"],
                fg=COLORS["text_soft"],
                padx=10,
            ).pack(anchor="w", pady=(8, 3))
            for key, label, icon_file in items:
                ic = load_icon(icon_file, self._icons)
                btn = tk.Button(
                    nav_wrap,
                    text=f"  {label}",
                    image=ic,
                    compound="left" if ic else "none",
                    anchor="w",
                    bg=COLORS["sidebar_bg"],
                    fg=COLORS["text_dark"],
                    activebackground=COLORS["sidebar_active"],
                    activeforeground=COLORS["navy"],
                    font=("Segoe UI", 10, "bold"),
                    relief="flat",
                    bd=0,
                    padx=12,
                    pady=8,
                    cursor="hand2",
                    command=lambda k=key: self.switch_page(k),
                )
                btn.pack(fill="x", pady=2)
                btn.bind("<Enter>", lambda _e, b=btn, k=key: b.configure(bg=COLORS["sidebar_hover"]) if self.active_page_key != k else None)
                btn.bind("<Leave>", lambda _e, b=btn, k=key: b.configure(bg=COLORS["sidebar_bg"]) if self.active_page_key != k else None)
                self.nav_buttons[key] = btn

        # Bottom Profile Badge (Clean Hospital Ice Card)
        footer = tk.Frame(self.sidebar, bg="#F4F8FD", padx=14, pady=12, highlightbackground=COLORS["border"], highlightthickness=1)
        footer.pack(side="bottom", fill="x", padx=10, pady=10)

        prow = tk.Frame(footer, bg="#F4F8FD")
        prow.pack(fill="x", pady=(0, 8))
        initials = "".join([p[0].upper() for p in self.current_user["full_name"].split()[:2]]) or "DR"
        av = tk.Canvas(prow, width=36, height=36, bg="#F4F8FD", highlightthickness=0)
        av.pack(side="left", padx=(0, 10))
        av.create_oval(2, 2, 34, 34, fill=COLORS["navy"], outline=COLORS["teal"], width=2)
        av.create_text(18, 18, text=initials, font=("Segoe UI", 10, "bold"), fill="#FFFFFF")
        av.create_oval(25, 25, 34, 34, fill=COLORS["green"], outline="#F4F8FD", width=2)

        ptxt = tk.Frame(prow, bg="#F4F8FD")
        ptxt.pack(side="left", fill="x")
        tk.Label(ptxt, text=self.current_user["full_name"], font=("Segoe UI", 9, "bold"), bg="#F4F8FD", fg=COLORS["text_dark"]).pack(anchor="w")
        tk.Label(ptxt, text=f"{self.current_user['username']} | {self.current_user['role']}", font=("Segoe UI", 8), bg="#F4F8FD", fg=COLORS["teal"]).pack(anchor="w")

        HoverButton(
            footer,
            text="Sign Out",
            command=self.logout,
            bg="#EF4444",
            hover_bg="#DC2626",
            font=("Segoe UI", 9, "bold"),
            pady=6,
            sound=self.sound,
        ).pack(fill="x")

    def _build_topbar(self):
        topbar = tk.Frame(self.main_col, bg="#FFFFFF", height=64, highlightbackground=COLORS["border"], highlightthickness=1)
        topbar.pack(fill="x")
        topbar.pack_propagate(False)

        left = tk.Frame(topbar, bg="#FFFFFF", padx=18)
        left.pack(side="left", fill="y")
        self.lbl_page_title = AnimatedTextLabel(left, text="Hospital Clinical Dashboard", font=("Segoe UI", 14, "bold"), bg="#FFFFFF", fg=COLORS["text_dark"])
        self.lbl_page_title.pack(side="left", pady=16)

        pulse_box = tk.Frame(left, bg="#ECFDF5", padx=8, pady=4, highlightbackground="#A7F3D0", highlightthickness=1)
        pulse_box.pack(side="left", padx=14, pady=12)
        LivePulseCanvas(pulse_box, width=82, height=24, bg="#ECFDF5", line_color=COLORS["teal"]).pack(side="left")
        tk.Label(pulse_box, text="ACTIVE", font=("Consolas", 8, "bold"), bg="#ECFDF5", fg=COLORS["green"], padx=4).pack(side="left")

        right = tk.Frame(topbar, bg="#FFFFFF", padx=16)
        right.pack(side="right", fill="y")

        HoverButton(
            right,
            text="+ New Booking",
            command=lambda: self.switch_page("booking"),
            bg=COLORS["navy"],
            hover_bg=COLORS["navy_deep"],
            font=("Segoe UI", 9, "bold"),
            padx=14,
            pady=7,
            sound=self.sound,
        ).pack(side="right", pady=14)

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
        self.btn_sound.pack(side="right", padx=8, pady=14)

        self.btn_alerts = tk.Button(
            right,
            text=" Alerts (0)",
            image=load_icon("icon_bell.png", self._icons),
            compound="left",
            bg="#FEF3C7",
            fg="#92400E",
            relief="flat",
            font=("Segoe UI", 8, "bold"),
            padx=10,
            pady=6,
            cursor="hand2",
            command=self.open_notifications_dialog,
        )
        self.btn_alerts.pack(side="right", padx=(0, 4), pady=14)

        srch_box = tk.Frame(right, bg="#F8FAFC", padx=8, pady=3, highlightbackground=COLORS["border"], highlightthickness=1)
        srch_box.pack(side="right", padx=10, pady=14)
        ic_s = load_icon("icon_search.png", self._icons)
        if ic_s:
            tk.Label(srch_box, image=ic_s, bg="#F8FAFC").pack(side="left", padx=(0, 4))
        self.var_global_q = tk.StringVar()
        ent_gs = tk.Entry(srch_box, textvariable=self.var_global_q, width=22, font=("Segoe UI", 9), bg="#F8FAFC", fg=COLORS["text_dark"], relief="flat", bd=0)
        ent_gs.pack(side="left", ipady=3)
        ent_gs.bind("<Return>", lambda _e: self.open_global_search(self.var_global_q.get()))
        tk.Button(
            srch_box,
            text="Ctrl+K",
            bg="#EFF6FF",
            fg=COLORS["navy"],
            font=("Consolas", 8, "bold"),
            relief="flat",
            padx=6,
            cursor="hand2",
            command=lambda: self.open_global_search(self.var_global_q.get()),
        ).pack(side="left", padx=(4, 0))

    def toggle_sound(self):
        self.sound.enabled = not self.sound.enabled
        if self.sound.enabled:
            self.btn_sound.configure(text=" Sound: ON", image=load_icon("sound_on.png", self._icons))
            self.sound.play("click")
        else:
            self.btn_sound.configure(text=" Sound: OFF", image=load_icon("sound_off.png", self._icons))

    def _create_pages(self):
        keys = ["dashboard", "booking", "results", "patients", "history", "tests", "doctors", "settings"]
        if self.is_admin:
            keys.append("users")
        for k in keys:
            frm = tk.Frame(self.content_area, bg=COLORS["bg_canvas"])
            self.pages[k] = frm

        self.build_dashboard_tab()
        self.build_booking_tab()
        self.build_results_tab()
        self.build_patients_tab()
        self.build_history_tab()
        self.build_tests_tab()
        self.build_doctors_tab()
        self.build_settings_tab()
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
                btn.configure(bg=COLORS["sidebar_active"], fg=COLORS["navy"])
            else:
                btn.configure(bg=COLORS["sidebar_bg"], fg=COLORS["text_dark"])

        titles = {
            "dashboard": "Hospital Clinical Dashboard",
            "booking": "Patient Booking & 80mm Thermal Receipt",
            "results": "Diagnostic Result Entry & A4 PDF Report",
            "patients": "Patients Directory & Pending Dues Collector",
            "history": "Reports History, Cash Ledger & CSV Export",
            "tests": "Test Catalog & Reference Ranges",
            "doctors": "Referring Doctors CRM & Commission Profiling",
            "settings": "Lab Branding, Master Setup & System Diagnostics",
            "users": "Staff Logins & Secret Key Generator",
        }
        title_str = titles.get(key, "Homigo Care — Diagnostic Lab Suite v8.0")
        if animate_text:
            self.lbl_page_title.animate_text(title_str)
        else:
            self.lbl_page_title.configure(text=title_str)

        self._update_alerts_badge()

        if key == "dashboard":
            self.refresh_dashboard()
        elif key == "patients":
            self.refresh_patients_table()
        elif key == "history":
            self.refresh_history()
        elif key == "doctors":
            self.refresh_doctors_table()

    def _update_alerts_badge(self):
        alerts = get_notifications()
        cnt = len(alerts)
        if cnt > 0:
            self.btn_alerts.configure(text=f" Alerts ({cnt})", bg="#FEE2E2", fg="#991B1B")
        else:
            self.btn_alerts.configure(text=" Alerts (0)", bg="#DCFCE7", fg="#166534")

    def open_notifications_dialog(self):
        self.sound.play("notify")
        alerts = get_notifications()
        win = tk.Toplevel(self)
        apply_window_icon(win, "app_icon.ico")
        win.title("Clinical Alerts & Pending Actions")
        win.geometry("620x420")
        win.configure(bg=COLORS["bg_canvas"])
        win.transient(self)

        hdr = tk.Frame(win, bg=COLORS["navy_deep"], padx=16, pady=12)
        hdr.pack(fill="x")
        tk.Label(hdr, text=f"Clinical Alerts Center ({len(alerts)})", font=("Segoe UI", 12, "bold"), bg=COLORS["navy_deep"], fg="#FFFFFF").pack(anchor="w")
        tk.Label(hdr, text="Double-click any alert to open the corresponding screen.", font=("Segoe UI", 9), bg=COLORS["navy_deep"], fg="#BFDBFE").pack(anchor="w")

        tree = ttk.Treeview(win, columns=("level", "title", "detail", "page", "oid"), show="headings", height=12)
        for c, w, lbl in [("level", 80, "PRIORITY"), ("title", 260, "ALERT"), ("detail", 240, "DETAIL"), ("page", 0, ""), ("oid", 0, "")]:
            tree.heading(c, text=lbl)
            tree.column(c, width=w, stretch=(w > 0))
        tree["displaycolumns"] = ("level", "title", "detail")
        tree.pack(fill="both", expand=True, padx=14, pady=14)

        for a in alerts:
            tree.insert("", "end", values=(a["level"].upper(), a["title"], a["detail"], a["page"], a["order_id"]))

        if not alerts:
            tree.insert("", "end", values=("OK", "All caught up!", "No pending results or unpaid balances.", "dashboard", 0))

        def on_open(_e=None):
            sel = tree.selection()
            if not sel:
                return
            vals = tree.item(sel[0], "values")
            page, oid = vals[3], int(vals[4] or 0)
            win.destroy()
            if page == "results" and oid > 0:
                self.load_order_for_results(oid)
                self.switch_page("results")
            elif page == "patients":
                self.switch_page("patients")

        tree.bind("<Double-1>", on_open)
        HoverButton(win, text="Open Selected Alert", command=on_open, bg=COLORS["navy"], hover_bg=COLORS["navy_deep"], sound=self.sound).pack(pady=(0, 12))

    def open_global_search(self, initial_q=""):
        self.sound.play("click")
        win = tk.Toplevel(self)
        apply_window_icon(win, "app_icon.ico")
        win.title("Quick Global Search (Patients, Lab IDs, Doctors, Tests)")
        win.geometry("700x460")
        win.configure(bg=COLORS["bg_canvas"])
        win.transient(self)

        top = tk.Frame(win, bg=COLORS["navy_deep"], padx=16, pady=12)
        top.pack(fill="x")
        tk.Label(top, text="Global Master Search", font=("Segoe UI", 12, "bold"), bg=COLORS["navy_deep"], fg="#FFFFFF").pack(anchor="w")
        v_q = tk.StringVar(value=initial_q)
        ent = ttk.Entry(top, textvariable=v_q, font=("Segoe UI", 11))
        ent.pack(fill="x", pady=(8, 2))
        ent.focus_set()

        tree = ttk.Treeview(win, columns=("type", "title", "sub", "key_id"), show="headings", height=13)
        for c, w, lbl in [("type", 95, "TYPE"), ("title", 280, "NAME / LAB ID"), ("sub", 280, "DETAILS"), ("key_id", 0, "")]:
            tree.heading(c, text=lbl)
            tree.column(c, width=w, stretch=(w > 0))
        tree["displaycolumns"] = ("type", "title", "sub")
        tree.pack(fill="both", expand=True, padx=14, pady=12)

        def run_search(*_):
            for i in tree.get_children():
                tree.delete(i)
            q = v_q.get().strip()
            if not q:
                return
            res = global_search(q)
            for o in res["orders"]:
                tree.insert("", "end", values=("ORDER", f"{o['lab_no']} - {o['patient_name']}", f"Ref: {o['ref_by']} | {o['status']} | Rs. {o['total_fee']}", f"order:{o['id']}"))
            for d in res["doctors"]:
                tree.insert("", "end", values=("DOCTOR", d["name"], f"{d['specialty'] or 'Physician'} | {d['clinic_name'] or ''} | {d['phone'] or ''}", f"doc:{d['id']}"))
            for t in res["tests"]:
                tree.insert("", "end", values=("TEST", f"{t['test_code']} - {t['test_name']}", f"{t['category']} | Rs. {t['fee']}", f"test:{t['id']}"))

        v_q.trace_add("write", run_search)
        run_search()

        def jump(_e=None):
            sel = tree.selection()
            if not sel:
                return
            key_str = tree.item(sel[0], "values")[3]
            kind, rid = key_str.split(":", 1)
            win.destroy()
            if kind == "order":
                self.load_order_for_results(int(rid))
                self.switch_page("results")
            elif kind == "doc":
                self.switch_page("doctors")
                self._select_doctor_by_id(int(rid))
            elif kind == "test":
                self.switch_page("tests")

        tree.bind("<Double-1>", jump)
        HoverButton(win, text="Jump to Selected Item", command=jump, bg=COLORS["navy"], hover_bg=COLORS["navy_deep"], sound=self.sound).pack(pady=(0, 12))

    def logout(self):
        self.sound.play("click")
        self.destroy()
        LoginWindow(sound=self.sound).mainloop()

    # ---------------- TAB 0: HOSPITAL EXECUTIVE DASHBOARD ----------------
    def build_dashboard_tab(self):
        tab = self.pages["dashboard"]

        dash_main = tk.Frame(tab, bg=COLORS["bg_canvas"])
        dash_main.pack(side="left", fill="both", expand=True, padx=(0, 12))

        dash_rail = tk.Frame(tab, bg=COLORS["bg_canvas"], width=305)
        dash_rail.pack(side="right", fill="y")
        dash_rail.pack_propagate(False)

        # Row 1: 4 Bright Hospital KPI Cards
        hero_row = tk.Frame(dash_main, bg=COLORS["bg_canvas"])
        hero_row.pack(fill="x", pady=(0, 12))

        self.hero_billing = HeroGlowCard(hero_row, title="Total Net Billing", accent=COLORS["navy"], has_ring=True, height=118)
        self.hero_billing.pack(side="left", fill="both", expand=True, padx=(0, 8))

        self.hero_patients = HeroGlowCard(hero_row, title="Patients & Orders", accent=COLORS["teal"], has_ring=False, height=118)
        self.hero_patients.pack(side="left", fill="both", expand=True, padx=4)

        self.hero_collected = HeroGlowCard(hero_row, title="Cash Collected", accent=COLORS["green"], has_ring=False, height=118)
        self.hero_collected.pack(side="left", fill="both", expand=True, padx=4)

        self.hero_delivered = HeroGlowCard(hero_row, title="Results Delivered", accent=COLORS["purple"], has_ring=False, height=118)
        self.hero_delivered.pack(side="left", fill="both", expand=True, padx=(8, 0))

        # Row 2: Live Moving-Average Spline Chart + Capsule Test Distribution
        charts_row = tk.Frame(dash_main, bg=COLORS["bg_canvas"])
        charts_row.pack(fill="x", pady=(0, 12))

        rev_card = GlassCard(
            charts_row,
            title="Hospital Revenue & Moving Average Wave",
            subtitle="Animated spline curve with rolling moving average & hover inspection",
            accent=COLORS["navy"],
            padx=14,
            pady=10,
        )
        rev_card.pack(side="left", fill="both", expand=True, padx=(0, 10))
        self.cv_spline = LiveSplineChart(rev_card, height=230)
        self.cv_spline.pack(fill="both", expand=True)

        cat_card = GlassCard(
            charts_row,
            title="Test Distribution",
            subtitle="Department volume",
            accent=COLORS["teal"],
            padx=12,
            pady=10,
        )
        cat_card.pack(side="right", fill="y")
        self.cv_capsules = CapsuleBarChart(cat_card, width=320, height=230)
        self.cv_capsules.pack(fill="both", expand=True)

        # Row 3: Donut Status + Recent Orders
        bottom_row = tk.Frame(dash_main, bg=COLORS["bg_canvas"])
        bottom_row.pack(fill="both", expand=True)

        donut_card = GlassCard(bottom_row, title="Clinical Status Mix", accent=COLORS["green"], padx=12, pady=10)
        donut_card.pack(side="left", fill="y", padx=(0, 10))
        self.cv_donut = DonutStatCanvas(donut_card, width=290, height=165)
        self.cv_donut.pack(fill="both", expand=True)

        recent_card = GlassCard(bottom_row, title="Recent Laboratory Orders (Double-Click for Results)", accent=COLORS["navy"], padx=12, pady=10)
        recent_card.pack(side="right", fill="both", expand=True)
        cols = ("id", "lab_no", "date", "patient", "ref", "net", "status")
        self.tree_dash_recent = ttk.Treeview(recent_card, columns=cols, show="headings", height=6)
        for c, w, lbl in [
            ("id", 40, "ID"),
            ("lab_no", 78, "LAB ID"),
            ("date", 96, "DATE"),
            ("patient", 180, "PATIENT"),
            ("ref", 150, "DOCTOR"),
            ("net", 88, "NET FEE"),
            ("status", 90, "STATUS"),
        ]:
            self.tree_dash_recent.heading(c, text=lbl)
            self.tree_dash_recent.column(c, width=w)
        self.tree_dash_recent.pack(fill="both", expand=True)
        self.tree_dash_recent.bind("<Double-1>", lambda _e: self._open_recent_order())

        # Right Rail: Mini Calendar + Top Referring Doctors + Live Activity Feed
        cal_card = GlassCard(dash_rail, title="Diagnostic Calendar", subtitle="Click a date to check orders", accent=COLORS["navy"], padx=12, pady=10)
        cal_card.pack(fill="x", pady=(0, 10))
        self.cal_widget = MiniCalendarWidget(cal_card, on_select_date=self._on_calendar_date_click)
        self.cal_widget.pack(fill="x")

        doc_card = GlassCard(dash_rail, title="Top Referring Doctors", accent=COLORS["teal"], padx=12, pady=10)
        doc_card.pack(fill="x", pady=(0, 10))
        self.frm_top_docs = tk.Frame(doc_card, bg="#FFFFFF")
        self.frm_top_docs.pack(fill="x")

        act_card = GlassCard(dash_rail, title="Live Activity Feed", accent=COLORS["purple"], padx=12, pady=10)
        act_card.pack(fill="both", expand=True)
        self.frm_activity = tk.Frame(act_card, bg="#FFFFFF")
        self.frm_activity.pack(fill="both", expand=True)

    def _on_calendar_date_click(self, date_str):
        self.sound.play("click")
        self.var_hist_search.set("")
        self.switch_page("history")
        conn = get_conn()
        cnt = conn.execute("SELECT COUNT(*) AS c FROM lab_orders WHERE reporting_date = ? OR collection_date = ?", (date_str, date_str)).fetchone()["c"]
        conn.close()
        if cnt > 0:
            messagebox.showinfo("Calendar Filter", f"{date_str} ko {cnt} laboratory orders record hue hain. Reports History khul gayi hai.")

    def _open_recent_order(self):
        sel = self.tree_dash_recent.selection()
        if not sel:
            return
        oid = int(self.tree_dash_recent.item(sel[0], "values")[0])
        self.load_order_for_results(oid)
        self.switch_page("results")

    def refresh_dashboard(self):
        m = get_dashboard_metrics()
        self.hero_billing.set_data(
            m["net_billing"],
            prefix="Rs. ",
            subtitle=f"Goal: Rs. {m['monthly_target']:,.0f}",
            badge_text=f"{m['target_pct']}% GOAL",
            ring_pct=m["target_pct"],
        )
        self.hero_patients.set_data(
            m["total_orders"],
            subtitle=f"{m['unique_patients']} unique | {m['active_doctors']} doctors",
            badge_text=f"{m['tests_count']} TESTS",
        )
        self.hero_collected.set_data(
            m["collected"],
            prefix="Rs. ",
            subtitle=f"Due: Rs. {m['pending_due']:,.0f}",
            badge_text="CASH IN",
        )
        self.hero_delivered.set_data(
            m["delivered_pct"],
            suffix="%",
            subtitle=f"{m['completed']} done | {m['pending']} pending",
            badge_text=f"{m['abnormal_flags']} FLAGS",
        )

        self.cv_spline.set_data(m["trend"])
        self.cv_capsules.set_data(m["categories"])
        self.cv_donut.set_data(
            [
                ("Completed", m["completed"], COLORS["green"]),
                ("Pending", m["pending"], COLORS["amber"]),
                ("Flagged", m["abnormal_flags"], COLORS["red"]),
            ],
            center_val=m["total_orders"],
            center_lbl="Total Orders",
        )

        for item in self.tree_dash_recent.get_children():
            self.tree_dash_recent.delete(item)
        for o in m["recent_orders"]:
            net = max(0.0, float(o.get("total_fee") or 0) - float(o.get("discount") or 0))
            self.tree_dash_recent.insert(
                "",
                "end",
                values=(o["id"], o["lab_no"], o["reporting_date"], o["patient_name"], o["ref_by"], f"Rs. {net:,.0f}", o["status"]),
            )

        self.cal_widget.set_order_dates(m["dates_with_orders"])

        for w in self.frm_top_docs.winfo_children():
            w.destroy()
        for idx, td in enumerate(m["top_doctors"][:4], start=1):
            row = tk.Frame(self.frm_top_docs, bg="#F4F8FD", pady=4, padx=6)
            row.pack(fill="x", pady=2)
            tk.Label(row, text=f"{idx}. {td['name'][:20]}", font=("Segoe UI", 8, "bold"), bg="#F4F8FD", fg=COLORS["text_dark"]).pack(side="left")
            tk.Label(row, text=f"{td['count']} | Rs. {td['revenue']:,.0f}", font=("Consolas", 8, "bold"), bg="#F4F8FD", fg=COLORS["navy"]).pack(side="right")

        for w in self.frm_activity.winfo_children():
            w.destroy()
        for act in m["activities"][:5]:
            arow = tk.Frame(self.frm_activity, bg="#FFFFFF", pady=3)
            arow.pack(fill="x", pady=1)
            dot_col = COLORS["green"] if act["action_type"] in ("result", "payment") else (COLORS["navy"] if act["action_type"] == "booking" else COLORS["purple"])
            tk.Label(arow, text="●", font=("Segoe UI", 9), bg="#FFFFFF", fg=dot_col).pack(side="left", padx=(0, 6))
            txtf = tk.Frame(arow, bg="#FFFFFF")
            txtf.pack(side="left", fill="x", expand=True)
            tk.Label(txtf, text=act["title"][:34], font=("Segoe UI", 8, "bold"), bg="#FFFFFF", fg=COLORS["text_dark"]).pack(anchor="w")
            tk.Label(txtf, text=f"{act['detail'][:36]}  ({str(act['created_at'])[-8:]})", font=("Segoe UI", 7), bg="#FFFFFF", fg=COLORS["text_soft"]).pack(anchor="w")

    # ---------------- TAB 1: BOOKING & BILLING ----------------
    def build_booking_tab(self):
        tab = self.pages["booking"]

        left = GlassCard(tab, title="Patient Intake & Specimen", subtitle="Enter patient demographics & referring doctor", accent=COLORS["navy"], padx=16, pady=14)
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
            ("Age (e.g. 25 Yrs):", self.var_age),
            ("Phone / WhatsApp:", self.var_phone),
            ("Collection Date:", self.var_col_date),
            ("Reporting Date:", self.var_rep_date),
        ]
        for r, (lbl, var) in enumerate(fields):
            tk.Label(form, text=lbl, font=("Segoe UI", 9, "bold"), bg=COLORS["card_bg"], fg=COLORS["text_dark"]).grid(row=r, column=0, sticky="w", pady=6)
            ttk.Entry(form, textvariable=var, width=25).grid(row=r, column=1, pady=6, padx=(8, 0), sticky="ew")

        tk.Label(form, text="Gender:", font=("Segoe UI", 9, "bold"), bg=COLORS["card_bg"], fg=COLORS["text_dark"]).grid(row=6, column=0, sticky="w", pady=6)
        ttk.Combobox(form, textvariable=self.var_gender, values=["Male", "Female", "Child"], width=23).grid(row=6, column=1, pady=6, padx=(8, 0), sticky="ew")

        tk.Label(form, text="Specimen:", font=("Segoe UI", 9, "bold"), bg=COLORS["card_bg"], fg=COLORS["text_dark"]).grid(row=7, column=0, sticky="w", pady=6)
        ttk.Combobox(form, textvariable=self.var_spec, values=["Blood", "Urine", "Stool", "Semen", "Sputum", "Pus", "Swab"], width=23).grid(row=7, column=1, pady=6, padx=(8, 0), sticky="ew")

        tk.Label(form, text="Referred By Doctor:", font=("Segoe UI", 9, "bold"), bg=COLORS["card_bg"], fg=COLORS["text_dark"]).grid(row=8, column=0, sticky="w", pady=6)
        doc_pick_frm = tk.Frame(form, bg=COLORS["card_bg"])
        doc_pick_frm.grid(row=8, column=1, pady=6, padx=(8, 0), sticky="ew")
        self.cmb_doctors = ttk.Combobox(doc_pick_frm, textvariable=self.var_ref, width=19)
        self.cmb_doctors.pack(side="left", fill="x", expand=True)
        tk.Button(
            doc_pick_frm,
            text="+ Dr",
            bg=COLORS["teal"],
            fg="#FFFFFF",
            font=("Segoe UI", 8, "bold"),
            relief="flat",
            padx=8,
            pady=4,
            cursor="hand2",
            command=self.open_quick_add_doctor_modal,
        ).pack(side="left", padx=(6, 0))
        self.reload_doctors()

        right = tk.Frame(tab, bg=COLORS["bg_canvas"])
        right.pack(side="right", fill="both", expand=True)

        top_r = GlassCard(right, title="Select Diagnostic Tests (Double-Click to Add)", accent=COLORS["teal"], padx=14, pady=12)
        top_r.pack(fill="both", expand=True)

        search_row = tk.Frame(top_r, bg=COLORS["card_bg"])
        search_row.pack(fill="x", pady=(0, 6))
        tk.Label(search_row, text="Search Test:", font=("Segoe UI", 9, "bold"), bg=COLORS["card_bg"]).pack(side="left", padx=(0, 8))
        self.var_test_search = tk.StringVar()
        self.var_test_search.trace_add("write", lambda *_a: self.filter_booking_tests())
        ttk.Entry(search_row, textvariable=self.var_test_search, width=36).pack(side="left")
        HoverButton(search_row, text="+ Add Selected", command=self.add_test_to_order, bg=COLORS["teal"], hover_bg="#0F766E", pady=5, sound=self.sound).pack(side="right")

        self.tree_avail_tests = ttk.Treeview(top_r, columns=("id", "code", "name", "cat", "fee"), show="headings", height=7)
        for col, w in [("id", 40), ("code", 100), ("name", 260), ("cat", 130), ("fee", 80)]:
            self.tree_avail_tests.heading(col, text=col.upper())
            self.tree_avail_tests.column(col, width=w)
        self.tree_avail_tests.pack(fill="x")
        self.tree_avail_tests.bind("<Double-1>", lambda _e: self.add_test_to_order())

        self.tree_chosen = ttk.Treeview(top_r, columns=("id", "name", "fee"), show="headings", height=5)
        for col, w, lbl in [("id", 45, "ID"), ("name", 320, "SELECTED TEST"), ("fee", 110, "CHARGES (RS.)")]:
            self.tree_chosen.heading(col, text=lbl)
            self.tree_chosen.column(col, width=w)
        self.tree_chosen.pack(fill="x", pady=(8, 4))
        self.tree_chosen.bind("<<TreeviewSelect>>", lambda _e: self.on_select_chosen_test())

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
        ent_item_fee.bind("<Return>", lambda _e: self.update_chosen_test_fee())
        HoverButton(edit_fee_row, text="Update Rate", command=self.update_chosen_test_fee, bg=COLORS["navy"], hover_bg=COLORS["navy_deep"], font=("Segoe UI", 8, "bold"), padx=10, pady=4, sound=self.sound).pack(side="left", padx=4)

        bill = GlassCard(right, title="Billing, Discount & Save", accent=COLORS["green"], padx=14, pady=12)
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

        self.var_disc.trace_add("write", on_disc_or_total_change)
        ent_paid.bind("<KeyRelease>", lambda _e: setattr(self, "_user_edited_paid", True))
        self._recalc_billing = on_disc_or_total_change

        btn_row = tk.Frame(bill, bg=COLORS["card_bg"])
        btn_row.pack(fill="x", pady=(10, 0))
        HoverButton(btn_row, text="Save & Enter Results ->", command=lambda: self.save_order(open_results=True), bg=COLORS["navy"], hover_bg=COLORS["navy_deep"], sound=self.sound).pack(side="right", padx=(8, 0))
        HoverButton(btn_row, text="Save & Print Receipt", command=lambda: self.save_order(print_slip=True), bg=COLORS["teal"], hover_bg="#0F766E", sound=self.sound).pack(side="right")

        self.filter_booking_tests()

    def open_quick_add_doctor_modal(self):
        self.sound.play("click")
        win = tk.Toplevel(self)
        apply_window_icon(win, "app_icon.ico")
        win.title("Quick Add Referring Doctor")
        win.geometry("420x360")
        win.configure(bg="#FFFFFF")
        win.transient(self)

        hdr = tk.Frame(win, bg=COLORS["navy_deep"], padx=16, pady=10)
        hdr.pack(fill="x")
        tk.Label(hdr, text="Add New Referring Doctor", font=("Segoe UI", 11, "bold"), bg=COLORS["navy_deep"], fg="#FFFFFF").pack(anchor="w")

        frm = tk.Frame(win, bg="#FFFFFF", padx=18, pady=14)
        frm.pack(fill="both", expand=True)
        vn = tk.StringVar()
        vq = tk.StringVar(value="MBBS")
        vs = tk.StringVar()
        vc = tk.StringVar()
        vp = tk.StringVar()
        vcm = tk.StringVar(value="10")

        for r, (lbl, var) in enumerate([
            ("Doctor Name *:", vn),
            ("Qualification:", vq),
            ("Specialty:", vs),
            ("Clinic / Hospital:", vc),
            ("Phone:", vp),
            ("Commission (%):", vcm),
        ]):
            tk.Label(frm, text=lbl, font=("Segoe UI", 9, "bold"), bg="#FFFFFF").grid(row=r, column=0, sticky="w", pady=5)
            ttk.Entry(frm, textvariable=var, width=28).grid(row=r, column=1, pady=5, padx=8)

        def save_q():
            try:
                save_doctor_record(None, vn.get(), vs.get(), vp.get(), qualification=vq.get(), clinic_name=vc.get(), commission_pct=float(vcm.get() or 0), actor=self.current_user["username"])
                self.reload_doctors()
                self.var_ref.set(vn.get().strip())
                self.refresh_doctors_table()
                self.sound.play("success")
                win.destroy()
            except Exception as ex:
                self.sound.play("error")
                messagebox.showerror("Error", str(ex), parent=win)

        HoverButton(frm, text="Save & Select Doctor", command=save_q, bg=COLORS["teal"], hover_bg="#0F766E", sound=self.sound).grid(row=7, column=1, sticky="e", pady=12)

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
            if q in r["test_name"].lower() or q in (r["test_code"] or "").lower() or q in (r["category"] or "").lower():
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
            messagebox.showwarning("Select Test", "Pehle selected tests list mein se koi test select karein.")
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

        lab_no_val = self.var_lab_no.get().strip()
        ref = self.var_ref.get().strip() or "Self"
        conn = get_conn()
        cur = conn.cursor()
        cur.execute("INSERT OR IGNORE INTO doctors (name, status, created_at) VALUES (?, 'Active', ?)", (ref, datetime.now().strftime("%Y-%m-%d %H:%M:%S")))
        cur.execute(
            """
            INSERT INTO lab_orders (lab_no, patient_name, age_text, gender, phone, ref_by, specimen,
                collection_date, reporting_date, total_fee, discount, paid_amount, status, created_by, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending', ?, ?)
            """,
            (
                lab_no_val,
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

        log_activity("booking", f"New Booking: {lab_no_val} - {pname}", f"{len(self.selected_tests)} tests | Ref: {ref}", self.current_user["username"])
        self.sound.play("success")
        saved_items = list(self.selected_tests)
        self.selected_tests = []
        self.var_disc.set("0")
        self.lbl_edit_test_name.config(text="None")
        self.var_item_fee.set("0")
        self.refresh_chosen_tests()
        self.var_pname.set("")
        self.var_phone.set("")
        self.var_lab_no.set(next_lab_no())
        self.reload_doctors()
        self.refresh_history()
        self._update_alerts_badge()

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

        top_card = GlassCard(tab, accent=COLORS["navy"], padx=16, pady=12)
        top_card.pack(fill="x", pady=(0, 10))
        top = tk.Frame(top_card, bg=COLORS["card_bg"])
        top.pack(fill="x")

        self.lbl_res_header = tk.Label(
            top,
            text="Select a patient from 'Reports History' or book a new patient.",
            font=("Segoe UI", 11, "bold"),
            bg=COLORS["card_bg"],
            fg=COLORS["text_dark"],
        )
        self.lbl_res_header.pack(side="left")

        HoverButton(top, text="Save & Generate PDF Report", command=self.save_and_print_report, bg=COLORS["navy"], hover_bg=COLORS["navy_deep"], sound=self.sound).pack(side="right", padx=(8, 0))
        HoverButton(top, text="Save Results Only", command=self.save_results_only, bg=COLORS["teal"], hover_bg="#0F766E", sound=self.sound).pack(side="right", padx=(8, 0))
        HoverButton(top, text="Copy WhatsApp Summary", command=self.copy_whatsapp_summary, bg="#059669", hover_bg="#047857", sound=self.sound).pack(side="right")

        self.lbl_res_progress = tk.Label(top_card, text="Entry Progress: 0 / 0 parameters filled", font=("Consolas", 9, "bold"), bg=COLORS["card_bg"], fg=COLORS["teal"])
        self.lbl_res_progress.pack(anchor="w", pady=(8, 0))

        form_card = GlassCard(tab, padx=12, pady=12)
        form_card.pack(fill="both", expand=True)

        canvas = tk.Canvas(form_card, bg="#FFFFFF", highlightthickness=0)
        scrollbar = ttk.Scrollbar(form_card, orient="vertical", command=canvas.yview)
        self.res_form_frame = tk.Frame(canvas, bg="#FFFFFF", padx=10, pady=8)
        self.res_form_frame.bind("<Configure>", lambda _e: canvas.configure(scrollregion=canvas.bbox("all")))
        canvas.create_window((0, 0), window=self.res_form_frame, anchor="nw")
        canvas.configure(yscrollcommand=scrollbar.set)
        canvas.pack(side="left", fill="both", expand=True)
        scrollbar.pack(side="right", fill="y")

    def _update_result_progress(self):
        tot = len(self.result_entries)
        filled = sum(1 for v, _f in self.result_entries.values() if v.get().strip())
        abn = sum(1 for _v, f in self.result_entries.values() if f.get().strip() in ("HIGH", "LOW", "ABNORMAL"))
        self.lbl_res_progress.configure(text=f"Entry Progress: {filled} / {tot} parameters filled   |   Flagged Alerts: {abn}")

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
            tk.Label(self.res_form_frame, text=h, font=("Segoe UI", 9, "bold"), bg="#EAF2FB", fg=COLORS["navy_deep"], padx=10, pady=7).grid(row=0, column=c, padx=4, pady=4, sticky="ew")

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
                    bg="#EFF6FF",
                    fg=COLORS["navy_deep"],
                    anchor="w",
                    pady=6,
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
                self._update_result_progress()

            var_val.trace_add("write", auto_flag)
            var_flag.trace_add("write", lambda *_: self._update_result_progress())
            self.result_entries[r["id"]] = (var_val, var_flag)
            grid_row += 1

        for i, w_ent in enumerate(entry_widgets):
            if i + 1 < len(entry_widgets):
                nxt = entry_widgets[i + 1]
                w_ent.bind("<Return>", lambda _e, target=nxt: (target.focus_set(), "break"))

        self._update_result_progress()

    def copy_whatsapp_summary(self):
        if not self.current_result_order_id:
            return
        conn = get_conn()
        o = conn.execute("SELECT * FROM lab_orders WHERE id = ?", (self.current_result_order_id,)).fetchone()
        s = conn.execute("SELECT lab_name, phone FROM lab_settings WHERE id = 1").fetchone()
        res_rows = conn.execute("SELECT test_name, param_name, result_value, unit, flag FROM order_results WHERE order_id = ? ORDER BY test_id, sort_order", (self.current_result_order_id,)).fetchall()
        conn.close()
        if not o:
            return
        net = max(0.0, float(o["total_fee"] or 0) - float(o["discount"] or 0))
        due = max(0.0, net - float(o["paid_amount"] or 0))
        lines = [
            f"*{s['lab_name']}*",
            f"Lab ID: {o['lab_no']} | Date: {o['reporting_date']}",
            f"Patient: {o['patient_name']} ({o['age_text']}/{o['gender']})",
            f"Ref By: {o['ref_by']} | Status: {o['status']}",
            "",
        ]
        for r in res_rows:
            val = r["result_value"] or "Pending"
            fl = f" [{r['flag']}]" if r["flag"] else ""
            lines.append(f"- {r['param_name']}: {val} {r['unit'] or ''}{fl}".strip())
        lines.append("")
        lines.append(f"Net Fee: Rs. {net:,.0f} | Paid: Rs. {float(o['paid_amount'] or 0):,.0f} | Due: Rs. {due:,.0f}")
        self.clipboard_clear()
        self.clipboard_append("\n".join(lines))
        self.sound.play("success")
        messagebox.showinfo("Copied for WhatsApp", "Patient report summary clipboard par copy ho gaya hai! Ab WhatsApp mein paste karein.")

    def save_results_only(self):
        if not self.current_result_order_id:
            return
        conn = get_conn()
        cur = conn.cursor()
        for res_id, (v_val, v_flag) in self.result_entries.items():
            cur.execute("UPDATE order_results SET result_value = ?, flag = ? WHERE id = ?", (v_val.get().strip(), v_flag.get().strip(), res_id))
        cur.execute("UPDATE lab_orders SET status = 'Completed' WHERE id = ?", (self.current_result_order_id,))
        o = cur.execute("SELECT lab_no, patient_name FROM lab_orders WHERE id = ?", (self.current_result_order_id,)).fetchone()
        conn.commit()
        conn.close()
        if o:
            log_activity("result", f"Results Saved: {o['lab_no']}", o["patient_name"], self.current_user["username"])
        self.refresh_history()
        self._update_alerts_badge()
        self.sound.play("success")
        messagebox.showinfo("Saved", "Results save ho gaye hain!")

    def save_and_print_report(self):
        if not self.current_result_order_id:
            return
        self.save_results_only()
        pdf_path = os.path.join(REPORTS_DIR, f"Lab_Report_{self.current_result_order_id}.pdf")
        generate_lab_report_pdf(self.current_result_order_id, pdf_path)
        open_file(pdf_path)

    # ---------------- TAB 3: PATIENTS & PENDING DUES COLLECTOR ----------------
    def build_patients_tab(self):
        tab = self.pages["patients"]

        top_card = GlassCard(tab, title="Patients Directory & Balance Recovery", subtitle="View grouped patient visits, outstanding dues, collect balance, or re-book", accent=COLORS["teal"], padx=16, pady=12)
        top_card.pack(fill="x", pady=(0, 10))
        bar = tk.Frame(top_card, bg=COLORS["card_bg"])
        bar.pack(fill="x")

        self.var_pat_search = tk.StringVar()
        self.var_pat_dues_only = tk.IntVar(value=0)
        self.var_pat_search.trace_add("write", lambda *_a: self.refresh_patients_table())

        tk.Label(bar, text="Search Patient / Phone / Lab ID:", font=("Segoe UI", 9, "bold"), bg=COLORS["card_bg"]).pack(side="left")
        ttk.Entry(bar, textvariable=self.var_pat_search, width=28).pack(side="left", padx=8)
        ttk.Checkbutton(bar, text="Show Pending Dues Only", variable=self.var_pat_dues_only, command=self.refresh_patients_table).pack(side="left", padx=8)

        HoverButton(bar, text="Collect Due Payment", command=self.open_collect_payment_for_patient, bg="#059669", hover_bg="#047857", sound=self.sound).pack(side="right", padx=(6, 0))
        HoverButton(bar, text="Open Latest Results", command=self.open_selected_patient_order, bg=COLORS["teal"], hover_bg="#0F766E", sound=self.sound).pack(side="right", padx=(6, 0))
        HoverButton(bar, text="Re-Book Patient", command=self.rebook_selected_patient, bg=COLORS["navy"], hover_bg=COLORS["navy_deep"], sound=self.sound).pack(side="right")

        tbl_card = GlassCard(tab, padx=12, pady=12)
        tbl_card.pack(fill="both", expand=True)
        cols = ("latest_id", "name", "phone", "age_sex", "visits", "last_visit", "ref_by", "billed", "paid", "due")
        self.tree_patients = ttk.Treeview(tbl_card, columns=cols, show="headings")
        for c, w, lbl in [
            ("latest_id", 48, "ID"),
            ("name", 200, "PATIENT NAME"),
            ("phone", 120, "PHONE"),
            ("age_sex", 100, "AGE / SEX"),
            ("visits", 65, "VISITS"),
            ("last_visit", 100, "LAST VISIT"),
            ("ref_by", 160, "LAST DOCTOR"),
            ("billed", 100, "TOTAL BILLED"),
            ("paid", 100, "PAID"),
            ("due", 100, "PENDING DUE"),
        ]:
            self.tree_patients.heading(c, text=lbl)
            self.tree_patients.column(c, width=w)
        self.tree_patients.pack(fill="both", expand=True)
        self.tree_patients.bind("<Double-1>", lambda _e: self.open_selected_patient_order())
        self.refresh_patients_table()

    def refresh_patients_table(self):
        for i in self.tree_patients.get_children():
            self.tree_patients.delete(i)
        rows = get_patients_summary(self.var_pat_search.get(), bool(self.var_pat_dues_only.get()))
        for p in rows:
            self.tree_patients.insert(
                "",
                "end",
                values=(
                    p["latest_order_id"],
                    p["patient_name"],
                    p["phone"],
                    f"{p['age_text']} / {p['gender']}",
                    p["visits"],
                    p["last_visit"],
                    p["ref_by"],
                    f"Rs. {p['total_billed']:,.0f}",
                    f"Rs. {p['total_paid']:,.0f}",
                    f"Rs. {p['pending_due']:,.0f}",
                ),
            )

    def open_selected_patient_order(self):
        sel = self.tree_patients.selection()
        if not sel:
            return
        oid = int(self.tree_patients.item(sel[0], "values")[0])
        self.load_order_for_results(oid)
        self.switch_page("results")

    def rebook_selected_patient(self):
        sel = self.tree_patients.selection()
        if not sel:
            return
        vals = self.tree_patients.item(sel[0], "values")
        age_sex = str(vals[3]).split("/")
        self.var_pname.set(vals[1])
        self.var_phone.set("" if vals[2] == "-" else vals[2])
        if len(age_sex) >= 1:
            self.var_age.set(age_sex[0].strip())
        if len(age_sex) >= 2:
            self.var_gender.set(age_sex[1].strip())
        self.var_ref.set(vals[6])
        self.switch_page("booking")

    def open_collect_payment_for_patient(self):
        sel = self.tree_patients.selection()
        if not sel:
            messagebox.showwarning("Select Patient", "Pehle list mein se koi patient select karein.")
            return
        oid = int(self.tree_patients.item(sel[0], "values")[0])
        self._open_payment_dialog(oid)

    def _open_payment_dialog(self, order_id):
        conn = get_conn()
        o = conn.execute("SELECT * FROM lab_orders WHERE id = ?", (int(order_id),)).fetchone()
        conn.close()
        if not o:
            return
        tot = float(o["total_fee"] or 0)
        disc = float(o["discount"] or 0)
        paid = float(o["paid_amount"] or 0)
        net = max(0.0, tot - disc)
        due = max(0.0, net - paid)

        win = tk.Toplevel(self)
        apply_window_icon(win, "app_icon.ico")
        win.title(f"Collect Payment - {o['lab_no']}")
        win.geometry("400x300")
        win.configure(bg="#FFFFFF")
        win.transient(self)

        hdr = tk.Frame(win, bg=COLORS["navy_deep"], padx=16, pady=10)
        hdr.pack(fill="x")
        tk.Label(hdr, text=f"Payment Collection: {o['patient_name']}", font=("Segoe UI", 11, "bold"), bg=COLORS["navy_deep"], fg="#FFFFFF").pack(anchor="w")
        tk.Label(hdr, text=f"Lab ID: {o['lab_no']} | Net: Rs. {net:,.0f} | Current Due: Rs. {due:,.0f}", font=("Segoe UI", 8), bg=COLORS["navy_deep"], fg="#BFDBFE").pack(anchor="w")

        frm = tk.Frame(win, bg="#FFFFFF", padx=18, pady=16)
        frm.pack(fill="both", expand=True)
        v_disc = tk.StringVar(value=f"{disc:.0f}")
        v_add = tk.StringVar(value=f"{due:.0f}")

        tk.Label(frm, text="Total Fee:", font=("Segoe UI", 9, "bold"), bg="#FFFFFF").grid(row=0, column=0, sticky="w", pady=5)
        tk.Label(frm, text=f"Rs. {tot:,.0f}", font=("Consolas", 10, "bold"), bg="#FFFFFF", fg=COLORS["navy"]).grid(row=0, column=1, sticky="w", padx=8)

        tk.Label(frm, text="Discount (Rs.):", font=("Segoe UI", 9, "bold"), bg="#FFFFFF").grid(row=1, column=0, sticky="w", pady=5)
        ttk.Entry(frm, textvariable=v_disc, width=18).grid(row=1, column=1, pady=5, padx=8)

        tk.Label(frm, text="Receive Cash Now:", font=("Segoe UI", 9, "bold"), bg="#FFFFFF").grid(row=2, column=0, sticky="w", pady=5)
        ttk.Entry(frm, textvariable=v_add, width=18).grid(row=2, column=1, pady=5, padx=8)

        def save_pay():
            try:
                rem = record_order_payment(order_id, float(v_add.get() or 0), float(v_disc.get() or 0), actor=self.current_user["username"])
                self.refresh_patients_table()
                self.refresh_history()
                self._update_alerts_badge()
                self.sound.play("success")
                win.destroy()
                messagebox.showinfo("Payment Saved", f"Payment record ho gayi! Remaining Due: Rs. {rem:,.0f}")
            except Exception as ex:
                self.sound.play("error")
                messagebox.showerror("Error", str(ex), parent=win)

        HoverButton(frm, text="Save Payment", command=save_pay, bg="#059669", hover_bg="#047857", sound=self.sound).grid(row=4, column=1, sticky="e", pady=14)

    # ---------------- TAB 4: HISTORY & CASH ----------------
    def build_history_tab(self):
        tab = self.pages["history"]

        top_card = GlassCard(tab, accent=COLORS["navy"], padx=16, pady=12)
        top_card.pack(fill="x", pady=(0, 10))
        top = tk.Frame(top_card, bg=COLORS["card_bg"])
        top.pack(fill="x")

        self.var_hist_search = tk.StringVar()
        self.var_hist_search.trace_add("write", lambda *_a: self.refresh_history())
        tk.Label(top, text="Search (Name / Lab ID / Doctor):", font=("Segoe UI", 9, "bold"), bg=COLORS["card_bg"]).pack(side="left")
        ttk.Entry(top, textvariable=self.var_hist_search, width=25).pack(side="left", padx=8)

        HoverButton(top, text="Open / Edit Results", command=self.open_selected_history, bg=COLORS["teal"], hover_bg="#0F766E", sound=self.sound).pack(side="left", padx=3)
        HoverButton(top, text="Print PDF Report", command=self.print_selected_history, bg=COLORS["navy"], hover_bg=COLORS["navy_deep"], sound=self.sound).pack(side="left", padx=3)
        HoverButton(top, text="80mm Receipt", command=self.print_selected_receipt, bg="#0284C7", hover_bg="#0369A1", sound=self.sound).pack(side="left", padx=3)
        HoverButton(top, text="Collect Due", command=self.collect_selected_history_due, bg="#059669", hover_bg="#047857", sound=self.sound).pack(side="left", padx=3)
        HoverButton(top, text="Export CSV", command=self.export_history_csv, bg="#475569", hover_bg="#334155", sound=self.sound).pack(side="right", padx=(4, 0))
        HoverButton(top, text="Backup DB", command=self.do_backup, bg=COLORS["navy_deep"], hover_bg="#0B3B66", sound=self.sound).pack(side="right")

        self.lbl_cash_summary = tk.Label(top_card, text="", font=("Consolas", 10, "bold"), bg=COLORS["card_bg"], fg=COLORS["navy_deep"])
        self.lbl_cash_summary.pack(anchor="w", pady=(10, 0))

        tbl_card = GlassCard(tab, padx=12, pady=12)
        tbl_card.pack(fill="both", expand=True)
        cols = ("id", "lab_no", "date", "patient", "ref", "total", "paid", "status", "user")
        self.tree_hist = ttk.Treeview(tbl_card, columns=cols, show="headings")
        for c, w in [("id", 45), ("lab_no", 80), ("date", 105), ("patient", 210), ("ref", 180), ("total", 80), ("paid", 80), ("status", 95), ("user", 85)]:
            self.tree_hist.heading(c, text=c.upper())
            self.tree_hist.column(c, width=w)
        self.tree_hist.pack(fill="both", expand=True)
        self.tree_hist.bind("<Double-1>", lambda _e: self.open_selected_history())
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
            net = max(0.0, float(r["total_fee"] or 0) - float(r["discount"] or 0))
            tot_sale += net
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
                        f"{net:.0f}",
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

    def print_selected_receipt(self):
        sel = self.tree_hist.selection()
        if not sel:
            return
        oid = int(self.tree_hist.item(sel[0], "values")[0])
        slip_path = os.path.join(REPORTS_DIR, f"Receipt_{oid}.pdf")
        generate_receipt_pdf(oid, slip_path)
        open_file(slip_path)

    def collect_selected_history_due(self):
        sel = self.tree_hist.selection()
        if not sel:
            messagebox.showwarning("Select Order", "Pehle history table mein se koi order select karein.")
            return
        oid = int(self.tree_hist.item(sel[0], "values")[0])
        self._open_payment_dialog(oid)

    def export_history_csv(self):
        path = filedialog.asksaveasfilename(defaultextension=".csv", filetypes=[("CSV Files", "*.csv")], initialfile=f"Pathology_Ledger_{datetime.now().strftime('%Y%m%d')}.csv")
        if not path:
            return
        conn = get_conn()
        rows = conn.execute("SELECT * FROM lab_orders ORDER BY id DESC").fetchall()
        conn.close()
        with open(path, "w", newline="", encoding="utf-8") as f:
            w = csv.writer(f)
            w.writerow(["ID", "Lab No", "Patient", "Age", "Gender", "Phone", "Doctor", "Specimen", "Collection Date", "Reporting Date", "Gross Fee", "Discount", "Paid", "Status"])
            for r in rows:
                w.writerow([r["id"], r["lab_no"], r["patient_name"], r["age_text"], r["gender"], r["phone"], r["ref_by"], r["specimen"], r["collection_date"], r["reporting_date"], r["total_fee"], r["discount"], r["paid_amount"], r["status"]])
        self.sound.play("success")
        messagebox.showinfo("Exported", f"Ledger CSV save ho gaya:\n{path}")

    def do_backup(self):
        dest = backup_database()
        self.sound.play("success")
        messagebox.showinfo("Backup Done", f"Database safely backed up to:\n{dest}")

    # ---------------- TAB 5: TEST CATALOG ----------------
    def build_tests_tab(self):
        tab = self.pages["tests"]

        left = GlassCard(tab, title="All Lab Tests (Click to Edit)", accent=COLORS["teal"], padx=12, pady=12)
        left.pack(side="left", fill="y", padx=(0, 12))
        self.tree_all_tests = ttk.Treeview(left, columns=("id", "code", "name", "fee"), show="headings", height=18)
        for c, w in [("id", 40), ("code", 85), ("name", 210), ("fee", 65)]:
            self.tree_all_tests.heading(c, text=c.upper())
            self.tree_all_tests.column(c, width=w)
        self.tree_all_tests.pack(fill="both", expand=True)
        self.tree_all_tests.bind("<<TreeviewSelect>>", lambda _e: self.load_test_editor())
        if self.is_admin:
            HoverButton(left, text="+ Create New Test", command=self.clear_test_editor, bg=COLORS["teal"], hover_bg="#0F766E", sound=self.sound).pack(fill="x", pady=(8, 0))

        right = GlassCard(tab, title="Test & Parameters Builder", accent=COLORS["navy"], padx=16, pady=14)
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

        tk.Label(right, text="Test Parameters (Parameter | Unit | Normal Range | Min | Max):", font=("Segoe UI", 9, "bold"), bg=COLORS["card_bg"], fg=COLORS["navy_deep"]).pack(anchor="w", pady=(12, 4))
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
            HoverButton(p_add, text="+ Add", command=self.add_param_row, bg=COLORS["teal"], hover_bg="#0F766E", font=("Segoe UI", 8, "bold"), padx=10, pady=4, sound=self.sound).pack(side="left", padx=4)
            HoverButton(p_add, text="- Del", command=self.del_param_row, bg="#DC2626", hover_bg="#B91C1C", font=("Segoe UI", 8, "bold"), padx=10, pady=4, sound=self.sound).pack(side="left", padx=2)
            HoverButton(right, text="SAVE TEST TO DATABASE", command=self.save_test_definition, bg=COLORS["navy"], hover_bg=COLORS["navy_deep"], sound=self.sound).pack(anchor="e", pady=10)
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

    # ---------------- TAB 6: FULL REFERRING DOCTORS CRM & PROFILING ----------------
    def build_doctors_tab(self):
        tab = self.pages["doctors"]

        left = GlassCard(tab, title="Doctors & Professionals Directory", subtitle="Search, filter & click any doctor to open full profile", accent=COLORS["navy"], padx=12, pady=12)
        left.pack(side="left", fill="both", expand=True, padx=(0, 12))

        fbar = tk.Frame(left, bg=COLORS["card_bg"])
        fbar.pack(fill="x", pady=(0, 8))
        self.var_doc_search = tk.StringVar()
        self.var_doc_status_filter = tk.StringVar(value="All")
        self.var_doc_search.trace_add("write", lambda *_a: self.refresh_doctors_table())
        ttk.Entry(fbar, textvariable=self.var_doc_search, width=22).pack(side="left", padx=(0, 6))
        cmb_st = ttk.Combobox(fbar, textvariable=self.var_doc_status_filter, values=["All", "Active", "VIP", "On Leave"], width=10, state="readonly")
        cmb_st.pack(side="left")
        cmb_st.bind("<<ComboboxSelected>>", lambda _e: self.refresh_doctors_table())

        HoverButton(fbar, text="+ New Doctor", command=self.clear_doctor_form, bg=COLORS["teal"], hover_bg="#0F766E", font=("Segoe UI", 8, "bold"), padx=10, pady=4, sound=self.sound).pack(side="right")

        cols = ("id", "name", "specialty", "clinic", "refs", "billed", "comm", "status")
        self.tree_doctors = ttk.Treeview(left, columns=cols, show="headings", height=16)
        for c, w, lbl in [
            ("id", 38, "ID"),
            ("name", 170, "DOCTOR NAME"),
            ("specialty", 125, "SPECIALTY"),
            ("clinic", 135, "CLINIC / HOSPITAL"),
            ("refs", 55, "REFS"),
            ("billed", 90, "BILLED"),
            ("comm", 85, "COMM."),
            ("status", 70, "STATUS"),
        ]:
            self.tree_doctors.heading(c, text=lbl)
            self.tree_doctors.column(c, width=w)
        self.tree_doctors.pack(fill="both", expand=True)
        self.tree_doctors.bind("<<TreeviewSelect>>", lambda _e: self.select_doctor_row())

        bot = tk.Frame(left, bg=COLORS["card_bg"], pady=6)
        bot.pack(fill="x")
        HoverButton(bot, text="Export Doctors CSV", command=self.export_doctors_csv, bg="#475569", hover_bg="#334155", font=("Segoe UI", 8, "bold"), pady=4, sound=self.sound).pack(side="left")
        HoverButton(bot, text="Delete Selected", command=self.delete_doctor_item, bg="#DC2626", hover_bg="#B91C1C", font=("Segoe UI", 8, "bold"), pady=4, sound=self.sound).pack(side="right")

        right_col = tk.Frame(tab, bg=COLORS["bg_canvas"], width=480)
        right_col.pack(side="right", fill="y")
        right_col.pack_propagate(False)

        self.doc_profile_hero = HeroGlowCard(right_col, title="Selected Doctor Profile & Commission", accent=COLORS["teal"], has_ring=False, height=112)
        self.doc_profile_hero.pack(fill="x", pady=(0, 10))
        self.doc_profile_hero.set_data(0, prefix="Rs. ", subtitle="Select a doctor on the left to inspect referrals", badge_text="0 REFS")

        editor = GlassCard(right_col, title="Doctor Profile Setup / Editor", accent=COLORS["navy"], padx=14, pady=10)
        editor.pack(fill="x", pady=(0, 10))

        self.edit_doc_id = None
        self.vd_name = tk.StringVar()
        self.vd_qual = tk.StringVar()
        self.vd_spec = tk.StringVar()
        self.vd_clinic = tk.StringVar()
        self.vd_city = tk.StringVar()
        self.vd_phone = tk.StringVar()
        self.vd_email = tk.StringVar()
        self.vd_pmdc = tk.StringVar()
        self.vd_comm = tk.StringVar(value="10")
        self.vd_status = tk.StringVar(value="Active")
        self.vd_notes = tk.StringVar()

        eg = tk.Frame(editor, bg=COLORS["card_bg"])
        eg.pack(fill="x")
        fields = [
            ("Doctor Name *:", self.vd_name, "Qualification:", self.vd_qual),
            ("Specialty:", self.vd_spec, "Clinic / Hospital:", self.vd_clinic),
            ("Phone:", self.vd_phone, "City:", self.vd_city),
            ("PMDC / Reg No:", self.vd_pmdc, "Email:", self.vd_email),
            ("Commission (%):", self.vd_comm, "Notes:", self.vd_notes),
        ]
        for r, (l1, v1, l2, v2) in enumerate(fields):
            tk.Label(eg, text=l1, font=("Segoe UI", 8, "bold"), bg=COLORS["card_bg"]).grid(row=r, column=0, sticky="w", pady=3)
            ttk.Entry(eg, textvariable=v1, width=20).grid(row=r, column=1, pady=3, padx=(4, 10))
            tk.Label(eg, text=l2, font=("Segoe UI", 8, "bold"), bg=COLORS["card_bg"]).grid(row=r, column=2, sticky="w", pady=3)
            ttk.Entry(eg, textvariable=v2, width=20).grid(row=r, column=3, pady=3, padx=(4, 0))

        tk.Label(eg, text="Status:", font=("Segoe UI", 8, "bold"), bg=COLORS["card_bg"]).grid(row=5, column=0, sticky="w", pady=4)
        ttk.Combobox(eg, textvariable=self.vd_status, values=["Active", "VIP", "On Leave"], width=18, state="readonly").grid(row=5, column=1, pady=4, padx=(4, 10))

        ebtns = tk.Frame(eg, bg=COLORS["card_bg"])
        ebtns.grid(row=5, column=2, columnspan=2, sticky="e", pady=4)
        HoverButton(ebtns, text="Save Doctor Profile", command=self.save_doctor_item, bg=COLORS["navy"], hover_bg=COLORS["navy_deep"], font=("Segoe UI", 8, "bold"), padx=12, pady=5, sound=self.sound).pack(side="right", padx=(6, 0))
        HoverButton(ebtns, text="Clear", command=self.clear_doctor_form, bg="#64748B", hover_bg="#475569", font=("Segoe UI", 8, "bold"), padx=10, pady=5, sound=self.sound).pack(side="right")

        ref_card = GlassCard(right_col, title="Referred Patients History (Double-Click to Open)", accent=COLORS["green"], padx=12, pady=10)
        ref_card.pack(fill="both", expand=True)
        self.tree_doc_orders = ttk.Treeview(ref_card, columns=("id", "lab_no", "date", "patient", "net", "status"), show="headings", height=6)
        for c, w, lbl in [("id", 35, "ID"), ("lab_no", 70, "LAB"), ("date", 85, "DATE"), ("patient", 130, "PATIENT"), ("net", 70, "FEE"), ("status", 70, "STATUS")]:
            self.tree_doc_orders.heading(c, text=lbl)
            self.tree_doc_orders.column(c, width=w)
        self.tree_doc_orders.pack(fill="both", expand=True)
        self.tree_doc_orders.bind("<Double-1>", lambda _e: self._open_doctor_order())

        self.refresh_doctors_table()

    def _open_doctor_order(self):
        sel = self.tree_doc_orders.selection()
        if not sel:
            return
        oid = int(self.tree_doc_orders.item(sel[0], "values")[0])
        self.load_order_for_results(oid)
        self.switch_page("results")

    def _select_doctor_by_id(self, doc_id):
        self.refresh_doctors_table()
        for item in self.tree_doctors.get_children():
            vals = self.tree_doctors.item(item, "values")
            if int(vals[0]) == int(doc_id):
                self.tree_doctors.selection_set(item)
                self.tree_doctors.see(item)
                self.select_doctor_row()
                break

    def refresh_doctors_table(self):
        for i in self.tree_doctors.get_children():
            self.tree_doctors.delete(i)
        rows = get_all_doctors(self.var_doc_search.get(), self.var_doc_status_filter.get())
        for d in rows:
            self.tree_doctors.insert(
                "",
                "end",
                values=(
                    d["id"],
                    d["name"],
                    d["specialty"] or "-",
                    d["clinic_name"] or "-",
                    d["referral_count"],
                    f"Rs. {d['total_billed']:,.0f}",
                    f"Rs. {d['commission_earned']:,.0f}",
                    d["status"] or "Active",
                ),
            )
        self.reload_doctors()

    def clear_doctor_form(self):
        self.edit_doc_id = None
        self.vd_name.set("")
        self.vd_qual.set("")
        self.vd_spec.set("")
        self.vd_clinic.set("")
        self.vd_city.set("")
        self.vd_phone.set("")
        self.vd_email.set("")
        self.vd_pmdc.set("")
        self.vd_comm.set("10")
        self.vd_status.set("Active")
        self.vd_notes.set("")
        for i in self.tree_doc_orders.get_children():
            self.tree_doc_orders.delete(i)
        self.doc_profile_hero.set_data(0, prefix="Rs. ", subtitle="Creating new doctor profile", badge_text="NEW")

    def select_doctor_row(self):
        sel = self.tree_doctors.selection()
        if not sel:
            return
        did = int(self.tree_doctors.item(sel[0], "values")[0])
        prof = get_doctor_profile(did)
        if not prof:
            return
        self.edit_doc_id = did
        self.vd_name.set(prof.get("name") or "")
        self.vd_qual.set(prof.get("qualification") or "")
        self.vd_spec.set(prof.get("specialty") or "")
        self.vd_clinic.set(prof.get("clinic_name") or "")
        self.vd_city.set(prof.get("city") or "")
        self.vd_phone.set(prof.get("phone") or "")
        self.vd_email.set(prof.get("email") or "")
        self.vd_pmdc.set(prof.get("pmdc_no") or "")
        self.vd_comm.set(str(prof.get("commission_pct") or 0))
        self.vd_status.set(prof.get("status") or "Active")
        self.vd_notes.set(prof.get("notes") or "")

        self.doc_profile_hero.set_data(
            prof["commission_earned"],
            prefix="Rs. ",
            subtitle=f"{prof['name']} | Billed: Rs. {prof['total_billed']:,.0f} ({prof.get('commission_pct', 0)}%)",
            badge_text=f"{prof['referral_count']} REFS",
        )

        for i in self.tree_doc_orders.get_children():
            self.tree_doc_orders.delete(i)
        for o in prof["orders"]:
            net = max(0.0, float(o.get("total_fee") or 0) - float(o.get("discount") or 0))
            self.tree_doc_orders.insert("", "end", values=(o["id"], o["lab_no"], o["reporting_date"], o["patient_name"], f"Rs. {net:,.0f}", o["status"]))

    def save_doctor_item(self):
        try:
            save_doctor_record(
                self.edit_doc_id,
                self.vd_name.get(),
                self.vd_spec.get(),
                self.vd_phone.get(),
                qualification=self.vd_qual.get(),
                clinic_name=self.vd_clinic.get(),
                city=self.vd_city.get(),
                email=self.vd_email.get(),
                pmdc_no=self.vd_pmdc.get(),
                commission_pct=float(self.vd_comm.get() or 0),
                status=self.vd_status.get(),
                notes=self.vd_notes.get(),
                actor=self.current_user["username"],
            )
            self.refresh_doctors_table()
            self.sound.play("success")
            messagebox.showinfo("Saved", "Doctor ka mukammal profile save/update ho gaya hai!")
        except Exception as ex:
            self.sound.play("error")
            messagebox.showerror("Error", str(ex))

    def delete_doctor_item(self):
        sel = self.tree_doctors.selection()
        if not sel:
            return
        did = int(self.tree_doctors.item(sel[0], "values")[0])
        try:
            delete_doctor_record(did, actor=self.current_user["username"])
            self.clear_doctor_form()
            self.refresh_doctors_table()
            self.sound.play("success")
        except Exception as ex:
            self.sound.play("error")
            messagebox.showwarning("Notice", str(ex))

    def export_doctors_csv(self):
        path = filedialog.asksaveasfilename(defaultextension=".csv", filetypes=[("CSV Files", "*.csv")], initialfile=f"Doctors_Commission_Report_{datetime.now().strftime('%Y%m%d')}.csv")
        if not path:
            return
        rows = get_all_doctors()
        with open(path, "w", newline="", encoding="utf-8") as f:
            w = csv.writer(f)
            w.writerow(["ID", "Doctor Name", "Qualification", "Specialty", "Clinic", "City", "Phone", "PMDC No", "Commission %", "Referrals", "Total Billed", "Commission Earned", "Status"])
            for d in rows:
                w.writerow([d["id"], d["name"], d.get("qualification", ""), d.get("specialty", ""), d.get("clinic_name", ""), d.get("city", ""), d.get("phone", ""), d.get("pmdc_no", ""), d.get("commission_pct", 0), d["referral_count"], d["total_billed"], d["commission_earned"], d.get("status", "Active")])
        self.sound.play("success")
        messagebox.showinfo("Exported", f"Doctors report save ho gaya:\n{path}")

    # ---------------- TAB 7: LAB BRANDING & MASTER SETUP DIAGNOSTICS ----------------
    def build_settings_tab(self):
        tab = self.pages["settings"]

        left = GlassCard(tab, title="Lab Name, Logo, Address, Letterhead & Signers", accent=COLORS["navy"], padx=18, pady=14)
        left.pack(side="left", fill="both", expand=True, padx=(0, 12))
        frm = tk.Frame(left, bg=COLORS["card_bg"])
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
            ("Report Footer Note:", self.vs_note),
            ("Top Margin (mm):", self.vs_top_margin),
            ("Monthly Target (Rs.):", self.vs_target),
        ]
        for idx, (lbl, var) in enumerate(rows):
            tk.Label(frm, text=lbl, font=("Segoe UI", 9, "bold"), bg=COLORS["card_bg"]).grid(row=idx, column=0, sticky="w", pady=4)
            ttk.Entry(frm, textvariable=var, width=46).grid(row=idx, column=1, pady=4, padx=8)

        HoverButton(frm, text="Browse...", command=self.browse_logo, bg=COLORS["teal"], hover_bg="#0F766E", font=("Segoe UI", 8, "bold"), padx=10, pady=4, sound=self.sound).grid(row=4, column=2, padx=4)
        ttk.Checkbutton(frm, text="Print Digital Letterhead Header", variable=self.vs_show_hdr).grid(row=8, column=1, sticky="w", pady=6)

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
            ttk.Entry(sub, textvariable=vn, width=20).pack(side="left", padx=(0, 6))
            ttk.Entry(sub, textvariable=vt, width=25).pack(side="left")
            self.signer_vars.append((vn, vt))

        if self.is_admin:
            HoverButton(frm, text="SAVE LAB SETTINGS", command=self.save_lab_settings, bg=COLORS["navy"], hover_bg=COLORS["navy_deep"], sound=self.sound).grid(row=13, column=1, sticky="e", pady=12)
        else:
            tk.Label(frm, text="Note: Sirf Admin lab settings change kar sakta hai.", fg="#DC2626", bg=COLORS["card_bg"]).grid(row=13, column=1, sticky="w", pady=12)

        right = GlassCard(tab, title="Master Setup Health & Backup", subtitle="Verify database integrity, PDF engine & restore backups", accent=COLORS["green"], padx=16, pady=14)
        right.pack(side="right", fill="y")
        self.txt_diag = tk.Text(right, width=40, height=18, font=("Consolas", 9), bg="#F4F8FD", fg=COLORS["text_dark"], relief="flat", padx=10, pady=10)
        self.txt_diag.pack(fill="both", expand=True, pady=(0, 10))

        dbtn = tk.Frame(right, bg=COLORS["card_bg"])
        dbtn.pack(fill="x")
        HoverButton(dbtn, text="Run Diagnostics", command=self.run_master_diagnostics, bg=COLORS["teal"], hover_bg="#0F766E", font=("Segoe UI", 8, "bold"), pady=5, sound=self.sound).pack(fill="x", pady=(0, 6))
        HoverButton(dbtn, text="Create Full Backup", command=self.do_backup, bg=COLORS["navy"], hover_bg=COLORS["navy_deep"], font=("Segoe UI", 8, "bold"), pady=5, sound=self.sound).pack(fill="x", pady=(0, 6))
        if self.is_admin:
            HoverButton(dbtn, text="Restore From Backup (.db)", command=self.do_restore, bg="#D97706", hover_bg="#B45309", font=("Segoe UI", 8, "bold"), pady=5, sound=self.sound).pack(fill="x")

        self.run_master_diagnostics(silent=True)

    def run_master_diagnostics(self, silent=False):
        d = get_system_diagnostics()
        c = d["counts"]
        lines = [
            "PATHOLOGY LAB PRO - MASTER DIAGNOSTICS",
            "======================================",
            f"SQLite Integrity : {d['integrity'].upper()}",
            f"Database Size    : {d['db_size_kb']} KB",
            f"Backups Stored   : {d['backups_count']} files",
            "",
            "--- RECORD COUNTS ---",
            f"Users            : {c['users']}",
            f"Doctors CRM      : {c['doctors']}",
            f"Test Catalog     : {c['test_catalog']}",
            f"Test Parameters  : {c['test_parameters']}",
            f"Lab Orders       : {c['lab_orders']}",
            f"Result Rows      : {c['order_results']}",
            f"License Keys     : {c['license_keys']}",
            f"Activity Logs    : {c['activity_logs']}",
            "",
            f"DB Location:\n{d['db_path']}",
        ]
        self.txt_diag.configure(state="normal")
        self.txt_diag.delete("1.0", "end")
        self.txt_diag.insert("1.0", "\n".join(lines))
        self.txt_diag.configure(state="disabled")
        if not silent:
            self.sound.play("success")
            messagebox.showinfo("Master Diagnostics", f"System Integrity: {d['integrity'].upper()}\nSab modules 100% ready hain!")

    def do_restore(self):
        p = filedialog.askopenfilename(filetypes=[("SQLite Backup", "*.db")])
        if not p:
            return
        if not messagebox.askyesno("Confirm Restore", "Current database ka automatic backup banakar selected file restore ki jayegi. Continue?"):
            return
        try:
            restore_database(p)
            self.refresh_dashboard()
            self.refresh_history()
            self.refresh_doctors_table()
            self.reload_test_catalog_tree()
            self.run_master_diagnostics(silent=True)
            self.sound.play("success")
            messagebox.showinfo("Restored", "Database successfully restore ho gaya!")
        except Exception as ex:
            self.sound.play("error")
            messagebox.showerror("Restore Failed", str(ex))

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
        log_activity("settings", "Lab Branding Updated", self.vs_name.get().strip(), self.current_user["username"])
        self.sound.play("success")
        messagebox.showinfo("Updated", "Lab ka naam, logo, address aur signers update ho gaye hain!")

    # ---------------- TAB 8: USERS & SECRET KEYS (ADMIN ONLY) ----------------
    def build_users_tab(self):
        tab = self.pages["users"]

        frm = GlassCard(tab, title="Staff Login IDs & Permissions", accent=COLORS["navy"], padx=16, pady=12)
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
        HoverButton(add_box, text="+ Add / Reset User", command=self.save_new_user, bg=COLORS["navy"], hover_bg=COLORS["navy_deep"], font=("Segoe UI", 8, "bold"), pady=5, sound=self.sound).pack(side="left", padx=8)

        self.tree_users = ttk.Treeview(frm, columns=("id", "username", "full_name", "role", "status"), show="headings", height=6)
        for c, w in [("id", 50), ("username", 140), ("full_name", 240), ("role", 110), ("status", 100)]:
            self.tree_users.heading(c, text=c.upper())
            self.tree_users.column(c, width=w)
        self.tree_users.pack(fill="both", expand=True)
        HoverButton(frm, text="Delete Selected User", command=self.delete_selected_user, bg="#DC2626", hover_bg="#B91C1C", font=("Segoe UI", 8, "bold"), pady=5, sound=self.sound).pack(anchor="e", pady=(8, 0))
        self.refresh_users_tree()

        lic = GlassCard(tab, title="Access Keys Quick Manager (Synced with SecretKeyGenerator)", accent=COLORS["teal"], padx=16, pady=12)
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
        HoverButton(lrow, text="Generate Key", command=self.quick_gen_key, bg=COLORS["teal"], hover_bg="#0F766E", font=("Segoe UI", 8, "bold"), pady=5, sound=self.sound).pack(side="left", padx=6)

        ttk.Entry(lrow, textvariable=self.vk_check, width=22).pack(side="right", padx=6)
        HoverButton(lrow, text="Verify Key", command=self.quick_verify_key, bg="#475569", hover_bg="#334155", font=("Segoe UI", 8, "bold"), pady=5, sound=self.sound).pack(side="right")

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
        subtitle_text="Hospital Clinical Diagnostic & Doctors CRM Suite",
        sound=sound,
        on_done=start_login,
        ico_name="app_icon.ico",
    ).mainloop()


if __name__ == "__main__":
    launch_app()
