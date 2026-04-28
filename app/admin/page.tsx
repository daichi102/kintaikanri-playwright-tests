'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

interface AttendanceRecord {
  id: number;
  employeeId: number;
  date: string;
  checkinTime: string | null;
  checkoutTime: string | null;
  workHours: number | null;
  location: string | null;
  employeeNo: string;
  name: string;
}

export default function AdminDashboard() {
  const router = useRouter();
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [month, setMonth] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isAuthorized, setIsAuthorized] = useState(false);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const res = await fetch('/api/auth/verify');
      if (res.status === 401) {
        router.push('/login');
        return;
      }
      const data = await res.json();
      if (data.role !== 'admin') {
        router.push('/');
        return;
      }
      setIsAuthorized(true);
    } catch {
      router.push('/login');
    }
  };

  useEffect(() => {
    const today = new Date();
    const currentMonth = `${today.getFullYear()}-${String(
      today.getMonth() + 1
    ).padStart(2, '0')}`;
    setMonth(currentMonth);
  }, []);

  useEffect(() => {
    if (month && isAuthorized) {
      fetchRecords();
      fetchUnreadCount();
    }
  }, [month, isAuthorized]);

  const fetchRecords = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/attendance?month=${month}`);
      if (res.status === 401 || res.status === 403) {
        router.push('/login');
        return;
      }
      const data = await res.json();
      setRecords(data);
    } catch (error) {
      console.error('Failed to fetch records:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchUnreadCount = async () => {
    try {
      const res = await fetch('/api/admin/notifications');
      if (res.ok) {
        const data = await res.json();
        setUnreadCount(data.count);
      }
    } catch {
      /* silent */
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
  };

  const formatTime = (time: string | null) => {
    if (!time) return '-';
    const [hour, min] = time.split(':');
    return `${hour}:${min}`;
  };

  const calculateWorkHours = (checkinTime: string | null, checkoutTime: string | null) => {
    if (!checkinTime || !checkoutTime) return '-';

    const [inHour, inMin] = checkinTime.split(':').map(Number);
    const [outHour, outMin] = checkoutTime.split(':').map(Number);

    const inMinutes = inHour * 60 + inMin;
    const outMinutes = outHour * 60 + outMin;
    const workMinutes = Math.max(0, outMinutes - inMinutes);
    const workHours = workMinutes / 60;

    const breakTime = 1; // 休憩1時間
    const actualWorkHours = Math.max(0, workHours - breakTime);

    return actualWorkHours.toFixed(2);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* ナビゲーション */}
      <nav className="bg-white shadow">
        <div className="max-w-6xl mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold text-gray-900">管理者ダッシュボード</h1>
          <button
            onClick={handleLogout}
            className="text-sm bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700 transition"
          >
            ログアウト
          </button>
        </div>
      </nav>

      {/* メインコンテンツ */}
      <main className="max-w-6xl mx-auto px-4 py-8">
        {/* ナビゲーションリンク */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">メニュー</h2>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <Link
              href="/admin/employees"
              className="bg-blue-600 text-white px-4 py-2 rounded text-center hover:bg-blue-700 transition"
            >
              従業員管理
            </Link>
            <Link
              href="/admin/csv"
              className="bg-green-600 text-white px-4 py-2 rounded text-center hover:bg-green-700 transition"
            >
              CSV出力
            </Link>
            <Link
              href="/"
              className="bg-gray-600 text-white px-4 py-2 rounded text-center hover:bg-gray-700 transition"
            >
              打刻ページへ
            </Link>
            <Link
              href="/admin/shift"
              className="relative bg-purple-600 text-white px-4 py-2 rounded text-center hover:bg-purple-700 transition"
            >
              シフト表・通知
              {unreadCount > 0 && (
                <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </Link>
          </div>
        </div>

        {/* 勤務記録一覧 */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-lg font-semibold text-gray-900">勤務記録一覧</h2>
            <input
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded"
              disabled={loading}
            />
          </div>

          {loading ? (
            <div className="text-center py-8 text-gray-500">読み込み中...</div>
          ) : records.length === 0 ? (
            <div className="text-center py-8 text-gray-500">記録がありません</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b-2 border-gray-300">
                    <th className="text-left py-2 px-2 font-semibold text-gray-700">従業員</th>
                    <th className="text-left py-2 px-2 font-semibold text-gray-700">日付</th>
                    <th className="text-left py-2 px-2 font-semibold text-gray-700">出勤</th>
                    <th className="text-left py-2 px-2 font-semibold text-gray-700">退勤</th>
                    <th className="text-left py-2 px-2 font-semibold text-gray-700">勤務時間</th>
                    <th className="text-left py-2 px-2 font-semibold text-gray-700">場所</th>
                  </tr>
                </thead>
                <tbody>
                  {records.map((record) => (
                    <tr key={record.id} className="border-b border-gray-200 hover:bg-gray-50">
                      <td className="py-2 px-2 text-gray-900 font-medium">
                        {record.name} ({record.employeeNo})
                      </td>
                      <td className="py-2 px-2 text-gray-700">{record.date}</td>
                      <td className="py-2 px-2 text-gray-700">{formatTime(record.checkinTime)}</td>
                      <td className="py-2 px-2 text-gray-700">{formatTime(record.checkoutTime)}</td>
                      <td className="py-2 px-2 text-gray-700">
                        {calculateWorkHours(record.checkinTime, record.checkoutTime)}h
                      </td>
                      <td className="py-2 px-2 text-gray-700 text-xs">{record.location || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
