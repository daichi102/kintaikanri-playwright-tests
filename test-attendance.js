const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();
  
  try {
    // アプリケーションにアクセス
    await page.goto('http://localhost:3000');
    
    // ページタイトルを確認
    console.log('Title:', await page.title());
    
    // 出勤ボタンをクリック
    console.log('Click checkin button...');
    const checkinBtn = await page.locator('button').filter({ hasText: '出勤' }).first();
    await checkinBtn.click();
    
    // 1秒待機
    await page.waitForTimeout(1000);
    
    // スクリーンショット取得
    await page.screenshot({ path: 'checkin.png' });
    console.log('Screenshot saved: checkin.png');
    
    // ステータスが更新されたか確認
    const status = await page.textContent('.status');
    console.log('Status after checkin:', status);
    
    // 退勤ボタンをクリック
    console.log('Click checkout button...');
    const checkoutBtn = await page.locator('button').filter({ hasText: '退勤' }).first();
    await checkoutBtn.click();
    
    await page.waitForTimeout(1000);
    
    // スクリーンショット取得
    await page.screenshot({ path: 'checkout.png' });
    console.log('Screenshot saved: checkout.png');
    
    // テーブルの内容を確認
    const tableText = await page.textContent('table');
    console.log('Table content:', tableText);
    
  } catch (error) {
    console.error('Test failed:', error);
  } finally {
    await browser.close();
  }
})();
