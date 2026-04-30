import { recordCheckIn, ensureDbInitialized } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';

const secret = new TextEncoder().encode(
  process.env.JWT_SECRET || 'default-secret-change-this-in-production'
);

export async function POST(request: NextRequest) {
  try {
    await ensureDbInitialized();
    const token = request.cookies.get('session')?.value;

    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const verified = await jwtVerify(token, secret);
    const payload = verified.payload as { employeeId: number };

    const { location, date } = await request.json();

    if (!location) {
      return NextResponse.json(
        { error: '勤務場所を指定してください' },
        { status: 400 }
      );
    }

    const record = await recordCheckIn(payload.employeeId, location, date);
    return NextResponse.json(record, { status: 201 });
  } catch (error) {
    console.error('Check-in failed:', error);
    return NextResponse.json(
      { error: 'Check-in failed' },
      { status: 500 }
    );
  }
}
