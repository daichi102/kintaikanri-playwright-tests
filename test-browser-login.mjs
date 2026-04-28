import { chromium } from 'playwright';

(async () => {
  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();

  console.log('🔐 ブラウザでログインテスト\n');

  try {
    await page.goto('http://localhost:3000', { waitUntil: 'load' });
    console.log('✅ ページロード完了');

    // 従業員番号入力
    const employeeInput = page.locator('#employeeNo');
    await employeeInput.fill('0001');
    console.log('✓ 従業員番号入力: 0001');

    // PIN入力
    const pinInput = page.locator('#pin');
    await pinInput.fill('0000');
    console.log('✓ PIN入力: 0000');

    // ログインボタンクリック
    const loginBtn = page.getByRole('button', { name: 'ログイン' });
    console.log('🔍 ログインボタンを探索中...');
    
    const btnCount = await loginBtn.count();
    console.log(`ログインボタン数: ${btnCount}`);

    if (btnCount > 0) {
      const btnText = await loginBtn.first().textContent();
      console.log(`ボタン内容: "${btnText}"`);
      
      const isEnabled = await loginBtn.first().isEnabled();
      console.log(`ボタンは有効？: ${isEnabled}`);

      if (isEnabled) {
        console.log('✓ ログインボタンをクリック中...');
        await loginBtn.first().click();
        
        // ナビゲーション待機
        console.log('⏳ ナビゲーション待機中...');
        await page.waitForURL('http://localhost:3000/', { timeout: 10000 });
        
        console.log('✅ ログイン成功！');
        await page.screenshot({ path: './login-success.png', fullPage: true });
        console.log('📸 スクリーンショット保存: login-success.png');
      } else {
        console.log('❌ ログインボタンが無効です');
        await page.screenshot({ path: './login-disabled.png', fullPage: true });
      }
    } else {
      console.log('❌ ログインボタンが見つかりません');
      const buttons = await page.getByRole('button').all();
      console.log(`ページ上のボタン数: ${buttons.length}`);
      for (const btn of buttons) {
        const text = await btn.textContent();
        console.log(`  - ${text}`);
      }
    }
  } catch (e) {
    console.log(`❌ エラー: ${e.message}`);
    await page.screenshot({ path: './login-error.png', fullPage: true });
  }

  await page.waitForTimeout(3000);
  await browser.close();
})();
