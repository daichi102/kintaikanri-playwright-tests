import { chromium } from 'playwright';

(async () => {
  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();

  try {
    await page.goto('http://localhost:3000', { waitUntil: 'load' });
    await page.waitForTimeout(2000);

    // ページ全体のテキストを取得
    const allText = await page.textContent('body');
    console.log('📄 ページのテキスト内容:');
    console.log('='.repeat(60));
    console.log(allText);
    console.log('='.repeat(60));

    // スクリーンショット
    await page.screenshot({ path: './page-check.png', fullPage: true });
    console.log('\n📸 スクリーンショット: page-check.png');

  } catch (e) {
    console.log(`❌ エラー: ${e.message}`);
  }

  await page.waitForTimeout(2000);
  await browser.close();
})();
