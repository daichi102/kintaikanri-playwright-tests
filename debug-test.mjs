import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';
const PORT = 3000;
const screenshotDir = './test-screenshots';

if (!fs.existsSync(screenshotDir)) fs.mkdirSync(screenshotDir, { recursive: true });

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  try {
    console.log('🧪 デバッグテスト: ページ構造確認\n');

    // Load login page
    console.log('ステップ 1: ログインページをロード');
    await page.goto(`http://localhost:${PORT}`, { waitUntil: 'load', timeout: 10000 });

    // Take screenshot
    await page.screenshot({ path: path.join(screenshotDir, 'debug-01-login.png'), fullPage: true });
    console.log('📸 スクリーンショット: debug-01-login.png');

    // Get page content info
    const h1Text = await page.locator('h1').first().textContent();
    console.log(`✓ H1: "${h1Text}"`);

    const allButtons = await page.locator('button').all();
    console.log(`✓ ボタン数: ${allButtons.length}`);
    for (let i = 0; i < allButtons.length; i++) {
      const text = await allButtons[i].textContent();
      const type = await allButtons[i].getAttribute('type');
      console.log(`  - ボタン ${i}: "${text.trim()}" (type=${type})`);
    }

    const allInputs = await page.locator('input').all();
    console.log(`✓ 入力欄数: ${allInputs.length}`);
    for (let i = 0; i < allInputs.length; i++) {
      const placeholder = await allInputs[i].getAttribute('placeholder');
      const inputType = await allInputs[i].getAttribute('type');
      console.log(`  - 入力欄 ${i}: type=${inputType}, placeholder="${placeholder}"`);
    }

    // Try to find admin button by different methods
    console.log('\n✓ 管理者ログインボタン検索:');

    const byRole = page.getByRole('button', { name: /管理者ログイン/ });
    console.log(`  - getByRole: 見つかった=${await byRole.count() > 0}`);

    const byText = page.locator('button:has-text("管理者ログイン")');
    console.log(`  - :has-text: 見つかった=${await byText.count() > 0}`);

    const byPartial = page.locator('text=/管理者ログイン/');
    console.log(`  - text regex: 見つかった=${await byPartial.count() > 0}`);

    // Try clicking the admin button using text selector
    console.log('\nステップ 2: 管理者ログインボタンをクリック');
    const adminBtn = page.locator('text=/管理者ログイン/');
    if (await adminBtn.count() > 0) {
      await adminBtn.click();
      await page.waitForTimeout(500);

      await page.screenshot({ path: path.join(screenshotDir, 'debug-02-admin-form.png'), fullPage: true });
      console.log('📸 スクリーンショット: debug-02-admin-form.png');

      const adminFormLabel = await page.locator('label').first().textContent();
      console.log(`✓ フォーム切り替え成功。最初のラベル: "${adminFormLabel}"`);
    }

    // Check if password input exists
    console.log('\nステップ 3: パスワード入力フォーム確認');
    const passwordInputs = await page.locator('input[type="password"]').all();
    console.log(`✓ パスワード入力欄数: ${passwordInputs.length}`);

    if (passwordInputs.length > 0) {
      await passwordInputs[0].fill(ADMIN_PASSWORD);
      await page.waitForTimeout(300);

      console.log('✓ パスワード入力完了');

      // Check submit button state
      const submitBtn = page.locator('button[type="submit"]');
      const submitCount = await submitBtn.count();
      const isEnabled = await submitBtn.first().isEnabled();
      const submitText = await submitBtn.first().textContent();

      console.log(`✓ 送信ボタン: 見つかった=${submitCount > 0}, enabled=${isEnabled}, text="${submitText}"`);

      if (submitCount > 0 && isEnabled) {
        console.log('\nステップ 4: ログイン実行');
        await submitBtn.first().click();

        // Wait for redirect
        try {
          await page.waitForURL(`http://localhost:${PORT}/admin`, { timeout: 5000 });
          await page.screenshot({ path: path.join(screenshotDir, 'debug-03-admin-dash.png'), fullPage: true });
          console.log('📸 スクリーンショット: debug-03-admin-dash.png');

          const adminTitle = await page.locator('h1').first().textContent();
          console.log(`✓ 管理者ダッシュボードロード成功: "${adminTitle}"`);
        } catch (e) {
          console.log(`✗ ログイン失敗: ${e.message}`);
          await page.screenshot({ path: path.join(screenshotDir, 'debug-03-error.png'), fullPage: true });
        }
      }
    }

  } catch (error) {
    console.error('\n❌ エラー:', error.message);
  } finally {
    await browser.close();
  }
})();
