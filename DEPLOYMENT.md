# Cloudflare Pagesで公開する

ローカルの公開準備用設定を追加しました。CloudflareアカウントへのGitHub連携と初回デプロイは、本人による操作が必要です。公開成功とURLはまだ確認していません。

## 初回だけ行うこと

1. [Cloudflareの管理画面](https://dash.cloudflare.com/)へログイン。
2. Workers & Pages → Create application → 画面下のGet started／Continue to PagesでPagesへ進む。
3. Import an existing Git repositoryからGitHubを連携。リポジトリーはtaiga-kikai/UNSCRIPTEDを選ぶ。GitHubのアクセス許可画面では、このリポジトリーだけ選択してよい。
4. 次の設定を入力し、Save and Deployを押す。

| 項目 | 入れる内容 |
| --- | --- |
| Project name | unscripted（使用済みならunscripted-rpgなど） |
| Production branch | main |
| Framework preset | None |
| Build command | npm run build |
| Build output directory | dist |
| Root directory | 空欄（リポジトリーのルート） |
| 環境変数・秘密情報 | 今回は不要 |

.node-versionがNode.jsの22系を指定します。CloudflareでNODE_VERSIONが既に設定されている場合は、矛盾する古い値を解除するか22へ合わせます。

Pagesの静的サイトとして配信するため、Workers用のデプロイコマンドやwrangler設定は今回使いません。

## 成功後

画面に出る実際のhttps://〜.pages.devというURLを開きます。プロジェクト名が未確定なので、URLを事前に決めつけないでください。

- 導入会話→神託・職業選択→探索まで進める。
- 移動・攻撃・スキル・Escメニューが動くか確認する。
- キャラ・地形・スキルアイコンが欠けていないか確認する。
- 公開URLを共有して、別のブラウザーでも開けるか確認する。

現在はキーボードとマウスを使うPC向けです。クラウドへ公開しても、オンライン協力・端末間セーブ同期が追加されるわけではありません。ゲーム処理は各ブラウザー内で実行します。

## 次の更新

Git連携後はmainへのpushが自動ビルド・公開につながります。今後のGitHub更新は公開サイトも更新する操作として扱います。セリフやJSONの変更も含め、再ビルドしたdist一式が配信されます。

公開用はdistだけです。過去に使ってたデータ、ローカルのバックアップ、開発用CMDは配信しません。

## 失敗したとき

| 状況 | まず見るところ |
| --- | --- |
| ビルドが失敗 | デプロイのBuild log。最初のエラー行とNode.jsのバージョン |
| 画面が真っ白 | 出力ディレクトリーがdistか、npm run buildが成功したか |
| UNSCRIPTEDが候補にない | GitHub連携でこのリポジトリーへのアクセスを許可したか |
| Deploy commandの入力が必須 | PagesではなくWorkersの作成画面に入っていないか |

## 設定の場所と根拠

- [.node-version](.node-version)：Cloudflareのビルドに使うNode.jsの系統。
- [package.json](package.json)：npm run buildが型チェック・マップ検証・Viteビルドを実行。
- [vite.config.ts](vite.config.ts)：相対パスで公開素材を参照。
- [Git連携の公式手順](https://developers.cloudflare.com/pages/get-started/git-integration/)
- [Node.jsバージョン指定の公式説明](https://developers.cloudflare.com/pages/configuration/build-image/)
