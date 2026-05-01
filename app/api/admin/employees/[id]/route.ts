import { updateEmployee, deleteEmployee, ensureDbInitialized } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await ensureDbInitialized();
    const { id: idStr } = await params;
    const id = parseInt(idStr, 10);
    if (isNaN(id)) {
      return NextResponse.json(
        { error: '無効な従業員IDです' },
        { status: 400 }
      );
    }

    const { name, pin, isActive } = await request.json();

    const employee = await updateEmployee(id, {
      name,
      pin,
      isActive,
    });

    if (!employee) {
      return NextResponse.json(
        { error: '従業員が見つかりません' },
        { status: 404 }
      );
    }

    return NextResponse.json(employee);
  } catch (error) {
    console.error('Failed to update employee:', error);
    return NextResponse.json(
      { error: 'Failed to update employee' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await ensureDbInitialized();
    const { id: idStr } = await params;
    const id = parseInt(idStr, 10);
    if (isNaN(id)) {
      return NextResponse.json(
        { error: '無効な従業員IDです' },
        { status: 400 }
      );
    }

    // Check if employee exists first
    const employee = await deleteEmployee(id);

    if (!employee) {
      return NextResponse.json(
        { error: '従業員が見つかりません' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, employee });
  } catch (error: any) {
    const errorMsg = error instanceof Error ? error.message : String(error);
    const stack = error instanceof Error ? error.stack : '';
    console.error('Failed to delete employee:', errorMsg);
    console.error('Stack:', stack);
    console.error('Full error:', error);
    return NextResponse.json(
      { error: 'Failed to delete employee', details: errorMsg, stack },
      { status: 500 }
    );
  }
}
