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

const db = new Database(DB_PATH);
db.pragma('foreign_keys = ON');

function hashPw(password: string): string {
  return crypto.createHash('sha256').update(password, 'utf8').digest('hex');
}

function initDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      full_name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'Operator',
      is_active INTEGER DEFAULT 1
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
      monthly_target REAL DEFAULT 50000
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
  `);

  const cols = db.prepare('PRAGMA table_info(lab_settings)').all() as Array<{ name: string }>;
  if (!cols.some((c) => c.name === 'monthly_target')) {
    db.exec('ALTER TABLE lab_settings ADD COLUMN monthly_target REAL DEFAULT 50000');
  }

  const docCols = db.prepare('PRAGMA table_info(doctors)').all() as Array<{ name: string }>;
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
    if (!docCols.some((c) => c.name === cn)) {
      db.exec(`ALTER TABLE doctors ADD COLUMN ${cn} ${cd}`);
    }
  }

  db.exec(`
    CREATE TABLE IF NOT EXISTS activity_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      action_type TEXT NOT NULL,
      title TEXT NOT NULL,
      detail TEXT DEFAULT '',
      actor TEXT DEFAULT 'admin',
      created_at TEXT NOT NULL
    );
  `);

  db.prepare(
    'INSERT OR IGNORE INTO users (username, full_name, password_hash, role, is_active) VALUES (?, ?, ?, ?, 1)'
  ).run('admin', 'Lab Administrator', hashPw('1234'), 'Admin');
  db.prepare(
    'INSERT OR IGNORE INTO users (username, full_name, password_hash, role, is_active) VALUES (?, ?, ?, ?, 1)'
  ).run('staff', 'Lab Operator', hashPw('1234'), 'Operator');
}

initDatabase();

interface AuthUser {
  id: number;
  username: string;
  full_name: string;
  role: 'Admin' | 'Operator';
}

const SESSION_SECRET = process.env.SESSION_SECRET || crypto.createHash('sha256').update(DB_PATH).digest('hex');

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
      .prepare('SELECT id, username, full_name, role, is_active FROM users WHERE id = ?')
      .get(parsed.id) as (AuthUser & { is_active: number }) | undefined;
    if (!dbUser || !dbUser.is_active) return null;
    return { id: dbUser.id, username: dbUser.username, full_name: dbUser.full_name, role: dbUser.role };
  } catch {
    return null;
  }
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
      res.status(400).json({ error: 'User ID aur Password lazmi hain.' });
      return;
    }
    const row = db
      .prepare('SELECT id, username, full_name, role, is_active FROM users WHERE username = ? AND password_hash = ?')
      .get(username, hashPw(password)) as (AuthUser & { is_active: number }) | undefined;
    if (!row || !row.is_active) {
      res.status(401).json({ error: 'Ghalat User ID ya Password!' });
      return;
    }
    const user: AuthUser = {
      id: row.id,
      username: row.username,
      full_name: row.full_name,
      role: row.role,
    };
    const token = createToken(user);
    res.json({ token, user });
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

      const dKey = o.reporting_date || o.collection_date || (o.created_at ? o.created_at.slice(0, 10) : 'Today');
      const prevD = dateMap.get(dKey) || { date: dKey, net: 0, collected: 0, orders: 0 };
      prevD.net += net;
      prevD.collected += paid;
      prevD.orders += 1;
      dateMap.set(dKey, prevD);

      const ref = (o.ref_by || 'Self').trim() || 'Self';
      const prevDoc = docMap.get(ref) || { name: ref, count: 0, revenue: 0 };
      prevDoc.count += 1;
      prevDoc.revenue += net;
      docMap.set(ref, prevDoc);
    }

    const netBilling = Math.max(0, grossRevenue - totalDiscount);
    const pendingDue = Math.max(0, netBilling - totalCollected);
    const targetProgressPct = monthlyTarget > 0 ? Math.min(100, Math.round((netBilling / monthlyTarget) * 100)) : 0;

    const catRows = db
      .prepare(
        `SELECT COALESCE(c.category, 'General') AS category, COUNT(DISTINCT r.order_id || '-' || r.test_id) AS test_count
         FROM order_results r
         LEFT JOIN test_catalog c ON c.id = r.test_id
         GROUP BY COALESCE(c.category, 'General')
         ORDER BY test_count DESC`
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
    const activeKeys = (
      db.prepare('SELECT COUNT(*) AS cnt FROM license_keys WHERE is_active = 1 AND expires_at >= ?').get(formatNow()) as { cnt: number }
    ).cnt;

    res.json({
      kpis: {
        totalOrders: orders.length,
        completedOrders,
        pendingOrders,
        totalTestsCatalog,
        totalDoctors,
        activeKeys,
        grossRevenue,
        totalDiscount,
        netBilling,
        totalCollected,
        pendingDue,
        monthlyTarget,
        targetProgressPct,
      },
      revenueTrend: Array.from(dateMap.values()).reverse().slice(-10),
      categoryBreakdown: catRows,
      topDoctors: Array.from(docMap.values()).sort((a, b) => b.revenue - a.revenue).slice(0, 6),
      topTests,
      recentOrders: orders.slice(0, 6),
    });
  });

  // Orders & Booking
  app.get('/api/orders/next-lab-no', requireAuth, (_req, res) => {
    const cnt = (db.prepare('SELECT COUNT(*) AS cnt FROM lab_orders').get() as { cnt: number }).cnt + 1;
    const yr = String(new Date().getFullYear()).slice(-2);
    res.json({ labNo: `${String(cnt).padStart(2, '0')}/${yr}` });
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
      res.status(400).json({ error: 'Patient ka naam aur kam az kam 1 test select karein.' });
      return;
    }

    const totalFee = selectedTests.reduce((sum: number, t: { fee?: number }) => sum + Math.max(0, Number(t.fee || 0)), 0);
    const discount = Math.max(0, Number(body.discount || 0));
    const paidAmount = Math.max(0, Number(body.paid_amount ?? Math.max(0, totalFee - discount)));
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
    res.status(201).json({ id: orderId });
  });

  app.put('/api/orders/:id/results', requireAuth, (req, res) => {
    const id = Number(req.params.id);
    const items = Array.isArray(req.body?.results) ? req.body.results : [];
    const status = req.body?.status === 'Pending' ? 'Pending' : 'Completed';
    const upd = db.prepare('UPDATE order_results SET result_value = ?, flag = ? WHERE id = ? AND order_id = ?');
    const tx = db.transaction(() => {
      for (const it of items) {
        upd.run(String(it.result_value ?? '').trim(), String(it.flag ?? '').trim(), Number(it.id), id);
      }
      db.prepare('UPDATE lab_orders SET status = ? WHERE id = ?').run(status, id);
    });
    tx();
    res.json({ ok: true });
  });

  app.patch('/api/orders/:id/payment', requireAuth, (req, res) => {
    const id = Number(req.params.id);
    const paid = Math.max(0, Number(req.body?.paid_amount ?? 0));
    const discount = req.body?.discount !== undefined ? Math.max(0, Number(req.body.discount)) : undefined;
    if (discount !== undefined) {
      db.prepare('UPDATE lab_orders SET paid_amount = ?, discount = ? WHERE id = ?').run(paid, discount, id);
    } else {
      db.prepare('UPDATE lab_orders SET paid_amount = ? WHERE id = ?').run(paid, id);
    }
    res.json({ ok: true });
  });

  app.delete('/api/orders/:id', requireAuth, requireAdmin, (req, res) => {
    db.prepare('DELETE FROM lab_orders WHERE id = ?').run(Number(req.params.id));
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
    const body = req.body || {};
    const code = String(body.test_code || '').trim().toUpperCase();
    const name = String(body.test_name || '').trim();
    if (!code || !name) {
      res.status(400).json({ error: 'Test Code aur Test Name zaroori hain.' });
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
      res.status(201).json({ id: tx() });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.put('/api/tests/:id', requireAuth, requireAdmin, (req, res) => {
    const tid = Number(req.params.id);
    const body = req.body || {};
    const code = String(body.test_code || '').trim().toUpperCase();
    const name = String(body.test_name || '').trim();
    if (!code || !name) {
      res.status(400).json({ error: 'Test Code aur Test Name zaroori hain.' });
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
      res.json({ ok: true });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.delete('/api/tests/:id', requireAuth, requireAdmin, (req, res) => {
    db.prepare('DELETE FROM test_catalog WHERE id = ?').run(Number(req.params.id));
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
    res.json({ settings: { ...row, signers } });
  });

  app.put('/api/settings', requireAuth, requireAdmin, (req, res) => {
    const b = req.body || {};
    const signers = Array.isArray(b.signers) ? b.signers.filter((s: { name?: string }) => String(s.name || '').trim()) : [];
    db.prepare(
      `UPDATE lab_settings
       SET lab_name=?, tagline=?, address=?, phone=?, logo_path=?, footer_note=?, show_header=?, top_margin_mm=?, signers_json=?, monthly_target=?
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
      Math.max(1000, Number(b.monthly_target || 50000))
    );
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

  // Doctors
  app.get('/api/doctors', requireAuth, (_req, res) => {
    const doctors = db
      .prepare(
        `SELECT id, name, COALESCE(specialty, '') AS specialty, COALESCE(phone, '') AS phone,
                COALESCE(qualification, '') AS qualification, COALESCE(clinic_name, '') AS clinic_name,
                COALESCE(city, '') AS city, COALESCE(email, '') AS email, COALESCE(pmdc_no, '') AS pmdc_no,
                COALESCE(commission_pct, 0) AS commission_pct, COALESCE(status, 'Active') AS status,
                COALESCE(notes, '') AS notes
         FROM doctors ORDER BY name`
      )
      .all();
    res.json({ doctors });
  });

  app.post('/api/doctors', requireAuth, (req, res) => {
    const name = String(req.body?.name || '').trim();
    if (!name) {
      res.status(400).json({ error: 'Doctor ka naam khali nahi ho sakta.' });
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
    res.status(201).json({ ok: true });
  });

  app.put('/api/doctors/:id', requireAuth, (req, res) => {
    const name = String(req.body?.name || '').trim();
    if (!name) {
      res.status(400).json({ error: 'Doctor ka naam khali nahi ho sakta.' });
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
    res.json({ ok: true });
  });

  app.delete('/api/doctors/:id', requireAuth, (req, res) => {
    const id = Number(req.params.id);
    const row = db.prepare('SELECT name FROM doctors WHERE id = ?').get(id) as { name: string } | undefined;
    if (row && row.name.toLowerCase() === 'self') {
      res.status(400).json({ error: "'Self' ko delete nahi kiya ja sakta." });
      return;
    }
    db.prepare('DELETE FROM doctors WHERE id = ?').run(id);
    res.json({ ok: true });
  });

  // Users (Admin only)
  app.get('/api/users', requireAuth, requireAdmin, (_req, res) => {
    const users = db.prepare('SELECT id, username, full_name, role, is_active FROM users ORDER BY id').all();
    res.json({ users });
  });

  app.post('/api/users', requireAuth, requireAdmin, (req, res) => {
    const username = String(req.body?.username || '').trim();
    const fullName = String(req.body?.full_name || '').trim();
    const password = String(req.body?.password || '').trim();
    const role = req.body?.role === 'Admin' ? 'Admin' : 'Operator';
    if (!username || !fullName || !password) {
      res.status(400).json({ error: 'Login ID, Full Name aur Password lazmi hain.' });
      return;
    }
    db.prepare(
      `INSERT INTO users (username, full_name, password_hash, role, is_active)
       VALUES (?, ?, ?, ?, 1)
       ON CONFLICT(username) DO UPDATE SET full_name=excluded.full_name, password_hash=excluded.password_hash, role=excluded.role`
    ).run(username, fullName, hashPw(password), role);
    res.status(201).json({ ok: true });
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
      res.status(400).json({ error: "Main 'admin' account disable nahi ho sakta." });
      return;
    }
    db.prepare('UPDATE users SET is_active = ? WHERE id = ?').run(row.is_active ? 0 : 1, id);
    res.json({ ok: true });
  });

  app.delete('/api/users/:id', requireAuth, requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    const row = db.prepare('SELECT username FROM users WHERE id = ?').get(id) as { username: string } | undefined;
    if (row && row.username === 'admin') {
      res.status(400).json({ error: "Main 'admin' account delete nahi ho sakta." });
      return;
    }
    db.prepare('DELETE FROM users WHERE id = ?').run(id);
    res.json({ ok: true });
  });

  // License & Secret Key Generator (Admin only + Validation)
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

  app.post('/api/license-keys', requireAuth, requireAdmin, (req, res) => {
    const user = (req as express.Request & { user: AuthUser }).user;
    const days = Math.max(0, Number.parseInt(String(req.body?.days ?? 0), 10) || 0);
    const hours = Math.max(0, Number.parseInt(String(req.body?.hours ?? 0), 10) || 0);
    const label = String(req.body?.label || '').trim();
    if (days <= 0 && hours <= 0) {
      res.status(400).json({ error: 'Kam az kam 1 Day ya 1 Hour dein.' });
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
      res.status(400).json({ valid: false, message: 'Access Key khali nahi honi chahiye.' });
      return;
    }
    const row = db.prepare('SELECT * FROM license_keys WHERE UPPER(license_key) = ?').get(cleanKey) as
      | { is_active: number; expires_at: string; label: string }
      | undefined;
    if (!row) {
      res.json({ valid: false, message: 'Yeh Access Key maujood nahi hai ya ghalat hai.' });
      return;
    }
    if (!row.is_active) {
      res.json({ valid: false, message: 'Yeh Access Key disable/revoke kar di gayi hai.' });
      return;
    }
    if (formatNow() > row.expires_at) {
      res.json({ valid: false, message: `Yeh Access Key expire ho chuki hai (${row.expires_at}).` });
      return;
    }
    res.json({ valid: true, message: `Valid Key (Expires: ${row.expires_at})`, label: row.label });
  });

  // Database backup & fixed desktop package access
  app.post('/api/backup', requireAuth, (_req, res) => {
    const stamp = formatNow().replace(/[: ]/g, '_').replace(/-/g, '');
    const filename = `pathology_lab_backup_${stamp}.db`;
    const dest = path.join(BACKUPS_DIR, filename);
    fs.copyFileSync(DB_PATH, dest);
    res.json({ filename, size: fs.statSync(dest).size });
  });

  app.get('/api/backup/download', requireAuth, (_req, res) => {
    res.download(DB_PATH, 'pathology_lab.db');
  });

  app.get('/api/desktop/files', requireAuth, (_req, res) => {
    if (!fs.existsSync(DESKTOP_DIR)) {
      res.json({ files: [] });
      return;
    }
    const allowed = [
      'main.py',
      'secret_key_gen.py',
      'database.py',
      'report_pdf.py',
      'ui_effects.py',
      'build_exes.bat',
      'SecretKeyGenerator.spec',
      'PathologyLabPro.spec',
    ];
    const files = allowed
      .filter((f) => fs.existsSync(path.join(DESKTOP_DIR, f)))
      .map((f) => ({ name: f, size: fs.statSync(path.join(DESKTOP_DIR, f)).size }));
    res.json({ files });
  });

  app.get('/api/desktop/download', requireAuth, (req, res) => {
    const name = path.basename(String(req.query.file || ''));
    const allowed = new Set([
      'main.py',
      'secret_key_gen.py',
      'database.py',
      'report_pdf.py',
      'ui_effects.py',
      'build_exes.bat',
      'SecretKeyGenerator.spec',
      'PathologyLabPro.spec',
    ]);
    if (!allowed.has(name)) {
      res.status(400).json({ error: 'Invalid file.' });
      return;
    }
    const filePath = path.join(DESKTOP_DIR, name);
    if (!fs.existsSync(filePath)) {
      res.status(404).json({ error: 'File not found.' });
      return;
    }
    res.download(filePath, name);
  });

  app.get('/api/desktop/download-zip', requireAuth, async (_req, res) => {
    try {
      const { execFileSync } = await import('node:child_process');
      const zipPath = path.join(BACKUPS_DIR, 'PathologyLabPro_Source_Bundle.zip');
      execFileSync('python3', [
        '-c',
        `import zipfile, os
out = ${JSON.stringify(zipPath)}
files = ['main.py','secret_key_gen.py','database.py','report_pdf.py','ui_effects.py','build_exes.bat','PathologyLabPro.spec','SecretKeyGenerator.spec','pathology_lab.db']
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as zf:
    for f in files:
        if os.path.exists(f): zf.write(f)
    for folder in ('assets', 'installer'):
        for root, _, fns in os.walk(folder):
            for fn in fns:
                p = os.path.join(root, fn)
                zf.write(p)
`,
      ]);
      res.download(zipPath, 'PathologyLabPro_Source_Bundle.zip');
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
    console.log(`Pathology Lab Pro server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
