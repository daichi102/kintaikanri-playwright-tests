import { chromium } from 'playwright';
import fs from 'fs';

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  
  await page.goto('http://localhost:3000');
  const html = await page.content();
  
  // HTMLの一部を抽出
  const match = html.match(/<main[^>]*>[\s\S]*?<\/main>/);
  if (match) {
    fs.writeFileSync('page-content.html', match[0]);
    console.log('Saved page-content.html');
    console.log(match[0].substring(0, 500));
  }
  
  await browser.close();
})();
