const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto('https://example.com', { waitUntil: 'networkidle' });
  await page.screenshot({ path: 'example-screenshot.png' });
  console.log('Screenshot saved as example-screenshot.png');
  await browser.close();
})();
