# 自動テスト

[このフォルダーのファイル名を日本語で調べる](../ファイル名の日本語訳.md#tests)

プロジェクトのルートで `npm.cmd test`。テスト名は確認する機能に対応しています。

- combat / allies / friendly-fire：攻撃・仲間・誤射。
- progression / revival：経験値・成長・蘇生。
- boss / guardian / adaptation：中ボス・最終ボス・戦闘傾向への対応。
- opening / ending / dialogue：会話JSON・演出・職業選択。
- stolen / skill / weapon / status：奪取技・職業技・装備・状態異常。
- map / tiled / theme：マップと配置ルール。

素材移動と編集用HTMLの検証はtools/README.mdを参照。テストだけでは実ブラウザーの見た目まで保証しません。
