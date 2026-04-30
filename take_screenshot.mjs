import { chromium } from 'playwright';

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  
  try {
    // ログイン
    await page.goto('http://localhost:3000/login', { waitUntil: 'domcontentloaded' });
    await page.fill('#employeeNo', '0001');
    await page.fill('#pin', '0000');
    
    const loginBtn = await page.locator('button:has-text("ログイン")').first();
    await loginBtn.click();
    
    // ホームページが開くまで待機
    await page.waitForURL('http://localhost:3000/', { timeout: 10000 });
    await page.waitForTimeout(2000);
    
    // 管理者ページへ移動
    await page.goto('http://localhost:3000/admin/employees', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(2000);
    
    // スクリーンショット撮影
    await page.screenshot({ path: '/tmp/admin_employees.png', fullPage: true });
    console.log('Screenshot saved');
    
    // テーブルの内容を表示
    const tableRows = await page.locator('table').evaluate(table => {
      if (!table) return 'Table not found';
      const rows = Array.from(table.querySelectorAll('tbody tr'));
      return rows.map(row => {
        const cells = Array.from(row.querySelectorAll('td'));
        return cells.map(cell => cell.textContent.trim()).join(' | ');
      }).join('\n');
    });
    
    console.log('=== Table Content ===');
    console.log(tableRows);
    
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await browser.close();
  }
})();
