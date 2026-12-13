import os
import sys
import shutil
import subprocess
from datetime import datetime, timedelta

import database as db


def _safe_open_file(path):
    if not path or not os.path.exists(path):
        return False
    try:
        if sys.platform.startswith("win"):
            os.startfile(path)  # type: ignore[attr-defined]
        elif sys.platform == "darwin":
            subprocess.Popen(["open", path])
        else:
            subprocess.Popen(["xdg-open", path])
        return True
    except Exception:
        return False


def _reports_dir():
    rdir = os.path.join(db.APP_DIR, "reports")
    os.makedirs(rdir, exist_ok=True)
    return rdir


class LabBridge:
    """pywebview JS API bridge with Python-enforced RBAC & SQLite operations."""

    def __init__(self):
        self._window = None
        self._current_user = None

    def attach_window(self, window):
        self._window = window

    # ── Session & Auth ───────────────────────────────────────────
    def _actor(self):
        return (self._current_user or {}).get("username") or "system"

    def _require_auth(self):
        if not self._current_user:
            raise PermissionError("Please sign in first.")
        return self._current_user

    def _require_admin(self):
        user = self._require_auth()
        if user.get("role") != "Admin":
            raise PermissionError("Administrator permission is required for this action.")
        return user

    def get_bootstrap_state(self):
        """Called during SCR-01 splash intro while DB initializes."""
        db.init_db()
        settings = db.get_lab_settings()
        lic = db.get_license_status()
        return {
            "ok": True,
            "mode": "desktop",
            "settings": settings,
            "license": lic,
            "user": self._current_user,
        }

    def login(self, username, password):
        try:
            res = db.verify_user_detailed(username, password)
            if not res.get("ok"):
                return res
            self._current_user = res["user"]
            return {
                "ok": True,
                "user": self._current_user,
                "settings": db.get_lab_settings(),
                "license": db.get_license_status(),
            }
        except Exception as exc:
            return {"ok": False, "error": str(exc)}

    def register(self, full_name, username, password):
        try:
            res = db.register_user(username, full_name, password)
            return {
                "ok": True,
                "status": res["status"],
                "message": "Account created! An Admin must approve your account in Users & Secret Keys before sign in.",
            }
        except Exception as exc:
            return {"ok": False, "error": str(exc)}

    def change_my_password(self, new_password, current_password=None):
        try:
            user = self._require_auth()
            db.change_user_password(
                user["id"],
                new_password,
                current_password=current_password,
                clear_force=True,
                actor=user["username"],
            )
            self._current_user["must_change_password"] = 0
            return {"ok": True, "user": self._current_user}
        except Exception as exc:
            return {"ok": False, "error": str(exc)}

    def logout(self):
        if self._current_user:
            db.log_activity("auth", f"Signed Out: {self._current_user['username']}", "", self._current_user["username"])
        self._current_user = None
        return {"ok": True}

    def get_session(self):
        return {"ok": True, "user": self._current_user}

    # ── Dashboard & Global Intelligence ──────────────────────────
    def get_dashboard(self):
        try:
            self._require_auth()
            metrics = db.get_dashboard_metrics()
            metrics["license"] = db.get_license_status()
            return {"ok": True, "data": metrics}
        except Exception as exc:
            return {"ok": False, "error": str(exc)}

    def get_notifications(self):
        try:
            self._require_auth()
            return {"ok": True, "alerts": db.get_notifications()}
        except Exception as exc:
            return {"ok": False, "error": str(exc)}

    def global_search(self, query):
        try:
            self._require_auth()
            return {"ok": True, "results": db.global_search(query)}
        except Exception as exc:
            return {"ok": False, "error": str(exc)}

    # ── Orders, Booking & Results ────────────────────────────────
    def next_lab_no(self):
        try:
            self._require_auth()
            return {"ok": True, "lab_no": db.next_lab_no()}
        except Exception as exc:
            return {"ok": False, "error": str(exc)}

    def list_orders(self, q="", status="ALL"):
        try:
            self._require_auth()
            return {"ok": True, "orders": db.get_orders_list(q=q, status=status)}
        except Exception as exc:
            return {"ok": False, "error": str(exc)}

    def get_order_detail(self, order_id):
        try:
            self._require_auth()
            detail = db.get_order_detail(order_id)
            if not detail:
                return {"ok": False, "error": "Order not found."}
            return {"ok": True, "data": detail}
        except Exception as exc:
            return {"ok": False, "error": str(exc)}

    def create_order(self, payload):
        try:
            user = self._require_auth()
            res = db.save_order_full(payload, actor=user["username"])
            return {"ok": True, "data": res}
        except Exception as exc:
            return {"ok": False, "error": str(exc)}

    def save_results(self, order_id, results_list, status="Completed"):
        try:
            user = self._require_auth()
            res = db.save_results_bulk(order_id, results_list, status=status, actor=user["username"])
            return {"ok": True, "data": res}
        except Exception as exc:
            return {"ok": False, "error": str(exc)}

    def delete_order(self, order_id):
        try:
            user = self._require_admin()
            db.delete_order_record(order_id, actor=user["username"])
            return {"ok": True}
        except Exception as exc:
            return {"ok": False, "error": str(exc)}

    def generate_report_pdf(self, order_id):
        try:
            self._require_auth()
            import report_pdf
            detail = db.get_order_detail(order_id)
            if not detail:
                return {"ok": False, "error": "Order not found."}
            lab_clean = str(detail["order"].get("lab_no") or order_id).replace("/", "-").replace("\\", "-")
            out_path = os.path.join(_reports_dir(), f"Report_{lab_clean}_{int(order_id)}.pdf")
            report_pdf.generate_lab_report_pdf(int(order_id), out_path)
            _safe_open_file(out_path)
            return {"ok": True, "path": out_path}
        except Exception as exc:
            return {"ok": False, "error": str(exc)}

    def generate_receipt_pdf(self, order_id):
        try:
            self._require_auth()
            import report_pdf
            detail = db.get_order_detail(order_id)
            if not detail:
                return {"ok": False, "error": "Order not found."}
            lab_clean = str(detail["order"].get("lab_no") or order_id).replace("/", "-").replace("\\", "-")
            out_path = os.path.join(_reports_dir(), f"Receipt_80mm_{lab_clean}_{int(order_id)}.pdf")
            report_pdf.generate_receipt_pdf(int(order_id), out_path)
            _safe_open_file(out_path)
            return {"ok": True, "path": out_path}
        except Exception as exc:
            return {"ok": False, "error": str(exc)}

    # ── Patients & Dues ──────────────────────────────────────────
    def get_patients(self, q="", dues_only=False):
        try:
            self._require_auth()
            return {"ok": True, "patients": db.get_patients_summary(search_q=q, dues_only=bool(dues_only))}
        except Exception as exc:
            return {"ok": False, "error": str(exc)}

    def collect_payment(self, order_id, add_amount, new_discount=None):
        try:
            user = self._require_auth()
            remaining = db.record_order_payment(order_id, add_amount, new_discount=new_discount, actor=user["username"])
            return {"ok": True, "remaining_due": remaining}
        except Exception as exc:
            return {"ok": False, "error": str(exc)}

    def export_orders_csv(self, q="", status="ALL"):
        try:
            self._require_auth()
            csv_txt = db.export_orders_csv_text(q=q, status=status)
            out_path = None
            if self._window is not None:
                try:
                    import webview
                    res = self._window.create_file_dialog(
                        webview.SAVE_DIALOG,
                        save_filename=f"Homigo_Care_Orders_{datetime.now().strftime('%Y%m%d')}.csv",
                        file_types=("CSV Files (*.csv)",),
                    )
                    if res:
                        out_path = res if isinstance(res, str) else res[0]
                except Exception:
                    out_path = None
            if not out_path:
                out_dir = os.path.join(db.APP_DIR, "exports")
                os.makedirs(out_dir, exist_ok=True)
                out_path = os.path.join(out_dir, f"Homigo_Care_Orders_{datetime.now().strftime('%Y%m%d_%H%M%S')}.csv")
            with open(out_path, "w", encoding="utf-8-sig", newline="") as fp:
                fp.write(csv_txt)
            return {"ok": True, "path": out_path}
        except Exception as exc:
            return {"ok": False, "error": str(exc)}

    # ── Test Catalog ─────────────────────────────────────────────
    def list_tests(self):
        try:
            self._require_auth()
            return {"ok": True, "tests": db.get_tests_catalog()}
        except Exception as exc:
            return {"ok": False, "error": str(exc)}

    def save_test(self, test_id, payload):
        try:
            user = self._require_admin()
            res = db.save_test_full(test_id, payload, actor=user["username"])
            return {"ok": True, "data": res}
        except Exception as exc:
            return {"ok": False, "error": str(exc)}

    def delete_test(self, test_id):
        try:
            user = self._require_admin()
            db.delete_test_record(test_id, actor=user["username"])
            return {"ok": True}
        except Exception as exc:
            return {"ok": False, "error": str(exc)}

    # ── Doctors CRM ──────────────────────────────────────────────
    def list_doctors(self, q="", status="All"):
        try:
            self._require_auth()
            return {"ok": True, "doctors": db.get_all_doctors(search_q=q, status_filter=status)}
        except Exception as exc:
            return {"ok": False, "error": str(exc)}

    def get_doctor_profile(self, doc_id):
        try:
            self._require_auth()
            prof = db.get_doctor_profile(doc_id)
            if not prof:
                return {"ok": False, "error": "Doctor not found."}
            return {"ok": True, "doctor": prof}
        except Exception as exc:
            return {"ok": False, "error": str(exc)}

    def save_doctor(self, payload):
        try:
            user = self._require_auth()
            db.save_doctor_record(
                payload.get("id"),
                payload.get("name"),
                specialty=payload.get("specialty", ""),
                phone=payload.get("phone", ""),
                qualification=payload.get("qualification", ""),
                clinic_name=payload.get("clinic_name", ""),
                city=payload.get("city", ""),
                email=payload.get("email", ""),
                pmdc_no=payload.get("pmdc_no", ""),
                commission_pct=payload.get("commission_pct", 0),
                status=payload.get("status", "Active"),
                notes=payload.get("notes", ""),
                actor=user["username"],
            )
            return {"ok": True}
        except Exception as exc:
            return {"ok": False, "error": str(exc)}

    def delete_doctor(self, doc_id):
        try:
            user = self._require_admin()
            db.delete_doctor_record(doc_id, actor=user["username"])
            return {"ok": True}
        except Exception as exc:
            return {"ok": False, "error": str(exc)}

    def export_doctors_csv(self):
        try:
            self._require_auth()
            csv_txt = db.export_doctors_csv_text()
            out_path = None
            if self._window is not None:
                try:
                    import webview
                    res = self._window.create_file_dialog(
                        webview.SAVE_DIALOG,
                        save_filename=f"Homigo_Care_Doctors_{datetime.now().strftime('%Y%m%d')}.csv",
                        file_types=("CSV Files (*.csv)",),
                    )
                    if res:
                        out_path = res if isinstance(res, str) else res[0]
                except Exception:
                    out_path = None
            if not out_path:
                out_dir = os.path.join(db.APP_DIR, "exports")
                os.makedirs(out_dir, exist_ok=True)
                out_path = os.path.join(out_dir, f"Homigo_Care_Doctors_{datetime.now().strftime('%Y%m%d_%H%M%S')}.csv")
            with open(out_path, "w", encoding="utf-8-sig", newline="") as fp:
                fp.write(csv_txt)
            return {"ok": True, "path": out_path}
        except Exception as exc:
            return {"ok": False, "error": str(exc)}

    # ── Settings, Backups & Diagnostics ──────────────────────────
    def get_settings(self):
        try:
            self._require_auth()
            return {"ok": True, "settings": db.get_lab_settings(), "diagnostics": db.get_system_diagnostics()}
        except Exception as exc:
            return {"ok": False, "error": str(exc)}

    def save_settings(self, payload):
        try:
            user = self._require_admin()
            db.save_lab_settings(payload, actor=user["username"])
            return {"ok": True, "settings": db.get_lab_settings()}
        except Exception as exc:
            return {"ok": False, "error": str(exc)}

    def save_visual_preferences(self, visual_effects, sound_enabled):
        try:
            self._require_auth()
            cur = db.get_lab_settings()
            cur["visual_effects"] = visual_effects
            cur["sound_enabled"] = 1 if sound_enabled else 0
            db.save_lab_settings(cur, actor=self._actor())
            return {"ok": True, "settings": db.get_lab_settings()}
        except Exception as exc:
            return {"ok": False, "error": str(exc)}

    def pick_logo_file(self):
        try:
            self._require_admin()
            if self._window is None:
                return {"ok": False, "error": "Desktop dialog unavailable."}
            import webview
            res = self._window.create_file_dialog(
                webview.OPEN_DIALOG,
                file_types=("Image Files (*.png;*.jpg;*.jpeg)",),
            )
            if not res:
                return {"ok": False, "cancelled": True}
            src = res if isinstance(res, str) else res[0]
            uploads = os.path.join(db.APP_DIR, "uploads")
            os.makedirs(uploads, exist_ok=True)
            ext = os.path.splitext(src)[1] or ".png"
            dest = os.path.join(uploads, f"custom_lab_logo{ext}")
            shutil.copy2(src, dest)
            return {"ok": True, "path": dest}
        except Exception as exc:
            return {"ok": False, "error": str(exc)}

    def run_diagnostics(self):
        try:
            self._require_auth()
            return {"ok": True, "diagnostics": db.get_system_diagnostics()}
        except Exception as exc:
            return {"ok": False, "error": str(exc)}

    def create_backup(self):
        try:
            self._require_auth()
            dest = db.backup_database()
            return {"ok": True, "path": dest, "diagnostics": db.get_system_diagnostics()}
        except Exception as exc:
            return {"ok": False, "error": str(exc)}

    def restore_backup(self):
        try:
            self._require_admin()
            if self._window is None:
                return {"ok": False, "error": "Desktop dialog unavailable."}
            import webview
            res = self._window.create_file_dialog(
                webview.OPEN_DIALOG,
                file_types=("SQLite Database (*.db)",),
            )
            if not res:
                return {"ok": False, "cancelled": True}
            src = res if isinstance(res, str) else res[0]
            db.restore_database(src)
            return {"ok": True, "diagnostics": db.get_system_diagnostics()}
        except Exception as exc:
            return {"ok": False, "error": str(exc)}

    # ── Users & Secret Keys (Admin Enforced) ─────────────────────
    def list_users(self):
        try:
            self._require_admin()
            return {"ok": True, "users": db.get_users_list()}
        except Exception as exc:
            return {"ok": False, "error": str(exc)}

    def save_user(self, payload):
        try:
            user = self._require_admin()
            db.save_user_record(
                payload.get("username"),
                payload.get("full_name"),
                payload.get("password"),
                role=payload.get("role", "Operator"),
                actor=user["username"],
            )
            return {"ok": True, "users": db.get_users_list()}
        except Exception as exc:
            return {"ok": False, "error": str(exc)}

    def approve_user(self, user_id):
        try:
            user = self._require_admin()
            db.approve_user(user_id, actor=user["username"])
            return {"ok": True, "users": db.get_users_list()}
        except Exception as exc:
            return {"ok": False, "error": str(exc)}

    def toggle_user(self, user_id):
        try:
            user = self._require_admin()
            db.toggle_user_active(user_id, actor=user["username"])
            return {"ok": True, "users": db.get_users_list()}
        except Exception as exc:
            return {"ok": False, "error": str(exc)}

    def delete_user(self, user_id):
        try:
            user = self._require_admin()
            db.delete_user_record(user_id, actor=user["username"])
            return {"ok": True, "users": db.get_users_list()}
        except Exception as exc:
            return {"ok": False, "error": str(exc)}

    def list_license_keys(self):
        try:
            self._require_admin()
            rows = db.list_license_keys()
            now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
            for r in rows:
                if not r["is_active"]:
                    r["computed_status"] = "Disabled"
                elif str(r["expires_at"]) < now_str:
                    r["computed_status"] = "Expired"
                else:
                    r["computed_status"] = "Active"
            return {"ok": True, "keys": rows, "license": db.get_license_status()}
        except Exception as exc:
            return {"ok": False, "error": str(exc)}

    def generate_license_key(self, days, hours, label):
        try:
            user = self._require_admin()
            d = max(0, int(days or 0))
            h = max(0, int(hours or 0))
            if d <= 0 and h <= 0:
                return {"ok": False, "error": "Provide at least 1 Day or 1 Hour."}
            exp_dt = datetime.now() + timedelta(days=d, hours=h)
            total_days_label = max(1, d + (1 if h > 0 and d == 0 else 0))
            import secrets
            key_str = f"LAB-{total_days_label}D-{secrets.token_hex(2).upper()}-{secrets.token_hex(2).upper()}"
            conn = db.get_conn()
            conn.execute(
                """
                INSERT INTO license_keys (license_key, label, days_valid, expires_at, is_active, created_by, created_at)
                VALUES (?, ?, ?, ?, 1, ?, ?)
                """,
                (key_str, (label or "").strip(), total_days_label, exp_dt.strftime("%Y-%m-%d %H:%M:%S"), user["username"], datetime.now().strftime("%Y-%m-%d %H:%M:%S")),
            )
            conn.commit()
            conn.close()
            db.log_activity("key", f"License Key Created: {key_str}", f"{d}d {h}h | {label or 'Client'}", user["username"])
            return {"ok": True, "license_key": key_str, "expires_at": exp_dt.strftime("%Y-%m-%d %H:%M:%S")}
        except Exception as exc:
            return {"ok": False, "error": str(exc)}

    def toggle_license_key(self, key_id, is_active):
        try:
            self._require_admin()
            db.set_license_key_active(key_id, bool(is_active))
            return {"ok": True}
        except Exception as exc:
            return {"ok": False, "error": str(exc)}

    def delete_license_key(self, key_id):
        try:
            self._require_admin()
            db.delete_license_key(key_id)
            return {"ok": True}
        except Exception as exc:
            return {"ok": False, "error": str(exc)}

    def activate_license(self, key_value):
        try:
            self._require_auth()
            res = db.activate_license_key(key_value, actor=self._actor())
            res["license"] = db.get_license_status()
            return res
        except Exception as exc:
            return {"ok": False, "error": str(exc)}

    def deactivate_license(self):
        try:
            user = self._require_admin()
            res = db.deactivate_license_key(actor=user["username"])
            res["license"] = db.get_license_status()
            return res
        except Exception as exc:
            return {"ok": False, "error": str(exc)}

    def validate_license_key(self, key_value):
        try:
            self._require_auth()
            ok, msg = db.validate_license_key(key_value)
            return {"ok": True, "valid": ok, "message": msg}
        except Exception as exc:
            return {"ok": False, "valid": False, "message": str(exc)}


class KeyGenBridge:
    """Standalone Owner Secret Key Manager JS bridge for secret_key_web.py."""

    def __init__(self):
        self._window = None

    def attach_window(self, window):
        self._window = window

    def bootstrap(self):
        db.init_db()
        db.init_license_keys()
        return {"ok": True, "db_path": db.DB_PATH, "keys": self._all_keys(), "license": db.get_license_status()}

    def _all_keys(self):
        rows = db.list_license_keys()
        now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        for r in rows:
            if not r["is_active"]:
                r["computed_status"] = "Disabled"
            elif str(r["expires_at"]) < now_str:
                r["computed_status"] = "Expired"
            else:
                r["computed_status"] = "Active"
        return rows

    def list_keys(self):
        try:
            return {"ok": True, "keys": self._all_keys(), "license": db.get_license_status()}
        except Exception as exc:
            return {"ok": False, "error": str(exc)}

    def generate_key(self, days, hours, label):
        try:
            d = max(0, int(days or 0))
            h = max(0, int(hours or 0))
            if d <= 0 and h <= 0:
                return {"ok": False, "error": "Enter at least 1 Day or 1 Hour."}
            exp_dt = datetime.now() + timedelta(days=d, hours=h)
            total_days_label = max(1, d + (1 if h > 0 and d == 0 else 0))
            import secrets
            key_str = f"LAB-{total_days_label}D-{secrets.token_hex(2).upper()}-{secrets.token_hex(2).upper()}"
            conn = db.get_conn()
            conn.execute(
                """
                INSERT INTO license_keys (license_key, label, days_valid, expires_at, is_active, created_by, created_at)
                VALUES (?, ?, ?, ?, 1, 'owner', ?)
                """,
                (key_str, (label or "").strip(), total_days_label, exp_dt.strftime("%Y-%m-%d %H:%M:%S"), datetime.now().strftime("%Y-%m-%d %H:%M:%S")),
            )
            conn.commit()
            conn.close()
            db.log_activity("key", f"Owner Key Issued: {key_str}", f"{d}d {h}h | {label or 'Client'}", "owner")
            return {"ok": True, "license_key": key_str, "expires_at": exp_dt.strftime("%Y-%m-%d %H:%M:%S"), "keys": self._all_keys(), "license": db.get_license_status()}
        except Exception as exc:
            return {"ok": False, "error": str(exc)}

    def toggle_key(self, key_id, is_active):
        try:
            db.set_license_key_active(key_id, bool(is_active))
            return {"ok": True, "keys": self._all_keys(), "license": db.get_license_status()}
        except Exception as exc:
            return {"ok": False, "error": str(exc)}

    def delete_key(self, key_id):
        try:
            db.delete_license_key(key_id)
            return {"ok": True, "keys": self._all_keys(), "license": db.get_license_status()}
        except Exception as exc:
            return {"ok": False, "error": str(exc)}

    def validate_key(self, key_value):
        try:
            ok, msg = db.validate_license_key(key_value)
            return {"ok": ok, "valid": ok, "message": msg}
        except Exception as exc:
            return {"ok": False, "valid": False, "message": str(exc)}

    def activate_key(self, key_value):
        try:
            res = db.activate_license_key(key_value, actor="owner")
            res["license"] = db.get_license_status()
            res["keys"] = self._all_keys()
            return res
        except Exception as exc:
            return {"ok": False, "message": str(exc)}

    def deactivate_key(self):
        try:
            res = db.deactivate_license_key(actor="owner")
            res["license"] = db.get_license_status()
            res["keys"] = self._all_keys()
            return res
        except Exception as exc:
            return {"ok": False, "message": str(exc)}

    def exit_app(self):
        if self._window is not None:
            try:
                self._window.destroy()
            except Exception:
                pass
        return {"ok": True}
