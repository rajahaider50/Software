import os
import sys
import webview

import database as db
from api.bridge import KeyGenBridge


def _resource_path(*parts):
    base = getattr(sys, "_MEIPASS", os.path.dirname(os.path.abspath(__file__)))
    return os.path.join(base, *parts)


def main():
    db.init_db()
    db.init_license_keys()
    bridge = KeyGenBridge()
    ui_entry = _resource_path("ui", "keygen.html")
    if not os.path.exists(ui_entry):
        raise FileNotFoundError(f"Missing KeyGen UI entrypoint: {ui_entry}")

    window = webview.create_window(
        "Homigo Care — Secret Key Manager",
        url=ui_entry,
        js_api=bridge,
        width=1020,
        height=720,
        min_size=(900, 620),
        text_select=True,
        background_color="#F4FAFB",
    )
    bridge.attach_window(window)
    webview.start(debug=False)


if __name__ == "__main__":
    main()
