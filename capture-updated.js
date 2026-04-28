import { chromium } from 'playwright';

async function captureUpdated() {
  const browser = await chromium.launch();

  try {
    console.log('📸 更新されたログインページを撮影中...');
    const page = await browser.newPage();
    await page.goto('http://localhost:3000/login', { waitUntil: 'networkidle' });
    await page.screenshot({ path: 'test-results/updated-01-login.png' });
    console.log('✅ 保存: test-results/updated-01-login.png');

    console.log('✅ スクリーンショット撮影完了！');
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await browser.close();
  }
}

captureUpdated();
