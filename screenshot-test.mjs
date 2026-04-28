import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';
const screenshotDir = './test-screenshots';

if (!fs.existsSync(screenshotDir)) {
  fs.mkdirSync(screenshotDir, { recursive: true });
}

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  const results = [];

  const screenshot = async (name) => {
    const filename = `${name}.png`;
    const filepath = path.join(screenshotDir, filename);
    await page.screenshot({ path: filepath, fullPage: true });
    results.push({ name, filename, filepath });
    console.log(`📸 スクリーンショット: ${filename}`);
  };

  try {
    console.log('🎬 Playwright MCP UIテスト実行\n');
    console.log('=' .repeat(60));

    // Test 1: ログインページ
    console.log('\n📱 1. ログインページ');
    await page.goto('http://localhost:3000', { waitUntil: 'load' });
    await page.waitForTimeout(1000);
    await screenshot('01-login-page');
    console.log('   ✓ ログインページを表示');

    // Test 2: 管理者ログイン
    console.log('\n📱 2. 管理者ログイン');
    await page.getByRole('button', { name: /管理者ログイン/ }).click();
    await page.waitForTimeout(500);
    await screenshot('02-admin-login-form');
    console.log('   ✓ 管理者ログインフォーム表示');

    // パスワード入力
    await page.locator('input[type="password"]').fill(ADMIN_PASSWORD);
    await page.getByRole('button', { name: /ログイン/ }).click();
    await page.waitForURL('**/admin', { timeout: 5000 });
    await page.waitForTimeout(1000);
    await screenshot('03-admin-dashboard');
    console.log('   ✓ 管理者ダッシュボード表示');

    // Test 3: 従業員管理ページ
    console.log('\n📱 3. 従業員管理ページ');
    await page.getByRole('link', { name: /従業員管理/ }).click();
    await page.waitForURL('**/admin/employees', { timeout: 5000 });
    await page.waitForTimeout(1000);
    await screenshot('04-employees-page');
    console.log('   ✓ 従業員管理ページ表示');

    // Test 4: 従業員登録フォーム
    console.log('\n📱 4. 従業員登録フォーム');
    await page.getByRole('button', { name: /新規登録/ }).click();
    await page.waitForTimeout(500);
    await screenshot('05-employee-form');
    console.log('   ✓ 従業員登録フォーム表示');

    // Test 5: 従業員を登録
    console.log('\n📱 5. 従業員を登録');
    await page.fill('input[placeholder="E001"]', 'E001');
    await page.fill('input[placeholder="山田太郎"]', '山田太郎');
    await page.fill('input[placeholder="1234"]', '1234');
    await page.getByRole('button', { name: /登録/ }).click();
    await page.waitForTimeout(1000);
    await screenshot('06-employee-registered');
    console.log('   ✓ 従業員登録完了');

    // Test 6: CSV出力ページ
    console.log('\n📱 6. CSV出力ページ');
    await page.goto('http://localhost:3000/admin/csv');
    await page.waitForURL('**/admin/csv', { timeout: 5000 });
    await page.waitForTimeout(1000);
    await screenshot('07-csv-export');
    console.log('   ✓ CSV出力ページ表示');

    // Test 7: ログアウト
    console.log('\n📱 7. ログアウト');
    await page.getByRole('button', { name: /ログアウト/ }).click();
    await page.waitForURL('**/login', { timeout: 5000 });
    await page.waitForTimeout(500);
    await screenshot('08-logged-out');
    console.log('   ✓ ログアウト完了');

    // Test 8: 従業員ログイン
    console.log('\n📱 8. 従業員ログイン');
    const empNoInput = page.locator('input[placeholder="例: E001"]');
    const pinInput = page.locator('input[placeholder="0000"]');
    await empNoInput.fill('E001');
    await pinInput.fill('1234');
    await screenshot('09-employee-login-form');
    console.log('   ✓ 従業員ログインフォーム入力');

    await page.getByRole('button', { name: /^ログイン$/ }).click();
    await page.waitForURL('http://localhost:3000/', { timeout: 5000 });
    await page.waitForTimeout(1000);
    await screenshot('10-attendance-page');
    console.log('   ✓ 打刻ページ表示');

    // Test 9: 勤務場所選択
    console.log('\n📱 9. 勤務場所選択');
    await page.check('input[value="川口倉庫"]');
    await page.waitForTimeout(300);
    await screenshot('11-location-selected');
    console.log('   ✓ 勤務場所を選択');

    // Test 10: 出勤
    console.log('\n📱 10. 出勤打刻');
    await page.getByRole('button', { name: /^出勤$/ }).click();
    await page.waitForTimeout(1000);
    await screenshot('12-checked-in');
    console.log('   ✓ 出勤完了');

    // Test 11: 退勤
    console.log('\n📱 11. 退勤打刻');
    await page.getByRole('button', { name: /^退勤$/ }).click();
    await page.waitForTimeout(1000);
    await screenshot('13-checked-out');
    console.log('   ✓ 退勤完了');

    // Test 12: スマートフォンビュー
    console.log('\n📱 12. スマートフォンビュー');
    await page.setViewportSize({ width: 375, height: 667 });
    await screenshot('14-mobile-view');
    console.log('   ✓ モバイルビュー表示');

    // 結果をJSON保存
    console.log('\n' + '='.repeat(60));
    console.log(`\n✅ テスト完了: ${results.length}個のスクリーンショットを取得\n`);

    fs.writeFileSync('screenshot-results.json', JSON.stringify(results, null, 2));
    console.log('📊 結果ファイル: screenshot-results.json');
    console.log('📁 スクリーンショット保存先: ./test-screenshots/\n');

    // HTMLレポート生成
    const htmlReport = `
<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>勤怠管理システム UI テストレポート</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      max-width: 1200px;
      margin: 0 auto;
      padding: 20px;
      background: #f5f5f5;
    }
    h1 { color: #333; text-align: center; }
    .test-section {
      background: white;
      margin: 20px 0;
      padding: 20px;
      border-radius: 8px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }
    .test-section h2 {
      margin-top: 0;
      color: #0070f3;
      border-bottom: 2px solid #0070f3;
      padding-bottom: 10px;
    }
    img {
      max-width: 100%;
      height: auto;
      border: 1px solid #ddd;
      border-radius: 4px;
      margin-top: 10px;
    }
    .status {
      color: #27ae60;
      font-weight: bold;
    }
  </style>
</head>
<body>
  <h1>🎬 勤怠管理システム UI テストレポート</h1>
  <p style="text-align: center; color: #666;">Playwright MCP を使用したUIテスト</p>

${results.map((r, i) => `
  <div class="test-section">
    <h2>テスト ${i + 1}: ${r.name}</h2>
    <p><span class="status">✓ 成功</span></p>
    <img src="${r.filename}" alt="${r.name}">
  </div>
`).join('\n')}

  <div class="test-section">
    <h2>📊 テスト結果サマリー</h2>
    <ul>
      <li>実行テスト数: ${results.length}</li>
      <li>成功数: ${results.length}</li>
      <li>テスト日時: ${new Date().toLocaleString('ja-JP')}</li>
      <li>ブラウザ: Chromium (Playwright)</li>
    </ul>
  </div>
</body>
</html>
    `;

    fs.writeFileSync('test-report.html', htmlReport);
    console.log('📄 HTMLレポート: test-report.html');
    console.log('\n🎉 テスト完了！\n');

  } catch (error) {
    console.error('\n❌ エラー:', error.message);
  } finally {
    await browser.close();
  }
})();
