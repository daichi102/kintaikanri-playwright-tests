'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

interface AttendanceRecord {
  id: number;
  employeeId: number;
  date: string;
  checkinTime: string | null;
  checkoutTime: string | null;
  workHours: number | null;
  location: string | null;
}

const LOCATIONS = ['川口倉庫', '板橋事務所'];

function getCurrentPeriodStart(today: Date): string {
  const year = today.getFullYear();
  const month = today.getMonth();
  const day = today.getDate();

  if (day < 15) {
    const prevMonth = month === 0 ? 11 : month - 1;
    const prevYear = month === 0 ? year - 1 : year;
    return `${prevYear}-${String(prevMonth + 1).padStart(2, '0')}-15`;
  } else {
    return `${year}-${String(month + 1).padStart(2, '0')}-15`;
  }
}

function getPeriodDates(periodStart: string): string[] {
  const dates: string[] = [];
  const start = new Date(periodStart);
  for (let i = 0; i < 30; i++) {
    const d = new Date(start);
    d.setDate(d.getDate() + i);
    dates.push(d.toISOString().split('T')[0]);
  }
  return dates;
}

// 2026年の日本の祝日
const JAPANESE_HOLIDAYS_2026 = {
  '2026-01-01': '元日',
  '2026-01-12': '成人の日',
  '2026-02-11': '建国記念の日',
  '2026-03-21': '春分の日',
  '2026-04-29': '昭和の日',
  '2026-05-03': '憲法記念日',
  '2026-05-04': 'みどりの日',
  '2026-05-05': 'こどもの日',
  '2026-07-20': '海の日',
  '2026-08-10': '山の日',
  '2026-09-21': '敬老の日',
  '2026-09-22': '秋分の日',
  '2026-10-12': 'スポーツの日',
  '2026-11-03': '文化の日',
  '2026-11-23': '勤労感謝の日',
};

function isHoliday(dateStr: string): boolean {
  return dateStr in JAPANESE_HOLIDAYS_2026;
}

function getDayOfWeek(dateStr: string): number {
  const date = new Date(dateStr + 'T00:00:00Z');
  return date.getUTCDay();
}

export default function Home() {
  const router = useRouter();
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [checkedIn, setCheckedIn] = useState(false);
  const [loading, setLoading] = useState(false);
  const [currentTime, setCurrentTime] = useState<string>('');
  const [selectedLocation, setSelectedLocation] = useState('');
  const [error, setError] = useState('');

  // Leave request state
  const [periodStart, setPeriodStart] = useState<string>('');
  const [selectedDates, setSelectedDates] = useState<Set<string>>(new Set());
  const [leaveLoading, setLeaveLoading] = useState(false);
  const [leaveError, setLeaveError] = useState('');
  const [leaveSuccess, setLeaveSuccess] = useState('');
  const [approvalNotification, setApprovalNotification] = useState('');
  const [selectedMonth, setSelectedMonth] = useState<string>('');
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [editingRecord, setEditingRecord] = useState<AttendanceRecord | null>(null);
  const [editCheckin, setEditCheckin] = useState('');
  const [editCheckout, setEditCheckout] = useState('');
  const [editLocation, setEditLocation] = useState('');
  const [selectedAttendanceDate, setSelectedAttendanceDate] = useState<string>('');

  useEffect(() => {
    // ハイドレーション後に時刻を設定（初回のみ）
    setCurrentTime(new Date().toLocaleTimeString('ja-JP'));

    const getSession = async () => {
      try {
        // サーバーサイドでセッション確認
        const response = await fetch('/api/session');
        if (response.status === 401) {
          router.push('/login');
          return;
        }

        if (response.ok) {
          // セッション取得成功
          await fetchRecords();

          // Initialize leave request calendar
          const today = new Date();
          const ps = getCurrentPeriodStart(today);
          setPeriodStart(ps);
          getPeriodDates(ps);
          const currentMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
          setSelectedMonth(currentMonth);

          // Fetch existing leave request for this period
          const lrRes = await fetch(`/api/leave-request?periodStart=${ps}`);
          if (lrRes.ok) {
            const lrData = await lrRes.json();
            if (lrData && lrData.dates) {
              setSelectedDates(new Set(lrData.dates));
              // Check if leave request was approved
              if (lrData.isApproved) {
                setApprovalNotification('✅ 管理者があなたの休み希望を承認しました');
                // Auto-hide notification after 5 seconds
                setTimeout(() => setApprovalNotification(''), 5000);
              }
            }
          }
        } else {
          router.push('/login');
        }
      } catch (err) {
        console.error(err);
      }
    };

    getSession();

    const timer = setInterval(() => {
      setCurrentTime(new Date().toLocaleTimeString('ja-JP'));
    }, 1000);

    return () => clearInterval(timer);
  }, [router]);

  const fetchRecords = async () => {
    try {
      const res = await fetch('/api/attendance');
      if (res.status === 401) {
        router.push('/login');
        return;
      }
      const data = await res.json();
      setRecords(data);
      const today = data.find(
        (r: AttendanceRecord) =>
          r.date === new Date().toISOString().split('T')[0]
      );
      setCheckedIn(today && today.checkinTime && !today.checkoutTime);
    } catch (error) {
      console.error('Failed to fetch records:', error);
    }
  };

  const handleCheckIn = async () => {
    if (!selectedLocation) {
      setError('勤務場所を選択してください');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const payload: any = { location: selectedLocation };
      if (selectedAttendanceDate) {
        payload.date = selectedAttendanceDate;
      }

      const res = await fetch('/api/attendance/checkin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const data = await res.json();
        setError(data.error || '出勤に失敗しました');
        return;
      }

      setCheckedIn(true);
      setSelectedAttendanceDate('');
      await fetchRecords();
    } catch (error) {
      setError('ネットワークエラーが発生しました');
      console.error('Check-in failed:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCheckOut = async () => {
    setLoading(true);
    setError('');
    try {
      const payload: any = {};
      if (selectedAttendanceDate) {
        payload.date = selectedAttendanceDate;
      }

      const res = await fetch('/api/attendance/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const data = await res.json();
        setError(data.error || '退勤に失敗しました');
        return;
      }

      setCheckedIn(false);
      setSelectedLocation('');
      setSelectedAttendanceDate('');
      await fetchRecords();
    } catch (error) {
      setError('ネットワークエラーが発生しました');
      console.error('Check-out failed:', error);
    } finally {
      setLoading(false);
    }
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

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
  };

  const openEditDialog = (record: AttendanceRecord) => {
    setEditingRecord(record);
    setEditCheckin(record.checkinTime || '');
    setEditCheckout(record.checkoutTime || '');
    setEditLocation(record.location || '');
  };

  const closeEditDialog = () => {
    setEditingRecord(null);
    setEditCheckin('');
    setEditCheckout('');
    setEditLocation('');
  };

  const handleEditSubmit = async () => {
    if (!editingRecord) return;

    try {
      const res = await fetch('/api/attendance/update', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingRecord.id,
          date: editingRecord.date,
          checkinTime: editCheckin || null,
          checkoutTime: editCheckout || null,
          location: editLocation || null,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        alert(data.error || '更新に失敗しました');
        return;
      }

      await fetchRecords();
      closeEditDialog();
    } catch (error) {
      alert('ネットワークエラーが発生しました');
      console.error('Edit error:', error);
    }
  };

  const handleDateToggle = (date: string) => {
    setSelectedDates((prev) => {
      const next = new Set(prev);
      if (next.has(date)) {
        next.delete(date);
      } else {
        next.add(date);
      }
      return next;
    });
  };

  const calculatePeriodEnd = (start: string) => {
    const [year, month, day] = start.split('-').map(Number);
    let endYear = year;
    let endMonth = month;
    if (day === 15) {
      if (month === 12) {
        endYear = year + 1;
        endMonth = 1;
      } else {
        endMonth = month + 1;
      }
    }
    return `${endYear}-${String(endMonth).padStart(2, '0')}-14`;
  };

  const handleLeaveSubmit = () => {
    if (selectedDates.size === 0) {
      setLeaveError('少なくとも1日選択してください');
      return;
    }
    setShowConfirmDialog(true);
  };

  const confirmLeaveSubmit = async () => {
    setLeaveLoading(true);
    setLeaveError('');
    setLeaveSuccess('');
    setShowConfirmDialog(false);
    try {
      const res = await fetch('/api/leave-request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          periodStart,
          dates: Array.from(selectedDates),
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        setLeaveError(data.error || '送信に失敗しました');
        return;
      }
      setLeaveSuccess('休み希望を送信しました');
      setSelectedDates(new Set());
    } catch {
      setLeaveError('ネットワークエラーが発生しました');
    } finally {
      setLeaveLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* ナビゲーション */}
      <nav className="bg-white shadow">
        <div className="max-w-4xl mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold text-gray-900">勤怠管理システム</h1>
          <button
            onClick={handleLogout}
            className="text-sm bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700 transition"
          >
            ログアウト
          </button>
        </div>
      </nav>

      {/* メインコンテンツ */}
      <main className="max-w-4xl mx-auto px-4 py-8">
        {/* 時刻表示 */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <p className="text-lg text-center text-gray-700">
            現在時刻: <span className="font-mono text-2xl font-bold">{currentTime}</span>
          </p>
        </div>

        {/* 勤務場所選択 */}
        {!checkedIn && (
          <div className="bg-white rounded-lg shadow p-6 mb-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">勤務場所を選択</h2>
            <div className="space-y-2">
              {LOCATIONS.map((location) => (
                <label key={location} className="flex items-center">
                  <input
                    type="radio"
                    name="location"
                    value={location}
                    checked={selectedLocation === location}
                    onChange={(e) => setSelectedLocation(e.target.value)}
                    className="mr-3"
                  />
                  <span className="text-gray-700">{location}</span>
                </label>
              ))}
            </div>
          </div>
        )}

        {/* エラーメッセージ */}
        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg mb-6">
            {error}
          </div>
        )}

        {/* 日付選択（過去の打刻用） */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">過去の勤怠を記録</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                記録する日付（オプション）
              </label>
              <input
                type="date"
                value={selectedAttendanceDate}
                onChange={(e) => setSelectedAttendanceDate(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 outline-none"
              />
              <p className="text-xs text-gray-500 mt-1">
                空白の場合は本日の日付になります
              </p>
            </div>
          </div>
        </div>

        {/* 打刻ボタン */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <div className="grid grid-cols-2 gap-4 sm:gap-6">
            <button
              onClick={handleCheckIn}
              disabled={checkedIn || loading || !selectedLocation}
              className="bg-green-600 hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white font-bold py-4 px-6 rounded-lg transition text-lg"
            >
              {loading ? '処理中...' : '出勤'}
            </button>
            <button
              onClick={handleCheckOut}
              disabled={!checkedIn || loading}
              className="bg-red-600 hover:bg-red-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white font-bold py-4 px-6 rounded-lg transition text-lg"
            >
              {loading ? '処理中...' : '退勤'}
            </button>
          </div>

          {/* ステータス */}
          <div className="mt-6 p-4 rounded-lg bg-gray-100 text-center">
            {checkedIn ? (
              <p className="text-green-700 font-semibold text-lg">✓ 出勤中</p>
            ) : (
              <p className="text-red-700 font-semibold text-lg">✗ 退勤済み</p>
            )}
          </div>
        </div>

        {/* 勤務記録 */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">勤務記録</h2>

          {records.length === 0 ? (
            <div className="text-center py-8 text-gray-500">記録がありません</div>
          ) : (
            <>
              {/* デスクトップビュー（テーブル） */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b-2 border-gray-300">
                      <th className="text-left py-2 px-2 font-semibold text-gray-700">日付</th>
                      <th className="text-left py-2 px-2 font-semibold text-gray-700">出勤</th>
                      <th className="text-left py-2 px-2 font-semibold text-gray-700">退勤</th>
                      <th className="text-left py-2 px-2 font-semibold text-gray-700">勤務時間</th>
                      <th className="text-left py-2 px-2 font-semibold text-gray-700">場所</th>
                      <th className="text-left py-2 px-2 font-semibold text-gray-700">操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    {records.map((record) => (
                      <tr key={record.id} className="border-b border-gray-200 hover:bg-gray-50">
                        <td className="py-3 px-2 text-gray-900">{record.date}</td>
                        <td className="py-3 px-2 text-gray-700">{formatTime(record.checkinTime)}</td>
                        <td className="py-3 px-2 text-gray-700">{formatTime(record.checkoutTime)}</td>
                        <td className="py-3 px-2 text-gray-700">
                          {calculateWorkHours(record.checkinTime, record.checkoutTime)}h
                        </td>
                        <td className="py-3 px-2 text-gray-700 text-xs">{record.location || '-'}</td>
                        <td className="py-3 px-2 space-x-2">
                          <button
                            onClick={() => {
                              // Set date for punch-in
                              setSelectedAttendanceDate(record.date);
                              // Scroll to punch-in section
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                            }}
                            className="text-green-600 hover:text-green-800 text-xs font-semibold"
                          >
                            打刻
                          </button>
                          <button
                            onClick={() => openEditDialog(record)}
                            className="text-blue-600 hover:text-blue-800 text-xs font-semibold"
                          >
                            編集
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* モバイルビュー（カード） */}
              <div className="md:hidden space-y-3">
                {records.map((record) => (
                  <div
                    key={record.id}
                    className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition"
                  >
                    <div className="flex justify-between items-start mb-3">
                      <div className="text-lg font-bold text-gray-900">{record.date}</div>
                      <div className="space-x-2 flex">
                        <button
                          onClick={() => {
                            setSelectedAttendanceDate(record.date);
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className="text-green-600 hover:text-green-800 text-sm font-semibold px-2 py-1 bg-green-50 rounded"
                        >
                          打刻
                        </button>
                        <button
                          onClick={() => openEditDialog(record)}
                          className="text-blue-600 hover:text-blue-800 text-sm font-semibold px-2 py-1 bg-blue-50 rounded"
                        >
                          編集
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-gray-600">出勤:</span>
                        <span className="font-semibold text-gray-900">
                          {formatTime(record.checkinTime)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">退勤:</span>
                        <span className="font-semibold text-gray-900">
                          {formatTime(record.checkoutTime)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">勤務時間:</span>
                        <span className="font-semibold text-gray-900">
                          {calculateWorkHours(record.checkinTime, record.checkoutTime)}h
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">場所:</span>
                        <span className="font-semibold text-gray-900">
                          {record.location || '-'}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Edit Dialog */}
        {editingRecord && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-lg p-6 max-w-md w-full mx-4">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                {editingRecord.date} の勤怠を編集
              </h3>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    出勤時刻
                  </label>
                  <input
                    type="time"
                    value={editCheckin.substring(0, 5)}
                    onChange={(e) => setEditCheckin(e.target.value ? `${e.target.value}:00` : '')}
                    className="w-full px-3 py-3 border-2 border-gray-300 rounded text-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                  />
                  <p className="text-xs text-gray-500 mt-1">タップして時間を選択</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    退勤時刻
                  </label>
                  <input
                    type="time"
                    value={editCheckout.substring(0, 5)}
                    onChange={(e) => setEditCheckout(e.target.value ? `${e.target.value}:00` : '')}
                    className="w-full px-3 py-3 border-2 border-gray-300 rounded text-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                  />
                  <p className="text-xs text-gray-500 mt-1">タップして時間を選択</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    勤務場所
                  </label>
                  <select
                    value={editLocation}
                    onChange={(e) => setEditLocation(e.target.value)}
                    className="w-full px-3 py-3 border-2 border-gray-300 rounded text-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                  >
                    <option value="">選択してください</option>
                    <option value="川口倉庫">川口倉庫</option>
                    <option value="板橋事務所">板橋事務所</option>
                  </select>
                </div>
              </div>

              <div className="flex gap-3 mt-6">
                <button
                  onClick={closeEditDialog}
                  className="flex-1 px-4 py-3 bg-gray-200 text-gray-700 rounded font-semibold hover:bg-gray-300 transition"
                >
                  キャンセル
                </button>
                <button
                  onClick={handleEditSubmit}
                  className="flex-1 px-4 py-3 bg-blue-600 text-white rounded font-semibold hover:bg-blue-700 transition"
                >
                  保存
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 休み希望 */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">休み希望</h2>
          <p className="text-sm text-gray-500 mb-4">
            対象期間: {periodStart} 〜 {calculatePeriodEnd(periodStart)}
          </p>

          {leaveError && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg mb-4">
              {leaveError}
            </div>
          )}
          {leaveSuccess && (
            <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded-lg mb-4">
              {leaveSuccess}
            </div>
          )}
          {approvalNotification && (
            <div className="bg-blue-100 border border-blue-400 text-blue-700 px-4 py-3 rounded-lg mb-4">
              {approvalNotification}
            </div>
          )}

          {/* Month tabs */}
          <div className="flex gap-1 mb-6 overflow-x-auto pb-2 border-b border-gray-200">
            {Array.from({ length: 12 }, (_, i) => {
              const today = new Date();
              const year = today.getFullYear();
              const month = ((today.getMonth() + i) % 12) + 1;
              const yearOffset = Math.floor((today.getMonth() + i) / 12);
              const monthKey = `${year + yearOffset}-${String(month).padStart(2, '0')}`;
              return (
                <button
                  key={monthKey}
                  onClick={() => setSelectedMonth(monthKey)}
                  className={`px-4 py-2 rounded text-sm font-medium whitespace-nowrap transition ${
                    selectedMonth === monthKey
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {month}月
                </button>
              );
            })}
          </div>

          {/* Calendar grid */}
          <div className="grid grid-cols-7 gap-1 mb-4">
            {['日', '月', '火', '水', '木', '金', '土'].map((d) => (
              <div
                key={d}
                className="text-center text-xs font-semibold text-gray-500 py-1"
              >
                {d}
              </div>
            ))}

            {/* Date cells for selected month */}
            {selectedMonth && (() => {
              const [year, month] = selectedMonth.split('-').map(Number);
              const daysInMonth = new Date(year, month, 0).getDate();
              const firstDay = new Date(year, month - 1, 1).getDay();
              const allDates: (string | null)[] = [
                ...Array(firstDay).fill(null),
                ...Array.from({ length: daysInMonth }, (_, i) =>
                  `${year}-${String(month).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`
                ),
              ];

              return allDates.map((date, idx) => {
                if (!date) return <div key={`empty-${idx}`} />;

                const isSelected = selectedDates.has(date);
                const dayNum = parseInt(date.split('-')[2], 10);
                const dayOfWeek = getDayOfWeek(date);
                const holiday = isHoliday(date);
                const isWeekend = dayOfWeek === 0 || dayOfWeek === 6 || holiday;
                const isInPeriod =
                  (date >= periodStart && date <= calculatePeriodEnd(periodStart)) ||
                  (date >= periodStart);

                return (
                  <button
                    key={date}
                    onClick={() => handleDateToggle(date)}
                    className={`
                      py-2 rounded text-sm font-medium transition relative
                      ${
                        isSelected
                          ? 'bg-yellow-400 text-yellow-900 font-bold'
                          : isWeekend
                          ? isInPeriod
                            ? 'bg-red-100 text-red-700 hover:bg-red-200'
                            : 'bg-red-50 text-red-400'
                          : isInPeriod
                          ? 'bg-blue-50 text-gray-700 hover:bg-gray-200'
                          : 'bg-gray-50 text-gray-400'
                      }
                    `}
                  >
                    {dayNum}
                    {holiday && (
                      <div className="absolute top-0 right-1 text-xs text-red-600 font-bold">
                        祝
                      </div>
                    )}
                  </button>
                );
              });
            })()}
          </div>

          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-500 font-semibold">{selectedDates.size}日 選択中</p>
            <button
              onClick={handleLeaveSubmit}
              disabled={leaveLoading || selectedDates.size === 0}
              className="bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition"
            >
              {leaveLoading ? '送信中...' : '送信'}
            </button>
          </div>

          {/* Confirmation Dialog */}
          {showConfirmDialog && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
              <div className="bg-white rounded-lg shadow-lg p-6 max-w-md">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">休み希望の確認</h3>
                <p className="text-gray-700 mb-4">
                  <span className="font-semibold">対象期間</span>: {periodStart} 〜 {calculatePeriodEnd(periodStart)}
                </p>
                <p className="text-gray-700 mb-6">
                  <span className="font-semibold">選択日数</span>: {selectedDates.size}日
                </p>
                <div className="bg-gray-50 p-4 rounded mb-6 max-h-40 overflow-y-auto">
                  <p className="text-sm text-gray-600 mb-2">選択された日付:</p>
                  <div className="flex flex-wrap gap-2">
                    {Array.from(selectedDates)
                      .sort()
                      .map((date) => (
                        <span key={date} className="bg-yellow-100 text-yellow-800 px-2 py-1 rounded text-sm">
                          {date}
                        </span>
                      ))}
                  </div>
                </div>
                <p className="text-gray-700 mb-6 font-semibold">
                  この内容で送信しますか？
                </p>
                <div className="flex gap-3">
                  <button
                    onClick={() => setShowConfirmDialog(false)}
                    className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded hover:bg-gray-300 transition"
                  >
                    キャンセル
                  </button>
                  <button
                    onClick={confirmLeaveSubmit}
                    disabled={leaveLoading}
                    className="flex-1 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:bg-gray-400 transition"
                  >
                    {leaveLoading ? '送信中...' : '送信'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
