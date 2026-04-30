import { getAllAttendance, ensureDbInitialized } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    await ensureDbInitialized();
    const { searchParams } = new URL(request.url);
    const month = searchParams.get('month');
    const employeeId = searchParams.get('employeeId');

    const records = await getAllAttendance(
      month || undefined,
      employeeId ? parseInt(employeeId, 10) : undefined
    );

    return NextResponse.json(records);
  } catch (error) {
    console.error('Failed to fetch attendance records:', error);
    return NextResponse.json(
      { error: 'Failed to fetch records' },
      { status: 500 }
    );
  }
}
