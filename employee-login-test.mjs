import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

const PORT = 3000;
const screenshotDir = './test-screenshots';

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  try {
    console.log('🧪 従業員ログイン フロー テスト\n');

    // Step 1: Go to login page
    console.log('ステップ 1: ログインページをロード');
    await page.goto(`http://localhost:${PORT}`, { waitUntil: 'load', timeout: 10000 });
    const title = await page.locator('h1').first().textContent();
    console.log(`✓ ページロード完了: "${title}"`);

    // Step 2: Fill in employee credentials
    console.log('\nステップ 2: 従業員認証情報を入力');
    const empInputs = await page.locator('input[type="text"]').all();
    const pinInputs = await page.locator('input[type="password"]').all();

    console.log(`  - テキスト入力欄: ${empInputs.length}個`);
    console.log(`  - パスワード入力欄: ${pinInputs.length}個`);

    if (empInputs.length > 0 && pinInputs.length > 0) {
      await empInputs[0].fill('E001');
      await pinInputs[0].fill('1234');
      console.log('✓ E001 / 1234 を入力');

      // Step 3: Check login button state
      console.log('\nステップ 3: ログインボタン確認');
      const loginBtn = page.getByRole('button', { name: /^ログイン$/ });
      const btnCount = await loginBtn.count();
      console.log(`  - ボタン見つかった: ${btnCount > 0}`);

      if (btnCount > 0) {
        const isEnabled = await loginBtn.first().isEnabled();
        const btnText = await loginBtn.first().textContent();
        console.log(`  - enabled: ${isEnabled}, text: "${btnText}"`);

        if (isEnabled) {
          // Step 4: Click login button and check response
          console.log('\nステップ 4: ログインボタンをクリック');

          // Listen to network requests
          page.on('response', async (response) => {
            if (response.url().includes('/api/auth/login')) {
              const status = response.status();
              console.log(`  - API レスポンス: ${status}`);
              if (status !== 200) {
                const body = await response.text();
                console.log(`  - レスポンス本文: ${body}`);
              }
            }
          });

          await loginBtn.first().click();
          console.log('✓ クリック実行');

          // Step 5: Wait for navigation
          console.log('\nステップ 5: ナビゲーション待機');
          try {
            await page.waitForURL(`http://localhost:${PORT}/`, { timeout: 8000 });
            console.log('✓ ナビゲーション完了: ' + page.url());

            // Take screenshot
            await page.screenshot({ path: path.join(screenshotDir, 'employee-login-success.png'), fullPage: true });
            console.log('📸 スクリーンショット: employee-login-success.png');
          } catch (e) {
            console.log(`✗ ナビゲーション失敗: ${e.message}`);
            console.log(`  現在のURL: ${page.url()}`);

            // Check what's on the page
            const pageContent = await page.locator('h1, h2, [role="alert"]').allTextContents();
            console.log(`  ページ要素: ${pageContent.join(', ')}`);

            // Take screenshot of error state
            await page.screenshot({ path: path.join(screenshotDir, 'employee-login-error.png'), fullPage: true });
          }
        }
      }
    } else {
      console.log('✗ 入力欄が見つかりません');
    }

  } catch (error) {
    console.error('\n❌ テスト中断:', error.message);
  } finally {
    await browser.close();
  }
})();
