'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

interface Employee {
  id: number;
  employeeNo: string;
  name: string;
  isActive: number;
}

export default function CSVPage() {
  const router = useRouter();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [month, setMonth] = useState<string>('');
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>('');
  const [error, setError] = useState('');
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
    if (isAuthorized) {
      fetchEmployees();
    }
  }, [isAuthorized]);

  const fetchEmployees = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/employees');
      if (res.status === 401 || res.status === 403) {
        router.push('/login');
        return;
      }
      const data = await res.json();
      setEmployees(data.filter((e: Employee) => e.isActive));
    } catch (error) {
      setError('従業員情報の取得に失敗しました');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!selectedEmployeeId) {
      setError('従業員を選択してください');
      return;
    }

    setExporting(true);
    try {
      const url = `/api/admin/csv?month=${month}&employeeId=${selectedEmployeeId}`;
      const res = await fetch(url);

      if (!res.ok) {
        const data = await res.json();
        setError(data.error || 'CSV出力に失敗しました');
        return;
      }

      const blob = await res.blob();
      const downloadUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = downloadUrl;
      a.download = `勤怠記録_${month}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(downloadUrl);
    } catch (error) {
      setError('ネットワークエラーが発生しました');
      console.error(error);
    } finally {
      setExporting(false);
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
        <div className="max-w-4xl mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold text-gray-900">CSV出力</h1>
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
        {/* 戻るボタン */}
        <div className="mb-6">
          <Link
            href="/admin"
            className="text-blue-600 hover:text-blue-800 font-medium"
          >
            ← ダッシュボードに戻る
          </Link>
        </div>

        {/* 出力フォーム */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-6">CSV出力設定</h2>

          {error && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg mb-6">
              {error}
            </div>
          )}

          <form onSubmit={handleExport} className="space-y-6">
            <div>
              <label htmlFor="month" className="block text-sm font-medium text-gray-700 mb-2">
                対象月
              </label>
              <input
                id="month"
                type="month"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>

            <div>
              <label htmlFor="employee" className="block text-sm font-medium text-gray-700 mb-2">
                従業員を選択
              </label>
              {loading ? (
                <div className="text-gray-500">読み込み中...</div>
              ) : (
                <select
                  id="employee"
                  value={selectedEmployeeId}
                  onChange={(e) => setSelectedEmployeeId(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 outline-none"
                >
                  <option value="">選択してください</option>
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.name} ({emp.employeeNo})
                    </option>
                  ))}
                </select>
              )}
            </div>

            <button
              type="submit"
              disabled={exporting || !selectedEmployeeId || loading}
              className="w-full bg-green-600 text-white font-semibold py-3 rounded hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition"
            >
              {exporting ? 'ダウンロード中...' : 'CSV出力'}
            </button>
          </form>

          {/* 説明 */}
          <div className="mt-8 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <h3 className="font-semibold text-blue-900 mb-2">CSV出力について</h3>
            <ul className="text-sm text-blue-800 space-y-1">
              <li>• 対象月の勤務記録がCSV形式でダウンロードされます</li>
              <li>• 勤怠時間は休憩1時間を差し引いた値です</li>
              <li>• ファイルはUTF-8形式で保存されます</li>
              <li>• Excelで開くことができます</li>
            </ul>
          </div>
        </div>
      </main>
    </div>
  );
}
