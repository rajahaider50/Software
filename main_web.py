import os
import sys
import webview

import database as db
from api.bridge import LabBridge


def _resource_path(*parts):
    base = getattr(sys, "_MEIPASS", os.path.dirname(os.path.abspath(__file__)))
    return os.path.join(base, *parts)


def main():
    db.init_db()
    bridge = LabBridge()
    ui_entry = _resource_path("ui", "index.html")
    if not os.path.exists(ui_entry):
        raise FileNotFoundError(f"Missing UI entrypoint: {ui_entry}")

    window = webview.create_window(
        "Homigo Care — Diagnostic Lab Suite",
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
    webview.start(debug=False)


if __name__ == "__main__":
    main()
