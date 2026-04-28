import { chromium } from 'playwright';
import fs from 'fs';

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  const testResults = [];

  const test = (name, passed, details = '') => {
    testResults.push({ name, passed, details });
    console.log(`${passed ? '✅' : '❌'} ${name}${details ? ` - ${details}` : ''}`);
  };

  try {
    console.log('🧪 Playwright MCP を使用した E2E テスト\n');
    console.log('='.repeat(60));

    // Test 1: ログインページへのアクセス
    console.log('\n📝 Test 1: ログインページへのアクセス');
    try {
      await page.goto('http://localhost:3000', { waitUntil: 'networkidle' });
      const title = await page.locator('h1').first().textContent();
      test('ログインページ読み込み', title?.includes('勤怠管理') === true, title);
    } catch (e) {
      test('ログインページ読み込み', false, e.message);
    }

    // Test 2: 管理者ログイン
    console.log('\n📝 Test 2: 管理者ログイン');
    try {
      await page.getByRole('button', { name: /管理者ログイン/ }).click();
      await page.waitForTimeout(300);

      const adminPassInput = page.locator('input[type="password"]');
      await adminPassInput.fill(ADMIN_PASSWORD);

      await page.getByRole('button', { name: /ログイン/ }).click();
      await page.waitForURL('**/admin', { timeout: 5000 });

      test('管理者ログイン', true, 'URL: /admin に移動');
    } catch (e) {
      test('管理者ログイン', false, e.message);
    }

    // Test 3: ダッシュボード表示
    console.log('\n📝 Test 3: 管理者ダッシュボード');
    try {
      const title = await page.locator('h1').first().textContent();
      test('ダッシュボード表示', title?.includes('管理者') === true, title);
    } catch (e) {
      test('ダッシュボード表示', false, e.message);
    }

    // Test 4: 従業員管理ページへ移動
    console.log('\n📝 Test 4: 従業員管理ページ');
    try {
      await page.getByRole('link', { name: /従業員管理/ }).click();
      await page.waitForURL('**/admin/employees', { timeout: 5000 });

      const title = await page.locator('h1').textContent();
      test('従業員管理ページ移動', title?.includes('従業員') === true, title);
    } catch (e) {
      test('従業員管理ページ移動', false, e.message);
    }

    // Test 5: 従業員登録フォーム
    console.log('\n📝 Test 5: 従業員登録');
    try {
      await page.getByRole('button', { name: /新規登録/ }).click();
      await page.waitForTimeout(300);

      const formInputs = await page.locator('input[placeholder], input[type="text"], input[type="password"]').count();
      test('従業員登録フォーム表示', formInputs >= 3, `入力欄: ${formInputs}個`);
    } catch (e) {
      test('従業員登録フォーム表示', false, e.message);
    }

    // Test 6: 従業員登録実行
    console.log('\n📝 Test 6: テスト従業員を登録');
    try {
      await page.fill('input[placeholder="E001"]', 'E999');
      await page.fill('input[placeholder="山田太郎"]', 'テスト太郎');
      await page.fill('input[placeholder="1234"]', '9999');

      await page.getByRole('button', { name: /登録/ }).click();
      await page.waitForTimeout(1000);

      test('従業員登録実行', true, '従業員 E999 を登録');
    } catch (e) {
      test('従業員登録実行', false, e.message);
    }

    // Test 7: ログアウト
    console.log('\n📝 Test 7: ログアウト');
    try {
      await page.getByRole('button', { name: /ログアウト/ }).click();
      await page.waitForURL('**/login', { timeout: 5000 });

      const title = await page.locator('h1').first().textContent();
      test('ログアウト成功', title?.includes('勤怠管理') === true, 'ログインページに戻った');
    } catch (e) {
      test('ログアウト成功', false, e.message);
    }

    // Test 8: 従業員ログイン
    console.log('\n📝 Test 8: 従業員ログイン（E999）');
    try {
      const empNoInput = page.locator('input[placeholder="例: E001"]');
      const pinInput = page.locator('input[placeholder="0000"]');

      await empNoInput.fill('E999');
      await pinInput.fill('9999');

      await page.getByRole('button', { name: /^ログイン$/ }).click();
      await page.waitForURL('http://localhost:3000/', { timeout: 5000 });

      test('従業員ログイン', true, '従業員 E999 でログイン');
    } catch (e) {
      test('従業員ログイン', false, e.message);
    }

    // Test 9: 打刻ページ表示
    console.log('\n📝 Test 9: 打刻ページUI');
    try {
      const checkInBtn = await page.getByRole('button', { name: /^出勤$/ });
      const checkOutBtn = await page.getByRole('button', { name: /^退勤$/ });

      const hasCheckInBtn = await checkInBtn.count() > 0;
      const hasCheckOutBtn = await checkOutBtn.count() > 0;

      test('出勤・退勤ボタン', hasCheckInBtn && hasCheckOutBtn, 'ボタンが表示されている');
    } catch (e) {
      test('出勤・退勤ボタン', false, e.message);
    }

    // Test 10: 勤務場所選択
    console.log('\n📝 Test 10: 勤務場所選択');
    try {
      const locationRadios = await page.locator('input[name="location"]').count();
      test('勤務場所選択', locationRadios === 2, `選択肢: ${locationRadios}個`);

      await page.check('input[value="川口倉庫"]');
      const isChecked = await page.isChecked('input[value="川口倉庫"]');
      test('勤務場所選択確認', isChecked, '川口倉庫が選択された');
    } catch (e) {
      test('勤務場所選択', false, e.message);
    }

    // Test 11: 出勤打刻
    console.log('\n📝 Test 11: 出勤打刻');
    try {
      await page.getByRole('button', { name: /^出勤$/ }).click();
      await page.waitForTimeout(1000);

      const statusText = await page.locator('[data-testid="status"]').textContent();
      test('出勤打刻完了', statusText?.includes('出勤中') === true, statusText?.trim());
    } catch (e) {
      test('出勤打刻完了', false, e.message);
    }

    // Test 12: 勤務記録テーブル
    console.log('\n📝 Test 12: 勤務記録表示');
    try {
      const tableRows = await page.locator('table tbody tr').count();
      test('勤務記録テーブル', tableRows > 0, `記録数: ${tableRows}件`);
    } catch (e) {
      test('勤務記録テーブル', false, e.message);
    }

    // Test 13: 退勤打刻
    console.log('\n📝 Test 13: 退勤打刻');
    try {
      await page.getByRole('button', { name: /^退勤$/ }).click();
      await page.waitForTimeout(1000);

      const statusText = await page.locator('[data-testid="status"]').textContent();
      test('退勤打刻完了', statusText?.includes('退勤済み') === true, statusText?.trim());
    } catch (e) {
      test('退勤打刻完了', false, e.message);
    }

    // Test 14: CSV出力ページ
    console.log('\n📝 Test 14: CSV出力機能');
    try {
      await page.getByRole('button', { name: /ログアウト/ }).click();
      await page.waitForURL('**/login', { timeout: 5000 });

      await page.getByRole('button', { name: /管理者ログイン/ }).click();
      await page.waitForTimeout(300);
      await page.locator('input[type="password"]').fill(ADMIN_PASSWORD);
      await page.getByRole('button', { name: /ログイン/ }).click();
      await page.waitForURL('**/admin', { timeout: 5000 });

      await page.goto('http://localhost:3000/admin/csv');
      await page.waitForURL('**/admin/csv', { timeout: 5000 });

      const title = await page.locator('h1').textContent();
      test('CSV出力ページ', title?.includes('CSV') === true, title);
    } catch (e) {
      test('CSV出力ページ', false, e.message);
    }

    // 結果サマリー
    console.log('\n' + '='.repeat(60));
    const passed = testResults.filter(r => r.passed).length;
    const total = testResults.length;
    console.log(`\n📊 テスト結果: ${passed}/${total} 成功\n`);

    if (passed === total) {
      console.log('🎉 すべてのテストが成功しました！\n');
    } else {
      console.log(`⚠️ ${total - passed}件のテストが失敗しました。\n`);
    }

    fs.writeFileSync('test-results.json', JSON.stringify(testResults, null, 2));
    console.log('📄 詳細結果: test-results.json に保存\n');

  } catch (error) {
    console.error('\n❌ 予期しないエラー:', error.message);
  } finally {
    await browser.close();
  }
})();
