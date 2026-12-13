import calendar
import math
import os
import sys
from datetime import datetime
import tkinter as tk
from tkinter import ttk

try:
    import winsound
except ImportError:
    winsound = None


# Hospital & Doctor Clinical Palette (Porcelain White, Royal Medical Blue, Surgical Teal, Emerald)
COLORS = {
    "navy_deep": "#0F4C81",       # Deep Hospital Royal Blue
    "navy": "#155EEF",            # Primary Medical Blue
    "navy_mid": "#1D4ED8",        # Hover Medical Blue
    "sidebar_bg": "#FFFFFF",      # Crisp Hospital White Sidebar
    "sidebar_active": "#EFF6FF",  # Soft Blue Active Pill
    "sidebar_hover": "#F4F8FD",   # Soft Hover
    "teal": "#0D9488",            # Surgical Scrub Teal
    "cyan": "#0284C7",            # Clinical Sky Blue
    "cyan_glow": "#38BDF8",       # Bright Medical Sky
    "cyan_soft": "#E0F2FE",       # Soft Clinical Ice
    "bg_canvas": "#F2F7FB",       # Clean Hospital Background
    "bg_grid": "#DCE7F3",
    "shadow": "#E2ECF5",
    "card_bg": "#FFFFFF",
    "card_glass": "#F8FBFF",
    "border": "#D7E3F0",
    "text_dark": "#0F2942",       # Deep Clinical Slate
    "text_muted": "#475569",
    "text_soft": "#64748B",
    "green": "#059669",           # Medical Emerald
    "green_soft": "#DCFCE7",
    "amber": "#D97706",
    "amber_soft": "#FEF3C7",
    "red": "#DC2626",
    "red_soft": "#FEE2E2",
    "purple": "#7C3AED",
}


def resource_path(rel_path):
    if getattr(sys, "frozen", False) and hasattr(sys, "_MEIPASS"):
        return os.path.join(sys._MEIPASS, rel_path)
    return os.path.join(os.path.dirname(os.path.abspath(__file__)), rel_path)


def apply_window_icon(win, ico_name="app_icon.ico"):
    ico_path = resource_path(os.path.join("assets", "icons", ico_name))
    if os.path.exists(ico_path):
        try:
            win.iconbitmap(ico_path)
            return
        except Exception:
            pass
    png_path = resource_path(os.path.join("assets", "icons", "lab_emblem.png"))
    if os.path.exists(png_path):
        try:
            img = tk.PhotoImage(file=png_path)
            win.iconphoto(True, img)
            win._win_icon_ref = img
        except Exception:
            pass


def create_rounded_rect(canvas, x1, y1, x2, y2, r=14, **kwargs):
    r = max(2, min(r, abs(x2 - x1) // 2, abs(y2 - y1) // 2))
    pts = [
        x1 + r, y1,
        x2 - r, y1,
        x2, y1,
        x2, y1 + r,
        x2, y2 - r,
        x2, y2,
        x2 - r, y2,
        x1 + r, y2,
        x1, y2,
        x1, y2 - r,
        x1, y1 + r,
        x1, y1,
    ]
    return canvas.create_polygon(pts, smooth=True, **kwargs)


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
        background="#F1F5F9",
        foreground=COLORS["text_dark"],
        bordercolor=COLORS["border"],
        padding=5,
    )
    style.configure(
        "Treeview",
        rowheight=32,
        font=("Segoe UI", 9),
        background="#FFFFFF",
        fieldbackground="#FFFFFF",
        foreground=COLORS["text_dark"],
        borderwidth=0,
    )
    style.configure(
        "Treeview.Heading",
        font=("Segoe UI", 9, "bold"),
        background="#EAF2FB",
        foreground=COLORS["navy_deep"],
        relief="flat",
        padding=7,
    )
    style.map(
        "Treeview",
        background=[("selected", "#DBEAFE")],
        foreground=[("selected", "#0F2942")],
    )


class HoverButton(tk.Button):
    def __init__(
        self,
        parent,
        text="",
        command=None,
        bg="#155EEF",
        hover_bg="#0F4C81",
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
    """Crisp Hospital Porcelain Card with medical-blue hairline border and top color accent."""

    def __init__(self, parent, title="", subtitle="", accent="", padx=16, pady=14, **kwargs):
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
        if accent:
            tk.Frame(self, bg=accent, height=3).pack(fill="x", side="top", pady=(0, 8))
        if title:
            hdr = tk.Frame(self, bg=COLORS["card_bg"])
            hdr.pack(fill="x", pady=(0, 10))
            tk.Label(
                hdr,
                text=title,
                font=("Segoe UI", 11, "bold"),
                bg=COLORS["card_bg"],
                fg=COLORS["text_dark"],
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


class LivePulseCanvas(tk.Canvas):
    """Zero-flicker live ECG waveform monitor updated via canvas.coords()."""

    def __init__(self, parent, width=150, height=34, bg="#FFFFFF", line_color="#0D9488", **kwargs):
        super().__init__(parent, width=width, height=height, bg=bg, highlightthickness=0, **kwargs)
        self._w = width
        self._h = height
        self._phase = 0.0
        self._running = True
        self._line_id = self.create_line(0, height // 2, width, height // 2, fill=line_color, width=2)
        self._dot_id = self.create_oval(width - 8, height // 2 - 3, width - 2, height // 2 + 3, fill="#059669", outline="#FFFFFF")
        # Delay start slightly so parent window finishes mapping cleanly on Windows
        self.after(220, self._tick)

    def _ecg_y(self, u):
        u = u % 1.0
        mid = self._h * 0.56
        amp = self._h * 0.36
        if 0.14 < u < 0.22:
            return mid - amp * 0.22 * math.sin((u - 0.14) / 0.08 * math.pi)
        if 0.30 < u < 0.34:
            return mid + amp * 0.28 * math.sin((u - 0.30) / 0.04 * math.pi)
        if 0.34 <= u < 0.39:
            return mid - amp * 1.05 * math.sin((u - 0.34) / 0.05 * math.pi)
        if 0.39 <= u < 0.44:
            return mid + amp * 0.42 * math.sin((u - 0.39) / 0.05 * math.pi)
        if 0.56 < u < 0.68:
            return mid - amp * 0.30 * math.sin((u - 0.56) / 0.12 * math.pi)
        return mid

    def _tick(self):
        if not self._running:
            return
        try:
            if not self.winfo_exists():
                return
        except Exception:
            return
        self._phase = (self._phase + 0.03) % 1.0
        pts = []
        steps = 40
        for i in range(steps + 1):
            x = (i / steps) * (self._w - 6) + 3
            y = self._ecg_y((i / steps) * 1.5 - self._phase)
            pts.extend([x, y])
        if len(pts) >= 4:
            self.coords(self._line_id, *pts)
            end_y = pts[-1]
            self.coords(self._dot_id, self._w - 8, end_y - 3, self._w - 2, end_y + 3)
        self.after(55, self._tick)


class HeroGlowCard(tk.Canvas):
    """Bright Hospital White KPI Card with colorful accent bar, medical badge pill, count-up & target ring."""

    def __init__(self, parent, title="Metric", subtitle="", accent="#155EEF", has_ring=False, height=118, **kwargs):
        super().__init__(parent, height=height, bg=COLORS["bg_canvas"], highlightthickness=0, bd=0, **kwargs)
        self._title = title
        self._subtitle = subtitle
        self._accent = accent
        self._has_ring = has_ring
        self._target_val = 0.0
        self._cur_val = 0.0
        self._prefix = ""
        self._suffix = ""
        self._ring_target = 0
        self._ring_cur = 0.0
        self._badge_text = "LIVE"
        self._anim_id = None
        self._orb_id = None
        self._orb_phase = 0.0
        self._ring_geom = None
        self.bind("<Configure>", lambda _e: self._draw())
        self.after(300, self._tick_orb)

    def set_data(self, value, prefix="", suffix="", subtitle="", badge_text="LIVE", ring_pct=0):
        self._target_val = float(value or 0)
        self._cur_val = 0.0
        self._prefix = prefix
        self._suffix = suffix
        if subtitle:
            self._subtitle = subtitle
        self._badge_text = badge_text
        self._ring_target = max(0, min(100, int(ring_pct)))
        self._ring_cur = 0.0
        if self._anim_id:
            try:
                self.after_cancel(self._anim_id)
            except Exception:
                pass
        self._animate_step(0)

    def _animate_step(self, step):
        total_steps = 16
        t = min(1.0, (step + 1) / total_steps)
        eased = 1.0 - (1.0 - t) ** 3
        self._cur_val = self._target_val * eased
        self._ring_cur = self._ring_target * eased
        self._draw()
        if step + 1 < total_steps:
            self._anim_id = self.after(28, lambda: self._animate_step(step + 1))
        else:
            self._anim_id = None

    def _tick_orb(self):
        try:
            if not self.winfo_exists():
                return
        except Exception:
            return
        if self._has_ring and self._orb_id and self._ring_geom:
            rcx, rcy, rad = self._ring_geom
            self._orb_phase = (self._orb_phase + 0.14) % (2 * math.pi)
            dx = rcx + rad * math.cos(self._orb_phase)
            dy = rcy - rad * math.sin(self._orb_phase)
            self.coords(self._orb_id, dx - 4, dy - 4, dx + 4, dy + 4)
        self.after(90, self._tick_orb)

    def _draw(self):
        w = max(190, self.winfo_width() or 240)
        h = max(106, self.winfo_height() or 118)
        self.delete("all")
        self._orb_id = None
        self._ring_geom = None

        # Soft Hospital Card Shadow & White Surface
        create_rounded_rect(self, 2, 3, w - 1, h - 1, r=14, fill="#DCE7F3", outline="")
        create_rounded_rect(self, 0, 0, w - 3, h - 4, r=14, fill="#FFFFFF", outline=COLORS["border"], width=1)
        # Top Hospital Color Strip
        create_rounded_rect(self, 12, 0, w - 15, 4, r=2, fill=self._accent, outline="")

        # Title
        self.create_text(16, 22, anchor="w", text=self._title, font=("Segoe UI", 9, "bold"), fill=COLORS["text_soft"])

        # Value formatted
        if self._prefix == "Rs. ":
            val_str = f"Rs. {self._cur_val:,.0f}"
        else:
            val_str = f"{self._prefix}{int(round(self._cur_val)):,}{self._suffix}"
        self.create_text(16, 54, anchor="w", text=val_str, font=("Consolas", 18, "bold"), fill=COLORS["text_dark"])

        # Soft Clinical Badge Pill
        bw = max(62, len(self._badge_text) * 7 + 16)
        pill_bg = "#EFF6FF" if self._accent == COLORS["navy"] else ("#ECFDF5" if self._accent == COLORS["green"] else "#F0FDFA")
        create_rounded_rect(self, 16, h - 32, 16 + bw, h - 12, r=9, fill=pill_bg, outline=self._accent, width=1)
        self.create_text(16 + bw // 2, h - 22, text=self._badge_text, font=("Segoe UI", 8, "bold"), fill=self._accent)

        if self._subtitle:
            self.create_text(24 + bw, h - 22, anchor="w", text=self._subtitle, font=("Segoe UI", 8), fill=COLORS["text_soft"])

        # Animated Target Progress Ring
        if self._has_ring and w >= 230:
            rcx, rcy, rad = w - 46, h // 2 - 2, 27
            self._ring_geom = (rcx, rcy, rad)
            self.create_oval(rcx - rad, rcy - rad, rcx + rad, rcy + rad, outline="#E2E8F0", width=6)
            extent = -max(4, (self._ring_cur / 100.0) * 359.0)
            self.create_arc(
                rcx - rad, rcy - rad, rcx + rad, rcy + rad,
                start=90, extent=extent, outline=self._accent, width=6, style="arc"
            )
            self._orb_id = self.create_oval(rcx - 4, rcy - rad - 4, rcx + 4, rcy - rad + 4, fill=COLORS["teal"], outline="#FFFFFF", width=2)
            self.create_text(rcx, rcy - 4, text=f"{int(round(self._ring_cur))}%", font=("Consolas", 10, "bold"), fill=COLORS["text_dark"])
            self.create_text(rcx, rcy + 10, text="Target", font=("Segoe UI", 7, "bold"), fill=COLORS["text_soft"])


def _catmull_rom_points(coords, segments=10):
    if len(coords) < 2:
        return coords
    if len(coords) == 2:
        out = []
        (x0, y0), (x1, y1) = coords
        for s in range(segments + 1):
            t = s / segments
            out.append((x0 + (x1 - x0) * t, y0 + (y1 - y0) * t))
        return out
    pts = [coords[0]] + list(coords) + [coords[-1]]
    out = []
    for i in range(1, len(pts) - 2):
        p0, p1, p2, p3 = pts[i - 1], pts[i], pts[i + 1], pts[i + 2]
        for s in range(segments):
            t = s / segments
            t2 = t * t
            t3 = t2 * t
            x = 0.5 * (
                (2 * p1[0])
                + (-p0[0] + p2[0]) * t
                + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2
                + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3
            )
            y = 0.5 * (
                (2 * p1[1])
                + (-p0[1] + p2[1]) * t
                + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2
                + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3
            )
            out.append((x, y))
    out.append(coords[-1])
    return out


class LiveSplineChart(tk.Canvas):
    """Hospital Blue & Surgical Teal smooth spline chart + Moving Average + zero-flicker scanner bead + hover tooltip."""

    def __init__(self, parent, height=230, **kwargs):
        super().__init__(parent, height=height, bg="#FFFFFF", highlightthickness=0, **kwargs)
        self._data = []
        self._reveal = 1.0
        self._scanner_idx = 0
        self._hover_idx = None
        self._spline_ma = []
        self._point_coords = []
        self._reveal_id = None
        self._scan_outer = None
        self._scan_inner = None
        self.bind("<Configure>", lambda _e: self._draw())
        self.bind("<Motion>", self._on_mouse_move)
        self.bind("<Leave>", self._on_mouse_leave)
        self.after(250, self._tick_scanner)

    def set_data(self, trend_points):
        self._data = list(trend_points or [])
        self._reveal = 0.1
        self._hover_idx = None
        if self._reveal_id:
            try:
                self.after_cancel(self._reveal_id)
            except Exception:
                pass
        self._animate_reveal()

    def _animate_reveal(self):
        self._reveal = min(1.0, self._reveal + 0.1)
        self._draw()
        if self._reveal < 1.0:
            self._reveal_id = self.after(28, self._animate_reveal)
        else:
            self._reveal_id = None

    def _tick_scanner(self):
        try:
            if not self.winfo_exists():
                return
        except Exception:
            return
        if self._spline_ma and self._reveal >= 0.99 and self._scan_outer and self._scan_inner:
            self._scanner_idx = (self._scanner_idx + 1) % len(self._spline_ma)
            sx, sy = self._spline_ma[self._scanner_idx]
            self.coords(self._scan_outer, sx - 8, sy - 8, sx + 8, sy + 8)
            self.coords(self._scan_inner, sx - 4, sy - 4, sx + 4, sy + 4)
        self.after(55, self._tick_scanner)

    def _on_mouse_move(self, event):
        if not self._point_coords:
            return
        best_i = None
        best_d = 999999
        for idx, (cx, _yn, _yc, _yma) in enumerate(self._point_coords):
            d = abs(event.x - cx)
            if d < best_d:
                best_d = d
                best_i = idx
        if best_d <= 36:
            if self._hover_idx != best_i:
                self._hover_idx = best_i
                self._draw()
        elif self._hover_idx is not None:
            self._hover_idx = None
            self._draw()

    def _on_mouse_leave(self, _e):
        if self._hover_idx is not None:
            self._hover_idx = None
            self._draw()

    def _draw(self):
        self.delete("all")
        self._scan_outer = None
        self._scan_inner = None
        w = max(460, self.winfo_width() or 540)
        h = max(205, self.winfo_height() or 230)
        if not self._data:
            self.create_text(w // 2, h // 2, text="No billing trend yet. Add an order to visualize moving averages.", font=("Segoe UI", 10), fill=COLORS["text_soft"])
            self._spline_ma = []
            self._point_coords = []
            return

        pad_l, pad_r, pad_t, pad_b = 50, 24, 34, 34
        iw = max(120, w - pad_l - pad_r)
        ih = max(90, h - pad_t - pad_b)
        max_val = max(
            1000.0,
            max(max(float(p["net"]), float(p["collected"]), float(p.get("moving_avg", 0))) for p in self._data) * 1.15,
        )

        # Legend
        lg_x = w - 265
        self.create_oval(lg_x, 10, lg_x + 8, 18, fill=COLORS["navy"], outline="")
        self.create_text(lg_x + 14, 14, anchor="w", text="Net Billed", font=("Segoe UI", 8, "bold"), fill=COLORS["text_dark"])
        self.create_oval(lg_x + 82, 10, lg_x + 90, 18, fill=COLORS["teal"], outline="")
        self.create_text(lg_x + 96, 14, anchor="w", text="Collected", font=("Segoe UI", 8, "bold"), fill=COLORS["text_dark"])
        self.create_line(lg_x + 162, 14, lg_x + 178, 14, fill="#F59E0B", width=2, dash=(3, 2))
        self.create_text(lg_x + 184, 14, anchor="w", text="Moving Avg", font=("Segoe UI", 8, "bold"), fill="#B45309")

        for step in range(5):
            frac = step / 4.0
            y = pad_t + ih * (1.0 - frac)
            self.create_line(pad_l, y, w - pad_r, y, fill="#E6EEF7", dash=(3, 3))
            lbl = f"{(max_val * frac) / 1000:.1f}k" if max_val >= 1000 else f"{int(max_val * frac)}"
            self.create_text(pad_l - 8, y, anchor="e", text=lbl, font=("Consolas", 8), fill=COLORS["text_soft"])

        n = len(self._data)
        raw_net, raw_col, raw_ma = [], [], []
        self._point_coords = []
        for idx, pt in enumerate(self._data):
            cx = pad_l + (iw * idx / max(1, n - 1)) if n > 1 else pad_l + iw * 0.5
            yn = pad_t + ih - (float(pt["net"]) / max_val) * ih * self._reveal
            yc = pad_t + ih - (float(pt["collected"]) / max_val) * ih * self._reveal
            yma = pad_t + ih - (float(pt.get("moving_avg", pt["net"])) / max_val) * ih * self._reveal
            raw_net.append((cx, yn))
            raw_col.append((cx, yc))
            raw_ma.append((cx, yma))
            self._point_coords.append((cx, yn, yc, yma))
            self.create_text(cx, h - 14, text=str(pt["date"])[:5], font=("Consolas", 8), fill=COLORS["text_muted"])

        sp_net = _catmull_rom_points(raw_net, segments=10)
        sp_col = _catmull_rom_points(raw_col, segments=10)
        sp_ma = _catmull_rom_points(raw_ma, segments=10)
        self._spline_ma = sp_ma

        base_y = pad_t + ih
        if len(sp_net) >= 2:
            poly_net = [sp_net[0][0], base_y]
            for x, y in sp_net:
                poly_net.extend([x, y])
            poly_net.extend([sp_net[-1][0], base_y])
            self.create_polygon(poly_net, fill="#EBF3FF", outline="")

        if len(sp_col) >= 2:
            poly_col = [sp_col[0][0], base_y]
            for x, y in sp_col:
                poly_col.extend([x, y])
            poly_col.extend([sp_col[-1][0], base_y])
            self.create_polygon(poly_col, fill="#E6F8F5", outline="")

        if len(sp_net) >= 2:
            self.create_line(*[c for pair in sp_net for c in pair], fill=COLORS["navy"], width=3)
        if len(sp_col) >= 2:
            self.create_line(*[c for pair in sp_col for c in pair], fill=COLORS["teal"], width=2)
        if len(sp_ma) >= 2:
            self.create_line(*[c for pair in sp_ma for c in pair], fill="#F59E0B", width=2, dash=(5, 3))

        for cx, yn, yc, _yma in self._point_coords:
            self.create_oval(cx - 4, yn - 4, cx + 4, yn + 4, fill="#FFFFFF", outline=COLORS["navy"], width=2)
            self.create_oval(cx - 3, yc - 3, cx + 3, yc + 3, fill=COLORS["teal"], outline="#FFFFFF", width=1)

        if self._spline_ma:
            sx, sy = self._spline_ma[self._scanner_idx % len(self._spline_ma)]
            self._scan_outer = self.create_oval(sx - 8, sy - 8, sx + 8, sy + 8, fill="", outline="#F59E0B", width=2)
            self._scan_inner = self.create_oval(sx - 4, sy - 4, sx + 4, sy + 4, fill="#F59E0B", outline="#FFFFFF", width=2)

        if self._hover_idx is not None and 0 <= self._hover_idx < len(self._data):
            pt = self._data[self._hover_idx]
            cx, yn, _yc, _yma = self._point_coords[self._hover_idx]
            self.create_line(cx, pad_t, cx, base_y, fill=COLORS["navy"], dash=(4, 3), width=1)
            self.create_oval(cx - 6, yn - 6, cx + 6, yn + 6, fill=COLORS["navy"], outline="#FFFFFF", width=2)

            tw, th = 182, 74
            tx = min(w - tw - 10, max(pad_l + 6, cx + 12 if cx + tw + 20 < w else cx - tw - 12))
            ty = max(pad_t + 4, min(base_y - th - 6, yn - 24))
            create_rounded_rect(self, tx, ty, tx + tw, ty + th, r=10, fill="#FFFFFF", outline=COLORS["navy"], width=1)
            self.create_text(tx + 10, ty + 14, anchor="w", text=f"{pt['date']}  ({pt['orders']} orders)", font=("Segoe UI", 8, "bold"), fill=COLORS["navy"])
            self.create_text(tx + 10, ty + 32, anchor="w", text=f"Net: Rs. {float(pt['net']):,.0f}", font=("Consolas", 8, "bold"), fill=COLORS["text_dark"])
            self.create_text(tx + 10, ty + 48, anchor="w", text=f"Paid: Rs. {float(pt['collected']):,.0f}", font=("Consolas", 8), fill=COLORS["teal"])
            self.create_text(tx + 10, ty + 64, anchor="w", text=f"Mov Avg: Rs. {float(pt.get('moving_avg', 0)):,.0f}", font=("Consolas", 8), fill="#B45309")


class CapsuleBarChart(tk.Canvas):
    PALETTE = ["#155EEF", "#0D9488", "#0284C7", "#7C3AED", "#059669", "#F59E0B"]

    def __init__(self, parent, height=215, **kwargs):
        super().__init__(parent, height=height, bg="#FFFFFF", highlightthickness=0, **kwargs)
        self._cats = []
        self._prog = 1.0
        self._hover = None
        self._bar_boxes = []
        self._anim_id = None
        self.bind("<Configure>", lambda _e: self._draw())
        self.bind("<Motion>", self._on_move)
        self.bind("<Leave>", lambda _e: self._set_hover(None))

    def set_data(self, categories):
        self._cats = list(categories or [])[:6]
        self._prog = 0.1
        self._hover = None
        if self._anim_id:
            try:
                self.after_cancel(self._anim_id)
            except Exception:
                pass
        self._step_anim()

    def _step_anim(self):
        self._prog = min(1.0, self._prog + 0.1)
        self._draw()
        if self._prog < 1.0:
            self._anim_id = self.after(28, self._step_anim)
        else:
            self._anim_id = None

    def _set_hover(self, idx):
        if self._hover != idx:
            self._hover = idx
            self._draw()

    def _on_move(self, event):
        found = None
        for idx, (x0, y0, x1, y1) in enumerate(self._bar_boxes):
            if x0 - 6 <= event.x <= x1 + 6 and y0 - 14 <= event.y <= y1 + 10:
                found = idx
                break
        self._set_hover(found)

    def _draw(self):
        self.delete("all")
        w = max(290, self.winfo_width() or 340)
        h = max(195, self.winfo_height() or 215)
        self._bar_boxes = []
        if not self._cats:
            self.create_text(w // 2, h // 2, text="No test category data yet.", font=("Segoe UI", 10), fill=COLORS["text_soft"])
            return

        pad_l, pad_r, pad_t, pad_b = 34, 16, 22, 36
        iw = max(120, w - pad_l - pad_r)
        ih = max(90, h - pad_t - pad_b)
        max_cnt = max(1, max(int(c["test_count"] or 0) for c in self._cats))

        for step in range(4):
            frac = step / 3.0
            y = pad_t + ih * (1.0 - frac)
            self.create_line(pad_l, y, w - pad_r, y, fill="#E8F0F7", dash=(2, 3))
            self.create_text(pad_l - 6, y, anchor="e", text=str(int(round(max_cnt * frac))), font=("Consolas", 8), fill=COLORS["text_soft"])

        n = len(self._cats)
        slot = iw / max(1, n)
        bw = min(30, max(16, int(slot * 0.48)))

        for idx, cat in enumerate(self._cats):
            cnt = int(cat["test_count"] or 0)
            cx = pad_l + slot * (idx + 0.5)
            x0, x1 = cx - bw / 2, cx + bw / 2
            create_rounded_rect(self, x0, pad_t, x1, pad_t + ih, r=bw // 2, fill="#F1F5F9", outline="")

            local_p = max(0.0, min(1.0, (self._prog * 1.2) - idx * 0.05))
            bar_h = max(10, (cnt / max_cnt) * ih * local_p)
            y0 = pad_t + ih - bar_h
            col = self.PALETTE[idx % len(self.PALETTE)]
            if self._hover == idx:
                create_rounded_rect(self, x0 - 3, y0 - 3, x1 + 3, pad_t + ih + 2, r=bw // 2 + 2, fill="#DBEAFE", outline="")
            create_rounded_rect(self, x0, y0, x1, pad_t + ih, r=bw // 2, fill=col, outline="")
            self.create_oval(cx - bw * 0.22, y0 + 3, cx + bw * 0.22, y0 + 3 + bw * 0.44, fill="#FFFFFF", outline="")
            self.create_text(cx, y0 - 9, text=str(cnt), font=("Consolas", 8, "bold"), fill=COLORS["text_dark"])

            lbl = str(cat["category"] or "Gen")[:8]
            self.create_text(cx, h - 14, text=lbl, font=("Segoe UI", 8, "bold" if self._hover == idx else "normal"), fill=COLORS["text_dark"])
            self._bar_boxes.append((x0, y0, x1, pad_t + ih))


class DonutStatCanvas(tk.Canvas):
    def __init__(self, parent, height=160, **kwargs):
        super().__init__(parent, height=height, bg="#FFFFFF", highlightthickness=0, **kwargs)
        self._segments = []
        self._center_val = "0"
        self._center_lbl = "Orders"
        self._sweep = 1.0
        self._anim_id = None
        self.bind("<Configure>", lambda _e: self._draw())

    def set_data(self, segments, center_val, center_lbl="Orders"):
        self._segments = list(segments or [])
        self._center_val = str(center_val)
        self._center_lbl = center_lbl
        self._sweep = 0.1
        if self._anim_id:
            try:
                self.after_cancel(self._anim_id)
            except Exception:
                pass
        self._tick()

    def _tick(self):
        self._sweep = min(1.0, self._sweep + 0.1)
        self._draw()
        if self._sweep < 1.0:
            self._anim_id = self.after(26, self._tick)
        else:
            self._anim_id = None

    def _draw(self):
        self.delete("all")
        w = max(240, self.winfo_width() or 280)
        h = max(140, self.winfo_height() or 160)
        cx = 74
        cy = h // 2
        rad = min(52, h // 2 - 14)

        total = sum(max(0, s[1]) for s in self._segments)
        self.create_oval(cx - rad, cy - rad, cx + rad, cy + rad, outline="#E2E8F0", width=12)

        if total > 0:
            start_ang = 90.0
            for _lbl, val, col in self._segments:
                if val <= 0:
                    continue
                ext = -(val / total) * 359.2 * self._sweep
                if abs(ext) >= 1.5:
                    self.create_arc(cx - rad, cy - rad, cx + rad, cy + rad, start=start_ang, extent=ext, outline=col, width=12, style="arc")
                start_ang += ext

        self.create_text(cx, cy - 6, text=self._center_val, font=("Consolas", 14, "bold"), fill=COLORS["text_dark"])
        self.create_text(cx, cy + 12, text=self._center_lbl, font=("Segoe UI", 8), fill=COLORS["text_soft"])

        lx = cx + rad + 22
        ly = max(22, cy - (len(self._segments) * 26) // 2)
        for lbl, val, col in self._segments:
            pct = int(round((val / total) * 100)) if total > 0 else 0
            self.create_oval(lx, ly + 4, lx + 10, ly + 14, fill=col, outline="")
            self.create_text(lx + 16, ly + 9, anchor="w", text=f"{lbl}: {val} ({pct}%)", font=("Segoe UI", 9, "bold"), fill=COLORS["text_dark"])
            ly += 26


class MiniCalendarWidget(tk.Frame):
    def __init__(self, parent, on_select_date=None):
        super().__init__(parent, bg="#FFFFFF")
        now = datetime.now()
        self.year = now.year
        self.month = now.month
        self.active_dates = set()
        self.on_select_date = on_select_date

        hdr = tk.Frame(self, bg="#FFFFFF")
        hdr.pack(fill="x", pady=(0, 6))
        tk.Button(hdr, text="<", bg="#EFF6FF", fg=COLORS["navy"], relief="flat", font=("Segoe UI", 9, "bold"), width=3, cursor="hand2", command=self._prev_month).pack(side="left")
        self.lbl_month = tk.Label(hdr, text="", font=("Segoe UI", 10, "bold"), bg="#FFFFFF", fg=COLORS["text_dark"])
        self.lbl_month.pack(side="left", expand=True)
        tk.Button(hdr, text=">", bg="#EFF6FF", fg=COLORS["navy"], relief="flat", font=("Segoe UI", 9, "bold"), width=3, cursor="hand2", command=self._next_month).pack(side="right")

        self.grid_frm = tk.Frame(self, bg="#FFFFFF")
        self.grid_frm.pack(fill="both", expand=True)
        self._render()

    def set_order_dates(self, dates_dict):
        parsed = set()
        for k in (dates_dict or {}).keys():
            for fmt in ("%d-%m-%Y", "%Y-%m-%d", "%d/%m/%Y"):
                try:
                    dt = datetime.strptime(str(k).strip(), fmt)
                    parsed.add(dt.strftime("%d-%m-%Y"))
                    break
                except Exception:
                    pass
        self.active_dates = parsed
        self._render()

    def _prev_month(self):
        if self.month == 1:
            self.month = 12
            self.year -= 1
        else:
            self.month -= 1
        self._render()

    def _next_month(self):
        if self.month == 12:
            self.month = 1
            self.year += 1
        else:
            self.month += 1
        self._render()

    def _render(self):
        for w in self.grid_frm.winfo_children():
            w.destroy()
        self.lbl_month.configure(text=f"{calendar.month_name[self.month]} {self.year}")

        days = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"]
        for c, d in enumerate(days):
            tk.Label(self.grid_frm, text=d, font=("Segoe UI", 8, "bold"), bg="#FFFFFF", fg=COLORS["text_soft"], width=4).grid(row=0, column=c, pady=(0, 3))

        today_str = datetime.now().strftime("%d-%m-%Y")
        cal = calendar.monthcalendar(self.year, self.month)
        for r, week in enumerate(cal, start=1):
            for c, day in enumerate(week):
                if day == 0:
                    tk.Label(self.grid_frm, text="", bg="#FFFFFF", width=4).grid(row=r, column=c, pady=1)
                    continue
                d_str = f"{day:02d}-{self.month:02d}-{self.year}"
                is_today = d_str == today_str
                has_orders = d_str in self.active_dates
                bg = COLORS["navy"] if is_today else ("#DBEAFE" if has_orders else "#FFFFFF")
                fg = "#FFFFFF" if is_today else (COLORS["navy"] if has_orders else COLORS["text_dark"])
                btn = tk.Button(
                    self.grid_frm,
                    text=str(day),
                    font=("Segoe UI", 8, "bold" if (is_today or has_orders) else "normal"),
                    bg=bg,
                    fg=fg,
                    activebackground=COLORS["teal"],
                    activeforeground="#FFFFFF",
                    relief="flat",
                    bd=0,
                    width=3,
                    cursor="hand2",
                    command=lambda ds=d_str: self.on_select_date(ds) if self.on_select_date else None,
                )
                btn.grid(row=r, column=c, padx=1, pady=1)


class SplashScreen(tk.Tk):
    """Crisp Hospital Blue & Porcelain White Splash Screen (no Windows alpha transparency glitches)."""

    def __init__(self, title_text="PATHOLOGY LAB PRO", subtitle_text="Hospital Clinical & Diagnostic Suite", sound=None, on_done=None, ico_name="app_icon.ico"):
        super().__init__()
        self._on_done = on_done
        self._sound = sound or SoundEngine()
        apply_window_icon(self, ico_name)
        self.overrideredirect(True)
        w, h = 560, 340
        sw = self.winfo_screenwidth()
        sh = self.winfo_screenheight()
        x = max(0, (sw - w) // 2)
        y = max(0, (sh - h) // 2)
        self.geometry(f"{w}x{h}+{x}+{y}")
        self.configure(bg="#FFFFFF")

        self.canvas = tk.Canvas(self, width=w, height=h, bg="#FFFFFF", highlightthickness=2, highlightbackground=COLORS["navy"])
        self.canvas.pack(fill="both", expand=True)

        # Top Royal Medical Blue Header Band
        self.canvas.create_rectangle(0, 0, w, 12, fill=COLORS["navy"], outline="")
        self.canvas.create_rectangle(w // 2, 0, w, 12, fill=COLORS["teal"], outline="")

        # Orbital Clinical Cross Emblem
        self.canvas.create_oval(232, 34, 328, 130, outline="#DBEAFE", width=4)
        self._arc_outer = self.canvas.create_arc(232, 34, 328, 130, start=0, extent=110, outline=COLORS["navy"], width=4, style="arc")
        self._arc_inner = self.canvas.create_arc(242, 44, 318, 120, start=180, extent=100, outline=COLORS["teal"], width=3, style="arc")
        self.canvas.create_oval(250, 52, 310, 112, fill="#EFF6FF", outline=COLORS["navy"], width=2)
        self.canvas.create_rectangle(275, 65, 285, 99, fill=COLORS["navy"], outline="")
        self.canvas.create_rectangle(263, 77, 297, 87, fill=COLORS["teal"], outline="")

        self._title_item = self.canvas.create_text(280, 162, text="", font=("Segoe UI", 20, "bold"), fill=COLORS["text_dark"])
        self.canvas.create_text(280, 192, text=subtitle_text, font=("Segoe UI", 10), fill=COLORS["text_soft"])

        self._ecg_id = self.canvas.create_line(140, 224, 420, 224, fill=COLORS["teal"], width=2)
        self._status_item = self.canvas.create_text(280, 254, text="Booting Clinical Suite...", font=("Segoe UI", 9, "bold"), fill=COLORS["navy"])

        create_rounded_rect(self.canvas, 86, 274, 474, 288, r=7, fill="#E2ECF5", outline="")
        self._bar = create_rounded_rect(self.canvas, 86, 274, 102, 288, r=7, fill=COLORS["navy"], outline="")
        self._pct_item = self.canvas.create_text(280, 308, text="0%", font=("Consolas", 9, "bold"), fill=COLORS["text_muted"])

        self._full_title = title_text
        self._progress = 0
        self._angle = 0

        self.update_idletasks()
        self.after(60, self._play_intro)
        self.after(30, self._tick)

    def _play_intro(self):
        self._sound.play("startup")

    def _tick(self):
        self._angle = (self._angle + 15) % 360
        self.canvas.itemconfigure(self._arc_outer, start=self._angle)
        self.canvas.itemconfigure(self._arc_inner, start=(360 - self._angle * 2) % 360)

        pts = []
        phase = (self._progress / 100.0) * 2.2
        for i in range(42):
            px = 136 + i * 7
            u = ((i / 42.0) * 1.4 - phase) % 1.0
            py = 224
            if 0.34 <= u < 0.39:
                py = 211
            elif 0.39 <= u < 0.44:
                py = 233
            elif 0.56 < u < 0.66:
                py = 219
            pts.extend([px, py])
        if len(pts) >= 4:
            self.canvas.coords(self._ecg_id, *pts)

        self._progress = min(100, self._progress + 4)
        bar_x = 102 + int(372 * (self._progress / 100.0))
        self.canvas.delete(self._bar)
        self._bar = create_rounded_rect(self.canvas, 86, 274, bar_x, 288, r=7, fill=COLORS["navy"], outline="")
        self.canvas.itemconfigure(self._pct_item, text=f"{self._progress}%")

        chars = max(1, int(len(self._full_title) * min(1.0, self._progress / 48.0)))
        self.canvas.itemconfigure(self._title_item, text=self._full_title[:chars])

        if self._progress < 35:
            msg = "Loading hospital SQLite database..."
        elif self._progress < 70:
            msg = "Initializing Referring Doctors CRM & Auto-Flagger..."
        elif self._progress < 95:
            msg = "Preparing clinical charts & reports..."
        else:
            msg = "Ready!"
        self.canvas.itemconfigure(self._status_item, text=msg)

        if self._progress < 100:
            self.after(28, self._tick)
        else:
            self.after(120, self._finish)

    def _finish(self):
        self.destroy()
        if self._on_done:
            self._on_done()
