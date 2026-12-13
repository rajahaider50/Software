import sqlite3
import json
import os
import sys
import shutil
import hashlib
import secrets
from datetime import datetime, timedelta


def _is_writable_dir(d):
    try:
        os.makedirs(d, exist_ok=True)
        probe = os.path.join(d, ".write_test.tmp")
        with open(probe, "w", encoding="utf-8") as fp:
            fp.write("ok")
        os.remove(probe)
        return True
    except Exception:
        return False


def get_app_dir():
    if getattr(sys, "frozen", False):
        exe_dir = os.path.dirname(os.path.abspath(sys.executable))
        parent_dir = os.path.dirname(exe_dir)
        candidate = exe_dir
        if not os.path.exists(os.path.join(exe_dir, "pathology_lab.db")) and os.path.exists(os.path.join(parent_dir, "pathology_lab.db")):
            candidate = parent_dir
        if _is_writable_dir(candidate):
            return candidate
        # Fallback to user-writable AppData if installed in a read-only folder (e.g. Program Files)
        local_base = os.environ.get("LOCALAPPDATA") or os.path.expanduser("~")
        app_data = os.path.join(local_base, "PathologyLabPro")
        os.makedirs(app_data, exist_ok=True)
        src_db = os.path.join(candidate, "pathology_lab.db")
        dst_db = os.path.join(app_data, "pathology_lab.db")
        if os.path.exists(src_db) and not os.path.exists(dst_db):
            try:
                shutil.copy2(src_db, dst_db)
            except Exception:
                pass
        return app_data
    return os.path.dirname(os.path.abspath(__file__))


APP_DIR = get_app_dir()
DB_PATH = os.path.join(APP_DIR, "pathology_lab.db")


def get_conn():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def hash_pw(password):
    return hashlib.sha256(password.encode("utf-8")).hexdigest()


def _ensure_column(cur, table_name, col_name, col_def):
    cols = [r["name"] for r in cur.execute(f"PRAGMA table_info({table_name})").fetchall()]
    if col_name not in cols:
        cur.execute(f"ALTER TABLE {table_name} ADD COLUMN {col_name} {col_def}")


def init_db():
    conn = get_conn()
    cur = conn.cursor()

    cur.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            full_name TEXT NOT NULL,
            password_hash TEXT NOT NULL,
            role TEXT NOT NULL DEFAULT 'Operator',
            is_active INTEGER DEFAULT 1
        )
    """)

    cur.execute("""
        CREATE TABLE IF NOT EXISTS lab_settings (
            id INTEGER PRIMARY KEY CHECK (id = 1),
            lab_name TEXT NOT NULL,
            tagline TEXT,
            address TEXT,
            phone TEXT,
            logo_path TEXT,
            footer_note TEXT,
            show_header INTEGER DEFAULT 1,
            top_margin_mm INTEGER DEFAULT 12,
            signers_json TEXT,
            monthly_target REAL DEFAULT 50000
        )
    """)
    _ensure_column(cur, "lab_settings", "monthly_target", "REAL DEFAULT 50000")

    cur.execute("""
        CREATE TABLE IF NOT EXISTS doctors (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT UNIQUE NOT NULL,
            specialty TEXT DEFAULT '',
            phone TEXT DEFAULT '',
            qualification TEXT DEFAULT '',
            clinic_name TEXT DEFAULT '',
            city TEXT DEFAULT '',
            email TEXT DEFAULT '',
            pmdc_no TEXT DEFAULT '',
            commission_pct REAL DEFAULT 0,
            status TEXT DEFAULT 'Active',
            notes TEXT DEFAULT '',
            created_at TEXT DEFAULT ''
        )
    """)
    for cname, cdef in [
        ("qualification", "TEXT DEFAULT ''"),
        ("clinic_name", "TEXT DEFAULT ''"),
        ("city", "TEXT DEFAULT ''"),
        ("email", "TEXT DEFAULT ''"),
        ("pmdc_no", "TEXT DEFAULT ''"),
        ("commission_pct", "REAL DEFAULT 0"),
        ("status", "TEXT DEFAULT 'Active'"),
        ("notes", "TEXT DEFAULT ''"),
        ("created_at", "TEXT DEFAULT ''"),
    ]:
        _ensure_column(cur, "doctors", cname, cdef)

    cur.execute("""
        CREATE TABLE IF NOT EXISTS test_catalog (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            test_code TEXT UNIQUE,
            test_name TEXT NOT NULL,
            category TEXT DEFAULT 'General',
            fee REAL DEFAULT 0,
            layout_type TEXT DEFAULT 'standard',
            default_note TEXT
        )
    """)

    cur.execute("""
        CREATE TABLE IF NOT EXISTS test_parameters (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            test_id INTEGER NOT NULL,
            param_name TEXT NOT NULL,
            unit TEXT,
            normal_range TEXT,
            min_val REAL,
            max_val REAL,
            sort_order INTEGER DEFAULT 1,
            FOREIGN KEY (test_id) REFERENCES test_catalog(id) ON DELETE CASCADE
        )
    """)

    cur.execute("""
        CREATE TABLE IF NOT EXISTS lab_orders (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            lab_no TEXT NOT NULL,
            patient_name TEXT NOT NULL,
            age_text TEXT,
            gender TEXT,
            phone TEXT,
            ref_by TEXT,
            specimen TEXT DEFAULT 'Blood',
            collection_date TEXT,
            reporting_date TEXT,
            total_fee REAL DEFAULT 0,
            discount REAL DEFAULT 0,
            paid_amount REAL DEFAULT 0,
            status TEXT DEFAULT 'Pending',
            created_by TEXT DEFAULT 'admin',
            created_at TEXT
        )
    """)

    cur.execute("""
        CREATE TABLE IF NOT EXISTS order_results (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            order_id INTEGER NOT NULL,
            test_id INTEGER NOT NULL,
            test_name TEXT NOT NULL,
            layout_type TEXT DEFAULT 'standard',
            test_note TEXT,
            param_name TEXT NOT NULL,
            result_value TEXT,
            unit TEXT,
            normal_range TEXT,
            flag TEXT DEFAULT '',
            sort_order INTEGER DEFAULT 1,
            FOREIGN KEY (order_id) REFERENCES lab_orders(id) ON DELETE CASCADE
        )
    """)

    cur.execute("""
        CREATE TABLE IF NOT EXISTS license_keys (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            license_key TEXT UNIQUE NOT NULL,
            label TEXT DEFAULT '',
            days_valid INTEGER NOT NULL,
            expires_at TEXT NOT NULL,
            is_active INTEGER DEFAULT 1,
            created_by TEXT DEFAULT 'admin',
            created_at TEXT NOT NULL
        )
    """)

    cur.execute("""
        CREATE TABLE IF NOT EXISTS activity_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            action_type TEXT NOT NULL,
            title TEXT NOT NULL,
            detail TEXT DEFAULT '',
            actor TEXT DEFAULT 'admin',
            created_at TEXT NOT NULL
        )
    """)

    cur.execute(
        "INSERT OR IGNORE INTO users (username, full_name, password_hash, role) VALUES (?, ?, ?, ?)",
        ("admin", "Lab Administrator", hash_pw("1234"), "Admin"),
    )
    cur.execute(
        "INSERT OR IGNORE INTO users (username, full_name, password_hash, role) VALUES (?, ?, ?, ?)",
        ("staff", "Lab Operator", hash_pw("1234"), "Operator"),
    )

    default_signers = [
        {"name": "Dr. Mahwish Nawaz", "title": "MBBS (RMP)"},
        {"name": "Umar Shoukat", "title": "D MLT & Bsc MLT\nMedical Lab Technologist"},
        {"name": "Muhammad Faisal", "title": "B S (Hon) Biochem (Hu)\nBiochemist"},
    ]
    cur.execute(
        """
        INSERT OR IGNORE INTO lab_settings (
            id, lab_name, tagline, address, phone, logo_path, footer_note, show_header, top_margin_mm, signers_json, monthly_target
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            1,
            "STANDARD DIAGNOSTIC LABORATORY",
            "Accurate & Reliable Clinical Testing",
            "Main Hospital Road, City Center",
            "0300-0000000 | 0311-0000000",
            "",
            "Note: We offer family package, Home Collection facility, and blood Transfusion services and special discount for deserving patient in addition to all routine and specialized test.",
            1,
            12,
            json.dumps(default_signers),
            50000,
        ),
    )

    default_doctors = [
        ("Self", "Walk-in / Direct Patient", "", "", "Self Referral", "", "", "", 0.0, "Active"),
        ("Dr, M Jahan Zaib Sb", "General Medicine", "", "MBBS, FCPS", "City Medical Center", "", "", "", 10.0, "Active"),
        ("Dr, Ashfaq Khan Sb", "Internal Medicine", "", "MBBS, MD", "Ashfaq Clinic", "", "", "", 10.0, "Active"),
        ("Dr, Shohab Sb", "Family Physician", "", "MBBS", "Al-Shifa Clinic", "", "", "", 10.0, "Active"),
        ("Dr, M Eijaz Sb", "General Physician", "", "MBBS, RMP", "Main Bazar Clinic", "", "", "", 10.0, "Active"),
        ("Dr, Maria Asif", "Gynecology & Obs", "", "MBBS, FCPS", "Maternal Care Hospital", "", "", "", 12.0, "Active"),
        ("Dr, Abdul Mateen Sb", "Consultant Physician", "", "MBBS, MCPS", "Mateen Health Hub", "", "", "", 10.0, "Active"),
        ("Dr, M Arif Sb", "Pediatrics", "", "MBBS, DCH", "Children Care Clinic", "", "", "", 10.0, "Active"),
        ("Dr, M Aijaz Sb", "General Surgery", "", "MBBS, MS", "Surgical Plaza", "", "", "", 10.0, "Active"),
        ("Dr, Marwa Qazi", "Gynecology", "", "MBBS, MCPS", "Women Health Wing", "", "", "", 12.0, "Active"),
    ]
    now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    for name, spec, phone, qual, clinic, city, email, pmdc, comm, status in default_doctors:
        cur.execute(
            """
            INSERT OR IGNORE INTO doctors
            (name, specialty, phone, qualification, clinic_name, city, email, pmdc_no, commission_pct, status, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (name, spec, phone, qual, clinic, city, email, pmdc, comm, status, now_str),
        )
        # Enrich blank fields on pre-existing seeded doctors without overwriting user edits
        cur.execute(
            """
            UPDATE doctors
            SET specialty = CASE WHEN COALESCE(specialty, '') = '' THEN ? ELSE specialty END,
                qualification = CASE WHEN COALESCE(qualification, '') = '' THEN ? ELSE qualification END,
                clinic_name = CASE WHEN COALESCE(clinic_name, '') = '' THEN ? ELSE clinic_name END,
                commission_pct = CASE WHEN COALESCE(commission_pct, 0) = 0 THEN ? ELSE commission_pct END,
                status = CASE WHEN COALESCE(status, '') = '' THEN ? ELSE status END
            WHERE name = ?
            """,
            (spec, qual, clinic, comm, status, name),
        )

    seed_tests = [
        ("ALT", "S.G.P.T / ALT", "Biochemistry", 500, "standard", "Results were performed with Quality control.", [
            ("S.G.P.T (ALT)", "U/l", "Men: Up to 40 U/l | Women: Up to 32 U/l", 0, 40)
        ]),
        ("CRP", "C-REACTIVE PROTEIN", "Serology", 800, "standard", "", [
            ("C-Reactive Protein", "iu/ml", "Less than 200 iu/ml (Negative)", 0, 200)
        ]),
        ("BRUC_AG", "BRUCELLA", "Serology", 700, "standard", "", [
            ("Brucella Abortus", "", "1 / 40", None, None),
            ("Brucella Mellitensis", "", "1 / 40", None, None),
        ]),
        ("BRUC_IGGM", "Brucella IgG IgM", "ELISA / MEIA", 1800, "standard", "Test Performed By 3rd Generation MEIA", [
            ("Brucella IgG Antibodies (PIV)", "DU", "Cut-off: 10 DU | Neg: <9.00, Eq: 9-11, Pos: >11.00", 0, 9.0),
            ("Brucella IgM Antibodies (PIV)", "DU", "Cut-off: 10 DU | Neg: <9.00, Eq: 9-11, Pos: >11.00", 0, 9.0),
        ]),
        ("BT_CT", "Bt & CT", "Hematology", 300, "standard", "", [
            ("Bleeding Time", "", "Upto 09 Minutes", None, None),
            ("Clotting Time", "", "Upto 19 Minutes", None, None),
        ]),
        ("CHOL_TG", "CHOLESTEROL & TRIGLYCERIDE", "Lipid Profile", 900, "standard", "", [
            ("Cholesterol", "mg/dl", "Desirable: <200 | Borderline: 200-240 | V.High: >240", 0, 200),
            ("S.Triglyceride", "mg/dl", "Male: 40-160 | Female: 35-135", 35, 160),
        ]),
        ("CP_ESR", "BLOOD CP & ESR", "Hematology", 600, "standard", "", [
            ("WBC", "/cmm", "4000 - 10,000", 4000, 10000),
            ("RBC", "Mil/cmm", "3.5 - 5.00", 3.5, 5.0),
            ("Hemoglobin", "G/dl", "M (14 - 18) F (12 - 16)", 12.0, 18.0),
            ("Hematocrit", "%", "32.0 - 54", 32.0, 54.0),
            ("MCV", "Fl", "76 - 96", 76, 96),
            ("MCH", "Pg", "27 - 32", 27, 32),
            ("MCHC", "G/dl", "30 - 35", 30, 35),
            ("Platelets", "/cmm", "1,50,000 - 4,50,000", 150000, 450000),
            ("Neutrophils", "%", "40 - 70", 40, 70),
            ("Lymphocytes", "%", "20 - 50", 20, 50),
            ("Monocytes", "%", "0 - 9", 0, 9),
            ("Eosinophils", "%", "0 - 6", 0, 6),
            ("ESR", "mm / 30Min", "M (0 - 10) F (0 - 20)", 0, 20),
            ("Blood Group", "", "A / B / AB / O", None, None),
            ("RH Factor", "", "POSITIVE / NEGATIVE", None, None),
        ]),
        ("ESR", "BLOOD FOR ESR LEVEL", "Hematology", 200, "compact", "", [
            ("ESR Level", "mm / 30 min", "M: 0 - 10 | F: 0 - 20", 0, 20),
        ]),
        ("GLUCOSE", "GLUCOSE", "Biochemistry", 250, "standard", "Results were performed with Quality control.", [
            ("Glucose Fasting", "Mg/dl", "Adults: 70-110 | Child: 70-127 | Newborn: 36-158", 70, 110),
            ("Glucose Random", "Mg/dl", "Adults: 75-160 | Diabetic Target: 80-180", 75, 160),
        ]),
        ("BLOOD_GRP", "BLOOD GROUP & RH FACTOR", "Blood Bank", 250, "compact", "", [
            ("Blood Group", "", "A / B / AB / O", None, None),
            ("R.h Factor", "", "POSITIVE / NEGATIVE", None, None),
        ]),
        ("HB", "HAEMOGLOBIN (HB%)", "Hematology", 250, "standard", "", [
            ("Hemoglobin", "g/dl", "Men: 13.5-18.0 | Women: 11.5-16.5 | Child (14y): 11.5-14.8", 11.5, 18.0),
        ]),
        ("HBSAG_HCV", "SEROLOGY (HBsAg & HCV)", "Serology", 800, "standard", "NOTE: If Positive Result Please confirm by ELISA Method.", [
            ("HBsAg", "", "Negative", None, None),
            ("H.C.V", "", "Negative", None, None),
        ]),
        ("HPYLORI", "SEROLOGY (H. PYLORI)", "Serology", 900, "standard", "", [
            ("H. Pylori", "", "Negative", None, None),
        ]),
        ("ICT_TB", "ICT FOR TB (IgG & IgM)", "Serology", 1200, "standard", "INTERPRETATION (If Positive): IgM: Acute stage | IgG & IgM: Middle stage", [
            ("ICT FOR TB (IgG)", "", "Negative", None, None),
            ("ICT FOR TB (IgM)", "", "Negative", None, None),
        ]),
        ("ICT_MP", "ICT FOR MP (MALARIA)", "Serology", 500, "standard", "", [
            ("ICT Malaria (Plasmodium Falciparum)", "", "Negative", None, None),
            ("ICT Malaria (Plasmodium Vivax)", "", "Negative", None, None),
        ]),
        ("LFTS", "LIVER FUNCTION TEST (LFTs)", "Biochemistry", 1200, "standard", "NOTE: Results were performed with Quality Controls*", [
            ("T. Bilirubin", "Mg/dl", "0.1 - 1.0", 0.1, 1.0),
            ("D. Bilirubin", "Mg/dl", "Up to 0.25", 0, 0.25),
            ("I.D Bilirubine", "Mg/dl", "0.1 - 0.75", 0.1, 0.75),
            ("S.G.P.T (ALT)", "U/l", "Women: Up to 32 U/l | Men: Up to 40 U/l", 0, 40),
            ("Alkaline Phosphatases", "U/l", "Children: 35 - 450 U/l | Adults: 98 - 279 U/l", 35, 450),
        ]),
        ("PREGNANCY", "URINE PREGNANCY TEST", "Clinical Pathology", 300, "standard", "", [
            ("Urine Pregnancy Test", "", "Negative / Positive", None, None),
        ]),
        ("RFTS", "RENAL FUNCTION TEST (RFT)", "Biochemistry", 1000, "standard", "* Tests are performed with quality control.", [
            ("Urea", "mg/dl", "15 - 45", 15, 45),
            ("Creatinine", "mg/dl", "0.2 - 1.2", 0.2, 1.2),
        ]),
    ]

    for code, name, cat, fee, layout, note, params in seed_tests:
        cur.execute(
            """
            INSERT OR IGNORE INTO test_catalog (test_code, test_name, category, fee, layout_type, default_note)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (code, name, cat, fee, layout, note),
        )
        cur.execute("SELECT id FROM test_catalog WHERE test_code = ?", (code,))
        tid = cur.fetchone()["id"]
        cur.execute("SELECT COUNT(*) as cnt FROM test_parameters WHERE test_id = ?", (tid,))
        if cur.fetchone()["cnt"] == 0:
            for idx, (pname, unit, nr, mn, mx) in enumerate(params, start=1):
                cur.execute(
                    """
                    INSERT INTO test_parameters (test_id, param_name, unit, normal_range, min_val, max_val, sort_order)
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                    """,
                    (tid, pname, unit, nr, mn, mx, idx),
                )

    # Backfill initial activity logs if empty
    cnt_logs = cur.execute("SELECT COUNT(*) AS c FROM activity_logs").fetchone()["c"]
    if cnt_logs == 0:
        recent_o = cur.execute(
            "SELECT lab_no, patient_name, status, ref_by, COALESCE(created_at, reporting_date) AS ts FROM lab_orders ORDER BY id DESC LIMIT 6"
        ).fetchall()
        for ro in reversed(recent_o):
            act = "result" if ro["status"] == "Completed" else "booking"
            ttl = f"{ro['lab_no']} - {ro['patient_name']}"
            dtl = f"{ro['status']} | Ref: {ro['ref_by'] or 'Self'}"
            cur.execute(
                "INSERT INTO activity_logs (action_type, title, detail, actor, created_at) VALUES (?, ?, ?, ?, ?)",
                (act, ttl, dtl, "system", str(ro["ts"] or now_str)),
            )

    conn.commit()
    conn.close()


def log_activity(action_type, title, detail="", actor="admin"):
    try:
        conn = get_conn()
        conn.execute(
            "INSERT INTO activity_logs (action_type, title, detail, actor, created_at) VALUES (?, ?, ?, ?, ?)",
            (action_type, title, detail, actor or "admin", datetime.now().strftime("%Y-%m-%d %H:%M:%S")),
        )
        conn.commit()
        conn.close()
    except Exception:
        pass


def verify_user(username, password):
    conn = get_conn()
    row = conn.execute(
        "SELECT * FROM users WHERE username = ? AND password_hash = ? AND is_active = 1",
        (username.strip(), hash_pw(password)),
    ).fetchone()
    conn.close()
    return dict(row) if row else None


def next_lab_no():
    conn = get_conn()
    cnt = conn.execute("SELECT COUNT(*) as cnt FROM lab_orders").fetchone()["cnt"] + 1
    conn.close()
    yr = datetime.now().strftime("%y")
    return f"{cnt:02d}/{yr}"


def backup_database(target_dir=None):
    out_dir = target_dir or os.path.join(APP_DIR, "backups")
    os.makedirs(out_dir, exist_ok=True)
    if not os.path.exists(DB_PATH):
        return None
    stamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    dest_path = os.path.join(out_dir, f"pathology_lab_backup_{stamp}.db")
    shutil.copy2(DB_PATH, dest_path)
    log_activity("backup", "Database Backup Created", os.path.basename(dest_path), "admin")
    return dest_path


def restore_database(source_path):
    if not source_path or not os.path.exists(source_path):
        raise ValueError("Backup file maujood nahi hai.")
    # Validate sqlite header & tables first
    test_conn = sqlite3.connect(source_path)
    try:
        tbls = {r[0] for r in test_conn.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()}
        if "lab_orders" not in tbls or "test_catalog" not in tbls:
            raise ValueError("Selected file valid Pathology Lab database nahi hai.")
    finally:
        test_conn.close()
    backup_database()
    shutil.copy2(source_path, DB_PATH)
    init_db()
    log_activity("backup", "Database Restored", os.path.basename(source_path), "admin")


def get_all_doctors(search_q="", status_filter="All"):
    conn = get_conn()
    rows = conn.execute(
        """
        SELECT d.*,
               COUNT(o.id) AS referral_count,
               COALESCE(SUM(MAX(0, COALESCE(o.total_fee, 0) - COALESCE(o.discount, 0))), 0) AS total_billed,
               COALESCE(SUM(COALESCE(o.paid_amount, 0)), 0) AS total_paid
        FROM doctors d
        LEFT JOIN lab_orders o ON LOWER(TRIM(COALESCE(o.ref_by, ''))) = LOWER(TRIM(d.name))
        GROUP BY d.id
        ORDER BY d.name
        """
    ).fetchall()
    conn.close()
    q = (search_q or "").strip().lower()
    st = (status_filter or "All").strip()
    out = []
    for r in rows:
        d = dict(r)
        comm_pct = float(d.get("commission_pct") or 0)
        d["commission_earned"] = round(float(d.get("total_billed") or 0) * (comm_pct / 100.0), 2)
        if q:
            hay = " ".join([
                str(d.get("name") or ""),
                str(d.get("specialty") or ""),
                str(d.get("qualification") or ""),
                str(d.get("clinic_name") or ""),
                str(d.get("city") or ""),
                str(d.get("phone") or ""),
                str(d.get("pmdc_no") or ""),
            ]).lower()
            if q not in hay:
                continue
        if st != "All" and (d.get("status") or "Active") != st:
            continue
        out.append(d)
    return out


def get_doctor_profile(doc_id):
    conn = get_conn()
    doc = conn.execute("SELECT * FROM doctors WHERE id = ?", (int(doc_id),)).fetchone()
    if not doc:
        conn.close()
        return None
    d = dict(doc)
    orders = [
        dict(r)
        for r in conn.execute(
            """
            SELECT * FROM lab_orders
            WHERE LOWER(TRIM(COALESCE(ref_by, ''))) = LOWER(TRIM(?))
            ORDER BY id DESC
            LIMIT 50
            """,
            (d["name"],),
        ).fetchall()
    ]
    conn.close()

    total_billed = sum(max(0.0, float(o.get("total_fee") or 0) - float(o.get("discount") or 0)) for o in orders)
    total_paid = sum(float(o.get("paid_amount") or 0) for o in orders)
    comm_pct = float(d.get("commission_pct") or 0)
    d["referral_count"] = len(orders)
    d["total_billed"] = total_billed
    d["total_paid"] = total_paid
    d["commission_earned"] = round(total_billed * (comm_pct / 100.0), 2)
    d["orders"] = orders
    return d


def save_doctor_record(
    doc_id,
    name,
    specialty="",
    phone="",
    qualification="",
    clinic_name="",
    city="",
    email="",
    pmdc_no="",
    commission_pct=0.0,
    status="Active",
    notes="",
    actor="admin",
):
    clean_name = (name or "").strip()
    if not clean_name:
        raise ValueError("Doctor ka naam khali nahi ho sakta.")
    try:
        comm_val = max(0.0, min(100.0, float(commission_pct or 0)))
    except ValueError:
        comm_val = 0.0

    conn = get_conn()
    cur = conn.cursor()
    now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    if doc_id:
        old = cur.execute("SELECT name FROM doctors WHERE id=?", (int(doc_id),)).fetchone()
        cur.execute(
            """
            UPDATE doctors
            SET name=?, specialty=?, phone=?, qualification=?, clinic_name=?, city=?,
                email=?, pmdc_no=?, commission_pct=?, status=?, notes=?
            WHERE id=?
            """,
            (
                clean_name,
                (specialty or "").strip(),
                (phone or "").strip(),
                (qualification or "").strip(),
                (clinic_name or "").strip(),
                (city or "").strip(),
                (email or "").strip(),
                (pmdc_no or "").strip(),
                comm_val,
                (status or "Active").strip(),
                (notes or "").strip(),
                int(doc_id),
            ),
        )
        if old and old["name"] != clean_name:
            cur.execute("UPDATE lab_orders SET ref_by=? WHERE ref_by=?", (clean_name, old["name"]))
        act_title = f"Doctor Updated: {clean_name}"
    else:
        cur.execute(
            """
            INSERT INTO doctors (name, specialty, phone, qualification, clinic_name, city, email, pmdc_no, commission_pct, status, notes, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(name) DO UPDATE SET
                specialty=excluded.specialty,
                phone=excluded.phone,
                qualification=excluded.qualification,
                clinic_name=excluded.clinic_name,
                city=excluded.city,
                email=excluded.email,
                pmdc_no=excluded.pmdc_no,
                commission_pct=excluded.commission_pct,
                status=excluded.status,
                notes=excluded.notes
            """,
            (
                clean_name,
                (specialty or "").strip(),
                (phone or "").strip(),
                (qualification or "").strip(),
                (clinic_name or "").strip(),
                (city or "").strip(),
                (email or "").strip(),
                (pmdc_no or "").strip(),
                comm_val,
                (status or "Active").strip(),
                (notes or "").strip(),
                now_str,
            ),
        )
        act_title = f"New Doctor Added: {clean_name}"
    conn.commit()
    conn.close()
    log_activity("doctor", act_title, f"{specialty or 'Physician'} | {clinic_name or 'Clinic'}", actor)


def delete_doctor_record(doc_id, actor="admin"):
    conn = get_conn()
    cur = conn.cursor()
    row = cur.execute("SELECT name FROM doctors WHERE id=?", (int(doc_id),)).fetchone()
    if row and row["name"].lower() == "self":
        conn.close()
        raise ValueError("'Self' ko delete nahi kiya ja sakta.")
    dname = row["name"] if row else str(doc_id)
    cur.execute("DELETE FROM doctors WHERE id=?", (int(doc_id),))
    conn.commit()
    conn.close()
    log_activity("doctor", f"Doctor Removed: {dname}", "", actor)


def get_patients_summary(search_q="", dues_only=False):
    conn = get_conn()
    rows = conn.execute("SELECT * FROM lab_orders ORDER BY id DESC").fetchall()
    conn.close()

    by_pat = {}
    for r in rows:
        o = dict(r)
        pname = (o.get("patient_name") or "").strip()
        phone = (o.get("phone") or "").strip()
        key = f"{pname.lower()}::{phone}"
        net = max(0.0, float(o.get("total_fee") or 0) - float(o.get("discount") or 0))
        paid = float(o.get("paid_amount") or 0)
        due = max(0.0, net - paid)
        if key not in by_pat:
            by_pat[key] = {
                "patient_name": pname,
                "phone": phone or "-",
                "age_text": o.get("age_text") or "-",
                "gender": o.get("gender") or "-",
                "visits": 0,
                "last_visit": o.get("reporting_date") or o.get("collection_date") or "-",
                "latest_lab_no": o.get("lab_no") or "-",
                "latest_order_id": o["id"],
                "ref_by": o.get("ref_by") or "Self",
                "total_billed": 0.0,
                "total_paid": 0.0,
                "pending_due": 0.0,
                "orders": [],
            }
        entry = by_pat[key]
        entry["visits"] += 1
        entry["total_billed"] += net
        entry["total_paid"] += paid
        entry["pending_due"] += due
        entry["orders"].append(o)

    q = (search_q or "").strip().lower()
    out = []
    for p in by_pat.values():
        if dues_only and p["pending_due"] <= 0.01:
            continue
        if q:
            hay = f"{p['patient_name']} {p['phone']} {p['latest_lab_no']} {p['ref_by']}".lower()
            if q not in hay:
                continue
        out.append(p)
    return out


def record_order_payment(order_id, add_paid_amount, new_discount=None, actor="admin"):
    conn = get_conn()
    cur = conn.cursor()
    row = cur.execute("SELECT * FROM lab_orders WHERE id = ?", (int(order_id),)).fetchone()
    if not row:
        conn.close()
        raise ValueError("Order nahi mila.")
    total_fee = float(row["total_fee"] or 0)
    disc = float(new_discount) if new_discount is not None else float(row["discount"] or 0)
    disc = max(0.0, min(total_fee, disc))
    cur_paid = float(row["paid_amount"] or 0)
    added = max(0.0, float(add_paid_amount or 0))
    net = max(0.0, total_fee - disc)
    updated_paid = min(net, cur_paid + added)
    cur.execute(
        "UPDATE lab_orders SET discount = ?, paid_amount = ? WHERE id = ?",
        (disc, updated_paid, int(order_id)),
    )
    conn.commit()
    conn.close()
    log_activity(
        "payment",
        f"Payment Received: {row['lab_no']}",
        f"{row['patient_name']} | +Rs. {added:,.0f} (Paid: Rs. {updated_paid:,.0f})",
        actor,
    )
    return max(0.0, net - updated_paid)


def init_license_keys():
    conn = get_conn()
    conn.execute("""
        CREATE TABLE IF NOT EXISTS license_keys (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            license_key TEXT UNIQUE NOT NULL,
            label TEXT DEFAULT '',
            days_valid INTEGER NOT NULL,
            expires_at TEXT NOT NULL,
            is_active INTEGER DEFAULT 1,
            created_by TEXT DEFAULT 'admin',
            created_at TEXT NOT NULL
        )
    """)
    conn.commit()
    conn.close()


def generate_time_key(days_valid=30, label="", created_by="admin"):
    init_license_keys()
    d = max(1, int(days_valid))
    now_dt = datetime.now()
    exp_dt = now_dt + timedelta(days=d)
    p1 = secrets.token_hex(2).upper()
    p2 = secrets.token_hex(2).upper()
    key_str = f"LAB-{d}D-{p1}-{p2}"
    conn = get_conn()
    conn.execute(
        """
        INSERT INTO license_keys (license_key, label, days_valid, expires_at, is_active, created_by, created_at)
        VALUES (?, ?, ?, ?, 1, ?, ?)
        """,
        (key_str, (label or "").strip(), d, exp_dt.strftime("%Y-%m-%d %H:%M:%S"), created_by, now_dt.strftime("%Y-%m-%d %H:%M:%S")),
    )
    conn.commit()
    conn.close()
    log_activity("key", f"License Key Created: {key_str}", f"{d} days | {label or 'Client'}", created_by)
    return key_str, exp_dt.strftime("%Y-%m-%d %H:%M:%S")


def list_license_keys():
    init_license_keys()
    conn = get_conn()
    rows = conn.execute(
        """
        SELECT id, license_key, label, days_valid, expires_at, is_active, created_by, created_at
        FROM license_keys
        ORDER BY id DESC
        """
    ).fetchall()
    conn.close()
    return [dict(r) for r in rows]


def set_license_key_active(key_id, is_active):
    init_license_keys()
    conn = get_conn()
    conn.execute("UPDATE license_keys SET is_active=? WHERE id=?", (1 if is_active else 0, int(key_id)))
    conn.commit()
    conn.close()


def delete_license_key(key_id):
    init_license_keys()
    conn = get_conn()
    conn.execute("DELETE FROM license_keys WHERE id=?", (int(key_id),))
    conn.commit()
    conn.close()


def validate_license_key(key_value):
    init_license_keys()
    clean_key = (key_value or "").strip().upper()
    if not clean_key:
        return False, "Access Key khali nahi honi chahiye."
    conn = get_conn()
    row = conn.execute("SELECT * FROM license_keys WHERE UPPER(license_key)=?", (clean_key,)).fetchone()
    conn.close()
    if not row:
        return False, "Yeh Access Key maujood nahi hai ya ghalat hai."
    if not row["is_active"]:
        return False, "Yeh Access Key disable/revoke kar di gayi hai."
    try:
        exp_dt = datetime.strptime(row["expires_at"], "%Y-%m-%d %H:%M:%S")
    except ValueError:
        return False, "Key expiry date invalid hai."
    if datetime.now() > exp_dt:
        return False, f"Yeh Access Key expire ho chuki hai ({row['expires_at']}). Nayi key banwayein."
    return True, f"Valid key (Expires: {row['expires_at']})"


def global_search(query):
    q = (query or "").strip().lower()
    if not q:
        return {"orders": [], "doctors": [], "tests": []}
    like = f"%{q}%"
    conn = get_conn()
    orders = [
        dict(r)
        for r in conn.execute(
            """
            SELECT id, lab_no, patient_name, phone, ref_by, reporting_date, status, total_fee, discount, paid_amount
            FROM lab_orders
            WHERE LOWER(patient_name) LIKE ? OR LOWER(lab_no) LIKE ? OR LOWER(COALESCE(phone, '')) LIKE ? OR LOWER(COALESCE(ref_by, '')) LIKE ?
            ORDER BY id DESC LIMIT 8
            """,
            (like, like, like, like),
        ).fetchall()
    ]
    doctors = [
        dict(r)
        for r in conn.execute(
            """
            SELECT id, name, specialty, clinic_name, phone
            FROM doctors
            WHERE LOWER(name) LIKE ? OR LOWER(COALESCE(specialty, '')) LIKE ? OR LOWER(COALESCE(clinic_name, '')) LIKE ?
            ORDER BY name LIMIT 6
            """,
            (like, like, like),
        ).fetchall()
    ]
    tests = [
        dict(r)
        for r in conn.execute(
            """
            SELECT id, test_code, test_name, category, fee
            FROM test_catalog
            WHERE LOWER(test_name) LIKE ? OR LOWER(COALESCE(test_code, '')) LIKE ? OR LOWER(COALESCE(category, '')) LIKE ?
            ORDER BY test_name LIMIT 6
            """,
            (like, like, like),
        ).fetchall()
    ]
    conn.close()
    return {"orders": orders, "doctors": doctors, "tests": tests}


def get_notifications():
    conn = get_conn()
    alerts = []
    pend_orders = conn.execute(
        "SELECT id, lab_no, patient_name, reporting_date FROM lab_orders WHERE status != 'Completed' ORDER BY id DESC LIMIT 5"
    ).fetchall()
    for po in pend_orders:
        alerts.append({
            "level": "warning",
            "page": "results",
            "order_id": po["id"],
            "title": f"Pending Result: {po['lab_no']} ({po['patient_name']})",
            "detail": f"Reporting Date: {po['reporting_date'] or '-'}",
        })

    abn_rows = conn.execute(
        """
        SELECT o.id, o.lab_no, o.patient_name, COUNT(*) AS cnt
        FROM order_results r
        JOIN lab_orders o ON o.id = r.order_id
        WHERE r.flag IN ('HIGH', 'LOW', 'ABNORMAL')
        GROUP BY o.id
        ORDER BY o.id DESC LIMIT 4
        """
    ).fetchall()
    for ab in abn_rows:
        alerts.append({
            "level": "critical",
            "page": "results",
            "order_id": ab["id"],
            "title": f"Abnormal Flags ({ab['cnt']}): {ab['lab_no']}",
            "detail": f"Patient: {ab['patient_name']} — review before print",
        })

    due_rows = conn.execute(
        """
        SELECT id, lab_no, patient_name, (total_fee - COALESCE(discount,0) - COALESCE(paid_amount,0)) AS due
        FROM lab_orders
        WHERE (total_fee - COALESCE(discount,0) - COALESCE(paid_amount,0)) > 0.5
        ORDER BY id DESC LIMIT 4
        """
    ).fetchall()
    for du in due_rows:
        alerts.append({
            "level": "info",
            "page": "patients",
            "order_id": du["id"],
            "title": f"Due Balance Rs. {float(du['due']):,.0f}: {du['patient_name']}",
            "detail": f"Lab ID: {du['lab_no']}",
        })
    conn.close()
    return alerts


def get_system_diagnostics():
    conn = get_conn()
    integrity = conn.execute("PRAGMA integrity_check").fetchone()[0]
    counts = {}
    for tbl in ["users", "doctors", "test_catalog", "test_parameters", "lab_orders", "order_results", "license_keys", "activity_logs"]:
        counts[tbl] = conn.execute(f"SELECT COUNT(*) AS c FROM {tbl}").fetchone()["c"]
    conn.close()
    db_size_kb = round(os.path.getsize(DB_PATH) / 1024.0, 1) if os.path.exists(DB_PATH) else 0.0
    bdir = os.path.join(APP_DIR, "backups")
    backups_count = len([f for f in os.listdir(bdir) if f.endswith(".db")]) if os.path.exists(bdir) else 0
    return {
        "db_path": DB_PATH,
        "db_size_kb": db_size_kb,
        "integrity": integrity,
        "counts": counts,
        "backups_count": backups_count,
    }


def get_dashboard_metrics():
    conn = get_conn()
    orders = [dict(r) for r in conn.execute("SELECT * FROM lab_orders ORDER BY id DESC").fetchall()]
    srow = conn.execute("SELECT monthly_target FROM lab_settings WHERE id = 1").fetchone()
    monthly_target = float(srow["monthly_target"] or 50000) if srow else 50000.0

    gross = 0.0
    disc = 0.0
    paid = 0.0
    completed = 0
    pending = 0
    by_date = {}
    by_doc = {}
    dates_with_orders = {}
    unique_patients = set()

    for o in orders:
        f = float(o.get("total_fee") or 0)
        d = float(o.get("discount") or 0)
        p = float(o.get("paid_amount") or 0)
        net = max(0.0, f - d)
        gross += f
        disc += d
        paid += p
        if o.get("status") == "Completed":
            completed += 1
        else:
            pending += 1

        pname_key = (o.get("patient_name") or "").strip().lower()
        if pname_key:
            unique_patients.add(pname_key)

        dt_key = o.get("reporting_date") or o.get("collection_date") or "Today"
        if dt_key not in by_date:
            by_date[dt_key] = {"date": dt_key, "net": 0.0, "collected": 0.0, "orders": 0}
        by_date[dt_key]["net"] += net
        by_date[dt_key]["collected"] += p
        by_date[dt_key]["orders"] += 1
        dates_with_orders[dt_key] = dates_with_orders.get(dt_key, 0) + 1

        ref = (o.get("ref_by") or "Self").strip() or "Self"
        if ref not in by_doc:
            by_doc[ref] = {"name": ref, "count": 0, "revenue": 0.0}
        by_doc[ref]["count"] += 1
        by_doc[ref]["revenue"] += net

    net_billing = max(0.0, gross - disc)
    due = max(0.0, net_billing - paid)
    target_pct = min(100, int(round((net_billing / monthly_target) * 100))) if monthly_target > 0 else 0
    total_orders = len(orders)
    delivered_pct = int(round((completed / total_orders) * 100)) if total_orders > 0 else 100

    # Build trend with rolling 3-point moving average
    raw_trend = list(reversed(list(by_date.values())))[-10:]
    trend_with_ma = []
    for idx, pt in enumerate(raw_trend):
        win = raw_trend[max(0, idx - 2):idx + 1]
        ma = sum(x["net"] for x in win) / max(1, len(win))
        pt_copy = dict(pt)
        pt_copy["moving_avg"] = round(ma, 1)
        trend_with_ma.append(pt_copy)

    cats = [
        dict(r)
        for r in conn.execute(
            """
            SELECT COALESCE(c.category, 'General') AS category,
                   COUNT(DISTINCT r.order_id || '-' || r.test_id) AS test_count
            FROM order_results r
            LEFT JOIN test_catalog c ON c.id = r.test_id
            GROUP BY COALESCE(c.category, 'General')
            ORDER BY test_count DESC
            LIMIT 6
            """
        ).fetchall()
    ]
    tests_cnt = conn.execute("SELECT COUNT(*) AS cnt FROM test_catalog").fetchone()["cnt"]
    docs_cnt = conn.execute("SELECT COUNT(*) AS cnt FROM doctors").fetchone()["cnt"]
    active_docs_cnt = conn.execute("SELECT COUNT(*) AS cnt FROM doctors WHERE COALESCE(status, 'Active') = 'Active'").fetchone()["cnt"]
    abnormal_cnt = conn.execute("SELECT COUNT(*) AS cnt FROM order_results WHERE flag IN ('HIGH', 'LOW', 'ABNORMAL')").fetchone()["cnt"]
    activities = [
        dict(r)
        for r in conn.execute("SELECT * FROM activity_logs ORDER BY id DESC LIMIT 8").fetchall()
    ]
    conn.close()

    return {
        "total_orders": total_orders,
        "unique_patients": len(unique_patients),
        "completed": completed,
        "pending": pending,
        "delivered_pct": delivered_pct,
        "abnormal_flags": abnormal_cnt,
        "tests_count": tests_cnt,
        "doctors_count": docs_cnt,
        "active_doctors": active_docs_cnt,
        "gross": gross,
        "discount": disc,
        "net_billing": net_billing,
        "collected": paid,
        "pending_due": due,
        "monthly_target": monthly_target,
        "target_pct": target_pct,
        "trend": trend_with_ma,
        "categories": cats,
        "top_doctors": sorted(by_doc.values(), key=lambda x: x["revenue"], reverse=True)[:5],
        "recent_orders": orders[:8],
        "dates_with_orders": dates_with_orders,
        "activities": activities,
    }
