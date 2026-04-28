export interface AttendanceRecord {
  id: number;
  employeeId: number;
  date: string;
  checkinTime: string | null;
  checkoutTime: string | null;
  workHours: number | null;
  location: string | null;
  employeeNo?: string;
  name?: string;
}

function calculateWorkHours(
  checkinTime: string | null,
  checkoutTime: string | null
): number {
  if (!checkinTime || !checkoutTime) return 0;

  const [inH, inM] = checkinTime.split(':').map(Number);
  const [outH, outM] = checkoutTime.split(':').map(Number);

  const inMinutes = inH * 60 + inM;
  const outMinutes = outH * 60 + outM;
  const workMinutes = Math.max(0, outMinutes - inMinutes);
  const totalHours = workMinutes / 60;

  // 休憩1時間を引く（ただし1時間以下の場合は引かない）
  const netHours = Math.max(0, totalHours - 1.0);
  return netHours;
}

export function generateCSV(
  records: AttendanceRecord[],
  employeeNo: string,
  employeeName: string
): string {
  const lines: string[] = [];

  // BOM（Byte Order Mark）を追加（UTF-8 with BOM）
  const bom = '﻿';

  // ヘッダー
  lines.push('日付,出勤時間,退勤時間,勤怠時間,勤務場所');

  // データ行
  let totalHours = 0;
  records.forEach((record) => {
    const workHours = calculateWorkHours(record.checkinTime, record.checkoutTime);
    totalHours += workHours;

    const date = record.date;
    const checkin = record.checkinTime || '';
    const checkout = record.checkoutTime || '';
    const hours = workHours > 0 ? workHours.toFixed(2) : '';
    const location = record.location || '';

    lines.push(`${date},${checkin},${checkout},${hours},${location}`);
  });

  // 月間合計行
  lines.push(`月間合計,,,${totalHours.toFixed(2)},`);

  // 空行
  lines.push('');
  lines.push(`従業員番号: ${employeeNo}`);
  lines.push(`従業員名: ${employeeName}`);

  return bom + lines.join('\n');
}

export function getCSVHeaders(): {
  filename: string;
  contentType: string;
  contentDisposition: string;
} {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const filename = `勤怠記録_${year}${month}.csv`;

  return {
    filename,
    contentType: 'text/csv; charset=utf-8',
    contentDisposition: `attachment; filename="${encodeURIComponent(filename)}"`,
  };
}
