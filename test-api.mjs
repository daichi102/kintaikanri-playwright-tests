import { chromium } from 'playwright';

(async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext();
  const page = await context.newPage();

  console.log('🔍 API レスポンス確認\n');

  try {
    // 管理者ログイン
    console.log('1️⃣ 管理者ログイン');
    await page.goto('http://localhost:3000/login');
    await page.locator('button:has-text("管理者ログイン")').click();
    await page.waitForTimeout(500);
    await page.locator('input[type="password"]').fill('admin123');
    await page.locator('button:has-text("管理者ログイン")').click();
    await page.waitForURL('http://localhost:3000/admin');
    console.log('✓ 管理者ログイン完了');

    // API を直接呼び出し
    console.log('\n2️⃣ API レスポンス取得');
    const response = await page.evaluate(() => 
      fetch('/api/admin/shift-table?month=2026-04')
        .then(r => r.json())
    );

    console.log('レスポンス:');
    console.log(JSON.stringify(response, null, 2));

  } catch (e) {
    console.log(`❌ エラー: ${e.message}`);
  }

  await browser.close();
})();
