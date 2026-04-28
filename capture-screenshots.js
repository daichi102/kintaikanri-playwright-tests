import { chromium } from 'playwright';

async function captureScreenshots() {
  const browser = await chromium.launch();

  try {
    // Login page
    const loginPage = await browser.newPage();
    await loginPage.goto('http://localhost:3000/login', { waitUntil: 'networkidle' });
    await loginPage.screenshot({ path: 'test-results/01-login.png' });
    console.log('✅ Login page captured: test-results/01-login.png');
    await loginPage.close();

  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await browser.close();
  }
}

captureScreenshots();
