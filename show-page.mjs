import { chromium } from 'playwright';

(async () => {
  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();
  
  console.log('🌐 ブラウザを開いています...');
  console.log('📍 http://localhost:3000 にアクセス中');
  
  await page.goto('http://localhost:3000', { waitUntil: 'load' });
  
  console.log('✅ ページが読み込まれました');
  console.log('💡 ブラウザを閉じるまで待機中...');
  
  // ブラウザが閉じられるまで待つ
  await page.context().browser().close();
  
  console.log('👋 ブラウザが閉じられました');
})();
