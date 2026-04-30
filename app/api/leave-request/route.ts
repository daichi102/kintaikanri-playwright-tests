import { NextRequest, NextResponse } from 'next/server';
import { getSessionFromCookie } from '@/lib/auth';
import { getLeaveRequest, upsertLeaveRequest, createNotification } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const session = await getSessionFromCookie();
    if (!session) {
      return NextResponse.json({ error: 'No session' }, { status: 401 });
    }

    const periodStart = request.nextUrl.searchParams.get('periodStart');
    if (!periodStart) {
      return NextResponse.json({ error: 'periodStart is required' }, { status: 400 });
    }

    const record = await getLeaveRequest(session.employeeId, periodStart);
    if (!record) {
      return NextResponse.json(null, { status: 200 });
    }

    return NextResponse.json({
      ...record,
      dates: JSON.parse(record.dates),
    });
  } catch (error) {
    console.error('Leave request GET error:', error);
    return NextResponse.json({ error: 'Failed to fetch leave request' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSessionFromCookie();
    if (!session) {
      return NextResponse.json({ error: 'No session' }, { status: 401 });
    }

    const body = await request.json();
    const { periodStart, dates } = body;

    if (!periodStart || !Array.isArray(dates)) {
      return NextResponse.json(
        { error: 'periodStart and dates array are required' },
        { status: 400 }
      );
    }

    if (!/^\d{4}-\d{2}-15$/.test(periodStart)) {
      return NextResponse.json(
        { error: 'periodStart must be in YYYY-MM-15 format' },
        { status: 400 }
      );
    }

    const existingRecord = await getLeaveRequest(session.employeeId, periodStart);
    const isUpdate = !!existingRecord;

    await upsertLeaveRequest(session.employeeId, periodStart, dates);

    const message = isUpdate
      ? `${session.name}が${periodStart}の休み希望を更新しました`
      : `${session.name}が${periodStart}の休み希望を提出しました`;

    await createNotification(session.employeeId, 'leave_request', message);

    const updatedRecord = (await getLeaveRequest(session.employeeId, periodStart))!;
    return NextResponse.json(
      {
        ...updatedRecord,
        dates: JSON.parse(updatedRecord.dates),
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Leave request POST error:', error);
    return NextResponse.json({ error: 'Failed to save leave request' }, { status: 500 });
  }
}
