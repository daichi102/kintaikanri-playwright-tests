import { NextRequest, NextResponse } from 'next/server';
import { getSessionFromCookie } from '@/lib/auth';
import { approveLeaveRequest, createNotification } from '@/lib/db';

export async function POST(request: NextRequest) {
  try {
    const session = await getSessionFromCookie();
    if (!session || session.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const body = await request.json();
    const { leaveRequestId } = body;

    if (!leaveRequestId) {
      return NextResponse.json(
        { error: 'leaveRequestId is required' },
        { status: 400 }
      );
    }

    const result = await approveLeaveRequest(leaveRequestId);

    if (!result) {
      return NextResponse.json(
        { error: 'Leave request not found' },
        { status: 404 }
      );
    }

    // Create notification for the employee
    await createNotification(
      result.employeeId,
      'leave_approved',
      '管理者が休み希望を承認しました'
    );

    return NextResponse.json({
      success: true,
      result,
    });
  } catch (error) {
    console.error('Approve leave request error:', error);
    const errorMsg = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: `Failed to approve leave request: ${errorMsg}` }, { status: 500 });
  }
}
