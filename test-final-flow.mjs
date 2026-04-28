import { chromium } from 'playwright';

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';
const PORT = 3000;

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    console.log('🎬 最終フロー統合テスト\n');
    console.log('='.repeat(60));

    // 1. Admin login and create employee
    console.log('\n📱 フェーズ 1: 従業員を作成');
    await page.goto(`http://localhost:${PORT}/login`, { waitUntil: 'load' });

    await page.getByRole('button', { name: /管理者ログイン/ }).click();
    await page.waitForTimeout(300);
    await page.locator('input[type="password"]').fill(ADMIN_PASSWORD);
    await page.getByRole('button', { name: /^管理者ログイン$/ }).click();
    await page.waitForURL(`http://localhost:${PORT}/admin`, { timeout: 10000 });
    console.log('✓ 管理者でログイン');

    // Create employee via API
    const createRes = await page.context().request.post(`http://localhost:${PORT}/api/admin/employees`, {
      data: {
        employeeNo: 'E999',
        name: 'テストユーザー',
        pin: '9999'
      }
    });
    console.log(`✓ 従業員 E999 をAPI経由で作成 (status: ${createRes.status()})`);

    // 2. Logout and login as employee
    console.log('\n📱 フェーズ 2: 従業員としてログイン');

    // Find and click logout button
    const logoutBtn = page.getByRole('button', { name: /ログアウト/ });
    if (await logoutBtn.count() > 0) {
      await logoutBtn.click();
      await page.waitForURL(`http://localhost:${PORT}/login`, { timeout: 10000 });
      console.log('✓ ログアウト完了');
    }

    // Ensure we're on clean login page
    await page.goto(`http://localhost:${PORT}/login`, { waitUntil: 'load' });
    await page.waitForTimeout(300);

    // Check what's on the page
    const empInputs = await page.locator('input[type="text"]').all();
    const pinInputs = await page.locator('input[type="password"]').all();
    console.log(`  入力欄: テキスト=${empInputs.length}個, パスワード=${pinInputs.length}個`);

    if (empInputs.length > 0 && pinInputs.length > 0) {
      await empInputs[0].fill('E999');
      await pinInputs[0].fill('9999');
      console.log('✓ 認証情報を入力 (E999/9999)');

      const loginBtn = page.getByRole('button', { name: /^ログイン$/ });
      if (await loginBtn.count() > 0) {
        await loginBtn.click();
        console.log('✓ ログインボタンをクリック');

        try {
          await page.waitForURL(`http://localhost:${PORT}/`, { timeout: 10000 });
          console.log('✓ ホームページへのリダイレクト完了');

          // 3. Test punch in/out
          console.log('\n📱 フェーズ 3: 打刻機能テスト');

          // Select location first
          const locationInputs = await page.locator('input[value="川口倉庫"]').all();
          if (locationInputs.length > 0) {
            await locationInputs[0].check();
            console.log('✓ 勤務場所を選択 (川口倉庫)');
            await page.waitForTimeout(300);
          }

          // Check for punch buttons
          const checkinBtn = page.getByRole('button', { name: /^出勤$/ });
          const checkoutBtn = page.getByRole('button', { name: /^退勤$/ });

          if (await checkinBtn.count() > 0 && await checkoutBtn.count() > 0) {
            console.log('✓ 出勤・退勤ボタンが見つかりました');

            // Check if buttons are enabled
            const checkinEnabled = await checkinBtn.first().isEnabled();
            const checkoutEnabled = await checkoutBtn.first().isEnabled();
            console.log(`  ボタン状態: 出勤=${checkinEnabled}, 退勤=${checkoutEnabled}`);

            if (checkinEnabled) {
              // Test punch in
              await checkinBtn.first().click();
              await page.waitForTimeout(1000);
              console.log('✓ 出勤をクリック');

              // Test punch out
              const checkoutBtn2 = page.getByRole('button', { name: /^退勤$/ });
              if (await checkoutBtn2.first().isEnabled()) {
                await checkoutBtn2.first().click();
                await page.waitForTimeout(1000);
                console.log('✓ 退勤をクリック');
              }
            } else {
              console.log('✗ 出勤ボタンが有効になっていません');
            }
          } else {
            console.log(`✗ ボタンが見つかりません: 出勤=${await checkinBtn.count()}, 退勤=${await checkoutBtn.count()}`);
          }
        } catch (e) {
          console.log(`✗ ホームページへのリダイレクト失敗: ${e.message}`);
          const currentUrl = page.url();
          const pageTitle = await page.locator('h1').first().textContent();
          console.log(`  現在のURL: ${currentUrl}, ページタイトル: ${pageTitle}`);
        }
      }
    } else {
      console.log(`✗ ログインフォームが見つかりません`);
    }

    console.log('\n' + '='.repeat(60));
    console.log('✅ テスト完了\n');

  } catch (error) {
    console.error('\n❌ エラー:', error.message);
  } finally {
    await browser.close();
  }
})();
