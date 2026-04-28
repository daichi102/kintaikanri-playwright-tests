import { chromium } from 'playwright';

(async () => {
  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();
  
  // アプリケーションにアクセス
  await page.goto('http://localhost:3000');
  
  // ページタイトルを確認
  console.log('Title:', await page.title());
  
  // 出勤ボタンをクリック
  console.log('Click checkin button...');
  await page.click('button:has-text("出勤")');
  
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
  await page.click('button:has-text("退勤")');
  
  await page.waitForTimeout(1000);
  
  // スクリーンショット取得
  await page.screenshot({ path: 'checkout.png' });
  console.log('Screenshot saved: checkout.png');
  
  // テーブルの内容を確認
  const tableText = await page.textContent('table');
  console.log('Table content:', tableText);
  
  await browser.close();
})();
