import Database from 'better-sqlite3';
import path from 'path';

const dbPath = path.join(process.cwd(), 'attendance.db');
const db = new Database(dbPath);

console.log('📊 データベース内容確認\n');
console.log('='.repeat(60));

// テーブル一覧
console.log('\n🔍 テーブル一覧:');
const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
tables.forEach(t => console.log(`  - ${t.name}`));

// スキーマバージョン
console.log('\n📌 スキーマバージョン:');
try {
  const version = db.prepare('SELECT version FROM schema_version LIMIT 1').get();
  console.log(`  Version: ${version?.version || 'なし'}`);
} catch (e) {
  console.log('  schema_version テーブルなし');
}

// 従業員一覧
console.log('\n👥 登録されている従業員:');
try {
  const employees = db.prepare('SELECT id, employeeNo, name FROM employees').all();
  if (employees.length === 0) {
    console.log('  ❌ 従業員が登録されていません');
  } else {
    employees.forEach(emp => {
      console.log(`  - ID: ${emp.id}, 番号: ${emp.employeeNo}, 名前: ${emp.name}`);
    });
  }
} catch (e) {
  console.log(`  ❌ エラー: ${e.message}`);
}

// 打刻記録
console.log('\n📋 勤務記録:');
try {
  const records = db.prepare('SELECT id, employeeId, date, checkinTime, checkoutTime FROM attendance LIMIT 5').all();
  if (records.length === 0) {
    console.log('  記録なし');
  } else {
    records.forEach(r => {
      console.log(`  - 日付: ${r.date}, 出勤: ${r.checkinTime}, 退勤: ${r.checkoutTime}`);
    });
  }
} catch (e) {
  console.log(`  ❌ エラー: ${e.message}`);
}

db.close();
