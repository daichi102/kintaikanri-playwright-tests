import { chromium } from 'playwright';

async function capturePages() {
  const browser = await chromium.launch();

  try {
    // 1. Login page
    console.log('📸 ログインページを撮影中...');
    const loginPage = await browser.newPage();
    await loginPage.goto('http://localhost:3000/login', { waitUntil: 'networkidle' });
    await loginPage.screenshot({ path: 'test-results/01-login.png' });
    console.log('✅ ログインページ: test-results/01-login.png');

    // 2. Admin login toggle
    console.log('📸 管理者ログイン画面を撮影中...');
    await loginPage.click('button:has-text("管理者ログイン")');
    await loginPage.waitForSelector('#adminPassword');
    await loginPage.screenshot({ path: 'test-results/02-admin-login.png' });
    console.log('✅ 管理者ログイン: test-results/02-admin-login.png');

    await loginPage.close();

    // 3. Simulate employee home (with mock session for preview)
    console.log('📸 システムの全体構成を確認中...');

  } catch (error) {
    console.error('❌ エラー:', error.message);
  } finally {
    await browser.close();
    console.log('\n✨ スクリーンショット撮影完了！');
  }
}

capturePages();
