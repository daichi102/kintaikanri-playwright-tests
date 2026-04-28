import { chromium } from 'playwright';

(async () => {
  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();

  console.log('🔍 ログイン処理デバッグ\n');

  // コンソールメッセージをキャッチ
  page.on('console', msg => {
    console.log(`[${msg.type()}] ${msg.text()}`);
  });

  // ネットワークリクエストをログ
  page.on('request', request => {
    if (request.url().includes('/api/')) {
      console.log(`📤 ${request.method()} ${request.url()}`);
    }
  });

  page.on('response', response => {
    if (response.url().includes('/api/')) {
      console.log(`📥 ${response.status()} ${response.url()}`);
    }
  });

  try {
    console.log('1️⃣ ページをロード中...');
    await page.goto('http://localhost:3000/login', { waitUntil: 'load' });
    console.log('✅ ページロード完了\n');

    console.log('2️⃣ フォーム入力中...');
    await page.locator('#employeeNo').fill('0001');
    await page.locator('#pin').fill('0000');
    console.log('✅ 入力完了\n');

    console.log('3️⃣ ログインボタンクリック中...');
    const loginBtn = page.getByRole('button', { name: 'ログイン' }).first();
    
    // API レスポンスを待機
    const [response] = await Promise.all([
      page.waitForResponse(res => res.url().includes('/api/auth/login')),
      loginBtn.click()
    ]);

    const respData = await response.json();
    console.log(`✅ API レスポンス: ${response.status()}`);
    console.log(`   データ:`, respData);
    console.log();

    // ナビゲーションを試みる
    console.log('4️⃣ ページ遷移待機中...');
    try {
      await page.waitForNavigation({ timeout: 5000 });
      console.log(`✅ 遷移成功: ${page.url()}`);
    } catch (e) {
      console.log(`⏱️ ナビゲーションタイムアウト: ${e.message}`);
      console.log(`   現在のURL: ${page.url()}`);
      
      // 手動でページ遷移を試みる
      console.log('\n5️⃣ 手動でリダイレクト試行...');
      await page.goto('http://localhost:3000/', { waitUntil: 'load' });
      console.log(`✅ 手動遷移成功: ${page.url()}`);
    }

    // 最終確認
    const pageTitle = await page.locator('h1').first().textContent();
    console.log(`\n📄 ページタイトル: ${pageTitle}`);

  } catch (e) {
    console.log(`\n❌ エラー: ${e.message}`);
    console.log(`詳細: ${e.stack}`);
  }

  await page.waitForTimeout(3000);
  await browser.close();
})();
