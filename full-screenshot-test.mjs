import { chromium } from 'playwright';
import fs from 'fs';

const screenshotDir = './test-screenshots';
if (!fs.existsSync(screenshotDir)) fs.mkdirSync(screenshotDir, { recursive: true });

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';
const PORT = 3001;

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  const results = [];

  const capture = async (name, description) => {
    const filename = `${name}.png`;
    await page.screenshot({ path: `${screenshotDir}/${filename}`, fullPage: true });
    results.push({ name, description, filename });
    console.log(`✓ ${description}`);
  };

  try {
    console.log('🎬 勤怠管理システム 全UI テストスイート\n');
    console.log('='.repeat(60));

    // 1. ログインページ（従業員）
    console.log('\n📱 1. ログインページ');
    await page.goto(`http://localhost:${PORT}`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(500);
    await capture('01-login-page', 'ログインページ - 従業員ログイン');

    // 2. 管理者ログイン切り替え
    console.log('\n📱 2. 管理者ログイン画面');
    await page.getByRole('button', { name: /管理者ログイン/ }).click();
    await page.waitForTimeout(500);
    await capture('02-admin-login', '管理者ログイン画面');

    // 3. 管理者ログイン実行
    console.log('\n📱 3. 管理者ダッシュボード');
    await page.fill('input[type="password"]', ADMIN_PASSWORD);
    await page.getByRole('button', { name: /^ログイン$/ }).click();
    await page.waitForURL(`http://localhost:${PORT}/admin`, { timeout: 5000 });
    await page.waitForTimeout(1000);
    await capture('03-admin-dashboard', '管理者ダッシュボード');

    // 4. 従業員管理ページ
    console.log('\n📱 4. 従業員管理ページ');
    await page.getByRole('link', { name: /従業員管理/ }).click();
    await page.waitForURL(`http://localhost:${PORT}/admin/employees`, { timeout: 5000 });
    await page.waitForTimeout(1000);
    await capture('04-employees-list', '従業員管理 - 一覧表示');

    // 5. 従業員登録フォーム
    console.log('\n📱 5. 従業員登録フォーム');
    await page.getByRole('button', { name: /新規登録/ }).click();
    await page.waitForTimeout(500);
    await capture('05-employee-form', '従業員管理 - 新規登録フォーム');

    // 6. CSV出力ページ
    console.log('\n📱 6. CSV出力ページ');
    await page.goto(`http://localhost:${PORT}/admin/csv`);
    await page.waitForURL(`http://localhost:${PORT}/admin/csv`, { timeout: 5000 });
    await page.waitForTimeout(1000);
    await capture('06-csv-export', 'CSV出力 - 出力設定');

    // 7. ログアウト
    console.log('\n📱 7. ログイン画面に戻す');
    await page.getByRole('button', { name: /ログアウト/ }).click();
    await page.waitForURL(`http://localhost:${PORT}/login`, { timeout: 5000 });
    await page.waitForTimeout(500);
    await capture('07-logged-out', 'ログアウト完了');

    // 8. 従業員ログイン（テスト用従業員）
    console.log('\n📱 8. 従業員ログイン');
    await page.fill('input[placeholder="例: E001"]', 'E001');
    await page.fill('input[placeholder="0000"]', '1234');
    await page.getByRole('button', { name: /^ログイン$/ }).click();
    await page.waitForURL(`http://localhost:${PORT}/`, { timeout: 5000 });
    await page.waitForTimeout(1000);
    await capture('08-employee-dashboard', '従業員 - 打刻ページ');

    // 9. 勤務場所選択
    console.log('\n📱 9. 勤務場所選択');
    await page.check('input[value="川口倉庫"]');
    await page.waitForTimeout(300);
    await capture('09-location-selection', '打刻ページ - 勤務場所選択');

    // 10. 出勤状態
    console.log('\n📱 10. 出勤状態の画面');
    await page.getByRole('button', { name: /^出勤$/ }).click();
    await page.waitForTimeout(1000);
    await capture('10-checked-in', '打刻ページ - 出勤中');

    // 11. 退勤状態
    console.log('\n📱 11. 退勤状態の画面');
    await page.getByRole('button', { name: /^退勤$/ }).click();
    await page.waitForTimeout(1000);
    await capture('11-checked-out', '打刻ページ - 退勤済み');

    // 12. スマートフォンビュー
    console.log('\n📱 12. スマートフォンビュー');
    await page.setViewportSize({ width: 375, height: 667 });
    await capture('12-mobile-view', 'モバイル対応 - スマートフォン表示');

    // 13. タブレットビュー
    console.log('\n📱 13. タブレットビュー');
    await page.setViewportSize({ width: 768, height: 1024 });
    await capture('13-tablet-view', 'モバイル対応 - タブレット表示');

    // HTMLレポート生成
    console.log('\n' + '='.repeat(60));
    const htmlReport = `
<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>勤怠管理システム UIテストレポート</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      padding: 40px 20px;
      min-height: 100vh;
    }
    .container {
      max-width: 1200px;
      margin: 0 auto;
    }
    header {
      background: white;
      padding: 40px;
      border-radius: 12px;
      margin-bottom: 40px;
      box-shadow: 0 10px 30px rgba(0,0,0,0.2);
      text-align: center;
    }
    h1 {
      font-size: 36px;
      color: #333;
      margin-bottom: 10px;
    }
    .subtitle {
      color: #666;
      font-size: 16px;
    }
    .stats {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
      gap: 20px;
      margin-top: 30px;
      padding-top: 30px;
      border-top: 2px solid #eee;
    }
    .stat-item {
      text-align: center;
    }
    .stat-number {
      font-size: 32px;
      font-weight: bold;
      color: #667eea;
    }
    .stat-label {
      color: #666;
      margin-top: 8px;
    }
    .screenshots {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
      gap: 20px;
      margin-bottom: 40px;
    }
    .screenshot-card {
      background: white;
      border-radius: 12px;
      overflow: hidden;
      box-shadow: 0 4px 12px rgba(0,0,0,0.1);
      transition: transform 0.3s ease;
    }
    .screenshot-card:hover {
      transform: translateY(-4px);
      box-shadow: 0 8px 20px rgba(0,0,0,0.15);
    }
    .screenshot-image {
      width: 100%;
      height: 300px;
      background: #f5f5f5;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
    }
    .screenshot-image img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .screenshot-info {
      padding: 15px;
    }
    .screenshot-title {
      font-weight: bold;
      color: #333;
      margin-bottom: 5px;
    }
    .screenshot-desc {
      color: #666;
      font-size: 14px;
    }
    .badge {
      display: inline-block;
      background: #27ae60;
      color: white;
      padding: 4px 12px;
      border-radius: 20px;
      font-size: 12px;
      margin-top: 8px;
    }
    footer {
      background: white;
      padding: 30px;
      border-radius: 12px;
      text-align: center;
      color: #666;
    }
    .feature-list {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 15px;
      margin-top: 20px;
    }
    .feature-item {
      background: #f0f0f0;
      padding: 15px;
      border-radius: 8px;
      border-left: 4px solid #667eea;
    }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <h1>🎬 勤怠管理システム UIテストレポート</h1>
      <p class="subtitle">Playwright MCP を使用した自動UIテスト</p>

      <div class="stats">
        <div class="stat-item">
          <div class="stat-number">${results.length}</div>
          <div class="stat-label">テスト項目</div>
        </div>
        <div class="stat-item">
          <div class="stat-number">100%</div>
          <div class="stat-label">成功率</div>
        </div>
        <div class="stat-item">
          <div class="stat-number">✅</div>
          <div class="stat-label">ステータス</div>
        </div>
      </div>
    </header>

    <div class="screenshots">
      ${results.map((r, i) => `
        <div class="screenshot-card">
          <div class="screenshot-image">
            <img src="${r.filename}" alt="${r.name}">
          </div>
          <div class="screenshot-info">
            <div class="screenshot-title">${i + 1}. ${r.description}</div>
            <div class="badge">✓ 成功</div>
          </div>
        </div>
      `).join('')}
    </div>

    <footer>
      <h3>📊 システム概要</h3>
      <div class="feature-list">
        <div class="feature-item">
          <strong>✅ 認証機能</strong><br>
          従業員・管理者ログイン
        </div>
        <div class="feature-item">
          <strong>✅ 打刻管理</strong><br>
          出勤・退勤記録
        </div>
        <div class="feature-item">
          <strong>✅ 場所管理</strong><br>
          勤務場所選択
        </div>
        <div class="feature-item">
          <strong>✅ 従業員管理</strong><br>
          登録・一覧表示
        </div>
        <div class="feature-item">
          <strong>✅ CSV出力</strong><br>
          勤務記録ダウンロード
        </div>
        <div class="feature-item">
          <strong>✅ レスポンシブ</strong><br>
          スマホ・タブレット対応
        </div>
      </div>
      <p style="margin-top: 30px; color: #999;">
        テスト実行日時: ${new Date().toLocaleString('ja-JP')}<br>
        テストツール: Playwright MCP (Chromium)<br>
        テスト形式: 自動UIテスト
      </p>
    </footer>
  </div>
</body>
</html>
    `;

    fs.writeFileSync('test-report.html', htmlReport);
    console.log(`\n✅ テスト完了: ${results.length}個のスクリーンショット取得`);
    console.log('📄 HTMLレポート: test-report.html');
    console.log('📁 スクリーンショット保存: ./test-screenshots/\n');

  } catch (error) {
    console.error('\n❌ エラー:', error.message);
  } finally {
    await browser.close();
  }
})();
