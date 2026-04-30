const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  
  try {
    await page.goto('http://localhost:3000/login');
    await page.fill('#employeeNo', '0001');
    await page.fill('#pin', '0000');
    const loginBtn = await page.locator('button:has-text("ログイン")').first();
    await Promise.all([
      page.waitForNavigation({ waitUntil: 'networkidle' }),
      loginBtn.click(),
    ]);
    
    await page.goto('http://localhost:3000/admin/employees');
    await page.waitForTimeout(2000);
    
    const tableText = await page.locator('table').evaluate(el => {
      const rows = Array.from(el.querySelectorAll('tbody tr'));
      return rows.map(row => {
        const cells = Array.from(row.querySelectorAll('td'));
        return cells.map(cell => cell.textContent.trim()).join('|');
      }).join('\n');
    });
    
    console.log(tableText);
    
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await browser.close();
  }
})();
