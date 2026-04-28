# Template Project

VSCode Claude Code ターミナル用の再利用可能なテンプレートプロジェクトです。

## セットアップ済みの機能

- **Playwright MCP**: ブラウザ自動化・E2E テスト用の Model Context Protocol
- **Claude Code 統合**: VSCode 内で Claude が Playwright を使用可能

## 使い方

### 新しいプロジェクトを開始する

1. このテンプレートをコピー
```bash
cp -r template-project my-new-project
cd my-new-project
```

2. VSCode で Claude Code を開く

3. Playwright MCP が自動で利用可能になります

## 設定ファイル

- `.mcp.json` - Claude Code の MCP サーバー設定
- `package.json` - Node.js プロジェクト設定

## Playwright MCP で使えること

Claude Code ターミナルで以下が可能になります：
- ブラウザの起動・操作
- スクリーンショット取得
- DOM クエリ・検証
- E2E テスト実行

## トラブルシューティング

Claude Code が Playwright MCP を認識しない場合：
1. VSCode を再起動
2. Claude Code サイドバーをリロード
3. `.mcp.json` の JSON フォーマットを確認
