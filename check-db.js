import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const dbPath = path.join(process.cwd(), 'attendance.db');
const db = new Database(dbPath);

console.log('🔍 Checking database schema...\n');

// Check schema version
const version = db.prepare('SELECT version FROM schema_version').get();
console.log(`📊 Schema version: ${version?.version || 'unknown'}`);

// Check leave_requests table
try {
  const columns = db.prepare("PRAGMA table_info(leave_requests)").all();
  console.log(`\n📋 leave_requests columns:`);
  columns.forEach(col => {
    console.log(`  - ${col.name} (${col.type})`);
  });
} catch (e) {
  console.log(`\n❌ leave_requests table error: ${e.message}`);
}

// Check admin_notifications table
try {
  const columns = db.prepare("PRAGMA table_info(admin_notifications)").all();
  console.log(`\n📢 admin_notifications columns:`);
  columns.forEach(col => {
    console.log(`  - ${col.name} (${col.type})`);
  });
} catch (e) {
  console.log(`\n❌ admin_notifications table error: ${e.message}`);
}

// Check leave requests data
try {
  const data = db.prepare('SELECT * FROM leave_requests').all();
  console.log(`\n📝 Leave requests: ${data.length} records`);
} catch (e) {
  console.log(`\n❌ Error reading leave_requests: ${e.message}`);
}

db.close();
