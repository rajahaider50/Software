import express from 'express';
import Database from 'better-sqlite3';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';

const PORT = Number(process.env.PORT || 3000);
const ROOT_DIR = process.cwd();
const DB_PATH = path.join(ROOT_DIR, 'pathology_lab.db');
const BACKUPS_DIR = path.join(ROOT_DIR, 'backups');
const UPLOADS_DIR = path.join(ROOT_DIR, 'public', 'uploads');
const DESKTOP_DIR = path.join(ROOT_DIR, 'desktop');

fs.mkdirSync(BACKUPS_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

let db = new Database(DB_PATH);
db.pragma('foreign_keys = ON');

function hashPw(password: string): string {
  const salt = crypto.randomBytes(16);
  const dk = crypto.scryptSync(Buffer.from(password, 'utf8'), salt, 32, { N: 16384, r: 8, p: 1 });
  return `scrypt$${salt.toString('hex')}$${dk.toString('hex')}`;
}

function legacySha256(password: string): string {
  return crypto.createHash('sha256').update(password, 'utf8').digest('hex');
}

function verifyPw(password: string, storedHash: string): { ok: boolean; needsUpgrade: boolean } {
  if (!storedHash) return { ok: false, needsUpgrade: false };
  if (storedHash.startsWith('scrypt$')) {
    const parts = storedHash.split('$');
    if (parts.length !== 3) return { ok: false, needsUpgrade: false };
    try {
      const salt = Buffer.from(parts[1], 'hex');
      const expected = Buffer.from(parts[2], 'hex');
      const dk = crypto.scryptSync(Buffer.from(password, 'utf8'), salt, expected.length, { N: 16384, r: 8, p: 1 });
      return { ok: dk.length === expected.length && crypto.timingSafeEqual(dk, expected), needsUpgrade: false };
    } catch {
      return { ok: false, needsUpgrade: false };
    }
  }
  const expectedLegacy = Buffer.from(legacySha256(password), 'utf8');
  const storedBuf = Buffer.from(storedHash, 'utf8');
  const ok = expectedLegacy.length === storedBuf.length && crypto.timingSafeEqual(expectedLegacy, storedBuf);
  return { ok, needsUpgrade: ok };
}

function formatNow(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function formatDateAdd(days: number, hours: number): string {
  const d = new Date(Date.now() + days * 86400000 + hours * 3600000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function backupBeforeMigration(): void {
  if (!fs.existsSync(DB_PATH) || fs.statSync(DB_PATH).size === 0) return;
  try {
    const uCols = db.prepare('PRAGMA table_info(users)').all() as Array<{ name: string }>;
    const sCols = db.prepare('PRAGMA table_info(lab_settings)').all() as Array<{ name: string }>;
    const needsUserMig = uCols.length > 0 && !uCols.some((c) => c.name === 'must_change_password');
    const needsSettingsMig = sCols.length > 0 && !sCols.some((c) => c.name === 'visual_effects');
    if (needsUserMig || needsSettingsMig) {
      const stamp = formatNow().replace(/[: ]/g, '_').replace(/-/g, '');
      const dest = path.join(BACKUPS_DIR, `pre_migration_${stamp}.db`);
      if (!fs.existsSync(dest)) {
        fs.copyFileSync(DB_PATH, dest);
      }
    }
  } catch {
    // Non-fatal if tables are brand new
  }
}

function ensureColumn(tableName: string, colName: string, colDef: string): void {
  const cols = db.prepare(`PRAGMA table_info(${tableName})`).all() as Array<{ name: string }>;
  if (!cols.some((c) => c.name === colName)) {
    db.exec(`ALTER TABLE ${tableName} ADD COLUMN ${colName} ${colDef}`);
  }
}

function logActivity(actionType: string, title: string, detail = '', actor = 'admin'): void {
  try {
    db.prepare(
      'INSERT INTO activity_logs (action_type, title, detail, actor, created_at) VALUES (?, ?, ?, ?, ?)'
    ).run(actionType, title, detail, actor, formatNow());
  } catch {
    // Ignore non-fatal log error
  }
}

function initDatabase(): void {
  backupBeforeMigration();

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      full_name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'Operator',
      is_active INTEGER DEFAULT 1,
      must_change_password INTEGER DEFAULT 0,
      created_at TEXT DEFAULT ''
    );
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
      monthly_target REAL DEFAULT 50000,
      visual_effects TEXT DEFAULT 'Full',
      sound_enabled INTEGER DEFAULT 1,
      active_license_key TEXT DEFAULT ''
    );
    CREATE TABLE IF NOT EXISTS doctors (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      specialty TEXT,
      phone TEXT
    );
    CREATE TABLE IF NOT EXISTS test_catalog (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      test_code TEXT UNIQUE,
      test_name TEXT NOT NULL,
      category TEXT DEFAULT 'General',
      fee REAL DEFAULT 0,
      layout_type TEXT DEFAULT 'standard',
      default_note TEXT
    );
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
    );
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
    );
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
    );
    CREATE TABLE IF NOT EXISTS license_keys (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      license_key TEXT UNIQUE NOT NULL,
      label TEXT DEFAULT '',
      days_valid INTEGER NOT NULL,
      expires_at TEXT NOT NULL,
      is_active INTEGER DEFAULT 1,
      created_by TEXT DEFAULT 'admin',
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS activity_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      action_type TEXT NOT NULL,
      title TEXT NOT NULL,
      detail TEXT DEFAULT '',
      actor TEXT DEFAULT 'admin',
      created_at TEXT NOT NULL
    );
  `);

  ensureColumn('users', 'must_change_password', 'INTEGER DEFAULT 0');
  ensureColumn('users', 'created_at', "TEXT DEFAULT ''");

  ensureColumn('lab_settings', 'monthly_target', 'REAL DEFAULT 50000');
  ensureColumn('lab_settings', 'visual_effects', "TEXT DEFAULT 'Full'");
  ensureColumn('lab_settings', 'sound_enabled', 'INTEGER DEFAULT 1');
  ensureColumn('lab_settings', 'active_license_key', "TEXT DEFAULT ''");

  const docAdd: Array<[string, string]> = [
    ['qualification', "TEXT DEFAULT ''"],
    ['clinic_name', "TEXT DEFAULT ''"],
    ['city', "TEXT DEFAULT ''"],
    ['email', "TEXT DEFAULT ''"],
    ['pmdc_no', "TEXT DEFAULT ''"],
    ['commission_pct', 'REAL DEFAULT 0'],
    ['status', "TEXT DEFAULT 'Active'"],
    ['notes', "TEXT DEFAULT ''"],
    ['created_at', "TEXT DEFAULT ''"],
  ];
  for (const [cn, cd] of docAdd) {
    ensureColumn('doctors', cn, cd);
  }

  const nowStr = formatNow();
  db.prepare(
    'INSERT OR IGNORE INTO users (username, full_name, password_hash, role, is_active, must_change_password, created_at) VALUES (?, ?, ?, ?, 1, 0, ?)'
  ).run('admin', 'Lab Administrator', hashPw('1234'), 'Admin', nowStr);
  db.prepare(
    'INSERT OR IGNORE INTO users (username, full_name, password_hash, role, is_active, must_change_password, created_at) VALUES (?, ?, ?, ?, 1, 0, ?)'
  ).run('staff', 'Lab Operator', hashPw('1234'), 'Operator', nowStr);

  // Restore smooth default sign-in for seeded demo credentials without forced lockout
  db.prepare("UPDATE users SET must_change_password = 0, is_active = 1 WHERE LOWER(username) IN ('admin', 'staff') AND must_change_password = 1").run();

  const defaultSigners = [
    { name: 'Dr. Mahwish Nawaz', title: 'MBBS (RMP)' },
    { name: 'Umar Shoukat', title: 'D MLT & Bsc MLT\nMedical Lab Technologist' },
    { name: 'Muhammad Faisal', title: 'B S (Hon) Biochem (Hu)\nBiochemist' },
  ];
  db.prepare(
    `INSERT OR IGNORE INTO lab_settings (
      id, lab_name, tagline, address, phone, logo_path, footer_note, show_header, top_margin_mm, signers_json, monthly_target, visual_effects, sound_enabled, active_license_key
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    1,
    'HOMIGO CARE DIAGNOSTIC LABORATORY',
    'Because Care Begins at Home',
    'Main Hospital Road, City Center',
    '0300-0000000 | 0311-0000000',
    '',
    'Note: We offer family package, Home Collection facility, and blood Transfusion services and special discount for deserving patient in addition to all routine and specialized test.',
    1,
    12,
    JSON.stringify(defaultSigners),
    50000,
    'Full',
    1,
    ''
  );

  // Upgrade legacy brand strings from earlier builds to Homigo Care
  db.prepare(
    `UPDATE lab_settings
     SET lab_name = CASE WHEN UPPER(TRIM(COALESCE(lab_name, ''))) IN ('', 'STANDARD DIAGNOSTIC LABORATORY') THEN 'HOMIGO CARE DIAGNOSTIC LABORATORY' ELSE lab_name END,
         tagline = CASE WHEN TRIM(COALESCE(tagline, '')) IN ('', 'Accurate & Reliable Clinical Testing') THEN 'Because Care Begins at Home' ELSE tagline END
     WHERE id = 1`
  ).run();

  // Seed default doctors and starter clinical catalog when tables are empty
  const docCount = (db.prepare('SELECT COUNT(*) AS c FROM doctors').get() as { c: number }).c;
  if (docCount === 0) {
    const insDoc = db.prepare(
      `INSERT OR IGNORE INTO doctors (name, specialty, phone, qualification, clinic_name, city, email, pmdc_no, commission_pct, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const seedDocs: Array<[string, string, string, string, string, string, string, string, number, string]> = [
      ['Self', 'Walk-in / Direct Patient', '', '', 'Self Referral', '', '', '', 0, 'Active'],
      ['Dr, M Jahan Zaib Sb', 'General Medicine', '', 'MBBS, FCPS', 'City Medical Center', '', '', '', 10, 'Active'],
      ['Dr, Ashfaq Khan Sb', 'Internal Medicine', '', 'MBBS, MD', 'Ashfaq Clinic', '', '', '', 10, 'Active'],
      ['Dr, Shohab Sb', 'Family Physician', '', 'MBBS', 'Al-Shifa Clinic', '', '', '', 10, 'Active'],
      ['Dr, Maria Asif', 'Gynecology & Obs', '', 'MBBS, FCPS', 'Maternal Care Hospital', '', '', '', 12, 'VIP'],
      ['Dr, M Arif Sb', 'Pediatrics', '', 'MBBS, DCH', 'Children Care Clinic', '', '', '', 10, 'Active'],
    ];
    for (const d of seedDocs) {
      insDoc.run(...d, nowStr);
    }
  }

  const testCount = (db.prepare('SELECT COUNT(*) AS c FROM test_catalog').get() as { c: number }).c;
  if (testCount === 0) {
    const insCat = db.prepare(
      'INSERT OR IGNORE INTO test_catalog (test_code, test_name, category, fee, layout_type, default_note) VALUES (?, ?, ?, ?, ?, ?)'
    );
    const insParam = db.prepare(
      'INSERT INTO test_parameters (test_id, param_name, unit, normal_range, min_val, max_val, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)'
    );
    const starterTests: Array<[string, string, string, number, string, string, Array<[string, string, string, number | null, number | null]>]> = [
      ['CP_ESR', 'BLOOD CP & ESR', 'Hematology', 600, 'standard', '', [
        ['WBC', '/cmm', '4000 - 10,000', 4000, 10000],
        ['Hemoglobin', 'G/dl', 'M (14 - 18) F (12 - 16)', 12, 18],
        ['Platelets', '/cmm', '1,50,000 - 4,50,000', 150000, 450000],
        ['ESR', 'mm / 30Min', 'M (0 - 10) F (0 - 20)', 0, 20],
      ]],
      ['LFTS', 'LIVER FUNCTION TEST (LFTs)', 'Biochemistry', 1200, 'standard', 'NOTE: Results were performed with Quality Controls*', [
        ['T. Bilirubin', 'Mg/dl', '0.1 - 1.0', 0.1, 1.0],
        ['S.G.P.T (ALT)', 'U/l', 'Women: Up to 32 | Men: Up to 40', 0, 40],
        ['Alkaline Phosphatases', 'U/l', 'Adults: 98 - 279 U/l', 98, 279],
      ]],
      ['GLUCOSE', 'GLUCOSE', 'Biochemistry', 250, 'standard', 'Results were performed with Quality control.', [
        ['Glucose Fasting', 'Mg/dl', 'Adults: 70-110', 70, 110],
        ['Glucose Random', 'Mg/dl', 'Adults: 75-160', 75, 160],
      ]],
      ['CRP', 'C-REACTIVE PROTEIN', 'Serology', 800, 'standard', '', [
        ['C-Reactive Protein', 'mg/L', 'Less than 6.0 mg/L (Negative)', 0, 6.0],
      ]],
      ['RFTS', 'RENAL FUNCTION TEST (RFT)', 'Biochemistry', 1000, 'standard', '* Tests are performed with quality control.', [
        ['Urea', 'mg/dl', '15 - 45', 15, 45],
        ['Creatinine', 'mg/dl', '0.2 - 1.2', 0.2, 1.2],
      ]],
    ];
    for (const [code, name, cat, fee, layout, note, params] of starterTests) {
      const info = insCat.run(code, name, cat, fee, layout, note);
      const tid = Number(info.lastInsertRowid);
      if (tid > 0) {
        params.forEach((p, idx) => insParam.run(tid, p[0], p[1], p[2], p[3], p[4], idx + 1));
      }
    }
  }
}

initDatabase();

interface AuthUser {
  id: number;
  username: string;
  full_name: string;
  role: 'Admin' | 'Operator';
  must_change_password?: number;
}

function loadOrCreateSessionSecret(): string {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
  const secretPath = path.join(ROOT_DIR, '.session_secret');
  try {
    if (fs.existsSync(secretPath)) {
      const existing = fs.readFileSync(secretPath, 'utf8').trim();
      if (existing.length >= 32) return existing;
    }
    const fresh = crypto.randomBytes(32).toString('hex');
    fs.writeFileSync(secretPath, fresh, { mode: 0o600 });
    return fresh;
  } catch {
    return crypto.randomBytes(32).toString('hex');
  }
}

const SESSION_SECRET = loadOrCreateSessionSecret();

function createToken(user: AuthUser): string {
  const payload = Buffer.from(
    JSON.stringify({ ...user, exp: Date.now() + 1000 * 60 * 60 * 24 * 7 })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token: string | undefined): AuthUser | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as AuthUser & { exp: number };
    if (parsed.exp < Date.now()) return null;
    const dbUser = db
      .prepare('SELECT id, username, full_name, role, is_active, COALESCE(must_change_password, 0) AS must_change_password FROM users WHERE id = ?')
      .get(parsed.id) as (AuthUser & { is_active: number }) | undefined;
    if (!dbUser || !dbUser.is_active) return null;
    return {
      id: dbUser.id,
      username: dbUser.username,
      full_name: dbUser.full_name,
      role: dbUser.role,
      must_change_password: dbUser.must_change_password,
    };
  } catch {
    return null;
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '6mb' }));
  app.use('/uploads', express.static(UPLOADS_DIR));

  function requireAuth(req: express.Request, res: express.Response, next: express.NextFunction) {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : undefined;
    const user = verifyToken(token);
    if (!user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    (req as express.Request & { user: AuthUser }).user = user;
    next();
  }

  function requireAdmin(req: express.Request, res: express.Response, next: express.NextFunction) {
    const user = (req as express.Request & { user?: AuthUser }).user;
    if (!user || user.role !== 'Admin') {
      res.status(403).json({ error: 'Admin access required.' });
      return;
    }
    next();
  }

  // Auth routes
  app.post('/api/auth/login', (req, res) => {
    const username = String(req.body?.username || '').trim();
    const password = String(req.body?.password || '');
    if (!username || !password) {
      res.status(400).json({ error: 'User ID and Password are required.' });
      return;
    }
    const row = db
      .prepare('SELECT id, username, full_name, password_hash, role, is_active, COALESCE(must_change_password, 0) AS must_change_password FROM users WHERE LOWER(username) = LOWER(?)')
      .get(username) as (AuthUser & { password_hash: string; is_active: number }) | undefined;
    if (!row) {
      res.status(401).json({ error: 'Invalid User ID or Password.' });
      return;
    }
    const verified = verifyPw(password, row.password_hash);
    if (!verified.ok) {
      res.status(401).json({ error: 'Invalid User ID or Password.' });
      return;
    }
    if (!row.is_active) {
      res.status(403).json({ error: 'This account is pending Admin approval or disabled.' });
      return;
    }
    if (verified.needsUpgrade) {
      db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPw(password), row.id);
    }

    const user: AuthUser = {
      id: row.id,
      username: row.username,
      full_name: row.full_name,
      role: row.role,
      must_change_password: row.must_change_password,
    };
    const token = createToken(user);
    res.json({ token, user });
  });

  app.post('/api/auth/register', (req, res) => {
    const username = String(req.body?.username || '').trim().toLowerCase();
    const fullName = String(req.body?.full_name || '').trim();
    const password = String(req.body?.password || '');
    if (!username || !fullName || !password) {
      res.status(400).json({ error: 'Full Name, Username, and Password are required.' });
      return;
    }
    if (!/^[a-z0-9._-]{3,32}$/.test(username)) {
      res.status(400).json({ error: 'Username must be 3-32 characters (letters, numbers, dot, underscore, dash).' });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters.' });
      return;
    }
    const existing = db.prepare('SELECT id FROM users WHERE LOWER(username) = ?').get(username);
    if (existing) {
      res.status(409).json({ error: 'This username is already taken.' });
      return;
    }
    const nowStr = formatNow();
    db.prepare(
      `INSERT INTO users (username, full_name, password_hash, role, is_active, must_change_password, created_at)
       VALUES (?, ?, ?, 'Operator', 0, 0, ?)`
    ).run(username, fullName, hashPw(password), nowStr);
    logActivity('user', `Registration Pending: ${username}`, `Awaiting Admin approval (${fullName})`, username);
    res.status(201).json({
      ok: true,
      message: 'Account request created. An Administrator must approve it in Keys & Staff before sign-in.',
    });
  });

  app.post('/api/auth/change-password', requireAuth, (req, res) => {
    const user = (req as express.Request & { user: AuthUser }).user;
    const currentPassword = String(req.body?.current_password || '');
    const newPassword = String(req.body?.new_password || '');
    if (newPassword.length < 6) {
      res.status(400).json({ error: 'New password must be at least 6 characters.' });
      return;
    }
    if (newPassword === '1234') {
      res.status(400).json({ error: 'Please choose a stronger password other than the default 1234.' });
      return;
    }
    const row = db
      .prepare('SELECT id, password_hash FROM users WHERE id = ?')
      .get(user.id) as { id: number; password_hash: string } | undefined;
    if (!row || !verifyPw(currentPassword, row.password_hash).ok) {
      res.status(400).json({ error: 'Current password is incorrect.' });
      return;
    }
    db.prepare('UPDATE users SET password_hash = ?, must_change_password = 0 WHERE id = ?').run(hashPw(newPassword), user.id);
    logActivity('security', `Password Updated: ${user.username}`, 'Password rotated cleanly', user.username);
    const updatedUser: AuthUser = { ...user, must_change_password: 0 };
    res.json({ ok: true, user: updatedUser, token: createToken(updatedUser) });
  });

  app.get('/api/auth/me', requireAuth, (req, res) => {
    const user = (req as express.Request & { user: AuthUser }).user;
    res.json({ user });
  });

  // Dashboard analytics
  app.get('/api/dashboard', requireAuth, (_req, res) => {
    const orders = db.prepare('SELECT * FROM lab_orders ORDER BY id DESC').all() as Array<{
      id: number;
      lab_no: string;
      patient_name: string;
      ref_by: string;
      collection_date: string;
      reporting_date: string;
      total_fee: number;
      discount: number;
      paid_amount: number;
      status: string;
      created_at: string;
    }>;

    const settings = db.prepare('SELECT monthly_target FROM lab_settings WHERE id = 1').get() as { monthly_target?: number } | undefined;
    const monthlyTarget = Number(settings?.monthly_target || 50000);

    let grossRevenue = 0;
    let totalDiscount = 0;
    let totalCollected = 0;
    let completedOrders = 0;
    let pendingOrders = 0;

    const dateMap = new Map<string, { date: string; net: number; collected: number; orders: number }>();
    const docMap = new Map<string, { name: string; count: number; revenue: number }>();
    const datesWithOrders: Record<string, number> = {};
    const uniquePatients = new Set<string>();

    for (const o of orders) {
      const fee = Number(o.total_fee || 0);
      const disc = Number(o.discount || 0);
      const net = Math.max(0, fee - disc);
      const paid = Number(o.paid_amount || 0);
      grossRevenue += fee;
      totalDiscount += disc;
      totalCollected += paid;
      if (o.status === 'Completed') completedOrders += 1;
      else pendingOrders += 1;

      const pnameKey = (o.patient_name || '').trim().toLowerCase();
      if (pnameKey) uniquePatients.add(pnameKey);

      const dKey = o.reporting_date || o.collection_date || (o.created_at ? o.created_at.slice(0, 10) : 'Today');
      const prevD = dateMap.get(dKey) || { date: dKey, net: 0, collected: 0, orders: 0 };
      prevD.net += net;
      prevD.collected += paid;
      prevD.orders += 1;
      dateMap.set(dKey, prevD);
      datesWithOrders[dKey] = (datesWithOrders[dKey] || 0) + 1;

      const ref = (o.ref_by || 'Self').trim() || 'Self';
      const prevDoc = docMap.get(ref) || { name: ref, count: 0, revenue: 0 };
      prevDoc.count += 1;
      prevDoc.revenue += net;
      docMap.set(ref, prevDoc);
    }

    const netBilling = Math.max(0, grossRevenue - totalDiscount);
    const pendingDue = Math.max(0, netBilling - totalCollected);
    const targetProgressPct = monthlyTarget > 0 ? Math.min(100, Math.round((netBilling / monthlyTarget) * 100)) : 0;
    const deliveredPct = orders.length > 0 ? Math.round((completedOrders / orders.length) * 100) : 100;

    const rawTrend = Array.from(dateMap.values()).reverse().slice(-10);
    const revenueTrend = rawTrend.map((pt, idx) => {
      const slice = rawTrend.slice(Math.max(0, idx - 2), idx + 1);
      const avg = slice.reduce((acc, x) => acc + x.net, 0) / Math.max(1, slice.length);
      return { ...pt, movingAvg: Math.round(avg) };
    });

    const catRows = db
      .prepare(
        `SELECT COALESCE(c.category, 'General') AS category, COUNT(DISTINCT r.order_id || '-' || r.test_id) AS test_count
         FROM order_results r
         LEFT JOIN test_catalog c ON c.id = r.test_id
         GROUP BY COALESCE(c.category, 'General')
         ORDER BY test_count DESC
         LIMIT 6`
      )
      .all() as Array<{ category: string; test_count: number }>;

    const topTests = db
      .prepare(
        `SELECT r.test_name, COUNT(DISTINCT r.order_id) AS order_count, COALESCE(c.category, 'General') AS category, COALESCE(c.fee, 0) AS fee
         FROM order_results r
         LEFT JOIN test_catalog c ON c.id = r.test_id
         GROUP BY r.test_id, r.test_name
         ORDER BY order_count DESC
         LIMIT 6`
      )
      .all();

    const totalTestsCatalog = (db.prepare('SELECT COUNT(*) AS cnt FROM test_catalog').get() as { cnt: number }).cnt;
    const totalDoctors = (db.prepare('SELECT COUNT(*) AS cnt FROM doctors').get() as { cnt: number }).cnt;
    const activeDoctors = (
      db.prepare("SELECT COUNT(*) AS cnt FROM doctors WHERE COALESCE(status, 'Active') = 'Active'").get() as { cnt: number }
    ).cnt;
    const abnormalFlags = (
      db.prepare("SELECT COUNT(*) AS cnt FROM order_results WHERE flag IN ('HIGH', 'LOW', 'ABNORMAL')").get() as { cnt: number }
    ).cnt;
    const activeKeys = (
      db.prepare('SELECT COUNT(*) AS cnt FROM license_keys WHERE is_active = 1 AND expires_at >= ?').get(formatNow()) as { cnt: number }
    ).cnt;
    const activities = db.prepare('SELECT * FROM activity_logs ORDER BY id DESC LIMIT 8').all();

    res.json({
      kpis: {
        totalOrders: orders.length,
        uniquePatients: uniquePatients.size,
        completedOrders,
        pendingOrders,
        deliveredPct,
        abnormalFlags,
        totalTestsCatalog,
        totalDoctors,
        activeDoctors,
        activeKeys,
        grossRevenue,
        totalDiscount,
        netBilling,
        totalCollected,
        pendingDue,
        monthlyTarget,
        targetProgressPct,
      },
      revenueTrend,
      categoryBreakdown: catRows,
      topDoctors: Array.from(docMap.values()).sort((a, b) => b.revenue - a.revenue).slice(0, 6),
      topTests,
      recentOrders: orders.slice(0, 8),
      activities,
      datesWithOrders,
    });
  });

  // Global search (Ctrl+K)
  app.get('/api/search', requireAuth, (req, res) => {
    const q = String(req.query.q || '').trim().toLowerCase();
    if (!q) {
      res.json({ orders: [], doctors: [], tests: [] });
      return;
    }
    const like = `%${q}%`;
    const orders = db
      .prepare(
        `SELECT id, lab_no, patient_name, phone, ref_by, reporting_date, status, total_fee, discount, paid_amount
         FROM lab_orders
         WHERE LOWER(patient_name) LIKE ? OR LOWER(lab_no) LIKE ? OR LOWER(COALESCE(phone, '')) LIKE ? OR LOWER(COALESCE(ref_by, '')) LIKE ?
         ORDER BY id DESC LIMIT 8`
      )
      .all(like, like, like, like);
    const doctors = db
      .prepare(
        `SELECT id, name, COALESCE(specialty, '') AS specialty, COALESCE(clinic_name, '') AS clinic_name, COALESCE(phone, '') AS phone
         FROM doctors
         WHERE LOWER(name) LIKE ? OR LOWER(COALESCE(specialty, '')) LIKE ? OR LOWER(COALESCE(clinic_name, '')) LIKE ?
         ORDER BY name LIMIT 6`
      )
      .all(like, like, like);
    const tests = db
      .prepare(
        `SELECT id, test_code, test_name, COALESCE(category, 'General') AS category, COALESCE(fee, 0) AS fee
         FROM test_catalog
         WHERE LOWER(test_name) LIKE ? OR LOWER(COALESCE(test_code, '')) LIKE ? OR LOWER(COALESCE(category, '')) LIKE ?
         ORDER BY test_name LIMIT 6`
      )
      .all(like, like, like);
    res.json({ orders, doctors, tests });
  });

  // Notifications & Clinical Alerts
  app.get('/api/notifications', requireAuth, (_req, res) => {
    const alerts: Array<{ level: 'critical' | 'warning' | 'info'; page: 'results' | 'patients'; order_id: number; title: string; detail: string }> = [];
    const pendOrders = db
      .prepare("SELECT id, lab_no, patient_name, reporting_date FROM lab_orders WHERE status != 'Completed' ORDER BY id DESC LIMIT 5")
      .all() as Array<{ id: number; lab_no: string; patient_name: string; reporting_date: string }>;
    for (const po of pendOrders) {
      alerts.push({
        level: 'warning',
        page: 'results',
        order_id: po.id,
        title: `Pending Result: ${po.lab_no} (${po.patient_name})`,
        detail: `Reporting Date: ${po.reporting_date || '-'}`,
      });
    }

    const abnRows = db
      .prepare(
        `SELECT o.id, o.lab_no, o.patient_name, COUNT(*) AS cnt
         FROM order_results r
         JOIN lab_orders o ON o.id = r.order_id
         WHERE r.flag IN ('HIGH', 'LOW', 'ABNORMAL')
         GROUP BY o.id
         ORDER BY o.id DESC LIMIT 4`
      )
      .all() as Array<{ id: number; lab_no: string; patient_name: string; cnt: number }>;
    for (const ab of abnRows) {
      alerts.push({
        level: 'critical',
        page: 'results',
        order_id: ab.id,
        title: `Abnormal Flags (${ab.cnt}): ${ab.lab_no}`,
        detail: `Patient: ${ab.patient_name} — review before print`,
      });
    }

    const dueRows = db
      .prepare(
        `SELECT id, lab_no, patient_name, (total_fee - COALESCE(discount,0) - COALESCE(paid_amount,0)) AS due
         FROM lab_orders
         WHERE (total_fee - COALESCE(discount,0) - COALESCE(paid_amount,0)) > 0.5
         ORDER BY id DESC LIMIT 4`
      )
      .all() as Array<{ id: number; lab_no: string; patient_name: string; due: number }>;
    for (const du of dueRows) {
      alerts.push({
        level: 'info',
        page: 'patients',
        order_id: du.id,
        title: `Due Balance Rs. ${Math.round(du.due).toLocaleString()}: ${du.patient_name}`,
        detail: `Lab ID: ${du.lab_no}`,
      });
    }
    res.json({ alerts });
  });

  // Patients & Pending Dues Ledger
  app.get('/api/patients', requireAuth, (req, res) => {
    const q = String(req.query.q || '').trim().toLowerCase();
    const duesOnly = req.query.dues === '1' || req.query.dues === 'true';
    const rows = db.prepare('SELECT * FROM lab_orders ORDER BY id DESC').all() as Array<Record<string, unknown>>;

    const byPat = new Map<
      string,
      {
        patient_name: string;
        phone: string;
        age_text: string;
        gender: string;
        visits: number;
        last_visit: string;
        latest_lab_no: string;
        latest_order_id: number;
        ref_by: string;
        total_billed: number;
        total_paid: number;
        pending_due: number;
        orders: Array<Record<string, unknown>>;
      }
    >();

    for (const o of rows) {
      const pname = String(o.patient_name || '').trim();
      const phone = String(o.phone || '').trim();
      const key = `${pname.toLowerCase()}::${phone}`;
      const net = Math.max(0, Number(o.total_fee || 0) - Number(o.discount || 0));
      const paid = Number(o.paid_amount || 0);
      const due = Math.max(0, net - paid);

      let entry = byPat.get(key);
      if (!entry) {
        entry = {
          patient_name: pname,
          phone: phone || '-',
          age_text: String(o.age_text || '-'),
          gender: String(o.gender || '-'),
          visits: 0,
          last_visit: String(o.reporting_date || o.collection_date || '-'),
          latest_lab_no: String(o.lab_no || '-'),
          latest_order_id: Number(o.id),
          ref_by: String(o.ref_by || 'Self'),
          total_billed: 0,
          total_paid: 0,
          pending_due: 0,
          orders: [],
        };
        byPat.set(key, entry);
      }
      entry.visits += 1;
      entry.total_billed += net;
      entry.total_paid += paid;
      entry.pending_due += due;
      entry.orders.push(o);
    }

    const patients = Array.from(byPat.values()).filter((p) => {
      if (duesOnly && p.pending_due <= 0.01) return false;
      if (q) {
        const hay = `${p.patient_name} ${p.phone} ${p.latest_lab_no} ${p.ref_by}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    res.json({ patients });
  });

  // Orders & Booking
  app.get('/api/orders/next-lab-no', requireAuth, (_req, res) => {
    const rows = db.prepare('SELECT id, lab_no FROM lab_orders').all() as Array<{ id: number; lab_no: string }>;
    let maxNum = 0;
    for (const r of rows) {
      maxNum = Math.max(maxNum, Number(r.id || 0));
      const ln = String(r.lab_no || '');
      if (ln.includes('/')) {
        const prefix = ln.split('/')[0].trim();
        if (/^\d+$/.test(prefix)) {
          maxNum = Math.max(maxNum, Number.parseInt(prefix, 10));
        }
      }
    }
    const yr = String(new Date().getFullYear()).slice(-2);
    res.json({ labNo: `${String(maxNum + 1).padStart(2, '0')}/${yr}` });
  });

  app.get('/api/orders/export-csv', requireAuth, (req, res) => {
    const q = String(req.query.q || '').trim().toLowerCase();
    const status = String(req.query.status || 'ALL').trim();
    const rows = db.prepare('SELECT * FROM lab_orders ORDER BY id DESC').all() as Array<Record<string, unknown>>;
    const filtered = rows.filter((r) => {
      const matchStatus = status === 'ALL' || String(r.status || '') === status;
      const matchQ =
        !q ||
        String(r.patient_name || '').toLowerCase().includes(q) ||
        String(r.lab_no || '').toLowerCase().includes(q) ||
        String(r.ref_by || '').toLowerCase().includes(q) ||
        String(r.phone || '').toLowerCase().includes(q);
      return matchStatus && matchQ;
    });
    const csvCell = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = [
      ['Lab ID', 'Patient Name', 'Age', 'Gender', 'Phone', 'Ref By', 'Specimen', 'Reporting Date', 'Gross Fee', 'Discount', 'Net Fee', 'Paid', 'Due', 'Status'].join(','),
    ];
    for (const o of filtered) {
      const gross = Number(o.total_fee || 0);
      const disc = Number(o.discount || 0);
      const net = Math.max(0, gross - disc);
      const paid = Number(o.paid_amount || 0);
      const due = Math.max(0, net - paid);
      lines.push(
        [
          csvCell(o.lab_no),
          csvCell(o.patient_name),
          csvCell(o.age_text),
          csvCell(o.gender),
          csvCell(o.phone),
          csvCell(o.ref_by),
          csvCell(o.specimen),
          csvCell(o.reporting_date),
          Math.round(gross),
          Math.round(disc),
          Math.round(net),
          Math.round(paid),
          Math.round(due),
          csvCell(o.status),
        ].join(',')
      );
    }
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="Homigo_Care_Orders_${formatNow().slice(0, 10)}.csv"`);
    res.send(`\uFEFF${lines.join('\r\n')}`);
  });

  app.get('/api/orders', requireAuth, (req, res) => {
    const q = String(req.query.q || '').trim().toLowerCase();
    const status = String(req.query.status || 'ALL').trim();
    const rows = db.prepare('SELECT * FROM lab_orders ORDER BY id DESC').all() as Array<Record<string, unknown>>;

    const filtered = rows.filter((r) => {
      const matchStatus = status === 'ALL' || String(r.status || '') === status;
      const matchQ =
        !q ||
        String(r.patient_name || '').toLowerCase().includes(q) ||
        String(r.lab_no || '').toLowerCase().includes(q) ||
        String(r.ref_by || '').toLowerCase().includes(q) ||
        String(r.phone || '').toLowerCase().includes(q);
      return matchStatus && matchQ;
    });

    res.json({ orders: filtered });
  });

  app.get('/api/orders/:id', requireAuth, (req, res) => {
    const id = Number(req.params.id);
    const order = db.prepare('SELECT * FROM lab_orders WHERE id = ?').get(id);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    const results = db
      .prepare(
        `SELECT r.*, p.min_val, p.max_val
         FROM order_results r
         LEFT JOIN test_parameters p ON p.test_id = r.test_id AND p.param_name = r.param_name
         WHERE r.order_id = ?
         ORDER BY r.test_id, r.sort_order`
      )
      .all(id);
    const tests = db
      .prepare(
        `SELECT DISTINCT r.test_id, r.test_name, COALESCE(c.fee, 0) AS fee
         FROM order_results r
         LEFT JOIN test_catalog c ON c.id = r.test_id
         WHERE r.order_id = ?`
      )
      .all(id);
    res.json({ order, results, tests });
  });

  app.post('/api/orders', requireAuth, (req, res) => {
    const user = (req as express.Request & { user: AuthUser }).user;
    const body = req.body || {};
    const patientName = String(body.patient_name || '').trim();
    const selectedTests = Array.isArray(body.tests) ? body.tests : [];
    if (!patientName || selectedTests.length === 0) {
      res.status(400).json({ error: 'Patient name and at least 1 test are required.' });
      return;
    }

    const totalFee = selectedTests.reduce((sum: number, t: { fee?: number }) => sum + Math.max(0, Number(t.fee || 0)), 0);
    const discount = Math.max(0, Math.min(totalFee, Number(body.discount || 0)));
    const netFee = Math.max(0, totalFee - discount);
    const paidAmount =
      body.paid_amount === undefined || body.paid_amount === null
        ? netFee
        : Math.max(0, Math.min(netFee, Number(body.paid_amount || 0)));
    const refBy = String(body.ref_by || 'Self').trim() || 'Self';

    const tx = db.transaction(() => {
      db.prepare('INSERT OR IGNORE INTO doctors (name) VALUES (?)').run(refBy);
      const info = db
        .prepare(
          `INSERT INTO lab_orders (lab_no, patient_name, age_text, gender, phone, ref_by, specimen,
            collection_date, reporting_date, total_fee, discount, paid_amount, status, created_by, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending', ?, ?)`
        )
        .run(
          String(body.lab_no || '').trim(),
          patientName,
          String(body.age_text || '').trim(),
          String(body.gender || 'Male').trim(),
          String(body.phone || '').trim(),
          refBy,
          String(body.specimen || 'Blood').trim(),
          String(body.collection_date || '').trim(),
          String(body.reporting_date || '').trim(),
          totalFee,
          discount,
          paidAmount,
          user.username,
          formatNow()
        );
      const orderId = Number(info.lastInsertRowid);

      const getTest = db.prepare('SELECT * FROM test_catalog WHERE id = ?');
      const getParams = db.prepare('SELECT * FROM test_parameters WHERE test_id = ? ORDER BY sort_order');
      const insertResult = db.prepare(
        `INSERT INTO order_results (order_id, test_id, test_name, layout_type, test_note,
          param_name, result_value, unit, normal_range, flag, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, '', ?, ?, '', ?)`
      );

      for (const item of selectedTests) {
        const tid = Number(item.id);
        const tinfo = getTest.get(tid) as Record<string, unknown> | undefined;
        if (!tinfo) continue;
        const params = getParams.all(tid) as Array<Record<string, unknown>>;
        for (const p of params) {
          insertResult.run(
            orderId,
            tid,
            String(tinfo.test_name || ''),
            String(tinfo.layout_type || 'standard'),
            String(tinfo.default_note || ''),
            String(p.param_name || ''),
            String(p.unit || ''),
            String(p.normal_range || ''),
            Number(p.sort_order || 1)
          );
        }
      }
      return orderId;
    });

    const orderId = tx();
    logActivity(
      'order',
      `Booked: ${String(body.lab_no || '').trim()} · ${patientName}`,
      `${selectedTests.length} tests · Net Rs. ${Math.max(0, totalFee - discount).toLocaleString()}`,
      user.username
    );
    res.status(201).json({ id: orderId });
  });

  app.put('/api/orders/:id/results', requireAuth, (req, res) => {
    const user = (req as express.Request & { user: AuthUser }).user;
    const id = Number(req.params.id);
    const items = Array.isArray(req.body?.results) ? req.body.results : [];
    const status = req.body?.status === 'Pending' ? 'Pending' : 'Completed';
    const metaStmt = db.prepare(
      `SELECT p.min_val, p.max_val
       FROM order_results r
       LEFT JOIN test_parameters p ON p.test_id = r.test_id AND p.param_name = r.param_name
       WHERE r.id = ? AND r.order_id = ?`
    );
    const upd = db.prepare('UPDATE order_results SET result_value = ?, flag = ? WHERE id = ? AND order_id = ?');

    const computeFlag = (valStr: string, minVal: number | null, maxVal: number | null, clientFlag: string): string => {
      const s = valStr.trim();
      if (!s) return '';
      if (minVal !== null && minVal !== undefined && maxVal !== null && maxVal !== undefined) {
        const n = Number(s.replace(/,/g, ''));
        if (!Number.isNaN(n)) {
          if (n < Number(minVal)) return 'LOW';
          if (n > Number(maxVal)) return 'HIGH';
          return 'NORMAL';
        }
      }
      const low = s.toLowerCase();
      if (low.includes('positive') || low.includes('reactive') || low.includes('detected')) return 'ABNORMAL';
      if (low.includes('negative') || low.includes('non-reactive') || low.includes('absent')) return 'NORMAL';
      return clientFlag;
    };

    const tx = db.transaction(() => {
      for (const it of items) {
        const rid = Number(it.id);
        const val = String(it.result_value ?? '').trim();
        const meta = metaStmt.get(rid, id) as { min_val: number | null; max_val: number | null } | undefined;
        const flag = computeFlag(val, meta?.min_val ?? null, meta?.max_val ?? null, String(it.flag ?? '').trim());
        upd.run(val, flag, rid, id);
      }
      db.prepare('UPDATE lab_orders SET status = ? WHERE id = ?').run(status, id);
    });
    tx();
    const row = db.prepare('SELECT lab_no, patient_name FROM lab_orders WHERE id = ?').get(id) as
      | { lab_no: string; patient_name: string }
      | undefined;
    logActivity('results', `Results Saved: ${row?.lab_no || id}`, `${row?.patient_name || ''} (${status})`, user.username);
    res.json({ ok: true });
  });

  app.patch('/api/orders/:id/payment', requireAuth, (req, res) => {
    const user = (req as express.Request & { user: AuthUser }).user;
    const id = Number(req.params.id);
    const row = db.prepare('SELECT * FROM lab_orders WHERE id = ?').get(id) as
      | { id: number; lab_no: string; patient_name: string; total_fee: number; discount: number; paid_amount: number }
      | undefined;
    if (!row) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    const totalFee = Number(row.total_fee || 0);
    const disc =
      req.body?.discount !== undefined
        ? Math.max(0, Math.min(totalFee, Number(req.body.discount || 0)))
        : Number(row.discount || 0);
    const net = Math.max(0, totalFee - disc);
    let updatedPaid = Number(row.paid_amount || 0);
    if (req.body?.add_paid_amount !== undefined) {
      updatedPaid = Math.min(net, updatedPaid + Math.max(0, Number(req.body.add_paid_amount || 0)));
    } else if (req.body?.paid_amount !== undefined) {
      updatedPaid = Math.min(net, Math.max(0, Number(req.body.paid_amount || 0)));
    }
    db.prepare('UPDATE lab_orders SET paid_amount = ?, discount = ? WHERE id = ?').run(updatedPaid, disc, id);
    logActivity(
      'payment',
      `Payment Recorded: ${row.lab_no}`,
      `${row.patient_name} · Paid Rs. ${updatedPaid.toLocaleString()}`,
      user.username
    );
    res.json({ ok: true, paid_amount: updatedPaid, discount: disc, due: Math.max(0, net - updatedPaid) });
  });

  app.delete('/api/orders/:id', requireAuth, requireAdmin, (req, res) => {
    const user = (req as express.Request & { user: AuthUser }).user;
    const id = Number(req.params.id);
    const row = db.prepare('SELECT lab_no, patient_name FROM lab_orders WHERE id = ?').get(id) as
      | { lab_no: string; patient_name: string }
      | undefined;
    db.prepare('DELETE FROM lab_orders WHERE id = ?').run(id);
    logActivity('order', `Order Deleted: ${row?.lab_no || id}`, row?.patient_name || '', user.username);
    res.json({ ok: true });
  });

  // Test catalog
  app.get('/api/tests', requireAuth, (_req, res) => {
    const tests = db.prepare('SELECT * FROM test_catalog ORDER BY test_name').all() as Array<Record<string, unknown>>;
    const params = db.prepare('SELECT * FROM test_parameters ORDER BY test_id, sort_order').all() as Array<Record<string, unknown>>;
    const byTest = new Map<number, Array<Record<string, unknown>>>();
    for (const p of params) {
      const tid = Number(p.test_id);
      const list = byTest.get(tid) || [];
      list.push(p);
      byTest.set(tid, list);
    }
    res.json({
      tests: tests.map((t) => ({ ...t, parameters: byTest.get(Number(t.id)) || [] })),
    });
  });

  app.post('/api/tests', requireAuth, requireAdmin, (req, res) => {
    const user = (req as express.Request & { user: AuthUser }).user;
    const body = req.body || {};
    const code = String(body.test_code || '').trim().toUpperCase();
    const name = String(body.test_name || '').trim();
    if (!code || !name) {
      res.status(400).json({ error: 'Test Code and Test Name are required.' });
      return;
    }
    const params = Array.isArray(body.parameters) ? body.parameters : [];
    try {
      const tx = db.transaction(() => {
        const info = db
          .prepare('INSERT INTO test_catalog (test_code, test_name, category, fee, default_note) VALUES (?, ?, ?, ?, ?)')
          .run(code, name, String(body.category || 'General').trim(), Number(body.fee || 0), String(body.default_note || '').trim());
        const tid = Number(info.lastInsertRowid);
        const insP = db.prepare(
          'INSERT INTO test_parameters (test_id, param_name, unit, normal_range, min_val, max_val, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)'
        );
        params.forEach((p: Record<string, unknown>, idx: number) => {
          const mn = p.min_val !== '' && p.min_val !== null && p.min_val !== undefined ? Number(p.min_val) : null;
          const mx = p.max_val !== '' && p.max_val !== null && p.max_val !== undefined ? Number(p.max_val) : null;
          insP.run(tid, String(p.param_name || '').trim(), String(p.unit || '').trim(), String(p.normal_range || '').trim(), mn, mx, idx + 1);
        });
        return tid;
      });
      const tid = tx();
      logActivity('catalog', `Test Created: ${name}`, `Code: ${code}`, user.username);
      res.status(201).json({ id: tid });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.put('/api/tests/:id', requireAuth, requireAdmin, (req, res) => {
    const user = (req as express.Request & { user: AuthUser }).user;
    const tid = Number(req.params.id);
    const body = req.body || {};
    const code = String(body.test_code || '').trim().toUpperCase();
    const name = String(body.test_name || '').trim();
    if (!code || !name) {
      res.status(400).json({ error: 'Test Code and Test Name are required.' });
      return;
    }
    const params = Array.isArray(body.parameters) ? body.parameters : [];
    try {
      const tx = db.transaction(() => {
        db.prepare('UPDATE test_catalog SET test_code=?, test_name=?, category=?, fee=?, default_note=? WHERE id=?').run(
          code,
          name,
          String(body.category || 'General').trim(),
          Number(body.fee || 0),
          String(body.default_note || '').trim(),
          tid
        );
        db.prepare('DELETE FROM test_parameters WHERE test_id = ?').run(tid);
        const insP = db.prepare(
          'INSERT INTO test_parameters (test_id, param_name, unit, normal_range, min_val, max_val, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)'
        );
        params.forEach((p: Record<string, unknown>, idx: number) => {
          const mn = p.min_val !== '' && p.min_val !== null && p.min_val !== undefined ? Number(p.min_val) : null;
          const mx = p.max_val !== '' && p.max_val !== null && p.max_val !== undefined ? Number(p.max_val) : null;
          insP.run(tid, String(p.param_name || '').trim(), String(p.unit || '').trim(), String(p.normal_range || '').trim(), mn, mx, idx + 1);
        });
      });
      tx();
      logActivity('catalog', `Test Updated: ${name}`, `Code: ${code}`, user.username);
      res.json({ ok: true });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.delete('/api/tests/:id', requireAuth, requireAdmin, (req, res) => {
    const user = (req as express.Request & { user: AuthUser }).user;
    const tid = Number(req.params.id);
    db.prepare('DELETE FROM test_catalog WHERE id = ?').run(tid);
    logActivity('catalog', `Test Deleted #${tid}`, '', user.username);
    res.json({ ok: true });
  });

  // Lab settings
  app.get('/api/settings', requireAuth, (_req, res) => {
    const row = db.prepare('SELECT * FROM lab_settings WHERE id = 1').get() as Record<string, unknown>;
    let signers: Array<{ name: string; title: string }> = [];
    try {
      signers = JSON.parse(String(row.signers_json || '[]'));
    } catch {
      signers = [];
    }
    res.json({
      settings: {
        ...row,
        visual_effects: row.visual_effects || 'Full',
        sound_enabled: row.sound_enabled ?? 1,
        active_license_key: row.active_license_key || '',
        signers,
      },
    });
  });

  app.put('/api/settings', requireAuth, requireAdmin, (req, res) => {
    const user = (req as express.Request & { user: AuthUser }).user;
    const b = req.body || {};
    const signers = Array.isArray(b.signers) ? b.signers.filter((s: { name?: string }) => String(s.name || '').trim()) : [];
    const vfx = ['Full', 'Light', 'Off'].includes(String(b.visual_effects)) ? String(b.visual_effects) : 'Full';
    db.prepare(
      `UPDATE lab_settings
       SET lab_name=?, tagline=?, address=?, phone=?, logo_path=?, footer_note=?, show_header=?, top_margin_mm=?, signers_json=?, monthly_target=?, visual_effects=?, sound_enabled=?
       WHERE id=1`
    ).run(
      String(b.lab_name || '').trim(),
      String(b.tagline || '').trim(),
      String(b.address || '').trim(),
      String(b.phone || '').trim(),
      String(b.logo_path || '').trim(),
      String(b.footer_note || '').trim(),
      b.show_header ? 1 : 0,
      Math.max(8, Number(b.top_margin_mm || 12)),
      JSON.stringify(signers),
      Math.max(1000, Number(b.monthly_target || 50000)),
      vfx,
      b.sound_enabled === 0 || b.sound_enabled === false ? 0 : 1
    );
    logActivity('settings', 'Lab Settings Updated', `VFX: ${vfx}`, user.username);
    res.json({ ok: true });
  });

  app.patch('/api/settings/visual', requireAuth, requireAdmin, (req, res) => {
    const b = req.body || {};
    if (b.visual_effects && ['Full', 'Light', 'Off'].includes(String(b.visual_effects))) {
      db.prepare('UPDATE lab_settings SET visual_effects = ? WHERE id = 1').run(String(b.visual_effects));
    }
    if (b.sound_enabled !== undefined) {
      db.prepare('UPDATE lab_settings SET sound_enabled = ? WHERE id = 1').run(b.sound_enabled ? 1 : 0);
    }
    res.json({ ok: true });
  });

  app.post('/api/settings/logo', requireAuth, requireAdmin, (req, res) => {
    const dataUrl = String(req.body?.dataUrl || '');
    const match = /^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/.exec(dataUrl);
    if (!match) {
      res.status(400).json({ error: 'Valid PNG/JPG/WEBP image required.' });
      return;
    }
    const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
    const filename = `lab_logo.${ext}`;
    fs.writeFileSync(path.join(UPLOADS_DIR, filename), Buffer.from(match[2], 'base64'));
    const logoUrl = `/uploads/${filename}?t=${Date.now()}`;
    db.prepare('UPDATE lab_settings SET logo_path = ? WHERE id = 1').run(logoUrl);
    res.json({ logo_path: logoUrl });
  });

  // Doctors CRM
  app.get('/api/doctors', requireAuth, (_req, res) => {
    const doctors = db
      .prepare(
        `SELECT d.id, d.name, COALESCE(d.specialty, '') AS specialty, COALESCE(d.phone, '') AS phone,
                COALESCE(d.qualification, '') AS qualification, COALESCE(d.clinic_name, '') AS clinic_name,
                COALESCE(d.city, '') AS city, COALESCE(d.email, '') AS email, COALESCE(d.pmdc_no, '') AS pmdc_no,
                COALESCE(d.commission_pct, 0) AS commission_pct, COALESCE(d.status, 'Active') AS status,
                COALESCE(d.notes, '') AS notes,
                COUNT(o.id) AS referral_count,
                COALESCE(SUM(CASE WHEN o.id IS NOT NULL THEN MAX(0, o.total_fee - COALESCE(o.discount, 0)) ELSE 0 END), 0) AS total_billed
         FROM doctors d
         LEFT JOIN lab_orders o ON LOWER(TRIM(COALESCE(o.ref_by, ''))) = LOWER(TRIM(d.name))
         GROUP BY d.id
         ORDER BY CASE WHEN LOWER(d.name) = 'self' THEN 0 ELSE 1 END, referral_count DESC, d.name`
      )
      .all() as Array<Record<string, unknown>>;

    const enriched = doctors.map((d) => ({
      ...d,
      commission_earned: Math.round((Number(d.total_billed || 0) * Number(d.commission_pct || 0)) / 100),
    }));
    res.json({ doctors: enriched });
  });

  app.get('/api/doctors/export-csv', requireAuth, (_req, res) => {
    const doctors = db
      .prepare(
        `SELECT d.*,
                COUNT(o.id) AS referral_count,
                COALESCE(SUM(CASE WHEN o.id IS NOT NULL THEN MAX(0, o.total_fee - COALESCE(o.discount, 0)) ELSE 0 END), 0) AS total_billed
         FROM doctors d
         LEFT JOIN lab_orders o ON LOWER(TRIM(COALESCE(o.ref_by, ''))) = LOWER(TRIM(d.name))
         GROUP BY d.id
         ORDER BY d.name`
      )
      .all() as Array<Record<string, unknown>>;
    const csvCell = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = [
      ['Doctor Name', 'Qualification', 'Specialty', 'Clinic', 'City', 'Phone', 'PMDC', 'Status', 'Commission %', 'Referrals', 'Total Billed', 'Commission Earned'].join(','),
    ];
    for (const d of doctors) {
      const billed = Number(d.total_billed || 0);
      const commPct = Number(d.commission_pct || 0);
      const comm = Math.round((billed * commPct) / 100);
      lines.push(
        [
          csvCell(d.name),
          csvCell(d.qualification),
          csvCell(d.specialty),
          csvCell(d.clinic_name),
          csvCell(d.city),
          csvCell(d.phone),
          csvCell(d.pmdc_no),
          csvCell(d.status || 'Active'),
          commPct,
          Number(d.referral_count || 0),
          Math.round(billed),
          comm,
        ].join(',')
      );
    }
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="Homigo_Care_Doctors_${formatNow().slice(0, 10)}.csv"`);
    res.send(`\uFEFF${lines.join('\r\n')}`);
  });

  app.get('/api/doctors/:id', requireAuth, (req, res) => {
    const id = Number(req.params.id);
    const doc = db.prepare('SELECT * FROM doctors WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    if (!doc) {
      res.status(404).json({ error: 'Doctor not found.' });
      return;
    }
    const orders = db
      .prepare(
        `SELECT * FROM lab_orders
         WHERE LOWER(TRIM(COALESCE(ref_by, ''))) = LOWER(TRIM(?))
         ORDER BY id DESC LIMIT 50`
      )
      .all(String(doc.name || '')) as Array<Record<string, unknown>>;
    const totalBilled = orders.reduce((s, o) => s + Math.max(0, Number(o.total_fee || 0) - Number(o.discount || 0)), 0);
    const totalPaid = orders.reduce((s, o) => s + Number(o.paid_amount || 0), 0);
    const commPct = Number(doc.commission_pct || 0);
    res.json({
      doctor: {
        ...doc,
        referral_count: orders.length,
        total_billed: totalBilled,
        total_paid: totalPaid,
        commission_earned: Math.round((totalBilled * commPct) / 100),
        orders,
      },
    });
  });

  app.post('/api/doctors', requireAuth, (req, res) => {
    const user = (req as express.Request & { user: AuthUser }).user;
    const name = String(req.body?.name || '').trim();
    if (!name) {
      res.status(400).json({ error: 'Doctor name cannot be empty.' });
      return;
    }
    db.prepare(
      `INSERT INTO doctors (name, specialty, phone, qualification, clinic_name, city, email, pmdc_no, commission_pct, status, notes, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(name) DO UPDATE SET
         specialty=excluded.specialty, phone=excluded.phone, qualification=excluded.qualification,
         clinic_name=excluded.clinic_name, city=excluded.city, email=excluded.email,
         pmdc_no=excluded.pmdc_no, commission_pct=excluded.commission_pct, status=excluded.status, notes=excluded.notes`
    ).run(
      name,
      String(req.body?.specialty || '').trim(),
      String(req.body?.phone || '').trim(),
      String(req.body?.qualification || '').trim(),
      String(req.body?.clinic_name || '').trim(),
      String(req.body?.city || '').trim(),
      String(req.body?.email || '').trim(),
      String(req.body?.pmdc_no || '').trim(),
      Number(req.body?.commission_pct || 0),
      String(req.body?.status || 'Active').trim(),
      String(req.body?.notes || '').trim(),
      formatNow()
    );
    logActivity('doctor', `Doctor Saved: ${name}`, String(req.body?.specialty || ''), user.username);
    res.status(201).json({ ok: true });
  });

  app.put('/api/doctors/:id', requireAuth, (req, res) => {
    const user = (req as express.Request & { user: AuthUser }).user;
    const name = String(req.body?.name || '').trim();
    if (!name) {
      res.status(400).json({ error: 'Doctor name cannot be empty.' });
      return;
    }
    db.prepare(
      `UPDATE doctors
       SET name=?, specialty=?, phone=?, qualification=?, clinic_name=?, city=?, email=?, pmdc_no=?, commission_pct=?, status=?, notes=?
       WHERE id=?`
    ).run(
      name,
      String(req.body?.specialty || '').trim(),
      String(req.body?.phone || '').trim(),
      String(req.body?.qualification || '').trim(),
      String(req.body?.clinic_name || '').trim(),
      String(req.body?.city || '').trim(),
      String(req.body?.email || '').trim(),
      String(req.body?.pmdc_no || '').trim(),
      Number(req.body?.commission_pct || 0),
      String(req.body?.status || 'Active').trim(),
      String(req.body?.notes || '').trim(),
      Number(req.params.id)
    );
    logActivity('doctor', `Doctor Updated: ${name}`, String(req.body?.specialty || ''), user.username);
    res.json({ ok: true });
  });

  app.delete('/api/doctors/:id', requireAuth, (req, res) => {
    const id = Number(req.params.id);
    const row = db.prepare('SELECT name FROM doctors WHERE id = ?').get(id) as { name: string } | undefined;
    if (row && row.name.toLowerCase() === 'self') {
      res.status(400).json({ error: "'Self' cannot be deleted." });
      return;
    }
    db.prepare('DELETE FROM doctors WHERE id = ?').run(id);
    res.json({ ok: true });
  });

  // Users (Admin only)
  app.get('/api/users', requireAuth, requireAdmin, (_req, res) => {
    const users = db
      .prepare('SELECT id, username, full_name, role, is_active, COALESCE(must_change_password, 0) AS must_change_password, COALESCE(created_at, \'\') AS created_at FROM users ORDER BY id')
      .all();
    res.json({ users });
  });

  app.post('/api/users', requireAuth, requireAdmin, (req, res) => {
    const actor = (req as express.Request & { user: AuthUser }).user;
    const username = String(req.body?.username || '').trim();
    const fullName = String(req.body?.full_name || '').trim();
    const password = String(req.body?.password || '').trim();
    const role = req.body?.role === 'Admin' ? 'Admin' : 'Operator';
    if (!username || !fullName || !password) {
      res.status(400).json({ error: 'Login ID, Full Name, and Password are required.' });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters.' });
      return;
    }
    db.prepare(
      `INSERT INTO users (username, full_name, password_hash, role, is_active, must_change_password, created_at)
       VALUES (?, ?, ?, ?, 1, 0, ?)
       ON CONFLICT(username) DO UPDATE SET full_name=excluded.full_name, password_hash=excluded.password_hash, role=excluded.role, is_active=1, must_change_password=0`
    ).run(username, fullName, hashPw(password), role, formatNow());
    logActivity('user', `Staff Account Saved: ${username}`, `Role: ${role}`, actor.username);
    res.status(201).json({ ok: true });
  });

  app.patch('/api/users/:id/approve', requireAuth, requireAdmin, (req, res) => {
    const actor = (req as express.Request & { user: AuthUser }).user;
    const id = Number(req.params.id);
    const row = db.prepare('SELECT username FROM users WHERE id = ?').get(id) as { username: string } | undefined;
    if (!row) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    db.prepare('UPDATE users SET is_active = 1 WHERE id = ?').run(id);
    logActivity('user', `Account Approved: ${row.username}`, 'Enabled by Admin', actor.username);
    res.json({ ok: true });
  });

  app.patch('/api/users/:id/toggle', requireAuth, requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    const row = db.prepare('SELECT username, is_active FROM users WHERE id = ?').get(id) as
      | { username: string; is_active: number }
      | undefined;
    if (!row) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    if (row.username === 'admin') {
      res.status(400).json({ error: "Primary 'admin' account cannot be disabled." });
      return;
    }
    db.prepare('UPDATE users SET is_active = ? WHERE id = ?').run(row.is_active ? 0 : 1, id);
    res.json({ ok: true });
  });

  app.delete('/api/users/:id', requireAuth, requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    const row = db.prepare('SELECT username FROM users WHERE id = ?').get(id) as { username: string } | undefined;
    if (row && row.username === 'admin') {
      res.status(400).json({ error: "Primary 'admin' account cannot be deleted." });
      return;
    }
    db.prepare('DELETE FROM users WHERE id = ?').run(id);
    res.json({ ok: true });
  });

  // License & Secret Key Generator
  app.get('/api/license-keys', requireAuth, requireAdmin, (_req, res) => {
    const rows = db.prepare('SELECT * FROM license_keys ORDER BY id DESC').all() as Array<Record<string, unknown>>;
    const nowStr = formatNow();
    const keys = rows.map((r) => {
      let status = 'Active';
      if (!r.is_active) status = 'Disabled';
      else if (String(r.expires_at) < nowStr) status = 'Expired';
      return { ...r, computed_status: status };
    });
    res.json({ keys });
  });

  app.get('/api/license-keys/status', requireAuth, (_req, res) => {
    const srow = db.prepare("SELECT COALESCE(active_license_key, '') AS k FROM lab_settings WHERE id = 1").get() as
      | { k: string }
      | undefined;
    const activeKey = srow?.k || '';
    const totalKeys = (db.prepare('SELECT COUNT(*) AS c FROM license_keys').get() as { c: number }).c;
    if (!activeKey) {
      res.json({ activated: false, key: '', message: 'Demo Mode (No key activated)', total_keys: totalKeys });
      return;
    }
    const row = db.prepare('SELECT * FROM license_keys WHERE UPPER(license_key) = ?').get(activeKey.toUpperCase()) as
      | { is_active: number; expires_at: string; label: string }
      | undefined;
    if (!row || !row.is_active || formatNow() > row.expires_at) {
      res.json({ activated: false, key: activeKey, message: 'Active key expired or revoked', total_keys: totalKeys });
      return;
    }
    res.json({
      activated: true,
      key: activeKey,
      message: `Valid until ${row.expires_at.slice(0, 10)}`,
      total_keys: totalKeys,
    });
  });

  app.post('/api/license-keys/activate', requireAuth, requireAdmin, (req, res) => {
    const user = (req as express.Request & { user: AuthUser }).user;
    const cleanKey = String(req.body?.key || '').trim().toUpperCase();
    if (!cleanKey) {
      res.status(400).json({ ok: false, message: 'Access Key cannot be empty.' });
      return;
    }
    const row = db.prepare('SELECT * FROM license_keys WHERE UPPER(license_key) = ?').get(cleanKey) as
      | { is_active: number; expires_at: string; label: string }
      | undefined;
    if (!row) {
      res.status(404).json({ ok: false, message: 'Access Key not found.' });
      return;
    }
    if (!row.is_active) {
      res.status(400).json({ ok: false, message: 'This Access Key is disabled.' });
      return;
    }
    if (formatNow() > row.expires_at) {
      res.status(400).json({ ok: false, message: `This Access Key expired on ${row.expires_at}.` });
      return;
    }
    db.prepare('UPDATE lab_settings SET active_license_key = ? WHERE id = 1').run(cleanKey);
    logActivity('key', `License Activated: ${cleanKey}`, `Expires ${row.expires_at}`, user.username);
    res.json({ ok: true, key: cleanKey, message: `License activated until ${row.expires_at}` });
  });

  app.post('/api/license-keys/deactivate', requireAuth, requireAdmin, (req, res) => {
    const user = (req as express.Request & { user: AuthUser }).user;
    db.prepare("UPDATE lab_settings SET active_license_key = '' WHERE id = 1").run();
    logActivity('key', 'License Deactivated', 'Switched back to Demo Mode', user.username);
    res.json({ ok: true, key: '', message: 'Demo Mode (No key activated)' });
  });

  app.post('/api/license-keys', requireAuth, requireAdmin, (req, res) => {
    const user = (req as express.Request & { user: AuthUser }).user;
    const days = Math.max(0, Number.parseInt(String(req.body?.days ?? 0), 10) || 0);
    const hours = Math.max(0, Number.parseInt(String(req.body?.hours ?? 0), 10) || 0);
    const label = String(req.body?.label || '').trim();
    if (days <= 0 && hours <= 0) {
      res.status(400).json({ error: 'Provide at least 1 Day or 1 Hour.' });
      return;
    }
    const totalDaysLabel = Math.max(1, days + (hours > 0 && days === 0 ? 1 : 0));
    const p1 = crypto.randomBytes(2).toString('hex').toUpperCase();
    const p2 = crypto.randomBytes(2).toString('hex').toUpperCase();
    const keyStr = `LAB-${totalDaysLabel}D-${p1}-${p2}`;
    const expiresAt = formatDateAdd(days, hours);
    const createdAt = formatNow();

    db.prepare(
      `INSERT INTO license_keys (license_key, label, days_valid, expires_at, is_active, created_by, created_at)
       VALUES (?, ?, ?, ?, 1, ?, ?)`
    ).run(keyStr, label, totalDaysLabel, expiresAt, user.username, createdAt);
    logActivity('key', `Secret Key Generated: ${keyStr}`, `${totalDaysLabel}d | ${label || 'Client'}`, user.username);
    res.status(201).json({ license_key: keyStr, expires_at: expiresAt });
  });

  app.patch('/api/license-keys/:id', requireAuth, requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    const active = req.body?.is_active ? 1 : 0;
    db.prepare('UPDATE license_keys SET is_active = ? WHERE id = ?').run(active, id);
    res.json({ ok: true });
  });

  app.delete('/api/license-keys/:id', requireAuth, requireAdmin, (req, res) => {
    db.prepare('DELETE FROM license_keys WHERE id = ?').run(Number(req.params.id));
    res.json({ ok: true });
  });

  app.post('/api/license-keys/validate', requireAuth, (req, res) => {
    const cleanKey = String(req.body?.key || '').trim().toUpperCase();
    if (!cleanKey) {
      res.status(400).json({ valid: false, message: 'Access Key cannot be empty.' });
      return;
    }
    const row = db.prepare('SELECT * FROM license_keys WHERE UPPER(license_key) = ?').get(cleanKey) as
      | { is_active: number; expires_at: string; label: string }
      | undefined;
    if (!row) {
      res.json({ valid: false, message: 'Access Key not found or invalid.' });
      return;
    }
    if (!row.is_active) {
      res.json({ valid: false, message: 'Access Key has been disabled/revoked.' });
      return;
    }
    if (formatNow() > row.expires_at) {
      res.json({ valid: false, message: `Access Key expired on ${row.expires_at}.` });
      return;
    }
    res.json({ valid: true, message: `Valid Key (Expires: ${row.expires_at})`, label: row.label });
  });

  // Database backup, diagnostics, restore & unified v8.0 Master Setup downloads
  app.get('/api/diagnostics', requireAuth, (_req, res) => {
    const integrityRow = db.prepare('PRAGMA integrity_check').get() as { integrity_check?: string } | undefined;
    const tables = ['users', 'doctors', 'test_catalog', 'test_parameters', 'lab_orders', 'order_results', 'license_keys', 'activity_logs'];
    const counts: Record<string, number> = {};
    for (const tbl of tables) {
      counts[tbl] = (db.prepare(`SELECT COUNT(*) AS c FROM ${tbl}`).get() as { c: number }).c;
    }
    const dbSizeKb = fs.existsSync(DB_PATH) ? Math.round((fs.statSync(DB_PATH).size / 1024) * 10) / 10 : 0;
    const backupsCount = fs.existsSync(BACKUPS_DIR)
      ? fs.readdirSync(BACKUPS_DIR).filter((f) => f.endsWith('.db')).length
      : 0;
    res.json({
      diagnostics: {
        db_path: DB_PATH,
        db_size_kb: dbSizeKb,
        integrity: integrityRow?.integrity_check || 'ok',
        counts,
        backups_count: backupsCount,
      },
    });
  });

  app.post('/api/backup', requireAuth, (_req, res) => {
    const stamp = formatNow().replace(/[: ]/g, '_').replace(/-/g, '');
    const filename = `pathology_lab_backup_${stamp}.db`;
    const dest = path.join(BACKUPS_DIR, filename);
    fs.copyFileSync(DB_PATH, dest);
    logActivity('backup', 'Database Backup Created', filename, 'system');
    res.json({ filename, size: fs.statSync(dest).size });
  });

  app.post('/api/backup/restore', requireAuth, requireAdmin, (req, res) => {
    const user = (req as express.Request & { user: AuthUser }).user;
    const raw = String(req.body?.base64Data || '').trim();
    const cleaned = raw.includes('base64,') ? raw.split('base64,')[1] : raw;
    if (!cleaned) {
      res.status(400).json({ error: 'SQLite database backup file is required.' });
      return;
    }
    const buf = Buffer.from(cleaned, 'base64');
    if (buf.length < 100 || !buf.subarray(0, 15).toString('utf8').startsWith('SQLite format 3')) {
      res.status(400).json({ error: 'Uploaded file is not a valid SQLite 3 database.' });
      return;
    }
    const tmpPath = path.join(BACKUPS_DIR, `_restore_probe_${Date.now()}.db`);
    try {
      fs.writeFileSync(tmpPath, buf);
      const probe = new Database(tmpPath, { readonly: true });
      const tbls = new Set(
        (probe.prepare("SELECT name FROM sqlite_master WHERE type='table'").all() as Array<{ name: string }>).map((r) => r.name)
      );
      probe.close();
      if (!tbls.has('lab_orders') || !tbls.has('test_catalog')) {
        fs.unlinkSync(tmpPath);
        res.status(400).json({ error: 'Selected database is missing lab_orders or test_catalog tables.' });
        return;
      }
      const preStamp = formatNow().replace(/[: ]/g, '_').replace(/-/g, '');
      fs.copyFileSync(DB_PATH, path.join(BACKUPS_DIR, `pre_restore_${preStamp}.db`));
      db.close();
      fs.copyFileSync(tmpPath, DB_PATH);
      fs.unlinkSync(tmpPath);
      db = new Database(DB_PATH);
      db.pragma('foreign_keys = ON');
      initDatabase();
      logActivity('backup', 'Database Restored', 'Restored from uploaded .db snapshot', user.username);
      res.json({ ok: true });
    } catch (err) {
      if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.get('/api/backup/download', requireAuth, (_req, res) => {
    res.download(DB_PATH, 'pathology_lab.db');
  });

  app.get('/api/desktop/files', requireAuth, (_req, res) => {
    const allowed = [
      'main_web.py',
      'secret_key_web.py',
      'database.py',
      'report_pdf.py',
      'build_exes.bat',
      'PathologyLabPro.spec',
      'SecretKeyGenerator.spec',
      'installer/PathologyLabPro_MasterSetup.iss',
      'installer/ReleaseNotes_v8.txt',
    ];
    const files = allowed
      .filter((f) => fs.existsSync(path.join(ROOT_DIR, f)) || fs.existsSync(path.join(DESKTOP_DIR, f)))
      .map((f) => {
        const p = fs.existsSync(path.join(ROOT_DIR, f)) ? path.join(ROOT_DIR, f) : path.join(DESKTOP_DIR, f);
        return { name: f, size: fs.statSync(p).size };
      });
    res.json({ version: '8.0.0', files });
  });

  app.get('/api/desktop/download', requireAuth, (req, res) => {
    const rawRel = String(req.query.file || '').replace(/^\/+/, '');
    const allowed = new Set([
      'main_web.py',
      'secret_key_web.py',
      'database.py',
      'report_pdf.py',
      'build_exes.bat',
      'SecretKeyGenerator.spec',
      'PathologyLabPro.spec',
      'installer/PathologyLabPro_MasterSetup.iss',
      'installer/ReleaseNotes_v8.txt',
    ]);
    if (!allowed.has(rawRel)) {
      res.status(400).json({ error: 'Invalid file.' });
      return;
    }
    const rootPath = path.join(ROOT_DIR, rawRel);
    const deskPath = path.join(DESKTOP_DIR, rawRel);
    const filePath = fs.existsSync(rootPath) ? rootPath : deskPath;
    if (!fs.existsSync(filePath)) {
      res.status(404).json({ error: 'File not found.' });
      return;
    }
    res.download(filePath, path.basename(rawRel));
  });

  app.get('/api/desktop/download-zip', requireAuth, async (_req, res) => {
    try {
      const { execFileSync } = await import('node:child_process');
      const zipPath = path.join(BACKUPS_DIR, 'HomigoCare_LabSuite_v8_MasterSetup_Bundle.zip');
      execFileSync('python3', [
        '-c',
        `import zipfile, os
out = ${JSON.stringify(zipPath)}
files = [
  'main_web.py','secret_key_web.py',
  'database.py','report_pdf.py','build_exes.bat',
  'PathologyLabPro.spec','SecretKeyGenerator.spec','pathology_lab.db'
]
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as zf:
    for f in files:
        if os.path.exists(f): zf.write(f)
    for folder in ('api', 'ui', 'assets', 'installer'):
        if not os.path.exists(folder): continue
        for root, _, fns in os.walk(folder):
            for fn in fns:
                if '__pycache__' in root: continue
                p = os.path.join(root, fn)
                zf.write(p)
`,
      ]);
      res.download(zipPath, 'HomigoCare_LabSuite_v8_MasterSetup_Bundle.zip');
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.join(ROOT_DIR, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Homigo Care Lab Suite server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
