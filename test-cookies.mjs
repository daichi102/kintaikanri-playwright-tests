import { chromium } from 'playwright';

(async () => {
  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();

  console.log('🍪 クッキー確認テスト\n');

  try {
    // ログイン
    await page.goto('http://localhost:3000/login', { waitUntil: 'load' });
    console.log('1️⃣ ログインページにアクセス');
    
    // ログイン前のクッキーを確認
    const cookies1 = await page.context().cookies();
    console.log(`\n📍 ログイン前のクッキー:`);
    console.log(`   ${cookies1.length} 個`);
    cookies1.forEach(c => console.log(`   - ${c.name}=${c.value?.substring(0, 20)}...`));

    // ログイン処理
    await page.locator('#employeeNo').fill('0001');
    await page.locator('#pin').fill('0000');
    
    const [response] = await Promise.all([
      page.waitForResponse(res => res.url().includes('/api/auth/login')),
      page.getByRole('button', { name: 'ログイン' }).first().click()
    ]);

    console.log(`\n2️⃣ ログイン API レスポンス: ${response.status()}`);
    
    // ログイン API のレスポンスヘッダーを確認
    const setCookieHeader = response.headers()['set-cookie'];
    console.log(`   Set-Cookie: ${setCookieHeader?.substring(0, 50)}...`);

    await page.waitForTimeout(1000);

    // ログイン後のクッキーを確認
    const cookies2 = await page.context().cookies();
    console.log(`\n3️⃣ ログイン後のクッキー:`);
    console.log(`   ${cookies2.length} 個`);
    cookies2.forEach(c => {
      console.log(`   - ${c.name}=${c.value?.substring(0, 20)}...`);
      if (c.name === 'session') {
        console.log(`     (httpOnly: ${c.httpOnly}, secure: ${c.secure}, sameSite: ${c.sameSite})`);
      }
    });

    // document.cookie でも確認
    console.log(`\n4️⃣ document.cookie (JavaScript から):`)
    const docCookies = await page.evaluate(() => document.cookie);
    console.log(`   "${docCookies}"`);

  } catch (e) {
    console.log(`❌ エラー: ${e.message}`);
  }

  await page.waitForTimeout(3000);
  await browser.close();
})();
