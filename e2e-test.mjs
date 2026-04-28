import { chromium } from 'playwright';

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  try {
    console.log('🧪 E2E テスト開始');

    // 1. ログインページへアクセス
    console.log('\n1️⃣ ログインページにアクセス');
    await page.goto('http://localhost:3000');
    const title = await page.textContent('h1');
    console.log(`   タイトル: ${title}`);

    // 2. 従業員ログイン（テスト用）
    console.log('\n2️⃣ 従業員登録テスト（管理者ログインで実施）');
    
    // 管理者ログインボタンをクリック
    await page.getByRole('button', { name: /管理者ログイン/ }).click();
    await page.waitForTimeout(500);

    // パスワード入力
    await page.fill('input[type="password"]', process.env.ADMIN_PASSWORD || 'admin123');
    
    // ログインボタンをクリック
    await page.getByRole('button', { name: /ログイン/ }).click();
    await page.waitForURL('**/admin');
    console.log('   ✓ 管理者ログイン成功');

    // 3. 従業員管理ページへ
    console.log('\n3️⃣ 従業員管理ページへ');
    await page.getByRole('link', { name: /従業員管理/ }).click();
    await page.waitForURL('**/admin/employees');
    console.log('   ✓ 従業員管理ページに移動');

    // 4. テスト従業員を登録
    console.log('\n4️⃣ テスト従業員を登録');
    await page.getByRole('button', { name: /新規登録/ }).click();
    await page.fill('input[placeholder="E001"]', 'E001');
    await page.fill('input[placeholder="山田太郎"]', '山田太郎');
    await page.fill('input[placeholder="1234"]', '1234');
    await page.getByRole('button', { name: /登録/ }).click();
    await page.waitForTimeout(1000);
    console.log('   ✓ テスト従業員を登録');

    // 5. ログアウト
    console.log('\n5️⃣ ログアウト');
    await page.getByRole('button', { name: /ログアウト/ }).click();
    await page.waitForURL('**/login');
    console.log('   ✓ ログアウト成功');

    // 6. 従業員でログイン
    console.log('\n6️⃣ 従業員（E001）でログイン');
    await page.fill('input[placeholder="例: E001"]', 'E001');
    await page.fill('input[placeholder="0000"]', '1234');
    await page.getByRole('button', { name: /^ログイン$/ }).click();
    await page.waitForURL('**/');
    console.log('   ✓ 従業員ログイン成功');

    // 7. 勤務場所を選択して出勤
    console.log('\n7️⃣ 出勤を打刻（勤務場所: 川口倉庫）');
    await page.check('input[value="川口倉庫"]');
    await page.getByRole('button', { name: /^出勤$/ }).click();
    await page.waitForTimeout(1000);
    const statusAfterCheckin = await page.textContent('[data-testid="status"]');
    console.log(`   ステータス: ${statusAfterCheckin?.trim()}`);

    // 8. 退勤
    console.log('\n8️⃣ 退勤を打刻');
    await page.getByRole('button', { name: /^退勤$/ }).click();
    await page.waitForTimeout(1000);
    const statusAfterCheckout = await page.textContent('[data-testid="status"]');
    console.log(`   ステータス: ${statusAfterCheckout?.trim()}`);

    console.log('\n✅ すべてのテストが完了しました！');

  } catch (error) {
    console.error('\n❌ テスト失敗:', error.message);
    process.exit(1);
  } finally {
    await browser.close();
  }
})();
