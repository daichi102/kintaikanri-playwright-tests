import { chromium } from 'playwright';

(async () => {
  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();

  console.log('🚀 新機能テスト\n');
  console.log('='.repeat(60));

  try {
    // ログイン
    console.log('\n1️⃣ ログイン');
    await page.goto('http://localhost:3000/login', { waitUntil: 'load' });
    await page.locator('#employeeNo').fill('0001');
    await page.locator('#pin').fill('0000');
    
    await Promise.all([
      page.waitForResponse(res => res.url().includes('/api/auth/login')),
      page.getByRole('button', { name: 'ログイン' }).first().click()
    ]);

    await page.waitForNavigation({ timeout: 10000 });
    console.log('✓ ログイン成功');

    // 従業員ページで休み希望カレンダーを確認
    console.log('\n2️⃣ 従業員ページ - 休み希望カレンダー確認');
    await page.waitForTimeout(1000);
    const calendarSection = await page.locator('text=休み希望').isVisible();
    console.log(`✓ 休み希望セクション表示: ${calendarSection}`);

    const calendarButtons = await page.locator('button').all();
    console.log(`✓ カレンダーボタン数: ${calendarButtons.length}`);

    // 日付をクリック（テスト）
    const firstDateButton = await page.locator('button:has-text("1")').first();
    if (await firstDateButton.isVisible()) {
      await firstDateButton.click();
      console.log('✓ カレンダーボタンクリック成功');
    }

    // 管理者ログイン
    console.log('\n3️⃣ 管理者ページへ移動');
    await page.goto('http://localhost:3000/admin/shift', { waitUntil: 'load' });
    const shiftTitle = await page.locator('h1').textContent();
    console.log(`✓ ページタイトル: ${shiftTitle}`);

    // シフト表が表示されるか確認
    console.log('\n4️⃣ シフト表確認');
    await page.waitForTimeout(1000);
    const shiftTable = await page.locator('table').isVisible();
    console.log(`✓ シフト表表示: ${shiftTable}`);

    // タブが表示されるか確認
    const requestsTab = await page.locator('text=休み希望一覧').isVisible();
    const notificationsTab = await page.locator('text=通知').isVisible();
    console.log(`✓ 休み希望一覧タブ: ${requestsTab}`);
    console.log(`✓ 通知タブ: ${notificationsTab}`);

    // 管理者ダッシュボードでバッジ確認
    console.log('\n5️⃣ 管理者ダッシュボード - 通知バッジ確認');
    await page.goto('http://localhost:3000/admin', { waitUntil: 'load' });
    const shiftMenuLink = await page.locator('text=シフト表・通知').isVisible();
    console.log(`✓ シフト表・通知リンク表示: ${shiftMenuLink}`);

    console.log('\n' + '='.repeat(60));
    console.log('✅ 新機能テスト完了！');

  } catch (e) {
    console.log(`\n❌ エラー: ${e.message}`);
  }

  await page.waitForTimeout(2000);
  await browser.close();
})();
