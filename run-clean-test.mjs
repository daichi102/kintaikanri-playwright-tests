import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';
const PORT = 3000;
const screenshotDir = './test-screenshots';

if (!fs.existsSync(screenshotDir)) fs.mkdirSync(screenshotDir, { recursive: true });

(async () => {
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext();
  const page = await context.newPage();
  
  const results = [];

  const test = (name, passed, details = '') => {
    results.push({ name, passed, details });
    const icon = passed ? '✅' : '❌';
    console.log(`${icon} ${name}${details ? ` - ${details}` : ''}`);
  };

  const screenshot = async (name) => {
    await page.screenshot({ path: path.join(screenshotDir, `clean-${name}.png`), fullPage: true });
  };

  try {
    console.log('🎬 勤怠管理システム UI テスト（クリーンセッション）\n');
    console.log('='.repeat(60));

    // Test 1: ログインページ表示
    console.log('\n📱 Test 1: ログインページ表示');
    try {
      await page.goto(`http://localhost:${PORT}`, { waitUntil: 'load', timeout: 10000 });
      await page.waitForTimeout(1000);
      const title = await page.locator('h1').first().textContent();
      console.log(`Page title: ${title}`);
      test('ログインページ読み込み', title?.includes('勤怠管理') === true, title?.trim());
      await screenshot('01-login-page');
      
      // DOM 構造を確認
      const buttons = await page.getByRole('button').all();
      console.log(`\n🔍 Found ${buttons.length} buttons on page:`);
      for (let i = 0; i < buttons.length; i++) {
        const text = await buttons[i].textContent();
        console.log(`  - ${text}`);
      }
      
      // すべての text content を確認
      const pageText = await page.textContent('body');
      console.log('\n📄 Page content (first 500 chars):');
      console.log(pageText?.substring(0, 500));
    } catch (e) {
      test('ログインページ読み込み', false, e.message);
    }

    // Test 2: 管理者ログインボタンを探す
    console.log('\n📱 Test 2: 管理者ログインボタン確認');
    try {
      const adminBtn = page.getByRole('button', { name: /管理者ログイン/ });
      const count = await adminBtn.count();
      console.log(`Found ${count} admin login button(s)`);
      test('管理者ログインボタン存在', count > 0);
    } catch (e) {
      test('管理者ログインボタン確認', false, e.message);
    }

  } catch (e) {
    console.error('Test error:', e);
  } finally {
    await page.waitForTimeout(3000);
    await context.close();
    await browser.close();
  }

  // 結果保存
  fs.writeFileSync('./test-results-clean.json', JSON.stringify(results, null, 2));
  console.log('\n' + '='.repeat(60));
  console.log(`✅ テスト完了 - 結果: ${results.filter(r => r.passed).length}/${results.length}`);
})();
