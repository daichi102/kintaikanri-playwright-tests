import { getEmployees, createEmployee, ensureDbInitialized } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

export async function GET() {
  try {
    await ensureDbInitialized();
    const employees = await getEmployees();
    const normalizedEmployees = employees.map((emp) => ({
      id: emp.id,
      employeeNo: emp.employeeNo,
      name: emp.name,
      isActive: emp.isActive,
      createdAt: emp.createdAt,
    }));
    return NextResponse.json(normalizedEmployees);
  } catch (error) {
    console.error('Failed to fetch employees:', error);
    return NextResponse.json(
      { error: 'Failed to fetch employees' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    await ensureDbInitialized();
    const { employeeNo, name, pin } = await request.json();

    if (!employeeNo || !name || !pin) {
      return NextResponse.json(
        { error: '従業員番号、名前、PINは必須です' },
        { status: 400 }
      );
    }

    if (pin.length !== 4 || !/^\d+$/.test(pin)) {
      return NextResponse.json(
        { error: 'PINは4桁の数字である必要があります' },
        { status: 400 }
      );
    }

    const employee = await createEmployee(employeeNo, name, pin);
    return NextResponse.json(employee, { status: 201 });
  } catch (error: any) {
    console.error('Failed to create employee:', error);
    if (error.message?.includes('UNIQUE')) {
      return NextResponse.json(
        { error: 'この従業員番号は既に登録されています' },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: 'Failed to create employee' },
      { status: 500 }
    );
  }
}
