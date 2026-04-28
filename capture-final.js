import { chromium } from 'playwright';

async function capture() {
  const browser = await chromium.launch();

  try {
    console.log('📸 ログインページを撮影中...');
    const loginPage = await browser.newPage();
    await loginPage.goto('http://localhost:3000/login', { waitUntil: 'networkidle' });
    await loginPage.screenshot({ path: 'test-results/system-login.png', fullPage: true });
    console.log('✅ ログインページ: test-results/system-login.png');
    await loginPage.close();

  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await browser.close();
  }
}

capture();
