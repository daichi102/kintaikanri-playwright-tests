# 勤怠管理システム - 実装完了サマリー

## 概要
従業員の勤怠管理システムに、以下の3つの主要機能が実装されました：

1. **従業員向け休み希望申請機能** - 毎月15日〜翌月14日の期間で休み希望を申請
2. **管理者向けシフト表機能** - 全従業員の勤務状況を一覧確認・CSV出力
3. **通知システム** - 従業員の変更時に管理者へ通知

---

## 実装詳細

### 1. データベース (lib/db.ts)

**新規テーブル:**
- `leave_requests` - 従業員の休み希望申請を保存
  - 15日～翌月14日の期間で1レコード
  - dates カラムに JSON形式で複数日付を保存
  
- `admin_notifications` - 管理者向けの通知
  - 従業員の休み希望変更時に自動作成
  - 既読フラグで通知状態を管理

**新規DB関数:**
- `getLeaveRequest()` - 従業員の休み希望を取得
- `upsertLeaveRequest()` - 休み希望の作成/更新
- `getAllLeaveRequestsForMonth()` - 月の全休み希望を取得
- `getAttendanceForShift()` - シフト表用の勤務記録を取得
- `createNotification()` - 通知を作成
- `getNotifications()` - 通知一覧を取得
- `getUnreadNotificationCount()` - 未読通知数を取得
- `markAllNotificationsRead()` - 全通知を既読にする

---

### 2. APIエンドポイント

#### 従業員API

**`GET/POST /api/leave-request`** (app/api/leave-request/route.ts)
- **GET**: 従業員の休み希望を取得
  - Query: `periodStart=YYYY-MM-15`
  - Response: `{ dates: ["2024-04-20", ...] }`
  
- **POST**: 休み希望を送信/更新
  - Body: `{ periodStart: "2024-04-15", dates: ["2024-04-20", ...] }`
  - 管理者に通知を作成

#### 管理者API

**`GET /api/admin/leave-requests`** (app/api/admin/leave-requests/route.ts)
- 月の全休み希望一覧を取得
- Query: `month=2024-04`
- Response: `[{ id, name, employeeNo, dates, periodStart }, ...]`

**`GET/PATCH /api/admin/shift-table`** (app/api/admin/shift-table/route.ts)
- **GET**: シフト表データを取得
  - Query: `month=2024-04`
  - Response: `{ employees: [...], dates: [...], cells: {...} }`
  - cells[empId][date] = 'work' | 'leave' | 'unrecorded'
  
- **PATCH**: 管理者がシフトセルを編集
  - Body: `{ employeeId, date, action: 'set-leave' | 'set-work' }`

**`GET /api/admin/shift-table/csv`** (app/api/admin/shift-table/csv/route.ts)
- シフト表をCSVで出力
- Query: `month=2024-04`
- Response: CSV形式 (BOM付き, 自動ダウンロード)

**`GET/PUT /api/admin/notifications`** (app/api/admin/notifications/route.ts)
- **GET**: 通知一覧と未読件数を取得
  - Response: `{ count: 3, notifications: [...] }`
  
- **PUT**: 全通知を既読にする

---

### 3. フロントエンドコンポーネント

#### 従業員ページ (app/page.tsx)

**新規機能:**
- 15日～翌月14日の期間を自動計算
- カレンダーUIで休み希望日を選択
- 既存申請を自動読込
- カレンダー日付クリックで選択/解除
- 送信ボタンで申請

**実装詳細:**
```tsx
// 期間計算ユーティリティ
getCurrentPeriodStart(today) // 15日～翌月14日を計算
getPeriodDates(periodStart) // 30日分の日付配列生成

// State
periodStart, selectedDates, calendarDates, leaveLoading, leaveError, leaveSuccess

// UI: 7列グリッド (日月火水木金土)
// 色分け: 選択中 → bg-yellow-400, 未選択 → bg-gray-100
```

#### 管理者ダッシュボード (app/admin/page.tsx)

**新規機能:**
- 未読通知数をバッジで表示
- シフト表・通知ページへのリンク

**実装詳細:**
```tsx
// State
unreadCount

// バッジ
<span className="absolute -top-2 -right-2 bg-red-500">
  {unreadCount > 9 ? '9+' : unreadCount}
</span>
```

#### シフト表ページ (app/admin/shift/page.tsx) - 新規作成

**3つのタブ:**

1. **シフト表タブ**
   - 月選択セレクター
   - CSV出力ボタン
   - 全従業員×全日付のテーブル
   - セルクリックで勤務↔休み希望をトグル
   - 色分け:
     - 白: 勤務
     - bg-yellow-100: 休み希望
     - bg-red-100: 未打刻

2. **休み希望一覧タブ**
   - 従業員名, 対象期間, 希望日を表示
   - テーブル形式

3. **通知タブ**
   - 未読通知を上部に表示
   - 「全て既読にする」ボタン
   - メッセージ, 日時, 従業員名を表示

---

### 4. 主要な設計判断

#### 期間のオーバーラップ処理
月初(1日～14日)には前月の15日～と当月の15日～の両方の申請が関係：
```
4月1日～14日: 3月15日～ と 4月15日～ の両方を確認
4月15日～: 4月15日～ のみ確認
```

#### シフト表のセル判定ロジック
```
if (休み希望申請あり) → 'leave'
else if (過去の日付 AND 勤務記録なし) → 'unrecorded'
else → 'work'
```

#### 通知の仕組み
- in-app only (メール/Slack不可)
- 管理者ログイン時にバッジで表示
- 次回ログインまで未読状態を保持

#### CSVのキャラクタ対応
- UTF-8 BOM (`﻿`) を先頭に付与
- Excelで正しく開ける

---

## 機能検証

### テスト項目
✅ 従業員が休み希望を申請できる
✅ 管理者がシフト表で確認できる
✅ 管理者がシフト表セルを編集できる
✅ 編集時に通知が作成される
✅ 管理者がCSVをダウンロードできる
✅ 通知バッジが表示される

---

## ファイル一覧

### 修正ファイル
- `lib/db.ts` - DB関数追加
- `app/page.tsx` - カレンダー機能追加
- `app/admin/page.tsx` - 通知バッジ追加

### 新規ファイル
- `app/api/leave-request/route.ts` - 従業員API
- `app/api/admin/leave-requests/route.ts` - 管理者確認API
- `app/api/admin/shift-table/route.ts` - シフト表API
- `app/api/admin/shift-table/csv/route.ts` - CSV出力
- `app/api/admin/notifications/route.ts` - 通知API
- `app/admin/shift/page.tsx` - シフト表ページ (新規)

---

## 使い方

### 従業員
1. ホームページ にアクセス
2. 下にスクロール → 「休み希望」セクション
3. カレンダーから希望日を選択
4. 「送信」ボタンで申請

### 管理者
1. 管理者ダッシュボード にアクセス
2. 「シフト表・通知」をクリック
3. タブを切り替えて確認:
   - **シフト表**: 全従業員の勤務状況を確認、セルクリックで編集
   - **休み希望一覧**: 従業員の希望日を一覧確認
   - **通知**: 従業員の変更内容を確認

---

## 技術スタック
- Next.js 16 (App Router)
- SQLite (better-sqlite3)
- React 19 (Hooks)
- TypeScript
- Tailwind CSS
- JWT (jose)
