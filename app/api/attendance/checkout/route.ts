import { recordCheckOut, ensureDbInitialized } from '@/lib/db';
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

    const body = await request.json();
    const { date } = body;

    const record = await recordCheckOut(payload.employeeId, date);
    return NextResponse.json(record, { status: 200 });
  } catch (error) {
    console.error('Check-out failed:', error);
    return NextResponse.json(
      { error: 'Check-out failed' },
      { status: 500 }
    );
  }
}
