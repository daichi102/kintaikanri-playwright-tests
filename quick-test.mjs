import { chromium } from 'playwright';

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  try {
    console.log('📱 勤怠管理システムのテスト開始...\n');

    // ログインページへアクセス
    console.log('1. ログインページにアクセス');
    await page.goto('http://localhost:3000', { waitUntil: 'networkidle' });
    const currentUrl = page.url();
    console.log(`   URL: ${currentUrl}`);

    // ページタイトルを確認
    const pageTitle = await page.title();
    console.log(`   ページタイトル: ${pageTitle}`);

    // h1 要素を探す
    const h1Count = await page.locator('h1').count();
    console.log(`   h1 要素数: ${h1Count}`);

    if (h1Count > 0) {
      const h1Text = await page.locator('h1').first().textContent();
      console.log(`   h1 テキスト: ${h1Text}`);
    }

    console.log('\n✅ ページへのアクセスに成功しました！');
    console.log('\n📋 ページ構成:');
    const buttons = await page.locator('button').allTextContents();
    console.log(`   ボタン数: ${buttons.length}`);
    buttons.forEach((btn) => {
      if (btn.trim()) console.log(`   - ${btn.trim()}`);
    });

  } catch (error) {
    console.error('❌ エラー:', error.message);
  } finally {
    await browser.close();
  }
})();
