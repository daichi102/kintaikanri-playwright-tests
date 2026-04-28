# CLAUDE.md

このファイルは、Claude Code (claude.ai/code) がこのリポジトリで作業する際のガイダンスを提供します。

## プロジェクト概要

Claude Code 開発用の再利用可能なテンプレートプロジェクトです。複数の Model Context Protocol (MCP) サーバーが設定されており、Claude Code が Playwright（ブラウザ自動化）、GitHub、Linear、Figma などの外部ツール・サービスと連携できます。

**主な特徴**: Playwright MCP によるブラウザ自動化と E2E テスト。追加の MCP サーバーを後から追加可能な拡張可能な設計。

## アーキテクチャと技術スタック

- **実行環境**: Node.js (CommonJS)
- **主要ツール**: Playwright（ブラウザ自動化）
- **MCP フレームワーク**: Upstash Context7 MCP
- **設定ファイル**: `.mcp.json` - すべての MCP サーバー定義

### 組み込みの MCP サーバー

このプロジェクトには、以下の 9 個の MCP サーバーが事前設定されています：

1. **Playwright** (`@playwright/mcp`) - ブラウザ自動化と E2E テスト
2. **Context7** (`@upstash/context7-mcp`) - Upstash コンテキスト管理
3. **GitHub** - GitHub API（Copilot エンドポイント経由）
4. **Markitdown** - ドキュメント変換・パース
5. **Chrome DevTools** - Chrome デバッグプロトコル
6. **Figma** - デザインツール連携
7. **Linear** - 課題管理（`LINEAR_API_TOKEN` が必要）
8. **Next.js DevTools** - Next.js 開発ツール
9. **Codex** - コード生成・分析

### ファイル構成

- `.mcp.json` - MCP サーバーの定義と設定
- `package.json` - Node.js プロジェクトのメタデータと依存関係
- `node_modules/` - インストール済みの依存パッケージ

## よく使うコマンド

### コマンド一覧表

| コマンド | 説明 | 用途 |
|---------|------|------|
| `npm install` | 依存パッケージをインストール | プロジェクトのセットアップ時、新しい依存関係を追加した後 |
| `npm list` | インストール済みパッケージを一覧表示 | 依存関係の確認 |
| `npm update` | パッケージを最新バージョンに更新 | 依存関係のアップデート |
| `npx playwright test` | Playwright テストスイートを実行 | E2E テストの実行 |
| `npx playwright test --ui` | UI モードでテストを実行（対話的） | テストのデバッグ・視覚的確認 |
| `npx playwright test --headed` | ブラウザウィンドウを表示して実行 | テスト動作の確認 |
| `npx playwright test --debug` | デバッグモードで実行（ステップ実行可能） | テストのトラブルシューティング |
| `npx playwright codegen <URL>` | ブラウザを起動して操作を記録 | テストコード自動生成 |
| `npx playwright install` | ブラウザバイナリをダウンロード | Playwright の初期セットアップ |
| `npx @playwright/mcp@latest` | Playwright MCP サーバー起動 | Claude Code との連携確認 |
| `npx @context7/mcp-server` | Context7 MCP サーバー起動 | Context7 サーバーの確認 |
| `node --version` | Node.js バージョン確認 | 環境確認 |
| `npm --version` | npm バージョン確認 | npm の環境確認 |

## Claude Code での Playwright の使い方

Claude Code は Playwright MCP ツールに直接アクセスできます：

- ブラウザの起動・操作
- スクリーンショット・動画の取得
- DOM 要素のクエリと検証
- E2E テストの実行
- ユーザー操作の自動化（クリック、入力、ナビゲーション）

追加のセットアップは不要です。Claude Code を開いた直後から Playwright ツールが利用可能です。

## 設定と拡張

### 新しい MCP サーバーを追加する

`.mcp.json` を編集して、`mcpServers` に新しいエントリを追加します：

```json
{
  "mcpServers": {
    "your-server": {
      "command": "npx",
      "args": ["@your-org/mcp-server"],
      "env": {
        "YOUR_API_KEY": "${YOUR_API_KEY}"
      }
    }
  }
}
```

HTTP ベースのサーバーの場合：
```json
{
  "your-http-server": {
    "type": "http",
    "url": "https://your-server-url.com/mcp"
  }
}
```

### 環境変数

- `CONTEXT7_API_KEY` - Upstash Context7 認証（事前設定済み）
- `LINEAR_API_TOKEN` - Linear API アクセス（Linear 連携を使う場合は設定）
- その他の MCP サーバーも独自の API キー・トークンが必要な場合があります

`.mcp.json` で環境変数を参照する場合は `${VAR_NAME}` の形式で指定します。

## 開発フロー

1. **このテンプレートをコピー** して新しい Claude Code プロジェクトを開始
2. **`.mcp.json` をカスタマイズ** して必要な MCP サーバーのみを残す
3. **`package.json` の依存関係を更新** する（必要に応じて）
4. **`npm install` を実行** して環境をセットアップ
5. **VSCode で Claude Code を起動** 
6. **MCP サーバーがすぐに利用可能** になります

## トラブルシューティング

**Claude Code が MCP サーバーを認識しない場合：**
- VSCode を再起動
- Claude Code サイドバーをリロード
- `.mcp.json` の JSON フォーマットを確認（JSON リンターを使用）
- `npx` が指定したコマンドを実行できるか確認：`npx @playwright/mcp@latest --help`

**API 認証エラーが発生する場合：**
- 環境変数が正しく設定されているか確認
- `LINEAR_API_TOKEN` はシステム環境変数または `.env` ファイルに定義
- 各サービスで API トークン・キーが有効か確認

**Playwright のインストールに失敗する場合：**
- `npx playwright install` を実行してブラウザバイナリをダウンロード
- Node.js のバージョンが 16 以上か確認：`node --version`
