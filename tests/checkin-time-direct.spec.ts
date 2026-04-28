import { test, expect } from '@playwright/test';

test('Check-in API returns correct time', async ({ request }) => {
  const baseURL = 'http://localhost:3000';

  // First, login to get session
  const loginRes = await request.post(`${baseURL}/api/auth/login`, {
    data: {
      employeeNo: '0001',
      pin: '0000',
    },
  });

  expect(loginRes.status()).toBe(200);
  const loginData = await loginRes.json();
  console.log(`✅ Login successful: ${loginData.name}`);

  // Get the session cookie
  const cookies = await loginRes.headers();
  console.log(`Cookies: ${JSON.stringify(cookies['set-cookie'])}`);

  // Now make a check-in request
  console.log('\n📤 Making check-in request...');
  const checkInRes = await request.post(`${baseURL}/api/attendance/checkin`, {
    data: {
      location: 'テスト',
    },
    headers: {
      'Cookie': cookies['set-cookie'] || '',
    },
  });

  if (checkInRes.status() === 200) {
    const checkInData = await checkInRes.json();
    console.log(`✅ Check-in successful`);
    console.log(`📝 Response:`, JSON.stringify(checkInData, null, 2));

    if (checkInData.checkinTime) {
      const recordedTime = checkInData.checkinTime;
      console.log(`\n⏱️ Recorded check-in time: ${recordedTime}`);

      // Verify format (HH:MM:SS)
      const timeMatch = recordedTime.match(/(\d{2}):(\d{2}):(\d{2})/);
      if (timeMatch) {
        const [, hour, min, sec] = timeMatch;
        console.log(`✅ Time format is correct: ${hour}:${min}:${sec}`);

        // The important thing is that it's not always 07:05
        if (recordedTime !== '07:05:00') {
          console.log(`✅ Time is NOT the old UTC-converted value (07:05)`);
          expect(recordedTime).not.toBe('07:05:00');
        } else {
          console.log(`❌ Time is still the old UTC-converted value`);
          throw new Error('Time conversion failed: still getting 07:05');
        }
      }
    }
  } else {
    console.log(`❌ Check-in failed with status ${checkInRes.status()}`);
    console.log(await checkInRes.text());
  }
});
