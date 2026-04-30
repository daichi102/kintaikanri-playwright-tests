import { NextRequest, NextResponse } from 'next/server';
import { verifyPin, getEmployeeByNo, ensureDbInitialized } from '@/lib/db';
import { createSession, COOKIE_CONFIG } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    await ensureDbInitialized();
    const { employeeNo, pin } = await request.json();

    if (!employeeNo || !pin) {
      return NextResponse.json(
        { error: '従業員番号とPINを入力してください' },
        { status: 400 }
      );
    }

    const employee = await getEmployeeByNo(employeeNo);

    if (!employee || !(await verifyPin(employeeNo, pin))) {
      return NextResponse.json(
        { error: '従業員番号またはPINが正しくありません' },
        { status: 401 }
      );
    }

    const token = await createSession({
      employeeId: employee.id,
      employeeNo: employee.employeeNo,
      name: employee.name,
      role: 'employee',
    });

    const response = NextResponse.json(
      { success: true, name: employee.name },
      { status: 200 }
    );

    response.cookies.set(
      COOKIE_CONFIG.name,
      token,
      COOKIE_CONFIG.options
    );

    return response;
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json(
      { error: 'ログインに失敗しました' },
      { status: 500 }
    );
  }
}
