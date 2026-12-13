import os
import sys
import ctypes
import webview

import database as db
from api.bridge import LabBridge


def _resource_path(*parts):
    base = getattr(sys, "_MEIPASS", os.path.dirname(os.path.abspath(__file__)))
    return os.path.join(base, *parts)


def _set_windows_app_id(app_id: str):
    if sys.platform.startswith("win"):
        try:
            ctypes.windll.shell32.SetCurrentProcessExplicitAppUserModelID(app_id)
        except Exception:
            pass


def main():
    _set_windows_app_id("HomigoCare.DiagnosticLabSuite.8.0")
    db.init_db()
    bridge = LabBridge()
    ui_entry = _resource_path("ui", "index.html")
    if not os.path.exists(ui_entry):
        raise FileNotFoundError(f"Missing UI entrypoint: {ui_entry}")

    window = webview.create_window(
        "Homigo Care — Diagnostic Lab Suite v8.0",
        url=ui_entry,
        js_api=bridge,
        width=1380,
        height=850,
        min_size=(1180, 700),
        maximized=True,
        text_select=True,
        background_color="#F4FAFB",
    )
    bridge.attach_window(window)
    icon_path = _resource_path("assets", "icons", "app_icon.ico")
    try:
        if os.path.exists(icon_path):
            webview.start(debug=False, icon=icon_path)
        else:
            webview.start(debug=False)
    except TypeError:
        webview.start(debug=False)


if __name__ == "__main__":
    main()
