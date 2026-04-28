import { NextResponse } from 'next/server';
import { getSessionFromCookie } from '@/lib/auth';

export async function GET() {
  const session = await getSessionFromCookie();
  if (!session) {
    return NextResponse.json({ error: 'No session' }, { status: 401 });
  }

  return NextResponse.json({
    employeeId: session.employeeId,
    employeeNo: session.employeeNo,
    name: session.name,
    role: session.role,
  });
}
