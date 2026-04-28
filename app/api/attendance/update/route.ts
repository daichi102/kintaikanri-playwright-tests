import { NextRequest, NextResponse } from 'next/server';
import { getSessionFromCookie } from '@/lib/auth';
import { updateAttendanceRecord } from '@/lib/db';

export async function PATCH(request: NextRequest) {
  try {
    const session = await getSessionFromCookie();
    if (!session) {
      return NextResponse.json({ error: 'No session' }, { status: 401 });
    }

    const body = await request.json();
    const { id, date, checkinTime, checkoutTime, location } = body;

    if (!id || !date) {
      return NextResponse.json(
        { error: 'id and date are required' },
        { status: 400 }
      );
    }

    // Validate and normalize time format (HH:MM or HH:MM:SS)
    const normalizeTime = (time: string) => {
      if (!time) return null;
      // If HH:MM, add :00 for seconds
      if (/^\d{2}:\d{2}$/.test(time)) return `${time}:00`;
      // If HH:MM:SS, keep as is
      if (/^\d{2}:\d{2}:\d{2}$/.test(time)) return time;
      return null;
    };

    const normalizedCheckin = checkinTime ? normalizeTime(checkinTime) : null;
    const normalizedCheckout = checkoutTime ? normalizeTime(checkoutTime) : null;

    if (checkinTime && !normalizedCheckin) {
      return NextResponse.json(
        { error: 'Invalid checkinTime format (use HH:MM or HH:MM:SS)' },
        { status: 400 }
      );
    }

    if (checkoutTime && !normalizedCheckout) {
      return NextResponse.json(
        { error: 'Invalid checkoutTime format (use HH:MM or HH:MM:SS)' },
        { status: 400 }
      );
    }

    // Update the attendance record
    const result = await updateAttendanceRecord(id, {
      checkinTime: normalizedCheckin,
      checkoutTime: normalizedCheckout,
      location: location || null,
    });

    if (!result) {
      return NextResponse.json({ error: 'Failed to update record' }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      record: result,
    });
  } catch (error) {
    console.error('Attendance update error:', error);
    return NextResponse.json({ error: 'Failed to update attendance' }, { status: 500 });
  }
}
