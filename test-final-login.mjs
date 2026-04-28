import { chromium } from 'playwright';

(async () => {
  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();

  console.log('✅ 最終ログインテスト\n');
  console.log('='.repeat(60));

  try {
    // ログインページにアクセス
    console.log('1️⃣ ログインページにアクセス');
    await page.goto('http://localhost:3000/login', { waitUntil: 'load' });
    console.log('✓ ページロード完了');

    // フォーム入力
    console.log('\n2️⃣ ログイン情報入力');
    await page.locator('#employeeNo').fill('0001');
    await page.locator('#pin').fill('0000');
    console.log('✓ 従業員番号: 0001');
    console.log('✓ PIN: 0000');

    // ログインボタンクリック
    console.log('\n3️⃣ ログインボタンクリック');
    const [response] = await Promise.all([
      page.waitForResponse(res => res.url().includes('/api/auth/login')),
      page.getByRole('button', { name: 'ログイン' }).first().click()
    ]);
    console.log(`✓ API レスポンス: ${response.status()}`);

    // ページ遷移待機
    console.log('\n4️⃣ ページ遷移待機中...');
    await page.waitForNavigation({ timeout: 10000 });
    console.log(`✓ 遷移完了: ${page.url()}`);

    // ホームページのコンテンツ確認
    console.log('\n5️⃣ ホームページ確認');
    const title = await page.locator('h1').first().textContent();
    console.log(`✓ タイトル: ${title}`);

    const buttons = await page.getByRole('button').allTextContents();
    console.log(`✓ ボタン: ${buttons.join(', ')}`);

    // 出勤/退勤ボタンを確認
    const checkinBtn = await page.getByRole('button', { name: '出勤' }).isVisible();
    const checkoutBtn = await page.getByRole('button', { name: '退勤' }).isVisible();
    console.log(`✓ 出勤ボタン表示: ${checkinBtn}`);
    console.log(`✓ 退勤ボタン表示: ${checkoutBtn}`);

    // スクリーンショット
    await page.screenshot({ path: './final-login-success.png', fullPage: true });
    console.log('\n📸 スクリーンショット保存: final-login-success.png');

    console.log('\n' + '='.repeat(60));
    console.log('✅ ログイン成功！ページ遷移も正常に動作しています');

  } catch (e) {
    console.log(`\n❌ エラー: ${e.message}`);
    await page.screenshot({ path: './final-login-error.png', fullPage: true });
  }

  await page.waitForTimeout(3000);
  await browser.close();
})();
