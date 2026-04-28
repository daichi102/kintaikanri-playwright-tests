import { test, expect } from '@playwright/test';

// API endpoint verification tests
test.describe('API Endpoints', () => {
  const baseURL = 'http://localhost:3000';

  test('Leave request endpoints exist and are accessible', async ({ request }) => {
    // Verify the leave-request endpoint exists
    const getResponse = await request.get(`${baseURL}/api/leave-request?periodStart=2024-04-15`, {
      headers: { Cookie: 'session=invalid' },
    });

    // Should be 401 (unauthorized) not 404 (not found)
    expect([401, 400, 500]).toContain(getResponse.status());
  });

  test('Shift table endpoints exist', async ({ request }) => {
    // Verify shift table endpoint exists
    const response = await request.get(`${baseURL}/api/admin/shift-table?month=2024-04`, {
      headers: { Cookie: 'session=invalid' },
    });

    // Should be 403 or 401 (auth error) not 404
    expect([401, 403, 500]).toContain(response.status());
  });

  test('Notifications endpoints exist', async ({ request }) => {
    // Verify notifications endpoint exists
    const response = await request.get(`${baseURL}/api/admin/notifications`, {
      headers: { Cookie: 'session=invalid' },
    });

    // Should be 403 or 401 not 404
    expect([401, 403, 500]).toContain(response.status());
  });

  test('Login pages load', async ({ page }) => {
    // Test employee login page
    await page.goto(`${baseURL}/login`);
    const employeeInput = await page.locator('#employeeNo');
    expect(await employeeInput.isVisible()).toBeTruthy();

    const pinInput = await page.locator('#pin');
    expect(await pinInput.isVisible()).toBeTruthy();
  });

  test('Admin page requires authentication', async ({ page }) => {
    // Try to access admin page without login
    await page.goto(`${baseURL}/admin`, { waitUntil: 'networkidle' });

    // Should be redirected to login
    expect(page.url()).toContain('/login');
  });

  test('Shift page requires authentication', async ({ page }) => {
    // Try to access shift page without login
    await page.goto(`${baseURL}/admin/shift`, { waitUntil: 'networkidle' });

    // Should be redirected to login
    expect(page.url()).toContain('/login');
  });
});

test.describe('UI Components', () => {
  const baseURL = 'http://localhost:3000';

  test('Login page has admin login toggle', async ({ page }) => {
    await page.goto(`${baseURL}/login`);

    const adminToggle = await page.locator('button:has-text("管理者ログイン")');
    expect(await adminToggle.isVisible()).toBeTruthy();

    // Click it and verify form changes
    await adminToggle.click();
    const adminPasswordInput = await page.locator('#adminPassword');
    expect(await adminPasswordInput.isVisible()).toBeTruthy();
  });
});
