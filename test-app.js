const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: false });
  const context = await browser.createContext();
  const page = await context.newPage();
  
  try {
    await page.goto('http://localhost:3000', { waitUntil: 'networkidle' });
    console.log('✓ Page loaded');
    
    await page.waitForSelector('h1');
    const title = await page.textContent('h1');
    console.log('Title:', title);
    
    // 出勤ボタンをクリック
    await page.locator('button').filter({ hasText: '出勤' }).first().click();
    console.log('✓ Checked in');
    await page.waitForTimeout(500);
    
    // ステータス表示を確認
    const status = await page.textContent('.status');
    console.log('Status:', status?.trim());
    
    await page.screenshot({ path: 'checkin.png' });
    console.log('✓ Screenshot: checkin.png');
    
    // 退勤ボタンをクリック
    await page.locator('button').filter({ hasText: '退勤' }).first().click();
    console.log('✓ Checked out');
    await page.waitForTimeout(500);
    
    const status2 = await page.textContent('.status');
    console.log('Status:', status2?.trim());
    
    await page.screenshot({ path: 'checkout.png' });
    console.log('✓ Screenshot: checkout.png');
    
    // テーブルが更新されたか確認
    const rows = await page.locator('table tbody tr').count();
    console.log('✓ Record count:', rows);
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
  } finally {
    await browser.close();
  }
})();
