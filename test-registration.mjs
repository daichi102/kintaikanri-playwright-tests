import { chromium } from 'playwright';

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';
const PORT = 3000;

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    console.log('🧪 従業員登録テスト\n');

    // Step 1: Admin login
    console.log('ステップ 1: 管理者ログイン');
    await page.goto(`http://localhost:${PORT}/login`, { waitUntil: 'load' });

    await page.getByRole('button', { name: /管理者ログイン/ }).click();
    await page.waitForTimeout(300);

    await page.locator('input[type="password"]').fill(ADMIN_PASSWORD);
    await page.locator('button[type="submit"]').first().click();

    await page.waitForURL(`http://localhost:${PORT}/admin`, { timeout: 10000 });
    console.log('✓ 管理者ダッシュボードロード完了');

    // Step 2: Go to employees page
    console.log('\nステップ 2: 従業員管理ページへ移動');
    await page.getByRole('link', { name: /従業員管理/ }).click();
    await page.waitForURL(`http://localhost:${PORT}/admin/employees`, { timeout: 10000 });
    console.log('✓ 従業員管理ページロード完了');

    // Step 3: Click new employee button
    console.log('\nステップ 3: 新規登録フォーム表示');
    const newBtn = page.getByRole('button', { name: /新規登録/ });
    if (await newBtn.count() > 0) {
      await newBtn.click();
      await page.waitForTimeout(500);
      console.log('✓ 登録フォームが表示されました');

      // Step 4: Fill form
      console.log('\nステップ 4: フォーム入力');
      const inputs = await page.locator('input[type="text"]').all();
      console.log(`  入力欄数: ${inputs.length}`);

      if (inputs.length >= 3) {
        // Get visible text inputs
        const visibleInputs = [];
        for (const input of inputs) {
          if (await input.isVisible()) {
            visibleInputs.push(input);
          }
        }
        console.log(`  表示されている入力欄: ${visibleInputs.length}個`);

        if (visibleInputs.length >= 2) {
          await visibleInputs[0].fill('E888');
          console.log('  ✓ 従業員番号: E888');

          await visibleInputs[1].fill('テスト太郎');
          console.log('  ✓ 名前: テスト太郎');

          // Find PIN input
          const pinInputs = await page.locator('input[placeholder*="1234"]').all();
          if (pinInputs.length > 0) {
            await pinInputs[0].fill('8888');
            console.log('  ✓ PIN: 8888');
          }
        }
      }

      // Step 5: Submit
      console.log('\nステップ 5: 登録実行');
      const registerBtn = page.getByRole('button', { name: /登録/ });
      if (await registerBtn.count() > 0) {
        await registerBtn.click();
        await page.waitForTimeout(2000);
        console.log('✓ 登録完了');

        // Check if employee is in list
        const pageText = await page.locator('body').textContent();
        if (pageText.includes('E888')) {
          console.log('✓ E888 が従業員リストに表示されました');
        } else {
          console.log('✗ E888 が従業員リストに表示されていません');
        }
      } else {
        console.log('✗ 登録ボタンが見つかりません');
      }
    } else {
      console.log('✗ 新規登録ボタンが見つかりません');
    }

  } catch (error) {
    console.error('\n❌ エラー:', error.message);
  } finally {
    await browser.close();
  }
})();
