# 技術構成と構築方針

## 確定構成

| 役割 | 採用 |
| --- | --- |
| 言語 | TypeScript |
| ゲームエンジン | Phaser 3 |
| 開発・ビルド | Vite |
| セーブ | LocalStorage 3枠、プレイ中の自動保存 |
| 公開 | Cloudflare Pages |
| ソース・仕様管理 | GitHub |
| 戦闘分析 | ローカルのルール判定・定型文 |

具体的な依存版とNode.js版は未固定。取得できた会話にはNode.js等のバージョン報告があるが、現在の端末で再確認していない。環境構築時に互換性を検証してlockfileへ固定する。

## ディレクトリー案（未作成）

```text
src/
  ゲームの起動入力画面表示.ts
  scenes/
  combat/
  analysis/
  save/
  data/
  ui/
public/assets/
tests/
```

Phaser表示層から戦闘分析・保存検証を分離する。分析は戦闘イベントを集計し、バージョン付きルールで評価する。保存は型検証後に書き込み、読み込み・移行・失敗通知を一箇所へまとめる。テスト用ライブラリーの選択は未決。

## 環境構築時の作業案

1. 既存ファイルとGit状態、Node.js・npmの利用可否を確認する。
2. TypeScript / Viteの最小構成へPhaser 3を導入する。使用中のフォルダーを初期化処理で上書きしない。
3. `dev`、`build`、`preview`、`typecheck` をpackage.jsonに定義する案。`build` に型チェックを含めるか別に実行するかを明記する。
4. `.gitignore` に `node_modules/`、`dist/`、ローカル秘密設定を追加する。lockfileは管理対象とする。
5. 起動・型チェック・本番ビルドを確認後、READMEへ実際の手順を書く。

これらは実行済み手順ではない。PowerShellでnpm.ps1が拒否される場合は `npm.cmd` を使用する。

## Cloudflare Pages連携案

GitHub連携で静的成果物を公開する。設定候補はビルド `npm run build`、出力 `dist`。ルートディレクトリー、Node.js版、本番ブランチ、プレビュー方針、URL、アカウントは未決。初回設定時に公式情報と実プロジェクトを確認する。

公開前に、本番ビルドで画像・音・日本語表示・セーブ復元を確認する。生成AIのAPIキーは不要。Viteでクライアントへ渡す環境変数に秘密情報を入れない。

GitHubへのpushと本番公開が連動する構成では、仕様文書のみの変更でもビルドが走る場合がある。実際の自動公開条件を設定時に記録する。GitHub接続と資料登録は完了。Cloudflareのアカウント接続・デプロイ・料金プラン確認は未実施。

## 2026-12-05：導入・検証済み

Node.js 26.13.0、npm 11.20.0、TypeScript 5.9.3、Phaser 3.90.0、Vite 7.3.8、Tiled 1.12.2。依存はpackage-lock.jsonに固定。npm.cmd testは10件成功、buildは型チェックとマップ検証を含む。出力はdist。開発はゲームを起動.cmd、編集はTILED_EDITING.mdを参照。Cloudflare Pagesは未設定。


## 配信素材と制作データの分離（2026-12-11）

Viteの配信素材はpublic。制作原本・旧素材は「過去に使ってたデータ」へ保存しdistから分離。装備位置編集の元コードはtools/equipment-editor、単体HTMLはルート。FILE_GUIDE.mdで役割を案内。

## Cloudflare Pagesの公開準備（2026-12-11）

.node-versionでNode.js 22系を指定。Git連携するmainをnpm run buildでビルドし、distを配信する。本人の初回連携・デプロイ成功・公開URLの確認は未実施。入力値はDEPLOYMENT.md。

## 公開先の変更（2026-12-11・確定）

ユーザーの希望により公開先をCloudflare PagesからRenderのStatic Siteへ変更。この決定が以前のCloudflare Pages方針より優先する。設定はrender.yaml、本人の初回操作はDEPLOYMENT.md。main／npm ci --include=dev && npm run build／dist。Node.jsは.node-versionの22系。公開URLと初回デプロイ成功は未確認。自動デプロイ設定後のmainへのpushは公開更新につながる。

## 保存実装（2026-12-12）

LocalStorage3枠へ約2秒ごと・メニュー・終了時に自動保存し、保存した場所から再開。手動JSON入出力は削除。src/自動保存3枠と読み込み.tsが保存形式、src/途中再開データの検証と復元形式.tsが途中状態の検証、src/タイトルと続きからの画面.tsが画面、src/戦闘移動回復の中心処理.tsが復元を担当。専用サーバーやログインは不要。
