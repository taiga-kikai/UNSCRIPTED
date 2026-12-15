# 開発補助ツール

[このフォルダーのファイル名を日本語で調べる](../ファイル名の日本語訳.md#tools)

普段の入口はルートの起動CMDと編集HTMLです。ここは開発者が編集・再生成するときに使います。実行場所はプロジェクトのルート。

| ファイル | 役割・コマンド |
| --- | --- |
| check-map.ts | npm.cmd run check:map：Tiledデータの形式と配置検証 |
| check-project-layout.cjs | node tools/check-project-layout.cjs：素材の参照切れと保管データの保存確認 |
| check-running-game.cjs | 起動CMDから既存サーバーを確認 |
| ensure-common-stairs.cjs | Tiled起動時に共通階段の素材登録を補完 |
| ensure-monster-palette.cjs | Tiled起動時にモンスター画像のパレットを補完 |
| build-equipment-editor.cjs | node tools/build-equipment-editor.cjs：ルートの装備位置編集HTMLを再生成 |
| check-equipment-editor.cjs | node tools/check-equipment-editor.cjs：ドラッグ・JSON・埋め込みを検証 |
| build-walk-data.cjs | 現役6職の画像・接続点から装備編集用data.jsを更新 |
| import-equipment-settings.cjs | node tools/import-equipment-settings.cjs 設定.json：保存した手・武器位置を検証して反映 |
| build-story-editor.cjs | node tools/build-story-editor.cjs：会話演出の単体HTMLを生成 |
| story-editor.ts | 会話演出編集画面の元コード |
| check-story-editor.cjs | node tools/check-story-editor.cjs：演出変更・JSON往復・画像参照を検証 |
| prepare-monster-art.ps1 | モンスター原画を透明PNGに整形。制作原本は保管フォルダーへ保存 |
| build-monster-variants.ps1 | 現役スライム・スケルトンの属性色を生成。画像を上書きするので編集時のみ |
| prepare-legend-weapons.ps1 | 原画からレジェンド武器とアイコンを整形。画像を上書き |
| build-stolen-atlas.ps1 | 保管した原画から奪取アイコン一覧を生成。画像を上書き |

旧マップを作り直す一度限りのコマンドと旧素材確認コマンドは [過去のコマンド](../過去に使ってたデータ/コマンド/) へ移しました。現在のマップを上書きするため、普段は実行しません。

## エンディングの確認

- ending-preview.html / ending-preview.ts：ローカルサーバーで開き、冒険・パン屋の結末を選んで確認。本番と同じ表示コードを使う開発専用ページ。
- check-ending.cjs：本番コードを動かし、両結末の会話・背景・終了とエラー時の復帰を検証。
