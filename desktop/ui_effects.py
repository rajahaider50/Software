import os
import sys
import tkinter as tk
from tkinter import ttk

try:
    import winsound
except ImportError:
    winsound = None


COLORS = {
    "navy_deep": "#07162C",
    "navy": "#0B2545",
    "navy_mid": "#133863",
    "teal": "#0E7490",
    "cyan": "#06B6D4",
    "cyan_soft": "#E0F2FE",
    "bg_canvas": "#EEF3F8",
    "bg_grid": "#DCE5EF",
    "card_bg": "#FFFFFF",
    "card_glass": "#F8FBFF",
    "border": "#CBD5E1",
    "text_dark": "#0F172A",
    "text_muted": "#475569",
    "text_soft": "#64748B",
    "green": "#16A34A",
    "green_soft": "#DCFCE7",
    "amber": "#D97706",
    "amber_soft": "#FEF3C7",
    "red": "#DC2626",
    "red_soft": "#FEE2E2",
}


def resource_path(rel_path):
    if getattr(sys, "frozen", False) and hasattr(sys, "_MEIPASS"):
        return os.path.join(sys._MEIPASS, rel_path)
    return os.path.join(os.path.dirname(os.path.abspath(__file__)), rel_path)


class SoundEngine:
    def __init__(self):
        self.enabled = True

    def play(self, name):
        if not self.enabled or winsound is None:
            return
        wav_path = resource_path(os.path.join("assets", "sounds", f"{name}.wav"))
        if os.path.exists(wav_path):
            try:
                winsound.PlaySound(wav_path, winsound.SND_FILENAME | winsound.SND_ASYNC)
            except Exception:
                pass


def load_icon(name, cache_dict):
    if name in cache_dict:
        return cache_dict[name]
    path = resource_path(os.path.join("assets", "icons", name))
    if os.path.exists(path):
        try:
            img = tk.PhotoImage(file=path)
            cache_dict[name] = img
            return img
        except Exception:
            return None
    return None


def configure_modern_ttk_style(root):
    style = ttk.Style(root)
    style.theme_use("clam")
    style.configure(
        "TEntry",
        fieldbackground="#FFFFFF",
        background="#FFFFFF",
        foreground=COLORS["text_dark"],
        bordercolor=COLORS["border"],
        lightcolor=COLORS["border"],
        darkcolor=COLORS["border"],
        padding=6,
    )
    style.configure(
        "TCombobox",
        fieldbackground="#FFFFFF",
        background="#F8FAFC",
        foreground=COLORS["text_dark"],
        bordercolor=COLORS["border"],
        padding=5,
    )
    style.configure(
        "Treeview",
        rowheight=30,
        font=("Segoe UI", 9),
        background="#FFFFFF",
        fieldbackground="#FFFFFF",
        foreground=COLORS["text_dark"],
        borderwidth=0,
    )
    style.configure(
        "Treeview.Heading",
        font=("Segoe UI", 9, "bold"),
        background="#E2E8F0",
        foreground=COLORS["navy"],
        relief="flat",
        padding=6,
    )
    style.map(
        "Treeview",
        background=[("selected", "#E0F2FE")],
        foreground=[("selected", "#0B2545")],
    )


class HoverButton(tk.Button):
    def __init__(
        self,
        parent,
        text="",
        command=None,
        bg="#0B2545",
        hover_bg="#133863",
        fg="#FFFFFF",
        font=("Segoe UI", 9, "bold"),
        padx=14,
        pady=7,
        sound=None,
        image=None,
        compound="left",
        **kwargs,
    ):
        self._bg = bg
        self._hover_bg = hover_bg
        self._sound = sound
        self._user_cmd = command
        super().__init__(
            parent,
            text=text,
            command=self._on_click,
            bg=bg,
            fg=fg,
            activebackground=hover_bg,
            activeforeground=fg,
            font=font,
            relief="flat",
            bd=0,
            padx=int(padx),
            pady=int(pady),
            cursor="hand2",
            image=image,
            compound=compound if image else "none",
            **kwargs,
        )
        self.bind("<Enter>", self._on_enter)
        self.bind("<Leave>", self._on_leave)

    def _on_enter(self, _e):
        self.configure(bg=self._hover_bg)

    def _on_leave(self, _e):
        self.configure(bg=self._bg)

    def _on_click(self):
        if self._sound is not None:
            self._sound.play("click")
        if self._user_cmd:
            self._user_cmd()


class GlassCard(tk.Frame):
    def __init__(self, parent, title="", subtitle="", padx=16, pady=14, **kwargs):
        super().__init__(
            parent,
            bg=COLORS["card_bg"],
            highlightbackground=COLORS["border"],
            highlightthickness=1,
            bd=0,
            padx=int(padx),
            pady=int(pady),
            **kwargs,
        )
        if title:
            hdr = tk.Frame(self, bg=COLORS["card_bg"])
            hdr.pack(fill="x", pady=(0, 10))
            tk.Label(
                hdr,
                text=title,
                font=("Segoe UI", 11, "bold"),
                bg=COLORS["card_bg"],
                fg=COLORS["navy"],
            ).pack(anchor="w")
            if subtitle:
                tk.Label(
                    hdr,
                    text=subtitle,
                    font=("Segoe UI", 9),
                    bg=COLORS["card_bg"],
                    fg=COLORS["text_soft"],
                ).pack(anchor="w", pady=(1, 0))


class AnimatedTextLabel(tk.Label):
    def __init__(self, parent, **kwargs):
        super().__init__(parent, **kwargs)
        self._anim_id = None

    def animate_text(self, target_text, step_ms=14):
        if self._anim_id:
            try:
                self.after_cancel(self._anim_id)
            except Exception:
                pass
            self._anim_id = None
        full = str(target_text or "")
        if len(full) <= 2:
            self.configure(text=full)
            return

        def step(idx):
            self.configure(text=full[:idx])
            if idx < len(full):
                nxt = min(len(full), idx + 2)
                self._anim_id = self.after(step_ms, lambda: step(nxt))
            else:
                self._anim_id = None

        step(1)


class SplashScreen(tk.Tk):
    def __init__(self, title_text="PATHOLOGY LAB PRO", subtitle_text="Clinical Diagnostic & Reporting Suite", sound=None, on_done=None):
        super().__init__()
        self._on_done = on_done
        self._sound = sound or SoundEngine()
        self.overrideredirect(True)
        w, h = 540, 330
        sw = self.winfo_screenwidth()
        sh = self.winfo_screenheight()
        x = max(0, (sw - w) // 2)
        y = max(0, (sh - h) // 2)
        self.geometry(f"{w}x{h}+{x}+{y}")
        self.configure(bg=COLORS["navy_deep"])

        try:
            self.attributes("-alpha", 0.0)
        except Exception:
            pass

        self.canvas = tk.Canvas(self, width=w, height=h, bg=COLORS["navy_deep"], highlightthickness=2, highlightbackground=COLORS["cyan"])
        self.canvas.pack(fill="both", expand=True)

        # Subtle geometric backdrop grid lines
        for gx in range(0, w, 36):
            self.canvas.create_line(gx, 0, gx, h, fill="#0D2240", width=1)
        for gy in range(0, h, 36):
            self.canvas.create_line(0, gy, w, gy, fill="#0D2240", width=1)

        # Orbital emblem ring + droplet
        self._ring = self.canvas.create_oval(222, 42, 318, 138, outline="#0E7490", width=2)
        self._arc = self.canvas.create_arc(222, 42, 318, 138, start=0, extent=90, outline="#22D3EE", width=4, style="arc")
        self.canvas.create_oval(236, 56, 304, 124, fill="#0B2545", outline="#155E75", width=2)
        # Droplet + Clinical Cross
        self.canvas.create_polygon(270, 68, 256, 94, 270, 110, 284, 94, fill="#06B6D4", smooth=True)
        self.canvas.create_rectangle(267, 83, 273, 101, fill="#FFFFFF", outline="")
        self.canvas.create_rectangle(261, 89, 279, 95, fill="#FFFFFF", outline="")

        self._title_item = self.canvas.create_text(270, 174, text="", font=("Segoe UI", 19, "bold"), fill="#FFFFFF")
        self.canvas.create_text(270, 204, text=subtitle_text, font=("Segoe UI", 10), fill="#94A3B8")

        self._status_item = self.canvas.create_text(270, 248, text="Initializing workspace...", font=("Segoe UI", 9), fill="#67E8F9")

        # Progress bar track
        self.canvas.create_rectangle(90, 272, 450, 282, fill="#1E293B", outline="#334155")
        self._bar = self.canvas.create_rectangle(90, 272, 92, 282, fill="#06B6D4", outline="")
        self._pct_item = self.canvas.create_text(270, 300, text="0%", font=("Consolas", 9, "bold"), fill="#CBD5E1")

        self._full_title = title_text
        self._progress = 0
        self._angle = 0
        self._alpha = 0.0

        self.after(60, self._play_intro)
        self.after(30, self._tick)

    def _play_intro(self):
        self._sound.play("startup")

    def _tick(self):
        if self._alpha < 1.0:
            self._alpha = min(1.0, self._alpha + 0.12)
            try:
                self.attributes("-alpha", self._alpha)
            except Exception:
                pass

        self._angle = (self._angle + 14) % 360
        self.canvas.itemconfigure(self._arc, start=self._angle)

        self._progress = min(100, self._progress + 3)
        bar_x = 90 + int(360 * (self._progress / 100.0))
        self.canvas.coords(self._bar, 90, 272, bar_x, 282)
        self.canvas.itemconfigure(self._pct_item, text=f"{self._progress}%")

        chars = max(1, int(len(self._full_title) * min(1.0, self._progress / 55.0)))
        self.canvas.itemconfigure(self._title_item, text=self._full_title[:chars])

        if self._progress < 35:
            msg = "Loading clinical SQLite database..."
        elif self._progress < 70:
            msg = "Preparing test catalog & auto-flagger..."
        elif self._progress < 95:
            msg = "Applying modern laboratory interface..."
        else:
            msg = "Ready!"
        self.canvas.itemconfigure(self._status_item, text=msg)

        if self._progress < 100:
            self.after(32, self._tick)
        else:
            self.after(180, self._finish)

    def _finish(self):
        self.destroy()
        if self._on_done:
            self._on_done()


def draw_textured_backdrop(canvas):
    canvas.delete("bg_tex")
    w = max(800, canvas.winfo_width())
    h = max(600, canvas.winfo_height())
    for x in range(16, w, 28):
        for y in range(16, h, 28):
            canvas.create_oval(x, y, x + 2, y + 2, fill=COLORS["bg_grid"], outline="", tags="bg_tex")


def draw_target_gauge(canvas, net_billing, monthly_target):
    canvas.delete("all")
    w = max(320, canvas.winfo_width() or 360)
    pct = min(100, int(round((net_billing / monthly_target) * 100))) if monthly_target > 0 else 0
    canvas.create_text(8, 14, anchor="w", text=f"Target Achievement: {pct}%", font=("Segoe UI", 10, "bold"), fill=COLORS["navy"])
    canvas.create_text(
        w - 8,
        14,
        anchor="e",
        text=f"Rs. {net_billing:,.0f} / Rs. {monthly_target:,.0f}",
        font=("Consolas", 9, "bold"),
        fill=COLORS["text_muted"],
    )
    track_y0, track_y1 = 30, 44
    canvas.create_rectangle(8, track_y0, w - 8, track_y1, fill="#E2E8F0", outline="")
    fill_w = 8 + int((w - 16) * (pct / 100.0))
    if fill_w > 10:
        canvas.create_rectangle(8, track_y0, fill_w, track_y1, fill="#0284C7", outline="")


def draw_revenue_chart(canvas, trend_points):
    canvas.delete("all")
    w = max(460, canvas.winfo_width() or 520)
    h = max(210, canvas.winfo_height() or 220)
    if not trend_points:
        canvas.create_text(w // 2, h // 2, text="No billing history yet.", font=("Segoe UI", 10), fill=COLORS["text_soft"])
        return

    pad_l, pad_r, pad_t, pad_b = 46, 20, 20, 32
    iw = max(100, w - pad_l - pad_r)
    ih = max(80, h - pad_t - pad_b)
    max_val = max(1000.0, max(max(p["net"], p["collected"]) for p in trend_points))

    # Grid lines
    for step in range(5):
        frac = step / 4.0
        y = pad_t + ih * (1.0 - frac)
        canvas.create_line(pad_l, y, w - pad_r, y, fill="#E2E8F0", dash=(3, 3))
        lbl = f"{int((max_val * frac) / 1000)}k"
        canvas.create_text(pad_l - 6, y, anchor="e", text=lbl, font=("Consolas", 8), fill=COLORS["text_soft"])

    n = len(trend_points)
    slot = iw / max(1, n)
    bar_w = min(28, max(10, int(slot * 0.34)))
    line_coords = []

    for idx, pt in enumerate(trend_points):
        cx = pad_l + slot * (idx + 0.5)
        h_net = (pt["net"] / max_val) * ih
        h_col = (pt["collected"] / max_val) * ih
        y_net = pad_t + ih - h_net
        y_col = pad_t + ih - h_col

        canvas.create_rectangle(cx - bar_w, y_net, cx - 1, pad_t + ih, fill="#0B2545", outline="")
        canvas.create_rectangle(cx + 1, y_col, cx + bar_w, pad_t + ih, fill="#06B6D4", outline="")
        line_coords.extend([cx, y_net])
        canvas.create_text(cx, h - 12, text=str(pt["date"])[:5], font=("Consolas", 8), fill=COLORS["text_muted"])

    if len(line_coords) >= 4:
        canvas.create_line(*line_coords, fill="#0284C7", width=2, smooth=True)


def draw_category_bars(canvas, categories):
    canvas.delete("all")
    w = max(320, canvas.winfo_width() or 360)
    h = max(200, canvas.winfo_height() or 210)
    if not categories:
        canvas.create_text(w // 2, h // 2, text="No department tests yet.", font=("Segoe UI", 10), fill=COLORS["text_soft"])
        return

    max_cnt = max(1, max(c["test_count"] for c in categories))
    y = 14
    row_h = 30
    for cat in categories[:6]:
        name = str(cat["category"] or "General")
        cnt = int(cat["test_count"] or 0)
        canvas.create_text(8, y + 6, anchor="w", text=name, font=("Segoe UI", 9, "bold"), fill=COLORS["text_dark"])
        canvas.create_text(w - 8, y + 6, anchor="e", text=f"{cnt} tests", font=("Consolas", 9), fill=COLORS["teal"])
        canvas.create_rectangle(8, y + 16, w - 8, y + 24, fill="#E2E8F0", outline="")
        fill_w = 8 + int((w - 16) * (cnt / max_cnt))
        canvas.create_rectangle(8, y + 16, fill_w, y + 24, fill="#0E7490", outline="")
        y += row_h
