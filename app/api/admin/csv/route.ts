import { getAttendanceByMonth, getEmployeeById, ensureDbInitialized } from '@/lib/db';
import { generateCSV, getCSVHeaders } from '@/lib/csv';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    await ensureDbInitialized();
    const { searchParams } = new URL(request.url);
    const month = searchParams.get('month');
    const employeeId = searchParams.get('employeeId');

    if (!month || !employeeId) {
      return NextResponse.json(
        { error: '月と従業員IDを指定してください' },
        { status: 400 }
      );
    }

    const id = parseInt(employeeId, 10);
    if (isNaN(id)) {
      return NextResponse.json(
        { error: '無効な従業員IDです' },
        { status: 400 }
      );
    }

    const employee = await getEmployeeById(id);
    if (!employee) {
      return NextResponse.json(
        { error: '従業員が見つかりません' },
        { status: 404 }
      );
    }

    const records = await getAttendanceByMonth(id, month);
    const csv = generateCSV(records, employee.employeeNo, employee.name);
    const headers = getCSVHeaders();

    const response = new NextResponse(csv, {
      status: 200,
      headers: {
        'Content-Type': headers.contentType,
        'Content-Disposition': headers.contentDisposition,
      },
    });

    return response;
  } catch (error) {
    console.error('Failed to generate CSV:', error);
    return NextResponse.json(
      { error: 'Failed to generate CSV' },
      { status: 500 }
    );
  }
}
