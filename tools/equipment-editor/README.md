# 装備位置編集の元コード

現在も使う開発ツールです。利用者はルートの「装備位置編集.html」を開きます。

- data.js：6職の画像パスと手・武器の接続点。
- renderer.js：体と武器の重なり・角度を描画。
- ui.js：職業・方向・コマを選ぶ画面。
- editor.js：ドラッグ調整とJSONの検証・入出力。
- user-adjustments.json：反映済みの装備位置設定。実セーブデータではありません。
- index.html：単体HTMLの元になるレイアウト。

変更後はプロジェクトのルートで `node tools/build-equipment-editor.cjs` を実行します。画像生成やAPIは使いません。
