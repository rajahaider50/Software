import secrets
from datetime import datetime, timedelta
import tkinter as tk
from tkinter import ttk, messagebox

from database import (
    init_db,
    get_conn,
    init_license_keys,
    list_license_keys,
    set_license_key_active,
    delete_license_key,
)
from ui_effects import (
    COLORS,
    SoundEngine,
    SplashScreen,
    HoverButton,
    GlassCard,
    LivePulseCanvas,
    HeroGlowCard,
    apply_window_icon,
    configure_modern_ttk_style,
    load_icon,
)


def generate_custom_duration_key(days: int, hours: int, label: str = "", created_by: str = "owner_secret"):
    d_int = max(0, int(days))
    h_int = max(0, int(hours))
    if d_int == 0 and h_int == 0:
        raise ValueError("Kam az kam 1 Day ya 1 Hour dein.")

    now_dt = datetime.now()
    exp_dt = now_dt + timedelta(days=d_int, hours=h_int)
    total_days_label = max(1, d_int + (1 if h_int > 0 and d_int == 0 else 0))

    p1 = secrets.token_hex(2).upper()
    p2 = secrets.token_hex(2).upper()
    key_str = f"LAB-{total_days_label}D-{p1}-{p2}"

    conn = get_conn()
    cur = conn.cursor()
    cur.execute(
        """
        INSERT INTO license_keys (license_key, label, days_valid, expires_at, is_active, created_by, created_at)
        VALUES (?, ?, ?, ?, 1, ?, ?)
        """,
        (
            key_str,
            (label or "").strip(),
            total_days_label,
            exp_dt.strftime("%Y-%m-%d %H:%M:%S"),
            created_by,
            now_dt.strftime("%Y-%m-%d %H:%M:%S"),
        ),
    )
    conn.commit()
    conn.close()
    return key_str, exp_dt.strftime("%Y-%m-%d %H:%M:%S")


class SecretKeyGeneratorApp(tk.Tk):
    def __init__(self, sound=None):
        super().__init__()
        init_db()
        init_license_keys()
        self.sound = sound or SoundEngine()
        self._icons = {}

        apply_window_icon(self, "key_icon.ico")
        self.title("Pathology Lab Pro - Private Key Generator (Master Owner Tool)")
        w, h = 880, 620
        sw = self.winfo_screenwidth()
        sh = self.winfo_screenheight()
        self.geometry(f"{w}x{h}+{max(0, (sw - w) // 2)}+{max(0, (sh - h) // 2)}")
        self.minsize(800, 540)
        self.configure(bg=COLORS["bg_canvas"])
        configure_modern_ttk_style(self)

        header = tk.Frame(self, bg=COLORS["navy_deep"], padx=20, pady=14)
        header.pack(fill="x")
        emblem = load_icon("lab_emblem.png", self._icons)
        if emblem:
            tk.Label(header, image=emblem, bg=COLORS["navy_deep"]).pack(side="left", padx=(0, 12))
        htxt = tk.Frame(header, bg=COLORS["navy_deep"])
        htxt.pack(side="left", fill="x", expand=True)
        tk.Label(
            htxt,
            text="PRIVATE ACCESS KEY GENERATOR",
            font=("Segoe UI", 14, "bold"),
            bg=COLORS["navy_deep"],
            fg="#FFFFFF",
        ).pack(anchor="w")
        tk.Label(
            htxt,
            text="Owner-only license & security manager — synced directly with pathology_lab.db",
            font=("Segoe UI", 9),
            bg=COLORS["navy_deep"],
            fg="#BFDBFE",
        ).pack(anchor="w", pady=(2, 0))
        LivePulseCanvas(header, width=110, height=30, bg=COLORS["navy_deep"], line_color="#38BDF8").pack(side="right")

        body = tk.Frame(self, bg=COLORS["bg_canvas"], padx=18, pady=14)
        body.pack(fill="both", expand=True)

        # Animated Hero Stat Strip
        kpis = tk.Frame(body, bg=COLORS["bg_canvas"])
        kpis.pack(fill="x", pady=(0, 10))
        self.card_total = HeroGlowCard(kpis, title="Total Keys Issued", accent=COLORS["navy"], has_ring=False, height=96)
        self.card_total.pack(side="left", fill="both", expand=True, padx=(0, 8))
        self.card_active = HeroGlowCard(kpis, title="Active Valid Keys", accent=COLORS["teal"], has_ring=True, height=96)
        self.card_active.pack(side="left", fill="both", expand=True, padx=(8, 0))

        row1 = GlassCard(body, accent=COLORS["navy"], padx=14, pady=12)
        row1.pack(fill="x", pady=(0, 10))
        r1 = tk.Frame(row1, bg=COLORS["card_bg"])
        r1.pack(fill="x")

        self.var_days = tk.StringVar(value="30")
        self.var_hours = tk.StringVar(value="0")
        self.var_label = tk.StringVar()
        self.var_out = tk.StringVar()

        tk.Label(r1, text="Days:", font=("Segoe UI", 9, "bold"), bg=COLORS["card_bg"], fg=COLORS["text_dark"]).pack(side="left", padx=(0, 4))
        ttk.Entry(r1, textvariable=self.var_days, width=7, font=("Segoe UI", 10)).pack(side="left", padx=(0, 12))

        tk.Label(r1, text="Extra Hours:", font=("Segoe UI", 9, "bold"), bg=COLORS["card_bg"], fg=COLORS["text_dark"]).pack(side="left", padx=(0, 4))
        ttk.Entry(r1, textvariable=self.var_hours, width=7, font=("Segoe UI", 10)).pack(side="left", padx=(0, 12))

        tk.Label(r1, text="Client / Note:", font=("Segoe UI", 9, "bold"), bg=COLORS["card_bg"], fg=COLORS["text_dark"]).pack(side="left", padx=(0, 4))
        ttk.Entry(r1, textvariable=self.var_label, width=24, font=("Segoe UI", 10)).pack(side="left", padx=(0, 12))

        HoverButton(
            r1,
            text="Generate Secret Key",
            command=self.do_generate,
            bg=COLORS["teal"],
            hover_bg=COLORS["navy_deep"],
            sound=self.sound,
        ).pack(side="right")

        row2 = GlassCard(body, padx=14, pady=10)
        row2.pack(fill="x", pady=(0, 10))
        r2 = tk.Frame(row2, bg=COLORS["card_bg"])
        r2.pack(fill="x")

        tk.Label(r2, text="Generated Key:", font=("Segoe UI", 9, "bold"), bg=COLORS["card_bg"], fg=COLORS["text_dark"]).pack(side="left", padx=(0, 8))
        ttk.Entry(r2, textvariable=self.var_out, width=36, font=("Consolas", 11, "bold"), state="readonly").pack(side="left", padx=(0, 10))
        HoverButton(
            r2,
            text="Copy Key",
            command=self.do_copy,
            bg=COLORS["navy"],
            hover_bg=COLORS["navy_mid"],
            pady=5,
            sound=self.sound,
        ).pack(side="left")

        tbl_wrap = GlassCard(body, padx=10, pady=10)
        tbl_wrap.pack(fill="both", expand=True)

        cols = ("id", "key", "label", "expires", "status")
        self.tree = ttk.Treeview(tbl_wrap, columns=cols, show="headings", height=9)
        for col, w_col, title in [
            ("id", 50, "ID"),
            ("key", 210, "KEY"),
            ("label", 220, "CLIENT / NOTE"),
            ("expires", 170, "EXPIRES AT"),
            ("status", 100, "STATUS"),
        ]:
            self.tree.heading(col, text=title)
            self.tree.column(col, width=w_col, anchor="w" if col in ("key", "label") else "center")
        self.tree.pack(fill="both", expand=True)

        btns = tk.Frame(body, bg=COLORS["bg_canvas"], pady=8)
        btns.pack(fill="x")

        HoverButton(btns, text="Disable Key", command=lambda: self.toggle_key(0), bg="#D97706", hover_bg="#B45309", pady=5, sound=self.sound).pack(side="left", padx=(0, 8))
        HoverButton(btns, text="Enable Key", command=lambda: self.toggle_key(1), bg="#16A34A", hover_bg="#15803D", pady=5, sound=self.sound).pack(side="left", padx=(0, 8))
        HoverButton(btns, text="Delete Key", command=self.remove_key, bg="#DC2626", hover_bg="#B91C1C", pady=5, sound=self.sound).pack(side="left")
        HoverButton(btns, text="Refresh", command=self.refresh_list, bg="#334155", hover_bg="#1E293B", pady=5, sound=self.sound).pack(side="right")

        self.refresh_list()

    def do_generate(self):
        try:
            d = int(self.var_days.get().strip() or 0)
            h = int(self.var_hours.get().strip() or 0)
        except ValueError:
            self.sound.play("error")
            messagebox.showwarning("Invalid Input", "Days aur Hours mein sirf whole numbers likhein.")
            return

        if d <= 0 and h <= 0:
            self.sound.play("error")
            messagebox.showwarning("Invalid Duration", "Kam az kam 1 Day ya 1 Hour dein.")
            return

        key_str, exp_str = generate_custom_duration_key(d, h, self.var_label.get())
        self.var_out.set(key_str)
        self.var_label.set("")
        self.refresh_list()
        self.sound.play("success")
        messagebox.showinfo("Secret Key Ready", f"Key: {key_str}\nExpires: {exp_str}")

    def do_copy(self):
        txt = self.var_out.get().strip()
        if not txt:
            self.sound.play("error")
            messagebox.showwarning("Empty", "Pehle koi key generate karein.")
            return
        self.clipboard_clear()
        self.clipboard_append(txt)
        self.sound.play("success")
        messagebox.showinfo("Copied", "Key clipboard par copy ho gayi hai!")

    def toggle_key(self, flag: int):
        sel = self.tree.selection()
        if not sel:
            messagebox.showwarning("Select Row", "Pehle list mein se koi key select karein.")
            return
        kid = int(self.tree.item(sel[0], "values")[0])
        set_license_key_active(kid, flag)
        self.refresh_list()

    def remove_key(self):
        sel = self.tree.selection()
        if not sel:
            messagebox.showwarning("Select Row", "Delete karne ke liye list mein se key select karein.")
            return
        kid = int(self.tree.item(sel[0], "values")[0])
        if messagebox.askyesno("Confirm Delete", "Kya aap waqai yeh access key delete karna chahte hain?"):
            delete_license_key(kid)
            self.refresh_list()

    def refresh_list(self):
        for item in self.tree.get_children():
            self.tree.delete(item)
        now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        rows = list_license_keys()
        active_cnt = 0
        for r in rows:
            if not r["is_active"]:
                status = "Disabled"
            elif r["expires_at"] < now_str:
                status = "Expired"
            else:
                status = "Active"
                active_cnt += 1
            self.tree.insert(
                "",
                "end",
                values=(r["id"], r["license_key"], r["label"] or "-", r["expires_at"], status),
            )
        tot = len(rows)
        pct = int(round((active_cnt / tot) * 100)) if tot > 0 else 0
        self.card_total.set_data(tot, subtitle="Saved in pathology_lab.db", badge_text="SYNCED")
        self.card_active.set_data(active_cnt, subtitle=f"{tot - active_cnt} inactive/expired", badge_text=f"{pct}% ACTIVE", ring_pct=pct)


def launch_key_gen():
    sound = SoundEngine()
    SplashScreen(
        title_text="SECRET KEY GENERATOR",
        subtitle_text="Master Owner License & Access Manager",
        sound=sound,
        ico_name="key_icon.ico",
        on_done=lambda: SecretKeyGeneratorApp(sound=sound).mainloop(),
    ).mainloop()


if __name__ == "__main__":
    launch_key_gen()
