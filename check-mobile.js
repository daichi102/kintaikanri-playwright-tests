import { chromium, devices } from 'playwright';

async function checkMobile() {
  const browser = await chromium.launch();

  try {
    console.log('📱 スマホビューで各ページをチェック中...\n');

    // iPhone 12 size
    const context = await browser.newContext({
      ...devices['iPhone 12'],
      viewport: { width: 390, height: 844 }
    });

    // 1. Login Page
    console.log('1️⃣ ログインページ');
    const loginPage = await context.newPage();
    await loginPage.goto('http://localhost:3000/login', { waitUntil: 'networkidle' });
    await loginPage.screenshot({ path: 'test-results/mobile-01-login.png', fullPage: true });
    console.log('✅ test-results/mobile-01-login.png\n');
    await loginPage.close();

    // 2. Admin Login
    console.log('2️⃣ 管理者ログイン');
    const adminLoginPage = await context.newPage();
    await adminLoginPage.goto('http://localhost:3000/login', { waitUntil: 'networkidle' });
    await adminLoginPage.click('button:has-text("管理者ログイン")');
    await adminLoginPage.waitForSelector('#adminPassword');
    await adminLoginPage.screenshot({ path: 'test-results/mobile-02-admin-login.png', fullPage: true });
    console.log('✅ test-results/mobile-02-admin-login.png\n');
    await adminLoginPage.close();

    console.log('📊 スクリーンショット撮影完了！');

    await context.close();
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await browser.close();
  }
}

checkMobile();
