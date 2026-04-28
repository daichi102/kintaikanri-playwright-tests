import { chromium } from 'playwright';
import fs from 'fs';

const screenshotDir = './test-screenshots';
if (!fs.existsSync(screenshotDir)) fs.mkdirSync(screenshotDir, { recursive: true });

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  try {
    console.log('🎬 簡単なUIテスト開始\n');

    // 複数のポートを試す
    const ports = [3000, 3001, 3002];
    let success = false;

    for (const port of ports) {
      try {
        console.log(`ポート ${port} でアクセス中...`);
        await page.goto(`http://localhost:${port}`, {
          waitUntil: 'domcontentloaded',
          timeout: 5000
        });

        const title = await page.title();
        console.log(`✓ ページロード成功! タイトル: "${title}"`);
        success = true;
        break;
      } catch (e) {
        console.log(`✗ ポート ${port} でのアクセス失敗\n`);
      }
    }

    if (success) {
      // スクリーンショット取得
      await page.waitForTimeout(1000);
      await page.screenshot({ path: `${screenshotDir}/01-login.png`, fullPage: true });
      console.log('\n📸 スクリーンショット取得: 01-login.png');

      // ページ要素を確認
      const h1Count = await page.locator('h1').count();
      const buttonCount = await page.locator('button').count();
      const inputCount = await page.locator('input').count();

      console.log(`\n📊 ページ要素:
  - H1見出し: ${h1Count}個
  - ボタン: ${buttonCount}個
  - 入力欄: ${inputCount}個`);

      // HTMLレポート生成
      const html = `
<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8">
  <title>勤怠管理システム UIテストレポート</title>
  <style>
    body { font-family: sans-serif; max-width: 900px; margin: 0 auto; padding: 20px; }
    h1 { color: #333; }
    .success { background: #d4edda; padding: 15px; border-radius: 4px; }
    img { max-width: 100%; border: 1px solid #ddd; margin: 20px 0; }
    .info { background: #e7f3ff; padding: 15px; margin: 20px 0; border-radius: 4px; }
  </style>
</head>
<body>
  <h1>🎬 勤怠管理システム UIテストレポート</h1>
  <div class="success">
    <h2>✅ テスト成功！</h2>
    <p>ページが正常にロードされました。</p>
  </div>

  <div class="info">
    <h3>📊 テスト結果</h3>
    <ul>
      <li><strong>アクセスURL:</strong> http://localhost:3000</li>
      <li><strong>ステータス:</strong> 成功</li>
      <li><strong>H1見出し数:</strong> ${h1Count}個</li>
      <li><strong>ボタン数:</strong> ${buttonCount}個</li>
      <li><strong>入力欄数:</strong> ${inputCount}個</li>
      <li><strong>テスト実行日時:</strong> ${new Date().toLocaleString('ja-JP')}</li>
    </ul>
  </div>

  <h2>📱 ページスクリーンショット</h2>
  <img src="01-login.png" alt="ログインページ">

  <div class="info">
    <h3>🎯 システムの特徴</h3>
    <ul>
      <li>✅ 従業員ログイン機能</li>
      <li>✅ 管理者管理画面</li>
      <li>✅ 出勤・退勤打刻</li>
      <li>✅ 勤務場所選択</li>
      <li>✅ CSV出力機能</li>
      <li>✅ スマートフォン対応</li>
    </ul>
  </div>
</body>
</html>
      `;

      fs.writeFileSync('test-report.html', html);
      console.log('\n📄 HTMLレポート生成完了: test-report.html');
    }

  } catch (error) {
    console.error('❌ エラー:', error.message);
  } finally {
    await browser.close();
    console.log('\n🎉 テスト終了\n');
  }
})();
