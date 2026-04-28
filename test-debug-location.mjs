import { chromium } from 'playwright';

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';
const PORT = 3000;

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    console.log('🧪 ロケーション選択デバッグ\n');

    // Admin login and create fresh employee
    console.log('ステップ 1: 管理者ログイン');
    await page.goto(`http://localhost:${PORT}/login`, { waitUntil: 'load' });

    await page.getByRole('button', { name: /管理者ログイン/ }).click();
    await page.waitForTimeout(300);
    await page.locator('input[type="password"]').fill(ADMIN_PASSWORD);
    await page.getByRole('button', { name: /^管理者ログイン$/ }).click();
    await page.waitForURL(`http://localhost:${PORT}/admin`, { timeout: 10000 });

    // Create fresh employee with unique ID
    const empNo = `E${Date.now().toString().slice(-3)}`;
    const pin = '5555';
    const createRes = await page.context().request.post(`http://localhost:${PORT}/api/admin/employees`, {
      data: {
        employeeNo: empNo,
        name: 'テストユーザー',
        pin: pin
      }
    });
    console.log(`✓ 従業員 ${empNo} を作成 (status: ${createRes.status()})`);

    // Logout and login as employee
    console.log('\nステップ 2: 従業員としてログイン');
    const logoutBtn = page.getByRole('button', { name: /ログアウト/ });
    if (await logoutBtn.count() > 0) {
      await logoutBtn.click();
      await page.waitForURL(`http://localhost:${PORT}/login`, { timeout: 10000 });
    }

    await page.goto(`http://localhost:${PORT}/login`, { waitUntil: 'load' });
    await page.waitForTimeout(300);

    const empInputs = await page.locator('input[type="text"]').all();
    const pinInputs = await page.locator('input[type="password"]').all();

    if (empInputs.length > 0 && pinInputs.length > 0) {
      await empInputs[0].fill(empNo);
      await pinInputs[0].fill(pin);

      const loginBtn = page.getByRole('button', { name: /^ログイン$/ });
      await loginBtn.click();
      await page.waitForURL(`http://localhost:${PORT}/`, { timeout: 10000 });
      console.log(`✓ ${empNo} でログイン完了`);
    }

    // Step 3: Debug page state
    console.log('\nステップ 3: ページ要素確認');
    let pageContent = await page.locator('body').textContent();
    console.log(`ページテキスト (最初の200文字): ${pageContent.substring(0, 200)}`);

    const buttons = await page.locator('button').allTextContents();
    const visibleButtons = buttons.filter(b => b.trim());
    console.log(`ボタン: ${visibleButtons.join(', ')}`);

    const inputs = await page.locator('input').all();
    console.log(`入力欄数: ${inputs.length}`);
    for (let i = 0; i < Math.min(inputs.length, 5); i++) {
      const type = await inputs[i].getAttribute('type');
      const value = await inputs[i].getAttribute('value');
      console.log(`  Input ${i}: type=${type}, value=${value}`);
    }

    // Step 4: Select location and check page state after
    console.log('\nステップ 4: ロケーション選択');
    const locationInputs = await page.locator('input[value="川口倉庫"]').all();
    console.log(`ロケーション入力欄: ${locationInputs.length}個`);

    if (locationInputs.length > 0) {
      await locationInputs[0].check();
      console.log('✓ 川口倉庫を選択');
      await page.waitForTimeout(500);

      // Check page after location selection
      console.log('\nロケーション選択後のページ状態:');
      const buttonsAfter = await page.locator('button').allTextContents();
      const visibleButtonsAfter = buttonsAfter.filter(b => b.trim());
      console.log(`ボタン: ${visibleButtonsAfter.join(', ')}`);

      const checkinBtn = page.getByRole('button', { name: /^出勤$/ });
      console.log(`出勤ボタン: ${await checkinBtn.count()}個`);

      // Check all elements
      const allText = await page.locator('*').allTextContents();
      if (allText.some(t => t.includes('出勤'))) {
        console.log('✓ ページに「出勤」テキストが存在');
      } else {
        console.log('✗ ページに「出勤」テキストが見つかりません');
      }
    }

  } catch (error) {
    console.error('\n❌ エラー:', error.message);
  } finally {
    await browser.close();
  }
})();
