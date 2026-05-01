import { Pool } from 'pg';
import { hashSync, compareSync } from 'bcryptjs';

let pool: Pool | null = null;

function normalizeAttendanceRecord(row: any) {
  return {
    id: row.id,
    employeeId: row.employeeid || row.employeeId,
    date: row.date,
    checkinTime: row.checkintime || row.checkinTime,
    checkoutTime: row.checkouttime || row.checkoutTime,
    workHours: row.workhours || row.workHours,
    location: row.location,
  };
}

function normalizeEmployee(row: any) {
  return {
    id: row.id,
    employeeNo: row.employeeno || row.employeeNo,
    name: row.name,
    isActive: row.isactive || row.isActive,
    createdAt: row.createdat || row.createdAt,
    pinHash: row.pinhash || row.pinHash,
  };
}

function getPool(): Pool {
  if (!pool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error('DATABASE_URL environment variable is not set');
    }
    pool = new Pool({ connectionString });
  }
  return pool;
}

async function query(text: string, params?: any[]) {
  const result = await getPool().query(text, params);
  return result.rows;
}

async function queryOne(text: string, params?: any[]) {
  const rows = await query(text, params);
  return rows[0];
}

export async function initializeDb() {
  // スキーマバージョン管理
  await query(`
    CREATE TABLE IF NOT EXISTS schema_version (
      version INTEGER NOT NULL
    )
  `);

  const versionResult = await query(`
    SELECT version FROM schema_version LIMIT 1
  `);

  let schemaVersion = versionResult[0]?.version;

  if (!schemaVersion) {
    // 新規インストール
    await createSchema();
    await query(`INSERT INTO schema_version VALUES (1)`);
    schemaVersion = 1;

    // Create default sample employee for fresh database
    const pinHash = hashSync('0000', 10);
    await query(
      `INSERT INTO employees (employeeNo, name, pinHash) VALUES ($1, $2, $3)
       ON CONFLICT (employeeNo) DO NOTHING`,
      ['0001', 'Admin User', pinHash]
    );
  }

  // Run all pending migrations
  if (schemaVersion === 1) {
    await migrateToV2();
    await query(`UPDATE schema_version SET version = 2`);
    schemaVersion = 2;
  }

  if (schemaVersion === 2) {
    await migrateToV3();
    await query(`UPDATE schema_version SET version = 3`);
    schemaVersion = 3;
  }

  // Always ensure isApproved column exists in leave_requests
  await ensureIsApprovedColumn();
}

async function createSchema() {
  await query(`
    CREATE TABLE IF NOT EXISTS employees (
      id          SERIAL PRIMARY KEY,
      employeeNo  TEXT NOT NULL UNIQUE,
      name        TEXT NOT NULL,
      pinHash     TEXT NOT NULL,
      isActive    SMALLINT NOT NULL DEFAULT 1,
      createdAt   TIMESTAMPTZ DEFAULT NOW()
    )
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS attendance (
      id           SERIAL PRIMARY KEY,
      employeeId   INTEGER NOT NULL REFERENCES employees(id),
      date         TEXT NOT NULL,
      checkinTime  TEXT,
      checkoutTime TEXT,
      workHours    DOUBLE PRECISION,
      location     TEXT,
      createdAt    TIMESTAMPTZ DEFAULT NOW(),
      UNIQUE(employeeId, date)
    )
  `);
}

async function migrateToV2() {
  // 既存テーブルを確認
  const tablesResult = await query(`
    SELECT table_name FROM information_schema.tables
    WHERE table_schema = 'public'
  `);

  const tableNames = tablesResult.map((t: any) => t.table_name);
  const hasOldAttendance = tableNames.includes('attendance');
  const hasEmployees = tableNames.includes('employees');

  if (!hasEmployees) {
    await query(`
      CREATE TABLE IF NOT EXISTS employees (
        id          SERIAL PRIMARY KEY,
        employeeNo  TEXT NOT NULL UNIQUE,
        name        TEXT NOT NULL,
        pinHash     TEXT NOT NULL,
        isActive    SMALLINT NOT NULL DEFAULT 1,
        createdAt   TIMESTAMPTZ DEFAULT NOW()
      )
    `);
  }

  if (hasOldAttendance) {
    // 既存の attendance テーブルをバックアップして再構築
    await query(`ALTER TABLE attendance RENAME TO attendance_old`);

    await query(`
      CREATE TABLE IF NOT EXISTS attendance (
        id           SERIAL PRIMARY KEY,
        employeeId   INTEGER NOT NULL REFERENCES employees(id),
        date         TEXT NOT NULL,
        checkinTime  TEXT,
        checkoutTime TEXT,
        workHours    DOUBLE PRECISION,
        location     TEXT,
        createdAt    TIMESTAMPTZ DEFAULT NOW(),
        UNIQUE(employeeId, date)
      )
    `);

    await query(`
      INSERT INTO attendance (id, employeeId, date, checkinTime, checkoutTime, workHours, createdAt)
      SELECT id, 1, date, checkinTime, checkoutTime, workHours, createdAt FROM attendance_old
    `);

    await query(`DROP TABLE attendance_old`);

    // デフォルト従業員を作成（既存データ用）
    const exists = await query(
      `SELECT COUNT(*) as count FROM employees WHERE employeeNo = $1`,
      ['0001']
    );

    if (exists[0].count === 0) {
      const pinHash = hashSync('0000', 10);
      await query(
        `INSERT INTO employees (employeeNo, name, pinHash) VALUES ($1, $2, $3)`,
        ['0001', 'Admin User', pinHash]
      );
    }
  } else {
    await query(`
      CREATE TABLE IF NOT EXISTS attendance (
        id           SERIAL PRIMARY KEY,
        employeeId   INTEGER NOT NULL REFERENCES employees(id),
        date         TEXT NOT NULL,
        checkinTime  TEXT,
        checkoutTime TEXT,
        workHours    DOUBLE PRECISION,
        location     TEXT,
        createdAt    TIMESTAMPTZ DEFAULT NOW(),
        UNIQUE(employeeId, date)
      )
    `);
  }
}

async function ensureIsApprovedColumn() {
  try {
    // Check if isApproved column exists
    const columnsResult = await query(`
      SELECT column_name FROM information_schema.columns
      WHERE table_name = 'leave_requests'
    `);

    const columnNames = columnsResult.map((c: any) => c.column_name);
    const hasIsApproved = columnNames.includes('isapproved');

    if (!hasIsApproved) {
      await query(`
        ALTER TABLE leave_requests ADD COLUMN isApproved SMALLINT DEFAULT 0
      `);
    }
  } catch {
    // Table might not exist or other error, ignore
  }
}

async function migrateToV3() {
  // Create leave_requests table if it doesn't exist
  await query(`
    CREATE TABLE IF NOT EXISTS leave_requests (
      id            SERIAL PRIMARY KEY,
      employeeId    INTEGER NOT NULL REFERENCES employees(id),
      periodStart   TEXT NOT NULL,
      dates         TEXT NOT NULL,
      isApproved    SMALLINT DEFAULT 0,
      createdAt     TIMESTAMPTZ DEFAULT NOW(),
      updatedAt     TIMESTAMPTZ DEFAULT NOW(),
      UNIQUE(employeeId, periodStart)
    )
  `);

  // Add isApproved column if it doesn't exist (for existing tables)
  try {
    await query(`
      ALTER TABLE leave_requests ADD COLUMN isApproved SMALLINT DEFAULT 0
    `);
  } catch {
    // Column already exists, ignore
  }

  // Create admin_notifications table if it doesn't exist
  await query(`
    CREATE TABLE IF NOT EXISTS admin_notifications (
      id            SERIAL PRIMARY KEY,
      employeeId    INTEGER NOT NULL REFERENCES employees(id),
      type          TEXT NOT NULL,
      message       TEXT NOT NULL,
      isRead        SMALLINT DEFAULT 0,
      createdAt     TIMESTAMPTZ DEFAULT NOW()
    )
  `);

  // Create employee_notifications table if it doesn't exist
  await query(`
    CREATE TABLE IF NOT EXISTS employee_notifications (
      id            SERIAL PRIMARY KEY,
      employeeId    INTEGER NOT NULL REFERENCES employees(id),
      type          TEXT NOT NULL,
      message       TEXT NOT NULL,
      isRead        SMALLINT DEFAULT 0,
      createdAt     TIMESTAMPTZ DEFAULT NOW()
    )
  `);
}

// 従業員関連の関数

export async function getEmployeeByNo(employeeNo: string) {
  const result = await queryOne(
    `SELECT * FROM employees WHERE employeeNo = $1 AND isActive = 1`,
    [employeeNo]
  );
  return result ? normalizeEmployee(result) : undefined;
}

export async function getEmployeeById(id: number) {
  const result = await queryOne(
    `SELECT * FROM employees WHERE id = $1`,
    [id]
  );
  return result ? normalizeEmployee(result) : undefined;
}

export async function getEmployees() {
  const result = await query(
    `SELECT id, employeeNo, name, isActive, createdAt FROM employees ORDER BY employeeNo`
  );
  return result.map(normalizeEmployee) as Array<{
    id: number;
    employeeNo: string;
    name: string;
    isActive: number;
    createdAt: string;
  }>;
}

export async function createEmployee(employeeNo: string, name: string, pin: string) {
  const pinHash = hashSync(pin, 10);
  await query(
    `INSERT INTO employees (employeeNo, name, pinHash) VALUES ($1, $2, $3)`,
    [employeeNo, name, pinHash]
  );
  return getEmployeeByNo(employeeNo);
}

export async function updateEmployee(
  id: number,
  data: { name?: string; pin?: string; isActive?: number }
) {
  const employee = await getEmployeeById(id);
  if (!employee) return null;

  if (data.name !== undefined) {
    await query(`UPDATE employees SET name = $1 WHERE id = $2`, [data.name, id]);
  }
  if (data.pin !== undefined) {
    const pinHash = hashSync(data.pin, 10);
    await query(`UPDATE employees SET pinHash = $1 WHERE id = $2`, [pinHash, id]);
  }
  if (data.isActive !== undefined) {
    await query(`UPDATE employees SET isActive = $1 WHERE id = $2`, [data.isActive, id]);
  }

  return getEmployeeById(id);
}

export async function deleteEmployee(id: number) {
  const employee = await getEmployeeById(id);
  if (!employee) return null;

  // Delete related records first to avoid foreign key constraint violations
  try {
    console.log(`Deleting attendance records for employee ${id}`);
    await query(`DELETE FROM attendance WHERE "employeeId" = $1`, [id]);
  } catch (err) {
    console.error(`Error deleting attendance: ${err}`);
  }

  try {
    console.log(`Deleting leave_requests for employee ${id}`);
    await query(`DELETE FROM leave_requests WHERE "employeeId" = $1`, [id]);
  } catch (err) {
    console.error(`Error deleting leave_requests: ${err}`);
  }

  try {
    console.log(`Deleting admin_notifications for employee ${id}`);
    await query(`DELETE FROM admin_notifications WHERE "employeeId" = $1`, [id]);
  } catch (err) {
    console.error(`Error deleting admin_notifications: ${err}`);
  }

  try {
    console.log(`Deleting employee_notifications for employee ${id}`);
    await query(`DELETE FROM employee_notifications WHERE "employeeId" = $1`, [id]);
  } catch (err) {
    console.error(`Error deleting employee_notifications: ${err}`);
  }

  // Finally delete the employee
  console.log(`Deleting employee ${id}`);
  await query(`DELETE FROM employees WHERE id = $1`, [id]);
  console.log(`Successfully deleted employee ${id}`);
  return employee;
}

export async function verifyPin(employeeNo: string, pin: string): Promise<boolean> {
  const employee = await getEmployeeByNo(employeeNo);
  if (!employee) return false;
  try {
    return compareSync(pin, employee.pinHash);
  } catch (err) {
    // If hash is corrupted/invalid, regenerate it and verify the PIN
    if (employeeNo === '0001' && pin === '0000') {
      const newHash = hashSync('0000', 10);
      await query(
        `UPDATE employees SET pinHash = $1 WHERE employeeNo = $2`,
        [newHash, '0001']
      );
      return true; // Accept the login since we just set the correct hash
    }
    return false;
  }
}

// 勤務記録関連の関数

export async function getTodayRecord(employeeId: number) {
  // Convert to Japan Standard Time (JST = UTC+9)
  const jstDate = new Date(new Date().getTime() + 9 * 60 * 60 * 1000);
  const today = jstDate.toISOString().split('T')[0];
  const result = await queryOne(
    `SELECT * FROM attendance WHERE employeeid = $1 AND date = $2`,
    [employeeId, today]
  );
  return result ? normalizeAttendanceRecord(result) : undefined;
}

export async function getAttendanceRecords(employeeId: number) {
  const result = await query(
    `SELECT * FROM attendance WHERE employeeid = $1 ORDER BY date DESC LIMIT 30`,
    [employeeId]
  );
  return result.map(normalizeAttendanceRecord) as Array<{
    id: number;
    employeeId: number;
    date: string;
    checkinTime: string | null;
    checkoutTime: string | null;
    workHours: number | null;
    location: string | null;
  }>;
}

export async function getAttendanceByMonth(employeeId: number, month: string) {
  const result = await query(
    `SELECT * FROM attendance
     WHERE employeeid = $1 AND date LIKE $2
     ORDER BY date`,
    [employeeId, `${month}%`]
  );
  return result.map(normalizeAttendanceRecord) as Array<{
    id: number;
    employeeId: number;
    date: string;
    checkinTime: string | null;
    checkoutTime: string | null;
    workHours: number | null;
    location: string | null;
  }>;
}

export async function getAllAttendance(month?: string, employeeId?: number) {
  let sql = `
    SELECT a.*, e.employeeNo, e.name FROM attendance a
    JOIN employees e ON a.employeeId = e.id WHERE 1=1
  `;
  const params: any[] = [];

  if (month) {
    sql += ` AND a.date LIKE $${params.length + 1}`;
    params.push(`${month}%`);
  }
  if (employeeId) {
    sql += ` AND a.employeeId = $${params.length + 1}`;
    params.push(employeeId);
  }

  sql += ` ORDER BY a.date DESC`;

  const result = await query(sql, params);
  return result as Array<{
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

export async function recordCheckIn(employeeId: number, location: string, date?: string) {
  // Convert to Japan Standard Time (JST = UTC+9)
  const jstDate = new Date(new Date().getTime() + 9 * 60 * 60 * 1000);
  const targetDate = date || jstDate.toISOString().split('T')[0];
  const now = jstDate.toISOString().split('T')[1].substring(0, 8);

  const existing = await queryOne(
    `SELECT * FROM attendance WHERE employeeId = $1 AND date = $2`,
    [employeeId, targetDate]
  );

  if (existing && existing.checkintime) {
    return normalizeAttendanceRecord(existing);
  }

  if (existing && !existing.checkintime) {
    // Update existing record with check-in time and location
    await query(
      `UPDATE attendance SET checkinTime = $1, location = $2 WHERE id = $3`,
      [now, location, existing.id]
    );
  } else {
    // Create new record
    await query(
      `INSERT INTO attendance (employeeId, date, checkinTime, location) VALUES ($1, $2, $3, $4)`,
      [employeeId, targetDate, now, location]
    );
  }

  // Check if this is a re-punch-in (past date) and notify admin
  if (date) {
    const jstNow = new Date(new Date().getTime() + 9 * 60 * 60 * 1000).toISOString().split('T')[0];
    if (date !== jstNow) {
      const employee = await getEmployeeById(employeeId);
      if (employee) {
        await createNotification(employeeId, 're_punch_in', `従業員 ${employee.name} (${employee.employeeNo}) が ${date} の勤怠を再打刻しました`);
      }
    }
  }

  // Check for previous day's punch-out forget
  const prevDate = new Date(new Date(targetDate).getTime() - 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  const prevDayRecord = await queryOne(
    `SELECT * FROM attendance WHERE employeeId = $1 AND date = $2`,
    [employeeId, prevDate]
  );

  if (prevDayRecord && !prevDayRecord.checkouttime) {
    // Previous day has no checkout - notify employee about punch-out forget
    await createEmployeeNotification(employeeId, 'punch_out_forget', `前日 (${prevDate}) の退勤打刻を忘れているようです。確認してください。`);
  }

  const result = await queryOne(
    `SELECT * FROM attendance WHERE employeeId = $1 AND date = $2`,
    [employeeId, targetDate]
  );
  return result ? normalizeAttendanceRecord(result) : undefined;
}

export async function recordCheckOut(employeeId: number, date?: string) {
  // Convert to Japan Standard Time (JST = UTC+9)
  const jstDate = new Date(new Date().getTime() + 9 * 60 * 60 * 1000);
  const targetDate = date || jstDate.toISOString().split('T')[0];
  const now = jstDate.toISOString().split('T')[1].substring(0, 8);

  const recordResult = await queryOne(
    `SELECT * FROM attendance WHERE employeeId = $1 AND date = $2`,
    [employeeId, targetDate]
  );

  const record = recordResult ? normalizeAttendanceRecord(recordResult) : undefined;
  if (!record || !record.checkinTime) {
    throw new Error('出勤記録が見つかりません');
  }

  const [inHour, inMin] = record.checkinTime.split(':').map(Number);
  const [outHour, outMin] = now.split(':').map(Number);

  const inMinutes = inHour * 60 + inMin;
  const outMinutes = outHour * 60 + outMin;
  const workMinutes = Math.max(0, outMinutes - inMinutes);
  const workHours = workMinutes / 60;

  await query(
    `UPDATE attendance SET checkoutTime = $1, workHours = $2 WHERE id = $3`,
    [now, workHours, record.id]
  );

  const result = await queryOne(
    `SELECT * FROM attendance WHERE employeeId = $1 AND date = $2`,
    [employeeId, targetDate]
  );
  return result ? normalizeAttendanceRecord(result) : undefined;
}

export async function updateAttendanceRecord(
  id: number,
  data: {
    checkinTime?: string | null;
    checkoutTime?: string | null;
    location?: string | null;
  }
) {
  // Get the record before update to track changes
  const beforeUpdate = await queryOne(`SELECT * FROM attendance WHERE id = $1`, [id]);

  if (data.checkinTime !== undefined) {
    await query(`UPDATE attendance SET checkinTime = $1 WHERE id = $2`, [data.checkinTime, id]);
  }
  if (data.checkoutTime !== undefined) {
    await query(`UPDATE attendance SET checkoutTime = $1 WHERE id = $2`, [data.checkoutTime, id]);
  }
  if (data.location !== undefined) {
    await query(`UPDATE attendance SET location = $1 WHERE id = $2`, [data.location, id]);
  }

  // Notify admin about the record change
  if (beforeUpdate && (data.checkinTime !== undefined || data.checkoutTime !== undefined || data.location !== undefined)) {
    const employee = await getEmployeeById(beforeUpdate.employeeid);
    if (employee) {
      let changeDetails = [];
      if (data.checkinTime !== undefined) changeDetails.push(`出勤時刻: ${beforeUpdate.checkintime} → ${data.checkinTime}`);
      if (data.checkoutTime !== undefined) changeDetails.push(`退勤時刻: ${beforeUpdate.checkouttime} → ${data.checkoutTime}`);
      if (data.location !== undefined) changeDetails.push(`勤務場所: ${beforeUpdate.location} → ${data.location}`);

      const message = `従業員 ${employee.name} (${employee.employeeNo}) の勤怠記録 (${beforeUpdate.date}) が変更されました: ${changeDetails.join(', ')}`;
      await createNotification(beforeUpdate.employeeid, 'attendance_change', message);
    }
  }

  const result = await queryOne(`SELECT * FROM attendance WHERE id = $1`, [id]);
  return result as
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

export async function getLeaveRequest(employeeId: number, periodStart: string) {
  const result = await queryOne(
    `SELECT * FROM leave_requests WHERE employeeId = $1 AND periodStart = $2`,
    [employeeId, periodStart]
  );
  if (!result) return undefined;

  return {
    id: result.id,
    employeeId: result.employeeid || result.employeeId,
    periodStart: result.periodstart || result.periodStart,
    dates: result.dates,
    isApproved: result.isapproved || result.isApproved,
    createdAt: result.createdat || result.createdAt,
    updatedAt: result.updatedat || result.updatedAt,
  };
}

export async function upsertLeaveRequest(employeeId: number, periodStart: string, dates: string[]) {
  const datesJson = JSON.stringify(dates);
  await query(
    `INSERT INTO leave_requests (employeeId, periodStart, dates, createdAt, updatedAt)
     VALUES ($1, $2, $3, NOW(), NOW())
     ON CONFLICT (employeeId, periodStart) DO UPDATE SET
       dates = EXCLUDED.dates,
       updatedAt = NOW()`,
    [employeeId, periodStart, datesJson]
  );
  return (await getLeaveRequest(employeeId, periodStart))!;
}

export async function getAllLeaveRequestsForMonth(month: string) {
  const [year, mon] = month.split('-').map(Number);
  const prevMonthDate = new Date(year, mon - 2, 1);
  const prevYear = prevMonthDate.getFullYear();
  const prevMonth = prevMonthDate.getMonth() + 1;
  const prevMonthStart = `${prevYear}-${String(prevMonth).padStart(2, '0')}-15`;
  const thisMonthStart = `${month}-15`;

  const result = await query(
    `SELECT lr.*, e.employeeNo, e.name
     FROM leave_requests lr
     JOIN employees e ON lr.employeeId = e.id
     WHERE lr.periodStart = $1 OR lr.periodStart = $2
     ORDER BY e.employeeNo, lr.periodStart`,
    [prevMonthStart, thisMonthStart]
  );

  return result.map((r: any) => ({
    id: r.id,
    employeeId: r.employeeid || r.employeeId,
    periodStart: r.periodstart || r.periodStart,
    dates: r.dates,
    isApproved: r.isapproved || r.isApproved,
    createdAt: r.createdat || r.createdAt,
    updatedAt: r.updatedat || r.updatedAt,
    employeeNo: r.employeeno || r.employeeNo,
    name: r.name,
  })) as Array<{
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

export async function getAttendanceForShift(month: string) {
  const result = await query(
    `SELECT employeeId, date, checkinTime FROM attendance WHERE date LIKE $1`,
    [`${month}%`]
  );
  return result as Array<{
    employeeId: number;
    date: string;
    checkinTime: string | null;
  }>;
}

export async function approveLeaveRequest(leaveRequestId: number) {
  await query(
    `UPDATE leave_requests SET isApproved = 1, updatedAt = NOW() WHERE id = $1`,
    [leaveRequestId]
  );

  const result = await queryOne(`SELECT * FROM leave_requests WHERE id = $1`, [leaveRequestId]);
  if (!result) return undefined;

  return {
    id: result.id,
    employeeId: result.employeeid || result.employeeId,
    periodStart: result.periodstart || result.periodStart,
    dates: result.dates,
    isApproved: result.isapproved || result.isApproved,
    createdAt: result.createdat || result.createdAt,
    updatedAt: result.updatedat || result.updatedAt,
  };
}

// 通知関連の関数

export async function createNotification(employeeId: number, type: string, message: string) {
  await query(
    `INSERT INTO admin_notifications (employeeId, type, message) VALUES ($1, $2, $3)`,
    [employeeId, type, message]
  );
}

export async function createEmployeeNotification(employeeId: number, type: string, message: string) {
  await query(
    `INSERT INTO employee_notifications (employeeId, type, message) VALUES ($1, $2, $3)`,
    [employeeId, type, message]
  );
}

export async function getEmployeeNotifications(employeeId: number) {
  const result = await query(`
    SELECT * FROM employee_notifications
    WHERE employeeId = $1
    ORDER BY createdAt DESC
    LIMIT 50
  `, [employeeId]);

  return result.map((r: any) => ({
    id: r.id,
    employeeId: r.employeeid || r.employeeId,
    type: r.type,
    message: r.message,
    isRead: r.isread || r.isRead,
    createdAt: r.createdat || r.createdAt,
  }));
}

export async function getUnreadEmployeeNotificationCount(employeeId: number): Promise<number> {
  const result = await query(
    `SELECT COUNT(*) as count FROM employee_notifications WHERE employeeId = $1 AND isRead = 0`,
    [employeeId]
  );
  return result[0].count || 0;
}

export async function markEmployeeNotificationsAsRead(employeeId: number) {
  await query(`UPDATE employee_notifications SET isRead = 1 WHERE employeeId = $1 AND isRead = 0`, [employeeId]);
}

export async function getNotifications() {
  const result = await query(`
    SELECT n.*, e.employeeNo, e.name
    FROM admin_notifications n
    JOIN employees e ON n.employeeId = e.id
    ORDER BY n.createdAt DESC
    LIMIT 50
  `);
  return result as Array<{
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

export async function getUnreadNotificationCount(): Promise<number> {
  const result = await queryOne(
    `SELECT COUNT(*) as count FROM admin_notifications WHERE isRead = 0`
  );
  return result.count as number;
}

export async function markAllNotificationsRead() {
  await query(`UPDATE admin_notifications SET isRead = 1 WHERE isRead = 0`);
}

let dbInitialized = false;

export async function ensureDbInitialized() {
  if (!dbInitialized && process.env.DATABASE_URL) {
    try {
      await initializeDb();
      dbInitialized = true;
    } catch (err) {
      console.error('Database initialization failed:', err);
    }
  }
}
