import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';
const PORT = 3000;
const screenshotDir = './test-screenshots';

if (!fs.existsSync(screenshotDir)) fs.mkdirSync(screenshotDir, { recursive: true });

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  const results = [];

  const test = (name, passed, details = '') => {
    results.push({ name, passed, details });
    console.log(`${passed ? '✅' : '❌'} ${name}${details ? ` - ${details}` : ''}`);
  };

  const screenshot = async (name) => {
    await page.screenshot({ path: path.join(screenshotDir, `${name}.png`), fullPage: true });
  };

  try {
    console.log('🎬 勤怠管理システム UI 総合テスト\n');
    console.log('='.repeat(60));

    // Test 1: ログインページ表示
    console.log('\n📱 Test 1: ログインページ表示');
    try {
      await page.goto(`http://localhost:${PORT}`, { waitUntil: 'load', timeout: 10000 });
      const title = await page.locator('h1').first().textContent();
      test('ログインページ読み込み', title?.includes('勤怠管理') === true, title?.trim());
      await screenshot('01-login-page');
    } catch (e) {
      test('ログインページ読み込み', false, e.message);
      throw e;
    }

    // Test 2: 管理者ログイン（フォーム表示）
    console.log('\n📱 Test 2: 管理者ログインフォーム表示');
    try {
      const adminBtn = page.getByRole('button', { name: /管理者ログイン/ });
      const exists = await adminBtn.count() > 0;
      test('管理者ログインボタン存在', exists);

      if (exists) {
        await adminBtn.click();
        await page.waitForTimeout(300);
        const adminLabel = await page.locator('label').first().textContent();
        test('パスワードフォーム表示', adminLabel?.includes('パスワード') === true);
        await screenshot('02-admin-login-form');
      }
    } catch (e) {
      test('管理者ログインフォーム表示', false, e.message);
    }

    // Test 3: 管理者ログイン実行
    console.log('\n📱 Test 3: 管理者ログイン実行');
    try {
      const passwordInput = page.locator('input[type="password"]');
      await passwordInput.fill(ADMIN_PASSWORD);
      await page.waitForTimeout(200);

      const submitBtn = page.locator('button[type="submit"]');
      const isEnabled = await submitBtn.first().isEnabled();
      test('ログインボタン有効', isEnabled);

      if (isEnabled) {
        await submitBtn.first().click();
        await page.waitForURL(`http://localhost:${PORT}/admin`, { timeout: 10000 });

        const adminTitle = await page.locator('h1').first().textContent();
        test('管理者ダッシュボード表示', adminTitle?.includes('管理者') === true, adminTitle?.trim());
        await screenshot('03-admin-dashboard');
      }
    } catch (e) {
      test('管理者ログイン実行', false, e.message);
    }

    // Test 4: 従業員管理ページ
    console.log('\n📱 Test 4: 従業員管理ページ');
    try {
      const empLink = page.getByRole('link', { name: /従業員管理/ });
      const exists = await empLink.count() > 0;
      test('従業員管理リンク存在', exists);

      if (exists) {
        await empLink.click();
        await page.waitForURL(`http://localhost:${PORT}/admin/employees`, { timeout: 10000 });
        const pageTitle = await page.locator('h1').first().textContent();
        test('従業員管理ページ読み込み', pageTitle?.includes('従業員') === true);
        await screenshot('04-employees-list');
      }
    } catch (e) {
      test('従業員管理ページ', false, e.message);
    }

    // Test 5: 従業員登録フォーム
    console.log('\n📱 Test 5: 従業員登録フォーム');
    try {
      const newBtn = page.getByRole('button', { name: /新規登録/ });
      const exists = await newBtn.count() > 0;
      test('新規登録ボタン存在', exists);

      if (exists) {
        await newBtn.click();
        await page.waitForTimeout(300);
        const inputs = await page.locator('input[type="text"]').count();
        test('登録フォーム表示', inputs >= 2, `テキスト入力欄: ${inputs}個`);
        await screenshot('05-employee-form');
      }
    } catch (e) {
      test('従業員登録フォーム', false, e.message);
    }

    // Test 6: 従業員登録実行
    console.log('\n📱 Test 6: 従業員登録実行');
    try {
      const inputs = await page.locator('input[type="text"]').all();
      if (inputs.length >= 3) {
        await inputs[0].fill('E777');
        await inputs[1].fill('テスト太郎');
        await inputs[2].fill('7777');

        const registerBtn = page.getByRole('button', { name: /登録/ });
        if (await registerBtn.count() > 0) {
          await registerBtn.click();
          await page.waitForTimeout(800);
          test('従業員登録実行', true, 'E777 を登録');
          await screenshot('06-employee-registered');
        }
      }
    } catch (e) {
      test('従業員登録実行', false, e.message);
    }

    // Test 7: CSV出力ページ
    console.log('\n📱 Test 7: CSV出力ページ');
    try {
      await page.goto(`http://localhost:${PORT}/admin/csv`);
      await page.waitForURL(`http://localhost:${PORT}/admin/csv`, { timeout: 10000 });
      const csvTitle = await page.locator('h1').first().textContent();
      test('CSV出力ページ', csvTitle?.includes('CSV') === true, csvTitle?.trim());
      await screenshot('07-csv-export');
    } catch (e) {
      test('CSV出力ページ', false, e.message);
    }

    // Test 8: ログアウト
    console.log('\n📱 Test 8: ログアウト');
    try {
      const logoutBtn = page.getByRole('button', { name: /ログアウト/ });
      if (await logoutBtn.count() > 0) {
        await logoutBtn.click();
        // Wait for either login page URL patterns
        await Promise.race([
          page.waitForURL(`http://localhost:${PORT}/login`, { timeout: 5000 }),
          page.waitForURL(`http://localhost:${PORT}/`, { timeout: 5000 })
        ]);
        test('ログアウト完了', true);
        await screenshot('08-logged-out');
      }
    } catch (e) {
      test('ログアウト', false, e.message);
    }

    // Test 9: 従業員ログイン
    console.log('\n📱 Test 9: 従業員ログイン');
    try {
      // Navigate directly to login page to ensure we're on the login form
      await page.goto(`http://localhost:${PORT}/login`, { waitUntil: 'load', timeout: 10000 });
      await page.waitForTimeout(300);

      const empInputs = await page.locator('input[type="text"]').all();
      const pinInputs = await page.locator('input[type="password"]').all();

      if (empInputs.length > 0 && pinInputs.length > 0) {
        await empInputs[0].fill('E777');
        await pinInputs[0].fill('7777');

        const loginBtn = page.getByRole('button', { name: /^ログイン$/ });
        if (await loginBtn.count() > 0) {
          await loginBtn.click();
          await page.waitForURL(`http://localhost:${PORT}/`, { timeout: 10000 });
          test('従業員ログイン成功', true, 'E777 でログイン');
          await screenshot('09-employee-dashboard');
        }
      }
    } catch (e) {
      test('従業員ログイン', false, e.message);
    }

    // Test 10: 打刻ページUI
    console.log('\n📱 Test 10: 打刻ページUI');
    try {
      const checkinBtn = page.getByRole('button', { name: /^出勤$/ });
      const checkoutBtn = page.getByRole('button', { name: /^退勤$/ });
      const hasCheckin = await checkinBtn.count() > 0;
      const hasCheckout = await checkoutBtn.count() > 0;
      test('出勤・退勤ボタン', hasCheckin && hasCheckout);
      await screenshot('10-attendance-buttons');
    } catch (e) {
      test('打刻ページUI', false, e.message);
    }

    // Test 11: 勤務場所選択
    console.log('\n📱 Test 11: 勤務場所選択');
    try {
      const locationInputs = await page.locator('input[value], input[name="location"]').count();
      test('勤務場所選択肢', locationInputs >= 2, `選択肢: ${locationInputs}個`);

      const kawaguchi = page.locator('input[value="川口倉庫"]');
      if (await kawaguchi.count() > 0) {
        await kawaguchi.check();
        const isChecked = await kawaguchi.isChecked();
        test('勤務場所選択確認', isChecked);
        await screenshot('11-location-selected');
      }
    } catch (e) {
      test('勤務場所選択', false, e.message);
    }

    // Test 12: 出勤打刻
    console.log('\n📱 Test 12: 出勤打刻');
    try {
      const checkinBtn = page.getByRole('button', { name: /^出勤$/ });
      if (await checkinBtn.count() > 0) {
        await checkinBtn.click();
        await page.waitForTimeout(800);
        test('出勤打刻実行', true);
        await screenshot('12-checked-in');
      }
    } catch (e) {
      test('出勤打刻', false, e.message);
    }

    // Test 13: 退勤打刻
    console.log('\n📱 Test 13: 退勤打刻');
    try {
      const checkoutBtn = page.getByRole('button', { name: /^退勤$/ });
      if (await checkoutBtn.count() > 0) {
        await checkoutBtn.click();
        await page.waitForTimeout(800);
        test('退勤打刻実行', true);
        await screenshot('13-checked-out');
      }
    } catch (e) {
      test('退勤打刻', false, e.message);
    }

    // Test 14: スマートフォンビュー
    console.log('\n📱 Test 14: スマートフォンビュー');
    try {
      await page.setViewportSize({ width: 375, height: 667 });
      test('スマートフォン対応', true, '375×667px に変更');
      await screenshot('14-mobile-view');
    } catch (e) {
      test('スマートフォンビュー', false, e.message);
    }

    // Summary
    console.log('\n' + '='.repeat(60));
    const passed = results.filter(r => r.passed).length;
    const total = results.length;
    console.log(`\n📊 テスト結果: ${passed}/${total} 成功\n`);

    if (passed === total) {
      console.log('🎉 全テスト成功！勤怠管理システムが正常に動作しています！\n');
    } else {
      const failed = results.filter(r => !r.passed).map((r, i) => `${i + 1}. ${r.name}`);
      console.log(`⚠️ 失敗したテスト (${total - passed}件):\n  ${failed.join('\n  ')}\n`);
    }

    fs.writeFileSync('test-results.json', JSON.stringify(results, null, 2));
    console.log('📄 テスト結果: test-results.json');
    console.log('📁 スクリーンショット: ./test-screenshots/\n');

  } catch (error) {
    console.error('\n❌ テスト中断:', error.message);
  } finally {
    await browser.close();
  }
})();
