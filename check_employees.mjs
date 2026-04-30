import { chromium } from 'playwright';

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  
  try {
    await page.goto('http://localhost:3000/login');
    await page.fill('#employeeNo', '0001');
    await page.fill('#pin', '0000');
    const loginBtn = await page.locator('button:has-text("ログイン")').first();
    await loginBtn.click();
    await page.waitForTimeout(3000);
    
    await page.goto('http://localhost:3000/admin/employees', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(3000);
    
    const rows = await page.locator('table tbody tr').count();
    console.log('従業員数: ' + rows);
    
    for (let i = 0; i < rows; i++) {
      const cells = await page.locator(`table tbody tr:nth-child(${i+1}) td`).allTextContents();
      if (cells.length >= 2) {
        console.log(cells[0].trim() + '|' + cells[1].trim() + '|' + (cells[2] || '').trim());
      }
    }
    
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await browser.close();
  }
})();
