import { NextResponse } from 'next/server';
import { getSessionFromCookie } from '@/lib/auth';
import { getNotifications, getUnreadNotificationCount, markAllNotificationsRead } from '@/lib/db';

export async function GET() {
  try {
    const session = await getSessionFromCookie();
    if (!session || session.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const notifications = await getNotifications();
    const count = await getUnreadNotificationCount();

    return NextResponse.json({
      count,
      notifications,
    });
  } catch (error) {
    console.error('Notifications GET error:', error);
    return NextResponse.json({ error: 'Failed to fetch notifications' }, { status: 500 });
  }
}

export async function PUT() {
  try {
    const session = await getSessionFromCookie();
    if (!session || session.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    await markAllNotificationsRead();

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Notifications PUT error:', error);
    return NextResponse.json({ error: 'Failed to mark as read' }, { status: 500 });
  }
}
