import { chromium } from 'playwright';

(async () => {
  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();

  console.log('🧪 シフト表UI テスト\n');
  console.log('='.repeat(60));

  try {
    // 管理者ログイン
    console.log('1️⃣ 管理者ログイン');
    await page.goto('http://localhost:3000/login');
    await page.locator('button:has-text("管理者ログイン")').click();
    await page.waitForTimeout(500);
    await page.locator('input[type="password"]').fill('admin123');

    await Promise.all([
      page.waitForResponse(res => res.url().includes('/api/auth/admin-login')),
      page.locator('button:has-text("管理者ログイン")').click()
    ]);

    await page.waitForURL('http://localhost:3000/admin');
    console.log('✓ 管理者ログイン完了');

    // シフト表ページへ
    console.log('\n2️⃣ シフト表ページへ移動');
    await page.goto('http://localhost:3000/admin/shift');
    await page.waitForTimeout(2000);

    // テーブルが表示されているか確認
    const table = await page.locator('table').isVisible();
    console.log(`テーブル表示: ${table}`);

    if (table) {
      // テーブルの行数確認
      const rows = await page.locator('tbody tr').all();
      console.log(`従業員数: ${rows.length}`);

      // セル内容を確認
      const firstCell = await page.locator('tbody tr:first-child td:nth-child(5)').textContent();
      console.log(`サンプルセル内容: ${firstCell}`);

      console.log('\n✅ シフト表が正常に表示されています！');
    } else {
      console.log('⚠️ テーブルが表示されていません');
    }

    // スクリーンショット
    await page.screenshot({ path: './shift-table-test.png', fullPage: true });
    console.log('\n📸 スクリーンショット: shift-table-test.png');

  } catch (e) {
    console.log(`❌ エラー: ${e.message}`);
  }

  await page.waitForTimeout(2000);
  await browser.close();
})();
