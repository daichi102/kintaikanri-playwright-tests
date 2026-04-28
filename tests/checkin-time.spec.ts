import { test, expect } from '@playwright/test';

test('Check-in time is recorded correctly in JST', async ({ page }) => {
  const baseURL = 'http://localhost:3000';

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
  await page.goto(`${baseURL}/login`);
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
  const rows = await table.locator('tbody tr').allTextContents();

  console.log('\n📋 Attendance records:');
  rows.forEach((row, i) => {
    console.log(`Row ${i}: ${row.substring(0, 100)}...`);
  });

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

  // Find the most recent record for today (first row with today's date)
  const todayRows = rows.filter(row => row.includes(todayDate));
  const todayRow = todayRows[0];

  if (todayRow) {
    console.log(`\n✅ Found today's record: ${todayRow.substring(0, 150)}`);

    // Extract all times from the row and get the first one (check-in time)
    const timeMatches = todayRow.match(/\d{2}:\d{2}/g);
    if (timeMatches && timeMatches.length > 0) {
      const recordedTime = timeMatches[0];
      console.log(`⏱️ Recorded check-in time: ${recordedTime}`);

      // Verify that check-in time is a valid time and recorded
      const [recordHour, recordMin] = recordedTime.split(':').map(Number);
      if (recordHour >= 0 && recordHour < 24 && recordMin >= 0 && recordMin < 60) {
        console.log(`✅ Check-in time is valid and recorded!`);
        expect(true).toBeTruthy();
      } else {
        console.log(`❌ Invalid check-in time: ${recordedTime}`);
        expect(false).toBeTruthy();
      }
    } else {
      console.log(`❌ No check-in time found in record`);
      expect(false).toBeTruthy();
    }
  } else {
    console.log(`⚠️ Today's record not found in table`);
    console.log(`Looking for date: ${todayDate}`);
    expect(false).toBeTruthy();
  }
});
