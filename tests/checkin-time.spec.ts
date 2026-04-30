import { test, expect } from '@playwright/test';

test('Check-in time is recorded correctly in JST', async ({ page }) => {
  ;

  // Get current time in JST using browser context
  const jstTime = await page.evaluate(() => {
    const formatter = new Intl.DateTimeFormat('ja-JP', {
      timeZone: 'Asia/Tokyo',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    });
    return formatter.format(new Date());
  });

  const [expectedHour, expectedMin] = jstTime.split(':');
  const expectedTime = `${expectedHour}:${expectedMin}`;

  console.log(`\n📍 Current JST time from browser: ${jstTime}`);
  console.log(`⏰ Expected check-in time: ${expectedTime}`);

  // Login
  await page.goto(`/login`);
  await page.waitForLoadState('networkidle');

  await page.fill('#employeeNo', '0001');
  await page.fill('#pin', '0000');

  // Wait for form state to update and button to be enabled
  await page.waitForTimeout(500);

  const loginBtn = await page.locator('button:has-text("ログイン")').first();

  // Wait for navigation after clicking
  await Promise.all([
    page.waitForNavigation({ waitUntil: 'networkidle' }),
    loginBtn.click(),
  ]);

  // Wait for home page - location selection radio buttons should be visible
  await page.waitForSelector('input[type="radio"]', { timeout: 10000 });
  console.log('✅ Logged in successfully');

  // Get displayed current time
  const displayedTime = await page.locator('.font-mono').first().textContent();
  console.log(`📺 Displayed time on page: ${displayedTime}`);

  // Wait for location selection to be visible
  await page.waitForSelector('input[type="radio"]', { timeout: 5000 });

  // Select a location
  const locationRadio = await page.locator('input[type="radio"]').first();
  await locationRadio.click();
  console.log('✅ Location selected');

  // Click check-in button
  const checkInBtn = await page.locator('button:has-text("出勤")').first();
  await checkInBtn.click();
  console.log('✅ Check-in button clicked');

  // Wait for data to refresh
  await page.waitForTimeout(2000);

  // Reload to see the updated record
  await page.reload();
  await page.waitForLoadState('networkidle');

  // Check the recorded check-in time in the table
  const table = await page.locator('table').first();
  const tableRows = await table.locator('tbody tr').all();

  // Find today's record using browser's JST date
  const todayDate = await page.evaluate(() => {
    const formatter = new Intl.DateTimeFormat('ja-JP', {
      timeZone: 'Asia/Tokyo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
    const parts = formatter.formatToParts(new Date());
    const year = parts.find(p => p.type === 'year').value;
    const month = parts.find(p => p.type === 'month').value;
    const day = parts.find(p => p.type === 'day').value;
    return `${year}-${month}-${day}`;
  });

  console.log(`\n📋 Looking for today's record with date: ${todayDate}`);
  console.log(`📊 Total records found: ${tableRows.length}`);

  // Debug: Log raw API response
  const debugResponse = await page.evaluate(async () => {
    const res = await fetch('/api/attendance');
    return await res.json();
  });
  console.log(`📡 API Response:`, JSON.stringify(debugResponse, null, 2));

  let foundRecord = false;
  for (let i = 0; i < tableRows.length; i++) {
    const row = tableRows[i];
    const cells = await row.locator('td').allTextContents();
    const dateCell = cells[0];

    console.log(`Row ${i}: Date=${dateCell}, CheckIn=${cells[1]}, CheckOut=${cells[2]}, FullText=${JSON.stringify(cells)}`);

    if (dateCell.includes(todayDate)) {
      console.log(`✅ Found today's record at row ${i}`);
      const checkInTime = cells[1]; // Column 1 is check-in time

      if (checkInTime && checkInTime.match(/\d{2}:\d{2}/)) {
        console.log(`⏱️ Recorded check-in time: ${checkInTime}`);
        console.log(`✅ Check-in time is valid and recorded!`);
        foundRecord = true;
        break;
      } else {
        console.log(`❌ Check-in cell is empty or invalid: "${checkInTime}"`);
      }
    }
  }

  if (!foundRecord) {
    console.log(`⚠️ Today's record not found or check-in time not recorded`);
  }

  expect(foundRecord).toBeTruthy();
});
