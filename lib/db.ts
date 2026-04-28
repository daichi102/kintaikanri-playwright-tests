import Database from 'better-sqlite3';
import path from 'path';
import { hashSync, compareSync } from 'bcryptjs';

const dbPath = path.join(process.cwd(), 'attendance.db');

let db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (!db) {
    db = new Database(dbPath);
    db.pragma('journal_mode = WAL');
    initializeDb();
  }
  return db;
}

function initializeDb() {
  const database = getDb();

  // スキーマバージョン管理
  database.exec(`
    CREATE TABLE IF NOT EXISTS schema_version (
      version INTEGER NOT NULL
    );
  `);

  let schemaVersion = database
    .prepare('SELECT version FROM schema_version LIMIT 1')
    .get() as { version: number } | undefined;

  if (!schemaVersion) {
    // 新規インストール
    createSchema();
    database.prepare('INSERT INTO schema_version VALUES (1)').run();
    schemaVersion = { version: 1 };

    // Create default sample employee for fresh database
    const pinHash = hashSync('0000', 10);
    database
      .prepare('INSERT OR IGNORE INTO employees (employeeNo, name, pinHash) VALUES (?, ?, ?)')
      .run('0001', 'Admin User', pinHash);
  }

  // Run all pending migrations
  if (schemaVersion.version === 1) {
    // v1 -> v2: employees テーブル追加、attendance テーブル再構築
    migrateToV2();
    database.prepare('UPDATE schema_version SET version = 2').run();
    schemaVersion.version = 2;
  }

  if (schemaVersion.version === 2) {
    // v2 -> v3: leave_requests と admin_notifications テーブル追加
    migrateToV3();
    database.prepare('UPDATE schema_version SET version = 3').run();
    schemaVersion.version = 3;
  }

  // Always ensure isApproved column exists in leave_requests
  ensureIsApprovedColumn();
}

function createSchema() {
  const database = getDb();

  database.exec(`
    CREATE TABLE IF NOT EXISTS employees (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      employeeNo  TEXT    NOT NULL UNIQUE,
      name        TEXT    NOT NULL,
      pinHash     TEXT    NOT NULL,
      isActive    INTEGER NOT NULL DEFAULT 1,
      createdAt   DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS attendance (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      employeeId   INTEGER NOT NULL REFERENCES employees(id),
      date         TEXT    NOT NULL,
      checkinTime  TEXT,
      checkoutTime TEXT,
      workHours    REAL,
      location     TEXT,
      createdAt    DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(employeeId, date)
    );
  `);
}

function migrateToV2() {
  const database = getDb();

  // 既存テーブルを確認
  const tables = database
    .prepare("SELECT name FROM sqlite_master WHERE type='table'")
    .all() as Array<{ name: string }>;

  const hasOldAttendance = tables.some((t) => t.name === 'attendance');
  const hasEmployees = tables.some((t) => t.name === 'employees');

  if (!hasEmployees) {
    database.exec(`
      CREATE TABLE IF NOT EXISTS employees (
        id          INTEGER PRIMARY KEY AUTOINCREMENT,
        employeeNo  TEXT    NOT NULL UNIQUE,
        name        TEXT    NOT NULL,
        pinHash     TEXT    NOT NULL,
        isActive    INTEGER NOT NULL DEFAULT 1,
        createdAt   DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `);
  }

  if (hasOldAttendance) {
    // 既存の attendance テーブルをバックアップして再構築
    database.exec(`
      ALTER TABLE attendance RENAME TO attendance_old;

      CREATE TABLE IF NOT EXISTS attendance (
        id           INTEGER PRIMARY KEY AUTOINCREMENT,
        employeeId   INTEGER NOT NULL REFERENCES employees(id),
        date         TEXT    NOT NULL,
        checkinTime  TEXT,
        checkoutTime TEXT,
        workHours    REAL,
        location     TEXT,
        createdAt    DATETIME DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(employeeId, date)
      );

      INSERT INTO attendance (id, employeeId, date, checkinTime, checkoutTime, workHours, createdAt)
      SELECT id, 1, date, checkinTime, checkoutTime, workHours, createdAt FROM attendance_old;

      DROP TABLE attendance_old;
    `);

    // デフォルト従業員を作成（既存データ用）
    const exists = database
      .prepare("SELECT COUNT(*) as count FROM employees WHERE employeeNo = '0001'")
      .get() as { count: number };

    if (exists.count === 0) {
      const pinHash = hashSync('0000', 10);
      database
        .prepare(
          'INSERT INTO employees (employeeNo, name, pinHash) VALUES (?, ?, ?)'
        )
        .run('0001', 'Admin User', pinHash);
    }
  } else {
    database.exec(`
      CREATE TABLE IF NOT EXISTS attendance (
        id           INTEGER PRIMARY KEY AUTOINCREMENT,
        employeeId   INTEGER NOT NULL REFERENCES employees(id),
        date         TEXT    NOT NULL,
        checkinTime  TEXT,
        checkoutTime TEXT,
        workHours    REAL,
        location     TEXT,
        createdAt    DATETIME DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(employeeId, date)
      );
    `);
  }
}

function ensureIsApprovedColumn() {
  const database = getDb();
  try {
    // Check if isApproved column exists
    const columns = database.prepare('PRAGMA table_info(leave_requests)').all() as Array<{ name: string }>;
    const hasIsApproved = columns.some(col => col.name === 'isApproved');

    if (!hasIsApproved) {
      database.exec('ALTER TABLE leave_requests ADD COLUMN isApproved INTEGER DEFAULT 0');
    }
  } catch {
    // Table might not exist or other error, ignore
  }
}

function migrateToV3() {
  const database = getDb();

  // Create leave_requests table if it doesn't exist
  database.exec(`
    CREATE TABLE IF NOT EXISTS leave_requests (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      employeeId    INTEGER NOT NULL REFERENCES employees(id),
      periodStart   TEXT    NOT NULL,
      dates         TEXT    NOT NULL,
      isApproved    INTEGER DEFAULT 0,
      createdAt     DATETIME DEFAULT CURRENT_TIMESTAMP,
      updatedAt     DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(employeeId, periodStart)
    );
  `);

  // Add isApproved column if it doesn't exist (for existing tables)
  try {
    database.exec(`
      ALTER TABLE leave_requests ADD COLUMN isApproved INTEGER DEFAULT 0;
    `);
  } catch {
    // Column already exists, ignore
  }

  // Create admin_notifications table if it doesn't exist
  database.exec(`
    CREATE TABLE IF NOT EXISTS admin_notifications (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      employeeId    INTEGER NOT NULL REFERENCES employees(id),
      type          TEXT    NOT NULL,
      message       TEXT    NOT NULL,
      isRead        INTEGER DEFAULT 0,
      createdAt     DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);
}

// 従業員関連の関数

export function getEmployeeByNo(employeeNo: string) {
  const database = getDb();
  const stmt = database.prepare(
    'SELECT * FROM employees WHERE employeeNo = ? AND isActive = 1'
  );
  return stmt.get(employeeNo) as
    | {
        id: number;
        employeeNo: string;
        name: string;
        pinHash: string;
        isActive: number;
        createdAt: string;
      }
    | undefined;
}

export function getEmployeeById(id: number) {
  const database = getDb();
  const stmt = database.prepare('SELECT * FROM employees WHERE id = ?');
  return stmt.get(id) as
    | {
        id: number;
        employeeNo: string;
        name: string;
        pinHash: string;
        isActive: number;
        createdAt: string;
      }
    | undefined;
}

export function getEmployees() {
  const database = getDb();
  const stmt = database.prepare(
    'SELECT id, employeeNo, name, isActive, createdAt FROM employees ORDER BY employeeNo'
  );
  return stmt.all() as Array<{
    id: number;
    employeeNo: string;
    name: string;
    isActive: number;
    createdAt: string;
  }>;
}

export function createEmployee(employeeNo: string, name: string, pin: string) {
  const database = getDb();
  const pinHash = hashSync(pin, 10);
  const stmt = database.prepare(
    'INSERT INTO employees (employeeNo, name, pinHash) VALUES (?, ?, ?)'
  );
  const result = stmt.run(employeeNo, name, pinHash);
  return getEmployeeById(result.lastInsertRowid as number);
}

export function updateEmployee(
  id: number,
  data: { name?: string; pin?: string; isActive?: number }
) {
  const database = getDb();
  const employee = getEmployeeById(id);
  if (!employee) return null;

  const updates: string[] = [];
  const values: (string | number)[] = [];

  if (data.name !== undefined) {
    updates.push('name = ?');
    values.push(data.name);
  }
  if (data.pin !== undefined) {
    updates.push('pinHash = ?');
    values.push(hashSync(data.pin, 10));
  }
  if (data.isActive !== undefined) {
    updates.push('isActive = ?');
    values.push(data.isActive);
  }

  if (updates.length === 0) return employee;

  values.push(id);
  const stmt = database.prepare(`UPDATE employees SET ${updates.join(', ')} WHERE id = ?`);
  stmt.run(...values);

  return getEmployeeById(id);
}

export function verifyPin(employeeNo: string, pin: string): boolean {
  const employee = getEmployeeByNo(employeeNo);
  if (!employee) return false;
  return compareSync(pin, employee.pinHash);
}

// 勤務記録関連の関数

export function getTodayRecord(employeeId: number) {
  const database = getDb();
  // Convert to Japan Standard Time (JST = UTC+9)
  const jstDate = new Date(new Date().getTime() + 9 * 60 * 60 * 1000);
  const today = jstDate.toISOString().split('T')[0];
  const stmt = database.prepare(
    'SELECT * FROM attendance WHERE employeeId = ? AND date = ?'
  );
  return stmt.get(employeeId, today) as
    | {
        id: number;
        employeeId: number;
        date: string;
        checkinTime: string | null;
        checkoutTime: string | null;
        workHours: number | null;
        location: string | null;
      }
    | undefined;
}

export function getAttendanceRecords(employeeId: number) {
  const database = getDb();
  const stmt = database.prepare(
    'SELECT * FROM attendance WHERE employeeId = ? ORDER BY date DESC LIMIT 30'
  );
  return stmt.all(employeeId) as Array<{
    id: number;
    employeeId: number;
    date: string;
    checkinTime: string | null;
    checkoutTime: string | null;
    workHours: number | null;
    location: string | null;
  }>;
}

export function getAttendanceByMonth(employeeId: number, month: string) {
  const database = getDb();
  const stmt = database.prepare(
    'SELECT * FROM attendance WHERE employeeId = ? AND date LIKE ? ORDER BY date'
  );
  return stmt.all(employeeId, `${month}%`) as Array<{
    id: number;
    employeeId: number;
    date: string;
    checkinTime: string | null;
    checkoutTime: string | null;
    workHours: number | null;
    location: string | null;
  }>;
}

export function getAllAttendance(month?: string, employeeId?: number) {
  const database = getDb();
  let sql =
    'SELECT a.*, e.employeeNo, e.name FROM attendance a JOIN employees e ON a.employeeId = e.id WHERE 1=1';
  const params: (string | number)[] = [];

  if (month) {
    sql += ' AND a.date LIKE ?';
    params.push(`${month}%`);
  }
  if (employeeId) {
    sql += ' AND a.employeeId = ?';
    params.push(employeeId);
  }

  sql += ' ORDER BY a.date DESC';

  const stmt = database.prepare(sql);
  return stmt.all(...params) as Array<{
    id: number;
    employeeId: number;
    date: string;
    checkinTime: string | null;
    checkoutTime: string | null;
    workHours: number | null;
    location: string | null;
    employeeNo: string;
    name: string;
  }>;
}

export function recordCheckIn(employeeId: number, location: string) {
  const database = getDb();
  // Convert to Japan Standard Time (JST = UTC+9)
  const jstDate = new Date(new Date().getTime() + 9 * 60 * 60 * 1000);
  const today = jstDate.toISOString().split('T')[0];
  const now = jstDate.toISOString().split('T')[1].substring(0, 8);

  const existing = getTodayRecord(employeeId);
  if (existing) {
    return existing;
  }

  const stmt = database.prepare(
    'INSERT INTO attendance (employeeId, date, checkinTime, location) VALUES (?, ?, ?, ?)'
  );
  stmt.run(employeeId, today, now, location);

  return getTodayRecord(employeeId);
}

export function recordCheckOut(employeeId: number) {
  const database = getDb();
  // Convert to Japan Standard Time (JST = UTC+9)
  const jstDate = new Date(new Date().getTime() + 9 * 60 * 60 * 1000);
  const now = jstDate.toISOString().split('T')[1].substring(0, 8);

  const record = getTodayRecord(employeeId);
  if (!record || !record.checkinTime) {
    throw new Error('出勤記録が見つかりません');
  }

  const [inHour, inMin] = record.checkinTime.split(':').map(Number);
  const [outHour, outMin] = now.split(':').map(Number);

  const inMinutes = inHour * 60 + inMin;
  const outMinutes = outHour * 60 + outMin;
  const workMinutes = Math.max(0, outMinutes - inMinutes);
  const workHours = workMinutes / 60;

  const stmt = database.prepare(
    'UPDATE attendance SET checkoutTime = ?, workHours = ? WHERE id = ?'
  );
  stmt.run(now, workHours, record.id);

  return getTodayRecord(employeeId);
}

export function updateAttendanceRecord(
  id: number,
  data: {
    checkinTime?: string | null;
    checkoutTime?: string | null;
    location?: string | null;
  }
) {
  const database = getDb();
  const updates: string[] = [];
  const values: (string | number | null)[] = [];

  if (data.checkinTime !== undefined) {
    updates.push('checkinTime = ?');
    values.push(data.checkinTime);
  }
  if (data.checkoutTime !== undefined) {
    updates.push('checkoutTime = ?');
    values.push(data.checkoutTime);
  }
  if (data.location !== undefined) {
    updates.push('location = ?');
    values.push(data.location);
  }

  if (updates.length === 0) return null;

  values.push(id);
  const stmt = database.prepare(`UPDATE attendance SET ${updates.join(', ')} WHERE id = ?`);
  stmt.run(...values);

  const getStmt = database.prepare('SELECT * FROM attendance WHERE id = ?');
  return getStmt.get(id) as
    | {
        id: number;
        employeeId: number;
        date: string;
        checkinTime: string | null;
        checkoutTime: string | null;
        workHours: number | null;
        location: string | null;
      }
    | undefined;
}

// 休み希望関連の関数

export function getLeaveRequest(employeeId: number, periodStart: string) {
  const database = getDb();
  const stmt = database.prepare(
    'SELECT * FROM leave_requests WHERE employeeId = ? AND periodStart = ?'
  );
  return stmt.get(employeeId, periodStart) as
    | {
        id: number;
        employeeId: number;
        periodStart: string;
        dates: string;
        isApproved: number;
        createdAt: string;
        updatedAt: string;
      }
    | undefined;
}

export function upsertLeaveRequest(employeeId: number, periodStart: string, dates: string[]) {
  const database = getDb();
  const datesJson = JSON.stringify(dates);
  const stmt = database.prepare(`
    INSERT INTO leave_requests (employeeId, periodStart, dates, createdAt, updatedAt)
    VALUES (?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
    ON CONFLICT(employeeId, periodStart) DO UPDATE SET
      dates = excluded.dates,
      updatedAt = CURRENT_TIMESTAMP
  `);
  stmt.run(employeeId, periodStart, datesJson);
  return getLeaveRequest(employeeId, periodStart)!;
}

export function getAllLeaveRequestsForMonth(month: string) {
  const database = getDb();
  const [year, mon] = month.split('-').map(Number);
  const prevMonthDate = new Date(year, mon - 2, 1);
  const prevYear = prevMonthDate.getFullYear();
  const prevMonth = prevMonthDate.getMonth() + 1;
  const prevMonthStart = `${prevYear}-${String(prevMonth).padStart(2, '0')}-15`;

  const stmt = database.prepare(`
    SELECT lr.*, e.employeeNo, e.name
    FROM leave_requests lr
    JOIN employees e ON lr.employeeId = e.id
    WHERE lr.periodStart = ? OR lr.periodStart = ?
    ORDER BY e.employeeNo, lr.periodStart
  `);
  return stmt.all(prevMonthStart, `${month}-15`) as Array<{
    id: number;
    employeeId: number;
    periodStart: string;
    dates: string;
    isApproved: number;
    createdAt: string;
    updatedAt: string;
    employeeNo: string;
    name: string;
  }>;
}

export function getAttendanceForShift(month: string) {
  const database = getDb();
  const stmt = database.prepare(
    'SELECT employeeId, date, checkinTime FROM attendance WHERE date LIKE ?'
  );
  return stmt.all(`${month}%`) as Array<{
    employeeId: number;
    date: string;
    checkinTime: string | null;
  }>;
}

export function approveLeaveRequest(leaveRequestId: number) {
  const database = getDb();
  const stmt = database.prepare(
    'UPDATE leave_requests SET isApproved = 1, updatedAt = CURRENT_TIMESTAMP WHERE id = ?'
  );
  stmt.run(leaveRequestId);

  const getStmt = database.prepare('SELECT * FROM leave_requests WHERE id = ?');
  return getStmt.get(leaveRequestId) as
    | {
        id: number;
        employeeId: number;
        periodStart: string;
        dates: string;
        isApproved: number;
        createdAt: string;
        updatedAt: string;
      }
    | undefined;
}

// 通知関連の関数

export function createNotification(employeeId: number, type: string, message: string) {
  const database = getDb();
  const stmt = database.prepare(
    'INSERT INTO admin_notifications (employeeId, type, message) VALUES (?, ?, ?)'
  );
  stmt.run(employeeId, type, message);
}

export function getNotifications() {
  const database = getDb();
  const stmt = database.prepare(`
    SELECT n.*, e.employeeNo, e.name
    FROM admin_notifications n
    JOIN employees e ON n.employeeId = e.id
    ORDER BY n.createdAt DESC
    LIMIT 50
  `);
  return stmt.all() as Array<{
    id: number;
    employeeId: number;
    type: string;
    message: string;
    isRead: number;
    createdAt: string;
    employeeNo: string;
    name: string;
  }>;
}

export function getUnreadNotificationCount(): number {
  const database = getDb();
  const stmt = database.prepare('SELECT COUNT(*) as count FROM admin_notifications WHERE isRead = 0');
  const result = stmt.get() as { count: number };
  return result.count;
}

export function markAllNotificationsRead() {
  const database = getDb();
  const stmt = database.prepare('UPDATE admin_notifications SET isRead = 1 WHERE isRead = 0');
  stmt.run();
}
