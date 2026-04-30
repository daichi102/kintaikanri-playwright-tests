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

interface ConfirmDialog {
  isOpen: boolean;
  employeeId: number | null;
  employeeName: string;
}

export default function EmployeesPage() {
  const router = useRouter();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialog>({
    isOpen: false,
    employeeId: null,
    employeeName: '',
  });
  const [formData, setFormData] = useState({
    employeeNo: '',
    name: '',
    pin: '',
  });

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
      fetchEmployees();
    } catch {
      router.push('/login');
    }
  };

  useEffect(() => {
    if (isAuthorized) {
      fetchEmployees();
    }
  }, []);

  const fetchEmployees = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/employees');
      if (res.status === 401 || res.status === 403) {
        router.push('/login');
        return;
      }
      const data = await res.json();
      setEmployees(data);
    } catch (error) {
      setError('従業員情報の取得に失敗しました');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!formData.employeeNo || !formData.name || !formData.pin) {
      setError('すべてのフィールドを入力してください');
      return;
    }

    if (formData.pin.length !== 4 || !/^\d+$/.test(formData.pin)) {
      setError('PINは4桁の数字である必要があります');
      return;
    }

    try {
      const res = await fetch('/api/admin/employees', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      if (!res.ok) {
        const data = await res.json();
        setError(data.error || '登録に失敗しました');
        return;
      }

      setFormData({ employeeNo: '', name: '', pin: '' });
      setShowForm(false);
      await fetchEmployees();
    } catch (error) {
      setError('ネットワークエラーが発生しました');
      console.error(error);
    }
  };

  const handleDeleteClick = (employeeId: number, employeeName: string) => {
    setConfirmDialog({
      isOpen: true,
      employeeId,
      employeeName,
    });
  };

  const handleConfirmDelete = async () => {
    if (!confirmDialog.employeeId) return;

    setDeleting(true);
    setError('');

    try {
      const res = await fetch(`/api/admin/employees/${confirmDialog.employeeId}`, {
        method: 'DELETE',
      });

      if (!res.ok) {
        const data = await res.json();
        setError(data.error || '削除に失敗しました');
      } else {
        await fetchEmployees();
      }
    } catch (error) {
      setError('ネットワークエラーが発生しました');
      console.error(error);
    } finally {
      setDeleting(false);
      setConfirmDialog({
        isOpen: false,
        employeeId: null,
        employeeName: '',
      });
    }
  };

  const handleCancelDelete = () => {
    setConfirmDialog({
      isOpen: false,
      employeeId: null,
      employeeName: '',
    });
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
          <h1 className="text-2xl font-bold text-gray-900">従業員管理</h1>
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
        {/* 戻るボタン */}
        <div className="mb-6">
          <Link
            href="/admin"
            className="text-blue-600 hover:text-blue-800 font-medium"
          >
            ← ダッシュボードに戻る
          </Link>
        </div>

        {/* エラーメッセージ */}
        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg mb-6">
            {error}
          </div>
        )}

        {/* 新規登録フォーム */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <button
            onClick={() => setShowForm(!showForm)}
            className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition mb-4"
          >
            {showForm ? 'キャンセル' : '新規登録'}
          </button>

          {showForm && (
            <form onSubmit={handleSubmit} className="space-y-4 mt-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  従業員番号
                </label>
                <input
                  type="text"
                  value={formData.employeeNo}
                  onChange={(e) =>
                    setFormData({ ...formData, employeeNo: e.target.value })
                  }
                  placeholder="E001"
                  className="w-full px-4 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  名前
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  placeholder="山田太郎"
                  className="w-full px-4 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  PIN（4桁）
                </label>
                <input
                  type="password"
                  value={formData.pin}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      pin: e.target.value.slice(0, 4),
                    })
                  }
                  placeholder="1234"
                  maxLength={4}
                  className="w-full px-4 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>

              <button
                type="submit"
                className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 transition"
              >
                登録
              </button>
            </form>
          )}
        </div>

        {/* 従業員一覧 */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">従業員一覧</h2>

          {loading ? (
            <div className="text-center py-8 text-gray-500">読み込み中...</div>
          ) : employees.length === 0 ? (
            <div className="text-center py-8 text-gray-500">従業員が登録されていません</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b-2 border-gray-300">
                    <th className="text-left py-2 px-2 font-semibold text-gray-700">従業員番号</th>
                    <th className="text-left py-2 px-2 font-semibold text-gray-700">名前</th>
                    <th className="text-left py-2 px-2 font-semibold text-gray-700">ステータス</th>
                    <th className="text-center py-2 px-2 font-semibold text-gray-700">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {employees.map((emp) => (
                    <tr key={emp.id} className="border-b border-gray-200 hover:bg-gray-50">
                      <td className="py-3 px-2 text-gray-900 font-medium">{emp.employeeNo}</td>
                      <td className="py-3 px-2 text-gray-700">{emp.name}</td>
                      <td className="py-3 px-2">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-semibold ${
                            emp.isActive
                              ? 'bg-green-100 text-green-800'
                              : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {emp.isActive ? '有効' : '無効'}
                        </span>
                      </td>
                      <td className="py-3 px-2 text-center">
                        <button
                          onClick={() => handleDeleteClick(emp.id, emp.name)}
                          className="bg-red-600 text-white px-3 py-1 rounded text-xs hover:bg-red-700 transition"
                        >
                          削除
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      {/* 削除確認ダイアログ */}
      {confirmDialog.isOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-lg p-6 max-w-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">従業員を削除しますか？</h2>
            <p className="text-gray-700 mb-6">
              従業員「<span className="font-semibold">{confirmDialog.employeeName}</span>」を削除します。この操作は取り消せません。
            </p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={handleCancelDelete}
                disabled={deleting}
                className="px-4 py-2 border border-gray-300 rounded text-gray-700 hover:bg-gray-50 transition disabled:opacity-50"
              >
                キャンセル
              </button>
              <button
                onClick={handleConfirmDelete}
                disabled={deleting}
                className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 transition disabled:opacity-50"
              >
                {deleting ? '削除中...' : '削除'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
