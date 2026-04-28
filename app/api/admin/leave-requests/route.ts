import { NextRequest, NextResponse } from 'next/server';
import { getSessionFromCookie } from '@/lib/auth';
import { getAllLeaveRequestsForMonth } from '@/lib/db';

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

    const records = await getAllLeaveRequestsForMonth(month);
    return NextResponse.json(
      records.map((r) => ({
        ...r,
        dates: JSON.parse(r.dates),
      }))
    );
  } catch (error) {
    console.error('Admin leave requests GET error:', error);
    return NextResponse.json({ error: 'Failed to fetch leave requests' }, { status: 500 });
  }
}
