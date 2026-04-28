import { test, expect } from '@playwright/test';

test('Debug: Check approval API response', async ({ page, context }) => {
  const baseURL = 'http://localhost:3000';

  // Monitor all responses
  page.on('response', (response) => {
    if (response.url().includes('approve')) {
      console.log(`\n🔍 API Response: ${response.url()}`);
      console.log(`Status: ${response.status()}`);
      response.text().then(text => {
        console.log(`Body: ${text}`);
      });
    }
  });

  // Monitor all requests
  page.on('request', (request) => {
    if (request.url().includes('approve')) {
      console.log(`\n📤 API Request: ${request.method()} ${request.url()}`);
      console.log(`Headers:`, request.headers());
      console.log(`Post Data:`, request.postDataJSON());
    }
  });

  // Login as admin
  await page.goto(`${baseURL}/login`);
  await page.waitForLoadState('networkidle');

  await page.click('button:has-text("管理者ログイン")');
  await page.waitForSelector('#adminPassword');
  await page.fill('#adminPassword', 'admin123');

  const adminLoginBtn = await page.locator('button:has-text("管理者ログイン")').last();
  await adminLoginBtn.click();
  await page.waitForTimeout(1000);

  // Go to shift page
  await page.goto(`${baseURL}/admin/shift`);
  await page.waitForLoadState('networkidle');

  // Click on requests tab
  await page.locator('button').filter({ hasText: '休み希望一覧' }).click();
  await page.waitForTimeout(500);

  // Find and click approve button
  const approveBtn = await page.locator('button:has-text("承認する")').first();
  console.log(`\n✅ Approve button exists: ${await approveBtn.isVisible()}`);

  if (await approveBtn.isVisible()) {
    console.log('\n🔘 Clicking approve button...');
    await approveBtn.click();

    // Wait for response
    await page.waitForTimeout(2000);

    // Check error message
    const errorMsg = await page.locator('text=承認に失敗').isVisible();
    console.log(`\n❌ Error message visible: ${errorMsg}`);

    if (errorMsg) {
      const errorText = await page.locator('text=承認に失敗').textContent();
      console.log(`Error message: ${errorText}`);
    }
  }

  // Take screenshot
  await page.screenshot({ path: 'test-results/approval-api-debug.png', fullPage: true });
});
