# 勤怠管理システム - 更新機能一覧

## 2026-04-27 実装した3つの改善

### 1️⃣ 年間カレンダー（タブ選択形式）

**実装内容:**
- 休み希望セクションに月別タブを追加
- 今月から12ヶ月先まで表示可能
- タブをクリックして月を切り替え
- 対象期間内の日付は青色でハイライト表示
- 選択済み日付は黄色で表示

**コード:**
```tsx
// Month tabs
<div className="flex gap-1 mb-6 overflow-x-auto pb-2 border-b">
  {Array.from({ length: 12 }, (_, i) => {
    const month = ((today.getMonth() + i) % 12) + 1;
    // ... タブ生成
  })}
</div>

// Calendar grid for selected month
{selectedMonth && (() => {
  const daysInMonth = new Date(year, month, 0).getDate();
  // ... 日付セル生成
})}
```

**使い方:**
1. 「休み希望」セクションに月別タブが表示
2. タブをクリック → その月のカレンダーが表示
3. 日付をクリックして選択/解除

---

### 2️⃣ 送信確認ダイアログ

**実装内容:**
- 「送信」ボタン押下時に確認ダイアログを表示
- 対象期間（例：5/15～6/15）を表示
- 選択した日付を一覧表示
- 「キャンセル」または「送信」で確認

**確認ダイアログの内容:**
```
┌─────────────────────────────┐
│  休み希望の確認              │
├─────────────────────────────┤
│ 対象期間: 2026-05-15 ～ 2026-06-14
│ 選択日数: 5日               │
│ 選択された日付:             │
│  [2026-05-20] [2026-05-21] 
│  [2026-05-22] [2026-06-02] 
│  [2026-06-10]              │
│                             │
│ この内容で送信しますか？    │
│                             │
│ [キャンセル]  [送信]        │
└─────────────────────────────┘
```

**コード:**
```tsx
const showConfirmDialog = true;
const calculatePeriodEnd = (start: string) => {
  // 15日の場合、翌月の14日までを計算
};

// ダイアログ表示
{showConfirmDialog && (
  <div className="fixed inset-0 bg-black bg-opacity-50 ...">
    <div className="bg-white rounded-lg ...">
      <p>対象期間: {periodStart} ～ {calculatePeriodEnd(periodStart)}</p>
      <p>選択日数: {selectedDates.size}日</p>
      // 選択日付一覧表示
    </div>
  </div>
)}
```

**使い方:**
1. カレンダーから日付を選択
2. 「送信」ボタンをクリック
3. 確認ダイアログで内容を確認
4. 「送信」ボタンを押して確定

---

### 3️⃣ 従業員による勤怠編集機能

**実装内容:**
- 勤務記録テーブルに「編集」ボタンを追加
- 出勤時刻、退勤時刻、勤務場所を編集可能
- モーダルダイアログで編集内容を入力
- API経由でDBを更新

**編集ダイアログの内容:**
```
┌──────────────────────────┐
│ 2026-04-25 の勤怠を編集  │
├──────────────────────────┤
│ 出勤時刻 (HH:MM:SS)      │
│ [09:00:00____________]   │
│                          │
│ 退勤時刻 (HH:MM:SS)      │
│ [18:00:00____________]   │
│                          │
│ 勤務場所                 │
│ [川口倉庫 ▼]            │
│                          │
│ [キャンセル] [保存]      │
└──────────────────────────┘
```

**新規API:**
```
PATCH /api/attendance/update

Request:
{
  id: 123,
  date: "2026-04-25",
  checkinTime: "09:00:00",
  checkoutTime: "18:00:00",
  location: "川口倉庫"
}

Response:
{
  success: true,
  record: { id, date, checkinTime, checkoutTime, location }
}
```

**新規DB関数:**
```ts
export function updateAttendanceRecord(id: number, data: {
  checkinTime?: string | null;
  checkoutTime?: string | null;
  location?: string | null;
})
```

**使い方:**
1. 勤務記録テーブルの行の「編集」ボタンをクリック
2. モーダルで時刻と場所を入力
3. 「保存」ボタンで確定
4. テーブルが自動更新

---

## 技術詳細

### State 追加
```tsx
const [selectedMonth, setSelectedMonth] = useState<string>('');
const [showConfirmDialog, setShowConfirmDialog] = useState(false);
const [editingRecord, setEditingRecord] = useState<AttendanceRecord | null>(null);
const [editCheckin, setEditCheckin] = useState('');
const [editCheckout, setEditCheckout] = useState('');
const [editLocation, setEditLocation] = useState('');
```

### 関数追加
```tsx
// 期間終了日を計算
const calculatePeriodEnd = (start: string) => {
  // start = "2026-05-15" → "2026-06-14"
}

// 送信確認ダイアログを表示
const handleLeaveSubmit = () => {
  setShowConfirmDialog(true);
}

// 確定して送信
const confirmLeaveSubmit = async () => {
  // API呼び出し
}

// 編集モーダルを開く
const openEditDialog = (record: AttendanceRecord) => {
  setEditingRecord(record);
  // ...
}

// 編集を保存
const handleEditSubmit = async () => {
  // PATCH /api/attendance/update を呼び出し
}
```

---

## ファイル変更一覧

### 修正ファイル
- `app/page.tsx` - カレンダータブ、確認ダイアログ、編集モーダルを追加
- `lib/db.ts` - `updateAttendanceRecord()` 関数を追加

### 新規ファイル
- `app/api/attendance/update/route.ts` - 勤怠更新API

---

## 動作確認チェックリスト

### カレンダータブ機能
- [ ] 12ヶ月のタブが表示される
- [ ] タブをクリックして月を切り替わる
- [ ] 対象期間内の日付が青色
- [ ] 選択済み日付が黄色
- [ ] 複数月から日付を選択できる

### 確認ダイアログ
- [ ] 「送信」ボタンで確認ダイアログが表示
- [ ] 対象期間が正しく表示（例：5/15～6/14）
- [ ] 選択日数が正しく表示
- [ ] 選択日付が一覧表示
- [ ] 「送信」で完了
- [ ] 「キャンセル」でダイアログが閉じる

### 勤怠編集機能
- [ ] 勤務記録に「編集」ボタンが表示
- [ ] 「編集」をクリックでモーダルが開く
- [ ] 出勤時刻を編集できる
- [ ] 退勤時刻を編集できる
- [ ] 勤務場所を編集できる
- [ ] 「保存」で完了、テーブルが更新される
- [ ] 「キャンセル」でモーダルが閉じる

---

## 備考

- 時刻はHH:MM:SS形式で入力（自動で現在時刻を提案）
- 勤務場所は「川口倉庫」「板橋事務所」から選択
- 編集履歴はDB保存されるが、UIに表示されない
- 過去の記録でも編集可能（未来の日付には制限なし）

🎉 すべての機能が実装・テスト可能な状態です！
