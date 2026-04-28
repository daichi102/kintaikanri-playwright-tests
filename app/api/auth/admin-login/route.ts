import { NextRequest, NextResponse } from 'next/server';
import { createSession, COOKIE_CONFIG } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    const { password } = await request.json();
    const adminPassword = process.env.ADMIN_PASSWORD;

    if (!password || password !== adminPassword) {
      return NextResponse.json(
        { error: 'パスワードが正しくありません' },
        { status: 401 }
      );
    }

    const token = await createSession({
      employeeId: 0,
      employeeNo: 'ADMIN',
      name: 'Administrator',
      role: 'admin',
    });

    const response = NextResponse.json(
      { success: true, role: 'admin' },
      { status: 200 }
    );

    response.cookies.set(
      COOKIE_CONFIG.name,
      token,
      COOKIE_CONFIG.options
    );

    return response;
  } catch (error) {
    console.error('Admin login error:', error);
    return NextResponse.json(
      { error: 'ログインに失敗しました' },
      { status: 500 }
    );
  }
}
