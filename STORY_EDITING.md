# 導入ストーリーの編集

セリフの正本は [opening.json](public/story/opening.json) です。文章を画像に描き込んでいないので、画像生成をやり直す必要はありません。

## セリフを変える

1. `public/story/opening.json` をVS Codeなどで開く。
2. `nodes` 内で変えたいセリフの `text` を編集する。
3. 保存し、ゲームを開き直す。導入は最初から再生される。

例：

```json
{
  "id": "friend-call",
  "type": "line",
  "scene": "town",
  "speaker": "friend",
  "text": "おーい！ 何してるんだ！\n早く行こうぜ！"
}
```

`\n` は会話枠の中で改行する記号です。文の前後の `"` と、項目の区切りの `,` は残してください。

| 変えたいもの | 編集する項目 |
| --- | --- |
| 会話の文章 | 各会話の `text` |
| 幼馴染などの表示名 | `speakers` の `name` |
| 次へ・探索開始などのボタン | `controls` |
| 神の質問と答え | `type: question` の `text` と `choices` |
| 受諾・拒否の文言 | `type: vocation` の `accept` / `reject` |
| 拒否後の神のセリフ | `rejectionText` / `choiceText` |
| 職業確認のセリフとボタン | `confirmText` / `confirmYes` / `confirmNo` |
| 場面の背景 | `scenes` の `image` と `alt` |
| 会話枠の大きさ・色・目覚め演出 | `src/opening.css` |

`{job}` は決まった職業名へ置き換わります。職業名をセリフへ固定で書かず、ここを残してください。

## 質問と職業

3問の各答えにある `jobs` へ職業の内部名を入れます。最も多く選ばれた職業が神の提案になります。同点は下の順番で先の職業に決まります（現在の仮ルール）。

`warrior`＝戦士、`knight`＝騎士、`offensive-mage`＝魔法使い、`support-mage`＝支援魔法使い、`thief`＝盗賊、`archer`＝弓使い。

質問は2〜3問にできます。職業決定より前に配置してください。`nodes` の配列の順番が会話順です。IDは重複させず、`vocation` は1回、`launch` は最後の1回にします。

## 今回の流れ

暗闇から目覚める → 街で幼馴染に呼ばれる → 教会の祭典 → 祈りと神託 → 3問に答える → 職業の提案。

- 「それでお願いします！」：提案を受け入れて会話が続く。
- 「えっ（嫌だなぁ……）」：神の特別な許可 → 6職から選択 → 確認。選び直しも可能。

その後、神官と幼馴染の会話 → 翌朝の迷宮入口 → 「探索を始める」で既存の第1層へ接続します。主人公1人で開始し、仲間の救出は既存の仕組みです。幼馴染はこの時点では戦闘パーティーへ加わりません。

## 画像と確認

背景は [public/assets/story](public/assets/story/) の4枚。文字は入っていません。場面追加・画像変更では英小文字・数字・ハイフンのPNG名にし、このフォルダーへ置きます。生成指示は [prompts.json](過去に使ってたデータ/イラスト/制作原本/opening-story/prompts.json)。組み込み画像生成を使用しました。

ゲーム起動後に自動再生します。画面クリック・「次へ」・Enter・Spaceで進め、質問と職業はボタンで選びます。右上から明示的に導入を飛ばして、通常の6職選択へ進むこともできます。再読込すると物語の最初に戻ります。天使以外の人物の立ち絵・途中保存・音声・BGMは未実装です。

## 天使のサポート（実装済み）

職業決定後、神が天使を紹介します。紹介の文章は `public/story/opening.json` の `angel-introduction` から編集できます。天使の立ち絵も表示します。

探索中の言葉は `public/story/angel.json` です。`name` は名前、`portrait` は顔画像、`greetings` は挨拶、`growth` はレベルアップ、`loot` は入手、`treasure` は宝箱、`friendlyFire` はFF注意、`event` はその他の出来事です。各配列にセリフを追加できます。

成長・入手・宝箱・その他では **`{detail}` を必ず残してください**。実際のレベル・武器名・本数をそこへ差し込みます。セリフはイベント番号で選ぶため、戦闘の乱数や再描画で変わりません。

天使は戦闘・被弾・経験値分配・仲間枠に参加しません。欄内は直近40件の会話履歴です。FF注意は実際に仲間へ命中したときに表示し、連撃による連投を防ぐ間隔は `balance.json` の `friendlyFireCommentCooldownMs`（仮値2500＝2.5秒）で調整できます。

## 第2層の中ボスと神の割り込み

[public/story/guardian.json](public/story/guardian.json) を編集します。`bossName` は中ボス名、`lines` は自動再生順です。`speaker` は `god`／`angel`、`text` は文章、`red` は赤い強調、`durationMs` は表示時間（1000＝1秒、500〜30000）です。`{boss}` は中ボス名に置き換わります。最初はgod、最後はangelにしてください。

神の間は天使欄を丸ごと専用フレームに切り替えます。最後の神の言葉は **「Ctrl Cっと」**。強制終了を説明する文章や、実際のキー入力はありません。その後天使の会話に戻り、最終行の時間が終わると階段が使えます。戦闘は一連の会話中停止します。

## 仮エンディング

`public/story/ending.json` の `lines` を配列順に読みます。`speaker` は話者、`text` は文章です。神の討伐後、「次へ」で読み進め、最後に「冒険の記録を見る」で結果画面へ進みます。現在の結末は仮案です。文章だけを編集可能で、最終決定ではありません。

階層ごとの天使の助言は `src/combat-insights.ts` の `floorAdvice`、判定値は `balance.json` の `insight` グループを編集します。実測した内容を説明する定型文で、生成AIは使いません。

## 最終決戦前・第二形態の会話（2026-12-11）

`public/story/final-confrontation.json` を編集します。

- `title`：神の間の見出し。`background`：プロジェクト内の背景PNG。
- `intro`：戦闘前の会話。`speaker` は「神」または「主人公」、`text` は文章。配列順にクリックで進み、最後は「最終決戦へ」。
- `transform`：HP50％以下で流す神の独白。`speaker` は `god` 固定、`text` は文章、`red` は赤い強調、`durationMs` は1行の表示時間（1000＝1秒）。各500〜30000ms。

独白は自動再生で、終了後に天使欄へ戻って第二形態の戦闘を再開します。どちらの会話中も戦闘は進みません。結末は従来どおり `ending.json` を編集してください。

## 会話イラストを変える

- public/story/opening.json の speakers で、各人物の portrait を画像の場所へ変更します。画像は public/assets/story/ に置きます。
- 幼馴染は dialogue-cast-v1.png の portraitFrame: 1、神官は同じ画像の portraitFrame: 2。位置は0から数えます。
- 単独画像へ変える場合は portraitFrame を削除してください。天使・神は単独画像です。
- 主人公・心の声・地の文にはイラストを出しません。生成シート左側の仮主人公も未採用です。
- 右側の話者表示は、導入・決戦前・エンディングで共通です。JSONの名前を変更した場合、決戦前やエンディング側の話者名も揃えてください。

人物の表示位置は全員、会話枠の右上に統一しています。神は god-divine-v1.png（第二形態）を使います。位置・大きさは src/style.css の「会話枠は下側いっぱい」の項目で調整できます。

人物の下の名札は表示しません。下端のなじませ方はsrc/style.cssのdialogue-portrait-artのmask-image、影と彩度はdialogue-speaker-portraitのfilterで調整できます。街・教会・神の間・決戦前・エンディングで共通です。

## 神の問いかけ・神託3問（2026-12-11）

- 中ボス後：`public/story/guardian.json` の `lines`。
- 決戦前：`public/story/final-confrontation.json` の `intro`。
- 神託：`public/story/opening.json`。現在3問、全8職に各3種類の回答。質問数は2〜5問に対応。

セリフに `red: true` で赤文字、`fontScale: 1.65` で文字倍率（0.8〜2.5）、`delayMs: 1600` で表示前の沈黙（0〜5000ミリ秒）を指定できます。`addressViewer: true` は決戦前の画面の縁を暗くします。JSONでは各項目名を二重引用符で囲みます。

沈黙中はクリック・Enter・Spaceで先へ飛ばせません。自動会話の `durationMs` は文章を読める時間で、沈黙は別に加算します。決戦前は沈黙後にクリックで進み、最後の確認後に戦闘開始。会話中は戦闘停止します。音声はありません。

保存後は開発画面を再読み込み。配布版への反映は再ビルドが必要です。演出処理と日本語コメントは `src/dialogue-cues.ts`、`src/final-confrontation-ui.ts`、`src/guardian-ui.ts` にあります。

決戦直前の「今度こそ、おまえの選択で救えるのか。」は、第一形態（借り物の姿）の画像を表示します。対象行の`portrait`に`assets/world/final-shadow-v1.png`を指定済み。省略すると通常の第二形態へ戻ります。神のセリフだけに指定でき、プロジェクト内のstory/worldのPNGを使います。


## 中ボス後の一行表示とテンポ

`guardian.json`の指定行に`singleLine: true`を追加。通信中は操作スロットを隠して下段を全幅で使い、必要なら文字サイズを縮めて一行に収めます。文章は維持し、表示時間・沈黙を合わせて約27秒へ短縮。`durationMs`は読める時間、`delayMs`は表示前の間です。


## 神を確認しながら動かす

1. プロジェクトの`会話演出を編集.html`をダブルクリック。サーバー起動は不要。
2. セリフを選び、大きさ・左右上下・近づく時間を調整。スライダーは即時反映。「この場面を再生」で動きを確認。設定パネルは隠せます。
3. 「確認中は待ち時間を省略」を外すと本番の間も再生。「表示する姿」で第二形態／借り物の姿を切替。
4. 「JSONを保存」で保存し、`public/story/final-confrontation.json`を置き換えてゲームを再読み込み。保存JSONをCodexへ渡して反映を依頼しても構いません。

`portraitStage`の例：`{"scale":3.4,"x":-23,"y":30,"durationMs":1600}`。scaleは0.5〜4、xは-45〜45、yは-40〜60、移動時間は0〜5000ミリ秒。マイナスxで左、プラスyで下。省略した行は直前の設定を維持します。

編集HTMLは作成時点の会話を内蔵しています。後から元JSONだけを変更した場合は、HTMLの読み込み欄から最新JSONを選んでください。HTML本体の再作成は`node tools/build-story-editor.cjs`。画像の再生成は不要です。
