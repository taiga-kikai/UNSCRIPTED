# RenderでUNSCRIPTEDを公開する

2026-12-11、ユーザーの希望により公開先をCloudflare PagesからRenderへ変更しました。現在のゲームはStatic Siteで配信します。Dockerfile・起動コマンド・専用の常駐サーバーは不要です。2026-12-11、Renderでの公開成功、主要データの配信、ユーザーによるゲーム動作を確認しました。

**[UNSCRIPTEDを遊ぶ](https://unscripted-bf4r.onrender.com)**

## 初回の操作

1. [Renderの管理画面](https://dashboard.render.com/)へログイン。
2. New + → Static Siteを選択。
3. GitHubを連携し、taiga-kikai/UNSCRIPTEDを選択。連携の許可はこのリポジトリーだけで構いません。
4. 次の値を入力し、Deploy Static Siteを押す。

| 項目 | 入力する値 |
| --- | --- |
| Name | unscripted（使用済みなら別の名前） |
| Branch | main |
| Root Directory | 空欄 |
| Build Command | npm ci --include=dev && npm run build |
| Publish Directory | dist |
| 環境変数 | 追加不要。Node.jsは.node-versionの22系を使用 |

Build Commandは、ゲームを作るための部品も導入してからビルドします。Start CommandやDockerの選択はありません。これらが表示された場合はStatic Siteの作成画面か確認してください。

## render.yamlについて

[render.yaml](render.yaml)には同じ内容を設定ファイルとして保存しています。RenderのBlueprint機能から新規作成するときに使えます。上のNew + → Static Siteで手動作成する場合、設定ファイルが自動適用されるとは限らないため表の値を入力します。両方の方法で二重に作る必要はありません。

## 公開後の確認

ビルド成功後に表示される実際のhttps://〜.onrender.comというURLを開きます。現在の公開URLは https://unscripted-bf4r.onrender.com です。

- 導入会話→神託・職業選択→探索まで進める。
- 移動・攻撃・スキル・Escメニューを確認。
- キャラ・マップ・アイコンが欠けていないか確認。
- 別のブラウザーでも開けるか確認。

PCのキーボード・マウス向けです。ゲーム処理はブラウザー内で実行し、Renderは完成ファイルを配信します。公開してもオンライン協力や端末間セーブ同期は追加されません。

## 更新と自動公開

RenderのSettingsでAuto-DeployがOn Commitなら、GitHubへのpush後にRenderが再ビルドして更新します。今後はpushが公開サイトも更新する操作として扱います。セリフや設定だけの変更も再ビルドして反映します。

READMEなど説明書だけを更新するコミットは、件名に[skip render]を付けて不要な再ビルドを省略できます。ゲーム・素材・設定が変わる場合は付けません。

公開対象はdistです。過去に使ってたデータ・開発用CMD・ローカル記録は配信しません。

## エラーが出たら

| 状況 | 確認する場所 |
| --- | --- |
| ビルド失敗 | Renderのログの最初のエラー。Node.jsとBuild Commandを確認 |
| viteやtscが見つからない | Build Commandにnpm ci --include=devが含まれているか |
| 真っ白・ページが見つからない | Publish Directoryがdistで、ビルドが成功したか |
| リポジトリーが出ない | GitHub連携でUNSCRIPTEDへのアクセスを許可したか |
| Node.jsの版が違う | Render側のNODE_VERSION環境変数が.node-versionを上書きしていないか |

## 設定と公式手順

- [.node-version](.node-version)：Node.jsの22系を指定。
- [package.json](package.json)：型チェック・マップ検証・Viteビルド。
- [Static Sitesの公式説明](https://render.com/docs/static-sites)
- [Node.jsのバージョン指定](https://render.com/docs/node-version)
- [render.yamlの公式仕様](https://render.com/docs/blueprint-spec)
