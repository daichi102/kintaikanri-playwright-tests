import { NextRequest, NextResponse } from 'next/server';
import { getSessionFromCookie } from '@/lib/auth';
import {
  getEmployees,
  getAttendanceForShift,
  getAllLeaveRequestsForMonth,
} from '@/lib/db';

function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

function getMonthDates(month: string): string[] {
  const [year, monthStr] = month.split('-').map(Number);
  const daysInMonth = getDaysInMonth(year, monthStr);
  return Array.from({ length: daysInMonth }, (_, i) =>
    `${month}-${String(i + 1).padStart(2, '0')}`
  );
}

function getCellLabel(status: 'work' | 'leave' | 'unrecorded'): string {
  switch (status) {
    case 'leave':
      return '休み希望';
    case 'unrecorded':
      return '未打刻';
    default:
      return '勤務';
  }
}

export async function GET(request: NextRequest) {
  try {
    const session = await getSessionFromCookie();
    if (!session || session.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const month = request.nextUrl.searchParams.get('month');
    if (!month) {
      return NextResponse.json({ error: 'month is required' }, { status: 400 });
    }

    // 1. Get all active employees
    const employees = getEmployees().filter((e) => e.isActive === 1);

    // 2. Build dates array for the month
    const dates = getMonthDates(month);

    // 3. Get attendance records for the month
    const attendanceRecords = getAttendanceForShift(month);
    const attendanceSet = new Set(
      attendanceRecords.map((r) => `${r.employeeId}_${r.date}`)
    );

    // 4. Get leave requests for the month
    const leaveRequests = getAllLeaveRequestsForMonth(month);
    const leaveMap = new Map<number, Set<string>>();
    leaveRequests.forEach((req) => {
      const parsedDates = JSON.parse(req.dates) as string[];
      if (!leaveMap.has(req.employeeId)) {
        leaveMap.set(req.employeeId, new Set());
      }
      parsedDates.forEach((d) => leaveMap.get(req.employeeId)!.add(d));
    });

    // 5. Get today's date
    const today = new Date().toISOString().split('T')[0];

    // 6. Generate CSV
    const bom = '﻿'; // UTF-8 BOM
    const rows: string[] = [];

    // Header row: 従業員,2026-04-01,2026-04-02,...
    const headerDays = dates;
    rows.push('従業員,' + headerDays.join(','));

    // Data rows
    employees.forEach((emp) => {
      const cells: string[] = [emp.name];
      dates.forEach((date) => {
        const hasAttendance = attendanceSet.has(`${emp.id}_${date}`);
        const isLeaveRequested = leaveMap.get(emp.id)?.has(date) ?? false;
        const isPast = date < today;

        let status: 'work' | 'leave' | 'unrecorded';
        if (isLeaveRequested) {
          status = 'leave';
        } else if (isPast && !hasAttendance) {
          status = 'unrecorded';
        } else {
          status = 'work';
        }

        cells.push(getCellLabel(status));
      });
      rows.push(cells.join(','));
    });

    const csv = bom + rows.join('\n');

    return new NextResponse(csv, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="シフト表_${month}.csv"`,
      },
    });
  } catch (error) {
    console.error('Shift table CSV error:', error);
    return NextResponse.json({ error: 'Failed to generate CSV' }, { status: 500 });
  }
}
