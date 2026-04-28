import { test, expect } from '@playwright/test';

test('Debug: Check admin shift page elements', async ({ page }) => {
  const baseURL = 'http://localhost:3000';

  // Login as admin
  await page.goto(`${baseURL}/login`);
  await page.waitForLoadState('networkidle');

  await page.click('button:has-text("管理者ログイン")');
  await page.waitForSelector('#adminPassword');
  await page.fill('#adminPassword', 'admin123');

  const adminLoginBtn = await page.locator('button:has-text("管理者ログイン")').last();
  await adminLoginBtn.click();

  // Wait for navigation
  await page.waitForTimeout(2000);
  console.log('Current URL:', page.url());

  // Go directly to shift page
  await page.goto(`${baseURL}/admin/shift`);
  await page.waitForLoadState('networkidle');

  console.log('At shift page URL:', page.url());

  // Check what buttons exist
  const allButtons = await page.locator('button').allTextContents();
  console.log('All buttons on page:', allButtons);

  // Look for tabs
  const tabButtons = await page.locator('button').filter({ hasText: /シフト表|休み希望|通知/ }).all();
  console.log(`Found ${tabButtons.length} potential tab buttons`);

  for (const btn of tabButtons) {
    const text = await btn.textContent();
    console.log(`- Button: "${text}"`);
  }

  // Take screenshot
  await page.screenshot({ path: 'test-results/shift-page-debug.png', fullPage: true });

  // Try to find and click requests tab with different selectors
  const requestsBtn1 = page.locator('button').filter({ hasText: '休み希望一覧' });
  const requestsBtn2 = page.locator('text=休み希望一覧');
  const requestsBtn3 = page.locator('button:has-text("休み希望一覧")');

  console.log(`Button with filter visible: ${await requestsBtn1.isVisible()}`);
  console.log(`Text selector visible: ${await requestsBtn2.isVisible()}`);
  console.log(`has-text selector visible: ${await requestsBtn3.isVisible()}`);

  // If none work, try generic approach
  const buttons = await page.locator('button').all();
  for (let i = 0; i < buttons.length; i++) {
    const text = await buttons[i].textContent();
    if (text?.includes('希望')) {
      console.log(`Found hope button at index ${i}: "${text}"`);
      await buttons[i].click();
      await page.waitForTimeout(500);
      break;
    }
  }
});
