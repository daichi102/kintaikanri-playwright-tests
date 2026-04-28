'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

interface Employee {
  id: number;
  employeeNo: string;
  name: string;
}

interface ShiftTableData {
  employees: Employee[];
  dates: string[];
  cells: Record<number, Record<string, 'work' | 'leave' | 'unrecorded'>>;
}

interface LeaveRequest {
  id: number;
  employeeId: number;
  employeeNo: string;
  name: string;
  periodStart: string;
  dates: string[];
  isApproved: number;
}

interface Notification {
  id: number;
  employeeId: number;
  employeeNo: string;
  name: string;
  type: string;
  message: string;
  isRead: number;
  createdAt: string;
}

interface NotificationData {
  count: number;
  notifications: Notification[];
}

export default function ShiftPage() {
  const router = useRouter();
  const [month, setMonth] = useState<string>('');
  const [shiftData, setShiftData] = useState<ShiftTableData | null>(null);
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([]);
  const [notifications, setNotifications] = useState<NotificationData>({
    count: 0,
    notifications: [],
  });
  const [activeTab, setActiveTab] = useState<'shift' | 'requests' | 'notifications'>(
    'shift'
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedWeek, setSelectedWeek] = useState<number>(0);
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
    const currentMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(
      2,
      '0'
    )}`;
    setMonth(currentMonth);
  }, []);

  useEffect(() => {
    if (month && isAuthorized) {
      fetchShiftData();
      fetchLeaveRequests();
      fetchNotifications();
    }
  }, [month, isAuthorized]);

  const fetchShiftData = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/admin/shift-table?month=${month}`);
      if (res.status === 401 || res.status === 403) {
        router.push('/login');
        return;
      }
      const data = await res.json();
      setShiftData(data);
    } catch {
      setError('シフトデータの取得に失敗しました');
    } finally {
      setLoading(false);
    }
  };

  const fetchLeaveRequests = async () => {
    try {
      const res = await fetch(`/api/admin/leave-requests?month=${month}`);
      if (res.ok) {
        const data = await res.json();
        setLeaveRequests(data);
      }
    } catch {
      /* silent */
    }
  };

  const fetchNotifications = async () => {
    try {
      const res = await fetch('/api/admin/notifications');
      if (res.ok) {
        const data = await res.json();
        setNotifications(data);
      }
    } catch {
      /* silent */
    }
  };

  const handleCellClick = async (employeeId: number, date: string) => {
    if (!shiftData) return;
    const current = shiftData.cells[employeeId]?.[date] ?? 'work';
    if (current === 'unrecorded') return;
    const action = current === 'leave' ? 'set-work' : 'set-leave';

    try {
      const res = await fetch('/api/admin/shift-table', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ employeeId, date, action }),
      });
      if (res.ok) {
        await fetchShiftData();
      }
    } catch {
      setError('セルの更新に失敗しました');
    }
  };

  const handleCSVExport = async () => {
    try {
      const res = await fetch(`/api/admin/shift-table/csv?month=${month}`);
      if (!res.ok) {
        setError('CSV出力に失敗しました');
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `シフト表_${month}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      setError('CSV出力エラーが発生しました');
    }
  };

  const handleApproveLeaveRequest = async (leaveRequestId: number) => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/leave-requests/approve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ leaveRequestId }),
      });
      if (res.ok) {
        await fetchLeaveRequests();
      } else {
        setError('承認に失敗しました');
      }
    } catch {
      setError('承認処理中にエラーが発生しました');
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      const res = await fetch('/api/admin/notifications', { method: 'PUT' });
      if (res.ok) {
        await fetchNotifications();
      }
    } catch {
      setError('通知の更新に失敗しました');
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* ナビゲーション */}
      <nav className="bg-white shadow">
        <div className="max-w-6xl mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold text-gray-900">シフト表・通知</h1>
          <div className="flex gap-2">
            <Link
              href="/admin"
              className="text-sm bg-gray-600 text-white px-4 py-2 rounded hover:bg-gray-700 transition"
            >
              管理者ダッシュボード
            </Link>
            <button
              onClick={handleLogout}
              className="text-sm bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700 transition"
            >
              ログアウト
            </button>
          </div>
        </div>
      </nav>

      {/* メインコンテンツ */}
      <main className="max-w-6xl mx-auto px-4 py-8">
        {/* タブ */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <div className="flex gap-4 border-b border-gray-200 mb-6">
            {(
              ['shift', 'requests', 'notifications'] as const
            ).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`pb-2 px-1 text-sm font-medium border-b-2 transition ${
                  activeTab === tab
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                {tab === 'shift'
                  ? 'シフト表'
                  : tab === 'requests'
                  ? '休み希望一覧'
                  : `通知${notifications.count > 0 ? ` (${notifications.count})` : ''}`}
              </button>
            ))}
          </div>

          {error && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg mb-6">
              {error}
            </div>
          )}

          {/* シフト表タブ */}
          {activeTab === 'shift' && (
            <div>
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-lg font-semibold text-gray-900">月次シフト表</h2>
                <div className="flex gap-2">
                  <input
                    type="month"
                    value={month}
                    onChange={(e) => setMonth(e.target.value)}
                    className="px-4 py-2 border border-gray-300 rounded"
                    disabled={loading}
                  />
                  <button
                    onClick={handleCSVExport}
                    disabled={loading}
                    className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 disabled:bg-gray-400 transition"
                  >
                    CSV出力
                  </button>
                </div>
              </div>

              {loading ? (
                <div className="text-center py-8 text-gray-500">読み込み中...</div>
              ) : shiftData ? (
                <>
                  {/* デスクトップビュー - 月全体 */}
                  <div className="hidden lg:block overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b-2 border-gray-300">
                          <th className="text-left py-2 px-2 font-semibold text-gray-700 sticky left-0 bg-white">
                            従業員
                          </th>
                          {shiftData.dates.map((date) => (
                            <th
                              key={date}
                              className="py-2 px-1 text-center font-semibold text-gray-700 min-w-[48px]"
                            >
                              {parseInt(date.split('-')[2], 10)}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {shiftData.employees.map((emp) => (
                          <tr key={emp.id} className="border-b border-gray-200">
                            <td className="py-2 px-2 font-medium text-gray-900 sticky left-0 bg-white">
                              {emp.name}
                            </td>
                            {shiftData.dates.map((date) => {
                              const status = shiftData.cells[emp.id]?.[date] ?? 'work';
                              return (
                                <td
                                  key={date}
                                  onClick={() => handleCellClick(emp.id, date)}
                                  className={`py-2 px-1 text-center text-xs cursor-pointer ${
                                    status === 'leave'
                                      ? 'bg-yellow-100 text-yellow-800 hover:bg-yellow-200'
                                      : status === 'unrecorded'
                                      ? 'bg-red-100 text-red-800'
                                      : 'hover:bg-gray-50'
                                  }`}
                                >
                                  {status === 'leave'
                                    ? '休'
                                    : status === 'unrecorded'
                                    ? '未'
                                    : '出勤'}
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* モバイルビュー - 週単位 */}
                  <div className="lg:hidden">
                    <div className="mb-4">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        週を選択
                      </label>
                      <div className="flex gap-2 overflow-x-auto pb-2">
                        {Array.from({ length: Math.ceil(shiftData.dates.length / 7) }, (_, i) => (
                          <button
                            key={i}
                            onClick={() => setSelectedWeek(i)}
                            className={`px-3 py-2 rounded text-sm font-medium whitespace-nowrap ${
                              selectedWeek === i
                                ? 'bg-blue-600 text-white'
                                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                            }`}
                          >
                            {i + 1}週
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-4">
                      {shiftData.employees.map((emp) => {
                        const weekStart = selectedWeek * 7;
                        const weekEnd = Math.min(weekStart + 7, shiftData.dates.length);
                        const weekDates = shiftData.dates.slice(weekStart, weekEnd);

                        return (
                          <div key={emp.id} className="border border-gray-200 rounded-lg p-4">
                            <h3 className="font-semibold text-gray-900 mb-3">{emp.name}</h3>
                            <div className="grid grid-cols-7 gap-1">
                              {['日', '月', '火', '水', '木', '金', '土'].slice(0, weekDates.length).map((day, idx) => (
                                <div key={`header-${idx}`} className="text-center text-xs font-semibold text-gray-500 py-1">
                                  {day}
                                </div>
                              ))}
                              {weekDates.map((date) => {
                                const status = shiftData.cells[emp.id]?.[date] ?? 'work';
                                return (
                                  <button
                                    key={date}
                                    onClick={() => handleCellClick(emp.id, date)}
                                    className={`py-2 px-1 rounded text-xs font-semibold cursor-pointer transition ${
                                      status === 'leave'
                                        ? 'bg-yellow-200 text-yellow-900 hover:bg-yellow-300'
                                        : status === 'unrecorded'
                                        ? 'bg-red-200 text-red-900 hover:bg-red-300'
                                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                    }`}
                                    title={`${date} - ${status === 'leave' ? '休み希望' : status === 'unrecorded' ? '未打刻' : '勤務'}`}
                                  >
                                    {parseInt(date.split('-')[2], 10)}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </>
              ) : (
                <div className="text-center py-8 text-gray-500">データなし</div>
              )}
            </div>
          )}

          {/* 休み希望一覧タブ */}
          {activeTab === 'requests' && (
            <div>
              <h2 className="text-lg font-semibold text-gray-900 mb-6">休み希望一覧</h2>
              {leaveRequests.length === 0 ? (
                <div className="text-center py-8 text-gray-500">記録がありません</div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {leaveRequests.map((req) => (
                    <div key={req.id} className="border border-gray-200 rounded-lg p-5 bg-white hover:shadow-md transition">
                      {/* ヘッダー */}
                      <div className="flex justify-between items-start mb-4">
                        <div>
                          <h3 className="font-semibold text-gray-900">{req.name}</h3>
                          <p className="text-sm text-gray-500">{req.employeeNo}</p>
                        </div>
                        {req.isApproved ? (
                          <span className="bg-green-100 text-green-800 text-xs font-semibold px-2.5 py-1 rounded">
                            承認済み
                          </span>
                        ) : (
                          <span className="bg-yellow-100 text-yellow-800 text-xs font-semibold px-2.5 py-1 rounded">
                            確認待ち
                          </span>
                        )}
                      </div>

                      {/* 対象期間 */}
                      <div className="mb-4">
                        <p className="text-xs text-gray-500 font-semibold uppercase tracking-wide">対象期間</p>
                        <p className="text-sm text-gray-700 mt-1">{req.periodStart} 〜</p>
                      </div>

                      {/* 希望日 */}
                      <div className="mb-5">
                        <p className="text-xs text-gray-500 font-semibold uppercase tracking-wide">希望日</p>
                        <div className="flex flex-wrap gap-2 mt-2">
                          {req.dates.map((date: string) => (
                            <span
                              key={date}
                              className="bg-yellow-50 border border-yellow-200 text-yellow-800 px-3 py-1 rounded text-sm font-semibold"
                            >
                              {date}
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* ボタン */}
                      {!req.isApproved && (
                        <button
                          onClick={() => handleApproveLeaveRequest(req.id)}
                          className="w-full bg-blue-600 text-white px-4 py-2 rounded font-semibold hover:bg-blue-700 transition disabled:bg-gray-400"
                          disabled={loading}
                        >
                          承認する
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 通知タブ */}
          {activeTab === 'notifications' && (
            <div>
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-lg font-semibold text-gray-900">
                  通知 ({notifications.count})
                </h2>
                {notifications.count > 0 && (
                  <button
                    onClick={handleMarkAllRead}
                    className="text-sm bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition"
                  >
                    全て既読にする
                  </button>
                )}
              </div>
              {notifications.notifications.length === 0 ? (
                <div className="text-center py-8 text-gray-500">通知がありません</div>
              ) : (
                <div className="space-y-3">
                  {notifications.notifications.map((notif) => (
                    <div
                      key={notif.id}
                      className={`p-4 rounded-lg border ${
                        notif.isRead === 0
                          ? 'bg-blue-50 border-blue-200'
                          : 'bg-gray-50 border-gray-200'
                      }`}
                    >
                      <p className="font-medium text-gray-900">{notif.message}</p>
                      <p className="text-xs text-gray-500 mt-1">{notif.createdAt}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
