import { chromium } from 'playwright';

(async () => {
  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();

  console.log('✅ 時間表記と勤務時間の確認\n');

  try {
    // ログイン
    await page.goto('http://localhost:3000/login', { waitUntil: 'load' });
    await page.locator('#employeeNo').fill('0001');
    await page.locator('#pin').fill('0000');
    
    await Promise.all([
      page.waitForResponse(res => res.url().includes('/api/auth/login')),
      page.getByRole('button', { name: 'ログイン' }).first().click()
    ]);

    await page.waitForNavigation({ timeout: 10000 });
    await page.waitForTimeout(2000);

    console.log('✓ ログイン完了');

    // テーブルの内容を確認
    const rows = await page.locator('table tbody tr').all();
    console.log(`\n📋 勤務記録テーブル (${rows.length} 行)\n`);

    for (let i = 0; i < Math.min(rows.length, 3); i++) {
      const cells = await rows[i].locator('td').allTextContents();
      console.log(`行 ${i + 1}:`);
      console.log(`  日付: ${cells[0]}`);
      console.log(`  出勤: ${cells[1]}`);
      console.log(`  退勤: ${cells[2]}`);
      console.log(`  勤務時間: ${cells[3]}`);
      console.log(`  場所: ${cells[4]}\n`);
    }

    // スクリーンショット
    await page.screenshot({ path: './time-format-check.png', fullPage: true });
    console.log('📸 スクリーンショット: time-format-check.png');

  } catch (e) {
    console.log(`❌ エラー: ${e.message}`);
  }

  await page.waitForTimeout(2000);
  await browser.close();
})();
