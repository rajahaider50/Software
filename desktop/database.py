import sqlite3
import json
import os
import shutil
import hashlib
import secrets
from datetime import datetime, timedelta

DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "pathology_lab.db")


def get_conn():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def hash_pw(password):
    return hashlib.sha256(password.encode("utf-8")).hexdigest()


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
            signers_json TEXT
        )
    """)

    cur.execute("""
        CREATE TABLE IF NOT EXISTS doctors (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT UNIQUE NOT NULL,
            specialty TEXT,
            phone TEXT
        )
    """)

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

    cur.execute("INSERT OR IGNORE INTO users (username, full_name, password_hash, role) VALUES (?, ?, ?, ?)",
                ("admin", "Lab Administrator", hash_pw("1234"), "Admin"))
    cur.execute("INSERT OR IGNORE INTO users (username, full_name, password_hash, role) VALUES (?, ?, ?, ?)",
                ("staff", "Lab Operator", hash_pw("1234"), "Operator"))

    default_signers = [
        {"name": "Dr. Mahwish Nawaz", "title": "MBBS (RMP)"},
        {"name": "Umar Shoukat", "title": "D MLT & Bsc MLT\nMedical Lab Technologist"},
        {"name": "Muhammad Faisal", "title": "B S (Hon) Biochem (Hu)\nBiochemist"},
    ]

    cur.execute("""
        INSERT OR IGNORE INTO lab_settings (
            id, lab_name, tagline, address, phone, logo_path, footer_note, show_header, top_margin_mm, signers_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        1,
        "STANDARD DIAGNOSTIC LABORATORY",
        "Accurate & Reliable Clinical Testing",
        "Main Hospital Road, City Center",
        "0300-0000000 | 0311-0000000",
        "",
        "Note: We offer family package, Home Collection facility, and blood Transfusion services and special discount for deserving patient in addition to all routine and specialized test.",
        1,
        12,
        json.dumps(default_signers)
    ))

    default_doctors = [
        "Self",
        "Dr, M Jahan Zaib Sb",
        "Dr, Ashfaq Khan Sb",
        "Dr, Shohab Sb",
        "Dr, M Eijaz Sb",
        "Dr, Maria Asif",
        "Dr, Abdul Mateen Sb",
        "Dr, M Arif Sb",
        "Dr, M Aijaz Sb",
        "Dr, Marwa Qazi",
    ]
    for d in default_doctors:
        cur.execute("INSERT OR IGNORE INTO doctors (name) VALUES (?)", (d,))

    seed_tests = [
        ("ALT", "S.G.P.T / ALT", "Biochemistry", 500, "standard", "Results were performed with Quality control.", [
            ("S.G.P.T (ALT)", "U/l", "Men: Up to 40 U/l | Women: Up to 32 U/l", 0, 40)
        ]),
        ("CRP", "C-REACTIVE PROTEIN", "Serology", 800, "standard", "", [
            ("C-Reactive Protein", "iu/ml", "Less than 200 iu/ml (Negative)", 0, 200)
        ]),
        ("BRUC_AG", "BRUCELLA", "Serology", 700, "standard", "", [
            ("Brucella Abortus", "", "1 / 40", None, None),
            ("Brucella Mellitensis", "", "1 / 40", None, None)
        ]),
        ("BRUC_IGGM", "Brucella IgG IgM", "ELISA / MEIA", 1800, "standard", "Test Performed By 3rd Generation MEIA", [
            ("Brucella IgG Antibodies (PIV)", "DU", "Cut-off: 10 DU | Neg: <9.00, Eq: 9-11, Pos: >11.00", 0, 9.0),
            ("Brucella IgM Antibodies (PIV)", "DU", "Cut-off: 10 DU | Neg: <9.00, Eq: 9-11, Pos: >11.00", 0, 9.0)
        ]),
        ("BT_CT", "Bt & CT", "Hematology", 300, "standard", "", [
            ("Bleeding Time", "", "Upto 09 Minutes", None, None),
            ("Clotting Time", "", "Upto 19 Minutes", None, None)
        ]),
        ("CHOL_TG", "CHOLESTEROL & TRIGLYCERIDE", "Lipid Profile", 900, "standard", "", [
            ("Cholesterol", "mg/dl", "Desirable: <200 | Borderline: 200-240 | V.High: >240", 0, 200),
            ("S.Triglyceride", "mg/dl", "Male: 40-160 | Female: 35-135", 35, 160)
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
            ("RH Factor", "", "POSITIVE / NEGATIVE", None, None)
        ]),
        ("ESR", "BLOOD FOR ESR LEVEL", "Hematology", 200, "compact", "", [
            ("ESR Level", "mm / 30 min", "M: 0 - 10 | F: 0 - 20", 0, 20)
        ]),
        ("GLUCOSE", "GLUCOSE", "Biochemistry", 250, "standard", "Results were performed with Quality control.", [
            ("Glucose Fasting", "Mg/dl", "Adults: 70-110 | Child: 70-127 | Newborn: 36-158", 70, 110),
            ("Glucose Random", "Mg/dl", "Adults: 75-160 | Diabetic Target: 80-180", 75, 160)
        ]),
        ("BLOOD_GRP", "BLOOD GROUP & RH FACTOR", "Blood Bank", 250, "compact", "", [
            ("Blood Group", "", "A / B / AB / O", None, None),
            ("R.h Factor", "", "POSITIVE / NEGATIVE", None, None)
        ]),
        ("HB", "HAEMOGLOBIN (HB%)", "Hematology", 250, "standard", "", [
            ("Hemoglobin", "g/dl", "Men: 13.5-18.0 | Women: 11.5-16.5 | Child (14y): 11.5-14.8 | Infant (1y): 11.0-13.0 | Newborn: 13.6-19.6", 11.5, 18.0)
        ]),
        ("HBSAG_HCV", "SEROLOGY (HBsAg & HCV)", "Serology", 800, "standard", "NOTE: If Positive Result Please confirm by ELISA Method.", [
            ("HBsAg", "", "Negative", None, None),
            ("H.C.V", "", "Negative", None, None)
        ]),
        ("HPYLORI", "SEROLOGY (H. PYLORI)", "Serology", 900, "standard", "", [
            ("H. Pylori", "", "Negative", None, None)
        ]),
        ("ICT_TB", "ICT FOR TB (IgG & IgM)", "Serology", 1200, "standard", "INTERPRETATION (If Positive): IgM: Acute stage | IgG & IgM: Middle stage | IgG: Convalescent/past infection.", [
            ("ICT FOR TB (IgG)", "", "Negative", None, None),
            ("ICT FOR TB (IgM)", "", "Negative", None, None)
        ]),
        ("ICT_MP", "ICT FOR MP (MALARIA)", "Serology", 500, "standard", "", [
            ("ICT Malaria (Plasmodium Falciparum)", "", "Negative", None, None),
            ("ICT Malaria (Plasmodium Vivax)", "", "Negative", None, None)
        ]),
        ("LFTS", "LIVER FUNCTION TEST (LFTs)", "Biochemistry", 1200, "standard", "NOTE: Results were performed with Quality Controls*", [
            ("T. Bilirubin", "Mg/dl", "0.1 - 1.0", 0.1, 1.0),
            ("D. Bilirubin", "Mg/dl", "Up to 0.25", 0, 0.25),
            ("I.D Bilirubine", "Mg/dl", "0.1 - 0.75", 0.1, 0.75),
            ("S.G.P.T (ALT)", "U/l", "Women: Up to 32 U/l | Men: Up to 40 U/l", 0, 40),
            ("Alkaline Phosphatases", "U/l", "Children: 35 - 450 U/l | Adults: 98 - 279 U/l", 35, 450)
        ]),
        ("PREGNANCY", "URINE PREGNANCY TEST", "Clinical Pathology", 300, "standard", "", [
            ("Urine Pregnancy Test", "", "Negative / Positive", None, None)
        ]),
        ("RFTS", "RENAL FUNCTION TEST (RFT)", "Biochemistry", 1000, "standard", "* Tests are performed with quality control.", [
            ("Urea", "mg/dl", "15 - 45", 15, 45),
            ("Creatinine", "mg/dl", "0.2 - 1.2", 0.2, 1.2),
            ("Uric Acid", "mg/dl", "M: 3.0 - 6.6 | F: 2.5 - 6.0", 2.5, 6.6)
        ]),
        ("RA_FACTOR", "RA FACTOR", "Serology", 600, "standard", "", [
            ("RA Factor", "", "Negative", None, None)
        ]),
        ("RBS", "BLOOD SUGAR RANDOM (RBS)", "Biochemistry", 200, "standard", "", [
            ("Blood Sugar Random", "mg/dl", "80 - 160", 80, 160)
        ]),
        ("S_BILIRUBIN", "SERUM BILIRUBIN", "Biochemistry", 400, "standard", "NOTE: Results were performed with Quality Controls.", [
            ("T. Bilirubin", "Mg/dl", "0.1 - 1.0", 0.1, 1.0),
            ("D. Bilirubin", "Mg/dl", "Up to 0.25", 0, 0.25),
            ("I. Bilirubin", "Mg/dl", "0.1 - 0.75", 0.1, 0.75)
        ]),
        ("SBR_ALT", "SBR & ALT", "Biochemistry", 700, "standard", "NOTE: Results were performed with Quality Controls.", [
            ("T. Bilirubin", "Mg/dl", "0.1 - 1.0", 0.1, 1.0),
            ("D. Bilirubin", "Mg/dl", "Up to 0.25", 0, 0.25),
            ("S.G.P.T (ALT)", "U/l", "Women: Up to 32 U/l | Men: Up to 40 U/l", 0, 40)
        ]),
        ("SCREEN_XMATCH", "SCREENING & CROSS MATCH", "Blood Bank", 1000, "standard", "SAVE LIFE BLOOD DONOR SOCIETY", [
            ("Blood Bag No", "", "", None, None),
            ("Donor No", "", "", None, None),
            ("Patient Name & Group", "", "", None, None),
            ("Donor Name & Group", "", "", None, None),
            ("Saline Cross Match", "", "COMPATIBLE", None, None),
            ("Donor Screening - HBsAg", "", "Negative", None, None),
            ("Donor Screening - ANTI HCV", "", "Negative", None, None),
            ("Donor Screening - HIV", "", "Negative", None, None)
        ]),
        ("SEMEN_AN", "SEMEN ANALYSIS", "Clinical Pathology", 800, "standard", "", [
            ("Quantity", "ml", "1.5 - 3.5", 1.5, 3.5),
            ("Consistency", "", "Semigelatenous", None, None),
            ("PH", "", "7.3 - 8.8", 7.3, 8.8),
            ("Liquefaction Time", "Minutes", "14 - 28", 14, 28),
            ("Total Sperm Count", "Million", "> 50 Million", 50, None),
            ("Active Motile", "%", "> 60 %", 60, None),
            ("Sluggish Motile", "%", "< 50 %", None, 50),
            ("Non Motile (Dead)", "%", "< 20 %", None, 20),
            ("Pus Cells", "/HPF", "0 - 2 /HPF", 0, 2),
            ("RBCs", "/HPF", "Nil", None, None)
        ]),
        ("S_AMYLASE", "SERUM AMYLASE", "Biochemistry", 1200, "standard", "", [
            ("Serum Amylase", "U/l", "Upto 90", 0, 90)
        ]),
        ("STOOL_RE", "STOOL ANALYSIS", "Clinical Pathology", 350, "standard", "", [
            ("Colour", "", "Brownish", None, None),
            ("Consistency", "", "Soft", None, None),
            ("Mucus", "", "Nil", None, None),
            ("Blood", "", "Nil", None, None),
            ("Red. Substances", "", "Nil", None, None),
            ("PH", "", "Acidic / Neutral", None, None),
            ("Pus Cells", "/HPF", "02 - 03 /HPF", None, None),
            ("RBCs", "/HPF", "Nil /HPF", None, None),
            ("Ova & Parasite", "", "Nil", None, None),
            ("Fat Globules", "", "Nil", None, None)
        ]),
        ("TYPHIDOT", "TYPHIDOT", "Serology", 900, "standard", "INTERPRETATION (If Positive): IgM: Acute stage | IgG & IgM: Middle stage | IgG: Convalescent/past infection.", [
            ("TYPHOID (IgG)", "", "NEGATIVE", None, None),
            ("TYPHOID (IgM)", "", "NEGATIVE", None, None)
        ]),
        ("UREA_CREAT", "UREA & CREATININE", "Biochemistry", 600, "standard", "Results were performed with Quality control.", [
            ("Urea", "mg/dl", "15 - 45 mg/dl", 15, 45),
            ("Serum Creatinine", "mg/dl", "M: 0.7 - 1.4 | F: 0.7 - 1.2", 0.7, 1.4)
        ]),
        ("BLOOD_UREA_SUGAR", "BLOOD UREA & SUGAR", "Biochemistry", 450, "standard", "* Results were performed with Quality control.", [
            ("Glucose Fasting", "Mg/dl", "Adults: 70-110 | Child: 70-127 | Newborn: 36-158", 70, 110),
            ("Glucose Random", "Mg/dl", "Adults: 75-160 | Diabetic: 80-180", 75, 160),
            ("Urea", "Mg/dl", "15 - 45 mg/dl", 15, 45)
        ]),
        ("URIC_ACID", "SERUM URIC ACID", "Biochemistry", 400, "standard", "* Results were performed with Quality control.", [
            ("Uric Acid", "mg/dl", "M: 3.5 - 7.2 | F: 2.5 - 6.0", 2.5, 7.2)
        ]),
        ("URINE_RE", "URINE ANALYSIS", "Clinical Pathology", 300, "standard", "", [
            ("Physical - Colour", "", "Yellow", None, None),
            ("Physical - Specific Gravity", "", "1.005 - 1.030", 1.005, 1.030),
            ("Physical - PH", "", "5.0 - 7.0", 5.0, 7.0),
            ("Physical - Albumin", "", "Nil", None, None),
            ("Physical - Glucose", "", "Nil", None, None),
            ("Microscopic - RBCs", "/HPF", "0 - 2", None, None),
            ("Microscopic - Pus Cells", "/HPF", "0 - 5", None, None),
            ("Microscopic - Epithelial Cells", "/HPF", "0 - 1", None, None),
            ("Microscopic - Calcium Oxalate", "/HPF", "Nil", None, None),
            ("Microscopic - Amorphous Urates", "/HPF", "Nil", None, None),
            ("Microscopic - Granular Casts", "/HPF", "Nil", None, None),
            ("Microscopic - M Threads", "/HPF", "Nil", None, None),
            ("Microscopic - Others (Bacteria)", "/HPF", "Nil", None, None)
        ]),
        ("VDRL", "SEROLOGY (VDRL / RPR)", "Serology", 500, "standard", "", [
            ("VDRL / RPR", "", "Negative", None, None)
        ]),
        ("WIDAL", "WIDAL TEST", "Serology", 600, "standard", "", [
            ("Widal TO", "", "1 / 80", None, None),
            ("Widal TH", "", "1 / 80", None, None)
        ]),
    ]

    for code, name, cat, fee, layout, note, params in seed_tests:
        cur.execute("""
            INSERT OR IGNORE INTO test_catalog (test_code, test_name, category, fee, layout_type, default_note)
            VALUES (?, ?, ?, ?, ?, ?)
        """, (code, name, cat, fee, layout, note))

        cur.execute("SELECT id FROM test_catalog WHERE test_code = ?", (code,))
        tid = cur.fetchone()["id"]

        cur.execute("SELECT COUNT(*) as cnt FROM test_parameters WHERE test_id = ?", (tid,))
        if cur.fetchone()["cnt"] == 0:
            for idx, (pname, unit, nr, mn, mx) in enumerate(params, start=1):
                cur.execute("""
                    INSERT INTO test_parameters (test_id, param_name, unit, normal_range, min_val, max_val, sort_order)
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                """, (tid, pname, unit, nr, mn, mx, idx))

    conn.commit()
    conn.close()


def verify_user(username, password):
    conn = get_conn()
    row = conn.execute(
        "SELECT * FROM users WHERE username = ? AND password_hash = ? AND is_active = 1",
        (username.strip(), hash_pw(password))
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
    base_dir = os.path.dirname(os.path.abspath(__file__))
    db_path = os.path.join(base_dir, "pathology_lab.db")
    out_dir = target_dir or os.path.join(base_dir, "backups")
    os.makedirs(out_dir, exist_ok=True)
    if not os.path.exists(db_path):
        return None
    stamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    dest_path = os.path.join(out_dir, f"pathology_lab_backup_{stamp}.db")
    shutil.copy2(db_path, dest_path)
    return dest_path

def get_all_doctors():
    conn = get_conn()
    rows = conn.execute("SELECT id, name, COALESCE(specialty, '') AS specialty, COALESCE(phone, '') AS phone FROM doctors ORDER BY name").fetchall()
    conn.close()
    return [dict(r) for r in rows]


def save_doctor_record(doc_id, name, specialty="", phone=""):
    clean_name = (name or "").strip()
    if not clean_name:
        raise ValueError("Doctor ka naam khali nahi ho sakta.")
    conn = get_conn()
    cur = conn.cursor()
    if doc_id:
        cur.execute(
            "UPDATE doctors SET name=?, specialty=?, phone=? WHERE id=?",
            (clean_name, (specialty or "").strip(), (phone or "").strip(), int(doc_id))
        )
    else:
        cur.execute(
            "INSERT INTO doctors (name, specialty, phone) VALUES (?, ?, ?) ON CONFLICT(name) DO UPDATE SET specialty=excluded.specialty, phone=excluded.phone",
            (clean_name, (specialty or "").strip(), (phone or "").strip())
        )
    conn.commit()
    conn.close()


def delete_doctor_record(doc_id):
    conn = get_conn()
    cur = conn.cursor()
    row = cur.execute("SELECT name FROM doctors WHERE id=?", (int(doc_id),)).fetchone()
    if row and row["name"].lower() == "self":
        conn.close()
        raise ValueError("'Self' ko delete nahi kiya ja sakta.")
    cur.execute("DELETE FROM doctors WHERE id=?", (int(doc_id),))
    conn.commit()
    conn.close()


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
    conn.execute("""
        INSERT INTO license_keys (license_key, label, days_valid, expires_at, is_active, created_by, created_at)
        VALUES (?, ?, ?, ?, 1, ?, ?)
    """, (key_str, (label or "").strip(), d, exp_dt.strftime("%Y-%m-%d %H:%M:%S"), created_by, now_dt.strftime("%Y-%m-%d %H:%M:%S")))
    conn.commit()
    conn.close()
    return key_str, exp_dt.strftime("%Y-%m-%d %H:%M:%S")


def list_license_keys():
    init_license_keys()
    conn = get_conn()
    rows = conn.execute("""
        SELECT id, license_key, label, days_valid, expires_at, is_active, created_by, created_at
        FROM license_keys
        ORDER BY id DESC
    """).fetchall()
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


