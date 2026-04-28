import { chromium } from 'playwright';

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  
  try {
    await page.goto('http://localhost:3000');
    
    // ページのHTML構造を確認
    const html = await page.content();
    console.log('Page HTML length:', html.length);
    
    // h1要素を確認
    const h1 = await page.locator('h1').textContent();
    console.log('H1:', h1);
    
    // すべてのボタンを確認
    const buttons = await page.locator('button').all();
    console.log('Button count:', buttons.length);
    for (let btn of buttons) {
      const text = await btn.textContent();
      console.log('Button:', text?.trim());
    }
    
    // status要素を確認
    const statusElem = await page.locator('.status').count();
    console.log('Status element count:', statusElem);
    
    // その他の確認
    const statusP = await page.locator('.status p').count();
    console.log('Status p element count:', statusP);
    
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await browser.close();
  }
})();
