import { chromium } from 'playwright';

(async () => {
  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();

  // ネットワークリクエストをログ
  page.on('response', response => {
    if (response.url().includes('/api')) {
      console.log(`${response.status()} ${response.url()}`);
    }
  });

  console.log('🔍 デバッグ: シフト表ページ\n');

  try {
    // 管理者ログイン（パスワード）
    console.log('1️⃣ 管理者ログイン');
    await page.goto('http://localhost:3000/login', { waitUntil: 'load' });
    await page.locator('button:has-text("管理者ログイン")').click();
    await page.waitForTimeout(500);

    const passwordInput = await page.locator('input[type="password"]').isVisible();
    console.log(`パスワード入力フィールド表示: ${passwordInput}`);

    if (passwordInput) {
      await page.locator('input[type="password"]').fill('admin123');
      await Promise.all([
        page.waitForResponse(res => res.url().includes('/api/auth/admin-login')),
        page.locator('button:has-text("管理者ログイン")').click()
      ]);
      console.log('✓ 管理者ログイン実行');
    }

    // シフト表ページ移動
    console.log('\n2️⃣ シフト表ページ移動');
    await page.goto('http://localhost:3000/admin/shift', { waitUntil: 'load' });

    // ページのテキストを確認
    const pageText = await page.textContent('body');
    console.log('ページ内容 (最初の 300 文字):');
    console.log(pageText?.substring(0, 300));

    // エラーメッセージを確認
    const errorDiv = await page.locator('text=シフトデータの取得に失敗しました').isVisible();
    console.log(`\nエラーメッセージ表示: ${errorDiv}`);

  } catch (e) {
    console.log(`❌ エラー: ${e.message}`);
  }

  await page.waitForTimeout(3000);
  await browser.close();
})();
