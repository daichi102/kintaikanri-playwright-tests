import { NextRequest, NextResponse } from 'next/server';
import { getSessionFromCookie } from '@/lib/auth';
import {
  getEmployees,
  getAttendanceForShift,
  getAllLeaveRequestsForMonth,
  upsertLeaveRequest,
  getLeaveRequest,
} from '@/lib/db';

interface ShiftTableData {
  employees: Array<{ id: number; employeeNo: string; name: string }>;
  dates: string[];
  cells: Record<number, Record<string, 'work' | 'leave' | 'unrecorded'>>;
}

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
    const employees = (await getEmployees()).filter((e) => e.isActive === 1);

    // 2. Build dates array for the month
    const dates = getMonthDates(month);

    // 3. Get attendance records for the month
    const attendanceRecords = await getAttendanceForShift(month);
    const attendanceSet = new Set(
      attendanceRecords.map((r) => `${r.employeeId}_${r.date}`)
    );

    // 4. Get leave requests for the month
    const leaveRequests = await getAllLeaveRequestsForMonth(month);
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

    // 6. Build cells
    const cells: Record<number, Record<string, 'work' | 'leave' | 'unrecorded'>> = {};
    employees.forEach((emp) => {
      cells[emp.id] = {};
      dates.forEach((date) => {
        const hasAttendance = attendanceSet.has(`${emp.id}_${date}`);
        const isLeaveRequested = leaveMap.get(emp.id)?.has(date) ?? false;
        const isPast = date < today;

        if (isLeaveRequested) {
          cells[emp.id][date] = 'leave';
        } else if (isPast && !hasAttendance) {
          cells[emp.id][date] = 'unrecorded';
        } else {
          cells[emp.id][date] = 'work';
        }
      });
    });

    const data: ShiftTableData = {
      employees: employees.map((e) => ({ id: e.id, employeeNo: e.employeeNo, name: e.name })),
      dates,
      cells,
    };

    return NextResponse.json(data);
  } catch (error) {
    console.error('Shift table GET error:', error);
    return NextResponse.json({ error: 'Failed to fetch shift table' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const session = await getSessionFromCookie();
    if (!session || session.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const body = await request.json();
    const { employeeId, date, action } = body;

    if (!employeeId || !date || !action) {
      return NextResponse.json(
        { error: 'employeeId, date, and action are required' },
        { status: 400 }
      );
    }

    // Determine period start from the date
    const [year, monthStr, dayStr] = date.split('-').map(Number);
    let periodStart: string;
    if (dayStr < 15) {
      const prevDate = new Date(year, monthStr - 2, 1);
      const prevYear = prevDate.getFullYear();
      const prevMonth = prevDate.getMonth() + 1;
      periodStart = `${prevYear}-${String(prevMonth).padStart(2, '0')}-15`;
    } else {
      periodStart = `${year}-${String(monthStr).padStart(2, '0')}-15`;
    }

    // Get or create leave request
    const existing = await getLeaveRequest(employeeId, periodStart);
    const currentDates = existing ? (JSON.parse(existing.dates) as string[]) : [];

    let newDates: string[];
    if (action === 'set-leave') {
      newDates = Array.from(new Set([...currentDates, date]));
    } else if (action === 'set-work') {
      newDates = currentDates.filter((d) => d !== date);
    } else {
      return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }

    await upsertLeaveRequest(employeeId, periodStart, newDates);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Shift table PATCH error:', error);
    return NextResponse.json({ error: 'Failed to update shift table' }, { status: 500 });
  }
}
