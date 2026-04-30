import { getAttendanceRecords, ensureDbInitialized } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';

const secret = new TextEncoder().encode(
  process.env.JWT_SECRET || 'default-secret-change-this-in-production'
);

function normalizeRecord(record: any) {
  return {
    id: record.id,
    employeeId: record.employeeid || record.employeeId,
    date: record.date,
    checkinTime: record.checkintime || record.checkinTime,
    checkoutTime: record.checkouttime || record.checkoutTime,
    workHours: record.workhours || record.workHours,
    location: record.location,
  };
}

export async function GET(request: NextRequest) {
  try {
    await ensureDbInitialized();
    const token = request.cookies.get('session')?.value;

    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const verified = await jwtVerify(token, secret);
    const payload = verified.payload as { employeeId: number };

    const records = await getAttendanceRecords(payload.employeeId);
    const normalized = records.map(normalizeRecord);
    return NextResponse.json(normalized);
  } catch (error) {
    console.error('Failed to fetch records:', error);
    return NextResponse.json(
      { error: 'Failed to fetch records' },
      { status: 500 }
    );
  }
}
