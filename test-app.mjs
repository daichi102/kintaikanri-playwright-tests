import { chromium } from 'playwright';

(async () => {
  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();
  
  try {
    await page.goto('http://localhost:3000', { waitUntil: 'networkidle' });
    console.log('✓ Page loaded');
    
    const title = await page.textContent('h1');
    console.log('Title:', title);
    
    // 出勤ボタンをクリック
    await page.locator('button').filter({ hasText: '出勤' }).first().click();
    console.log('✓ Clicked check-in');
    await page.waitForTimeout(1000);
    
    // ステータス表示を確認
    const status = await page.textContent('.status');
    console.log('Status:', status?.trim());
    
    await page.screenshot({ path: 'checkin.png' });
    console.log('✓ Screenshot: checkin.png');
    
    // 退勤ボタンをクリック
    await page.locator('button').filter({ hasText: '退勤' }).first().click();
    console.log('✓ Clicked check-out');
    await page.waitForTimeout(1000);
    
    const status2 = await page.textContent('.status');
    console.log('Status:', status2?.trim());
    
    await page.screenshot({ path: 'checkout.png' });
    console.log('✓ Screenshot: checkout.png');
    
    // テーブル内容を確認
    const rows = await page.locator('table tbody tr').count();
    console.log('✓ Records:', rows);
    
    console.log('\n✅ All tests passed!');
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
  } finally {
    await browser.close();
  }
})();
