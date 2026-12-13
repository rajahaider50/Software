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
    def __init__(self):
        super().__init__()
        init_db()
        init_license_keys()

        self.title("Pathology Lab Pro - Private Key Generator (Owner Only)")
        self.geometry("820x520")
        self.minsize(760, 480)
        self.configure(bg="#0B192C")

        style = ttk.Style(self)
        style.theme_use("clam")
        style.configure("Treeview", rowheight=28, font=("Segoe UI", 9), background="#FFFFFF", fieldbackground="#FFFFFF")
        style.configure("Treeview.Heading", font=("Segoe UI", 9, "bold"), background="#E2E8F0", foreground="#0F172A")

        header = tk.Frame(self, bg="#0F2942", padx=18, pady=14)
        header.pack(fill="x")
        tk.Label(
            header,
            text="PRIVATE ACCESS KEY GENERATOR",
            font=("Segoe UI", 14, "bold"),
            bg="#0F2942",
            fg="#FFFFFF",
        ).pack(anchor="w")
        tk.Label(
            header,
            text="Sirf owner ke liye tool — is se time-limited access keys ban kar database mein save hoti hain.",
            font=("Segoe UI", 9),
            bg="#0F2942",
            fg="#94A3B8",
        ).pack(anchor="w", pady=(2, 0))

        body = tk.Frame(self, bg="#F1F5F9", padx=16, pady=14)
        body.pack(fill="both", expand=True)

        # Row 1: Key generation controls
        row1 = tk.Frame(body, bg="#FFFFFF", bd=1, relief="solid", padx=14, pady=12)
        row1.pack(fill="x", pady=(0, 10))

        self.var_days = tk.StringVar(value="30")
        self.var_hours = tk.StringVar(value="0")
        self.var_label = tk.StringVar()
        self.var_out = tk.StringVar()

        tk.Label(row1, text="Days:", font=("Segoe UI", 9, "bold"), bg="#FFFFFF", fg="#0F172A").pack(side="left", padx=(0, 4))
        ttk.Entry(row1, textvariable=self.var_days, width=7, font=("Segoe UI", 10)).pack(side="left", padx=(0, 12))

        tk.Label(row1, text="Extra Hours:", font=("Segoe UI", 9, "bold"), bg="#FFFFFF", fg="#0F172A").pack(side="left", padx=(0, 4))
        ttk.Entry(row1, textvariable=self.var_hours, width=7, font=("Segoe UI", 10)).pack(side="left", padx=(0, 12))

        tk.Label(row1, text="Client / Note:", font=("Segoe UI", 9, "bold"), bg="#FFFFFF", fg="#0F172A").pack(side="left", padx=(0, 4))
        ttk.Entry(row1, textvariable=self.var_label, width=24, font=("Segoe UI", 10)).pack(side="left", padx=(0, 12))

        tk.Button(
            row1,
            text="Generate Secret Key",
            bg="#0284C7",
            fg="#FFFFFF",
            activebackground="#0369A1",
            activeforeground="#FFFFFF",
            font=("Segoe UI", 9, "bold"),
            relief="flat",
            padx=14,
            pady=6,
            cursor="hand2",
            command=self.do_generate,
        ).pack(side="right")

        # Row 2: Output key + Copy
        row2 = tk.Frame(body, bg="#FFFFFF", bd=1, relief="solid", padx=14, pady=10)
        row2.pack(fill="x", pady=(0, 10))

        tk.Label(row2, text="Generated Key:", font=("Segoe UI", 9, "bold"), bg="#FFFFFF", fg="#0F172A").pack(side="left", padx=(0, 8))
        ttk.Entry(row2, textvariable=self.var_out, width=36, font=("Consolas", 11, "bold"), state="readonly").pack(side="left", padx=(0, 10))

        tk.Button(
            row2,
            text="Copy Key",
            bg="#0F2942",
            fg="#FFFFFF",
            font=("Segoe UI", 9, "bold"),
            relief="flat",
            padx=12,
            pady=4,
            cursor="hand2",
            command=self.do_copy,
        ).pack(side="left")

        # Table of keys
        tbl_wrap = tk.Frame(body, bg="#FFFFFF", bd=1, relief="solid", padx=10, pady=10)
        tbl_wrap.pack(fill="both", expand=True)

        cols = ("id", "key", "label", "expires", "status")
        self.tree = ttk.Treeview(tbl_wrap, columns=cols, show="headings", height=10)
        for col, w, title in [
            ("id", 50, "ID"),
            ("key", 210, "KEY"),
            ("label", 220, "CLIENT / NOTE"),
            ("expires", 170, "EXPIRES AT"),
            ("status", 100, "STATUS"),
        ]:
            self.tree.heading(col, text=title)
            self.tree.column(col, width=w, anchor="w" if col in ("key", "label") else "center")
        self.tree.pack(fill="both", expand=True)

        # Bottom action buttons
        btns = tk.Frame(body, bg="#F1F5F9", pady=8)
        btns.pack(fill="x")

        tk.Button(
            btns,
            text="Disable Key",
            bg="#D97706",
            fg="#FFFFFF",
            font=("Segoe UI", 9, "bold"),
            relief="flat",
            padx=12,
            pady=5,
            cursor="hand2",
            command=lambda: self.toggle_key(0),
        ).pack(side="left", padx=(0, 8))

        tk.Button(
            btns,
            text="Enable Key",
            bg="#16A34A",
            fg="#FFFFFF",
            font=("Segoe UI", 9, "bold"),
            relief="flat",
            padx=12,
            pady=5,
            cursor="hand2",
            command=lambda: self.toggle_key(1),
        ).pack(side="left", padx=(0, 8))

        tk.Button(
            btns,
            text="Delete Key",
            bg="#DC2626",
            fg="#FFFFFF",
            font=("Segoe UI", 9, "bold"),
            relief="flat",
            padx=12,
            pady=5,
            cursor="hand2",
            command=self.remove_key,
        ).pack(side="left")

        tk.Button(
            btns,
            text="Refresh",
            bg="#334155",
            fg="#FFFFFF",
            font=("Segoe UI", 9, "bold"),
            relief="flat",
            padx=14,
            pady=5,
            cursor="hand2",
            command=self.refresh_list,
        ).pack(side="right")

        self.refresh_list()

    def do_generate(self):
        try:
            d = int(self.var_days.get().strip() or 0)
            h = int(self.var_hours.get().strip() or 0)
        except ValueError:
            messagebox.showwarning("Invalid Input", "Days aur Hours mein sirf whole numbers likhein.")
            return

        if d <= 0 and h <= 0:
            messagebox.showwarning("Invalid Duration", "Kam az kam 1 Day ya 1 Hour dein.")
            return

        key_str, exp_str = generate_custom_duration_key(d, h, self.var_label.get())
        self.var_out.set(key_str)
        self.var_label.set("")
        self.refresh_list()
        messagebox.showinfo("Secret Key Ready", f"Key: {key_str}\nExpires: {exp_str}")

    def do_copy(self):
        txt = self.var_out.get().strip()
        if not txt:
            messagebox.showwarning("Empty", "Pehle koi key generate karein.")
            return
        self.clipboard_clear()
        self.clipboard_append(txt)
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
        for r in list_license_keys():
            if not r["is_active"]:
                status = "Disabled"
            elif r["expires_at"] < now_str:
                status = "Expired"
            else:
                status = "Active"
            self.tree.insert(
                "",
                "end",
                values=(
                    r["id"],
                    r["license_key"],
                    r["label"] or "-",
                    r["expires_at"],
                    status,
                ),
            )


if __name__ == "__main__":
    SecretKeyGeneratorApp().mainloop()
