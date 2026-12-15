# ファイルの案内

**英語の名前から探すときは [全ファイル名の日本語訳と役割一覧](ファイル名の日本語訳.md)。このページは「何を変えたいか」から編集先を探す案内です。

[構成図・処理の流れ・拡張子の読み方](ARCHITECTURE.md)から、プログラム全体の関係を確認できます。

UNSCRIPTEDを初めて見る人向けの案内です。ゲーム仕様の正本は [仕様書](AI_Action_RPG_仕様書.md) です。

## まず開く場所

| 目的 | 場所 |
| --- | --- |
| 遊ぶ | `ゲームを起動.cmd` |
| クリア後の裏ボスを調整する | 会話：`public/story/afterstory.json`／強さ・戦場名：`public/config/afterstory.json`／地形：`public/maps/afterstory-*.tmj` |
| EXTRA全30種の画像・名前・効果を見る | **[スキル画像と効果の一覧.html](スキル画像と効果の一覧.html)** をダブルクリック。サーバー起動不要。各技の「数値と待ち時間」で詳細表示 |
| マップを作る | `Tiledで部屋を編集.cmd` → `public/maps/` |
| 強さ・出現率・CDを変える | `public/config/balance.json` と [設定の説明](public/config/設定の説明.md) |
| ボス戦なしで両エンディングを見る | ローカルサーバーの `/tools/ending-preview.html`。手順は [会話編集ガイド](STORY_EDITING.md) |
| セリフを変える | `public/story/` のJSONと [会話編集ガイド](STORY_EDITING.md) |
| 神の接近演出を確認する | `会話演出を編集.html` |
| 武器の持ち位置を変える | `装備位置編集.html` → JSONで保存 |
| 画像を差し替える | `public/assets/`（現在ゲーム・Tiledが参照する素材） |
| 以前の画像・試作を探す | [過去に使ってたデータ](過去に使ってたデータ/README.md) |

## フォルダーの役割

| 場所 | 役割 |
| --- | --- |
| `src/` | ゲーム本体。処理の先頭と近くに日本語説明 |
| `public/maps/` | 現役・編集用のTiledマップ。未接続の火山・海中も保持 |
| `public/assets/characters/` | 8職の体・武器・顔・手の接続点。`walk-v1`も現役 |
| `public/assets/world/` | 敵・地形・階段・宝箱・ボスの画像 |
| `public/assets/ui/` | 通常攻撃・スキル・状態表示のアイコン |
| `public/assets/story/` | 会話背景と人物のイラスト |
| `public/assets/weapons/` | レジェンド武器の表示用画像 |
| `public/config/` | バランス・奪取技・敵素材・タイルの設定 |
| `public/story/` | 導入・天使・中ボス後・最終決戦・結末の文章 |
| `tools/` | 編集画面の生成・検証・Tiled素材登録など開発補助 |
| `tools/equipment-editor/` | 装備位置編集HTMLの元コード。直接使う入口はルートのHTML |
| `tests/` | 戦闘・入力検証・成長などの自動テスト |
| `extensions/` | Tiledの編集補助 |
| `過去に使ってたデータ/` | 配信しない旧素材・制作原本・旧コマンド |
| `node_modules/` | npmで導入する部品。GitHubへ登録しない |
| `dist/` | `npm.cmd run build`で作る公開用データ。手編集しない |

## ゲームの処理を探す

| ファイル | 役割 |
| --- | --- |
| [allies.ts](src/allies.ts) | 仲間の職業・能力・行動条件を定義 |
| [analysis.ts](src/analysis.ts) | 戦闘記録を重複なく集計し助言を判定 |
| [angel-support.ts](src/angel-support.ts) | 天使の案内とイベントごとのセリフを管理 |
| [attack-warning.ts](src/attack-warning.ts) | 範囲攻撃の予兆と発動待ちを管理 |
| [balance.ts](src/balance.ts) | 調整用JSONを読み込み数値の形式を検証 |
| [boss-adaptation.ts](src/boss-adaptation.ts) | 職業と戦闘傾向からラスボスの攻撃傾向を選択 |
| [combat-insights.ts](src/combat-insights.ts) | 階層ごとの戦闘傾向を記録・集計 |
| [combat.ts](src/combat.ts) | 攻撃・移動・回復・敵味方の戦闘処理 |
| [comment-feed.ts](src/comment-feed.ts) | 戦闘中のイベント履歴を保持 |
| [dialogue-cues.ts](src/dialogue-cues.ts) | セリフの文字色・大きさ・表示間隔を制御 |
| [effects-ui.ts](src/effects-ui.ts) | 強化・状態異常をプロフィールに表示 |
| [ending-story.ts](src/ending-story.ts) | エンディング文章の形式を検証 |
| [ending-ui.ts](src/ending-ui.ts) | エンディングの会話画面を表示 |
| [enemy-scaling.ts](src/enemy-scaling.ts) | 階層とチーム平均Lvから通常敵の能力・経験値を出現時に固定 |
| [enemy-types.ts](src/enemy-types.ts) | モンスターの種類・素材名・属性を定義 |
| [final-boss.ts](src/final-boss.ts) | ラスボスの能力と二段階の戦闘を管理 |
| [final-confrontation-ui.ts](src/final-confrontation-ui.ts) | 最終決戦前の会話と神の接近演出を表示 |
| [final-confrontation.ts](src/final-confrontation.ts) | 最終決戦前の会話データを検証 |
| [floors.ts](src/floors.ts) | 階層の順序と階段の位置判定を定義 |
| [friendly-fire.ts](src/friendly-fire.ts) | 味方への誤射と攻撃前の安全確認を判定 |
| [guardian-ui.ts](src/guardian-ui.ts) | 中ボス後の神による会話乗っ取りを表示 |
| [guardian.ts](src/guardian.ts) | 中ボス出現・強さ・討伐イベントを管理 |
| [hud.ts](src/hud.ts) | HPやレベルなど画面表示用の情報を組み立て |
| [knights.ts](src/knights.ts) | 仲間の初期データと共通処理を管理 |
| [main.ts](src/main.ts) | Phaserの起動・描画・入力と各機能を接続 |
| [map.ts](src/map.ts) | Tiledの床・壁・出現位置を読み込み検証 |
| [minimap.ts](src/minimap.ts) | Tiledの地形と敵味方の位置を小地図に描画 |
| [opening-story.ts](src/opening-story.ts) | 導入会話・神託の質問と職業選択を管理 |
| [opening-ui.ts](src/opening-ui.ts) | 導入会話と職業選択の画面操作を表示 |
| [opening.css](src/opening.css) | 導入会話の配置と演出の見た目を指定 |
| [party-ui.ts](src/party-ui.ts) | パーティー選択と仲間の顔表示を管理 |
| [party.ts](src/party.ts) | 救出する仲間の選出と配置条件を管理 |
| [portrait-staging.ts](src/portrait-staging.ts) | 会話人物の拡大率・位置・接近時間を調整 |
| [progression.ts](src/progression.ts) | 経験値・レベル・覚醒・成長を計算 |
| [skill-details.ts](src/skill-details.ts) | 職業スキルの説明とレベル別情報を作成 |
| [snipe.ts](src/snipe.ts) | 弓のチャージ時間と威力を計算 |
| [status-ui.ts](src/status-ui.ts) | ステータスと装備メニューを表示 |
| [status.ts](src/status.ts) | 毒・炎など状態異常の持続とダメージを計算 |
| [stolen-skills.ts](src/stolen-skills.ts) | 奪取スキルの習得・成長・効果を管理 |
| [stolen-ui.ts](src/stolen-ui.ts) | 奪取スキルの選択と詳細画面を表示 |
| [story-portrait.ts](src/story-portrait.ts) | 話者に対応する会話用イラストを選択 |
| [style.css](src/style.css) | 戦闘画面・プロフィール・メニューの見た目を指定 |
| [tile-catalog.ts](src/tile-catalog.ts) | Tiledのタイル番号と通行判定を対応づけ |
| [weapon-visuals.ts](src/weapon-visuals.ts) | 装備した武器の画像と持ち位置を選択 |
| [weapons.ts](src/weapons.ts) | 武器の種類・装備条件・属性と抽選を管理 |

## 検証と公開準備

`npm.cmd test`、`npm.cmd run build`、`node tools/check-project-layout.cjs`で確認します。編集ツールの詳細は [toolsの案内](tools/README.md)。公開先はRenderです。[公開手順](DEPLOYMENT.md)を参照してください。ゲームを変更するmainへのpushは公開更新につながります。

GitHubの最終コミット欄は、最後に実際の変更をしたコミットの件名です。ソースには役割コメントを追加して各ファイルの件名にも用途を記載。画像本体は不要に加工せず、フォルダー案内と保管移動の件名で区別します。

## タイトルとセーブの編集先

| 変更したいこと | ファイル |
| --- | --- |
| タイトル演出・操作方法・3枠 | src/title-ui.ts |
| 黒背景・ドット文字・位置と大きさ | src/title.css |
| 自動保存の形式検証・LocalStorage | src/save-game.ts |
| 2秒ごとの自動保存・終了時保存・ゲーム開始 | src/main.ts |
| 途中の敵・宝箱・会話の型検証 | src/live-save.ts |
| 仲間・装備・分析の取得と復元 | src/combat.ts のcheckpointProgress／restoreCheckpoint |
| 保存と復元の検証 | tests/save-game.test.ts |

職業選択のカード・紹介文・表示内容は `src/party-ui.ts`、色・配置・大きさは `src/party.css`。能力値は既存の `balance.json`、スキル説明は `src/skill-details.ts` を参照します。

一時停止の図解付き操作方法は `src/controls-ui.ts`、幅・カード・キーや範囲の図は `src/controls.css`。`src/main.ts` のmenuPageから操作中の職業と設定を渡します。既存の `public/assets/ui` とキャラ素材を再利用します。

神の通信の速さと全文表示後の待ち時間は `public/story/dialogue-timing.json`。時間計算は `src/dialogue-cues.ts`、文字の表示は `src/guardian-ui.ts`。確認用は `tools/transmission-preview.html`（開発サーバーで開く）。

Qのポーションを自分に使うHP基準は `public/config/balance.json` の `potionSelfPriorityPercent`（80％）。回復先は `src/combat.ts` のpotionTarget／usePotion、右端ボタンは `src/main.ts` から同じ判定を使います。

神託の選び直しも `src/party-ui.ts` を共用。`purpose: vocation` ではボタンを「この職業を選ぶ」にし、`src/opening-ui.ts` から選択結果を神の確認会話へ戻します。

初回洞窟の全画面説明は `src/cave-tutorial.ts`（文章・3ページの構成）、`src/cave-tutorial.css`（見た目）。入口は `src/main.ts`、既読は `Battle.tutorialSeen` と `src/save-game.ts` で保存します。

## 職業スキルの絵を調整する（2026-12-13）

- 画像：`public/assets/ui/job-skills-v2/`。職業名＋1～3が対応する技です。
- 描画原本：`tools/create-job-skill-icons.cjs`。`node tools/create-job-skill-icons.cjs` で再作成。
- 参照先の共通管理：`src/job-skill-art.ts`。
- 一覧確認：開発サーバー起動中に `/tools/job-skill-preview.html` を開くと24枚を比較できます。

## 奪取スキルのEXTRAを調整する（2026-12-13）

- `public/config/stolen-skills.json`：`extra.kills` が解放討伐数（30体）。各技の `extra` が進化名・説明・倍率・連射回数・全体化・貫通。
- `src/stolen-skills.ts`：解放判定、進化効果、実際の発動と説明。`src/stolen-ui.ts`：解放した技だけ進化名・絵・タブを表示。
- `public/assets/ui/stolen-extra/`：進化アイコン30枚。原本は `tools/create-stolen-extra-icons.cjs`、同コマンドをnodeで実行すると再作成。
- `/tools/stolen-extra-preview.html`：制作中の表示確認。ボタンで解放前後を比較。ゲームの保存は変更しない。
- 一覧の入口は直下の `スキル画像と効果の一覧.html`。通常プレイの未解放非表示とは別の、制作用資料です。
- 設定を変更した後は `node --experimental-strip-types tools/stolen-extra-catalog.ts` で一覧を再作成します。

## クリア後・裏ボス編の編集先

- `src/afterstory.ts`：専用の強化値、全員Lv.15の準備、出撃条件、成績。
- `src/echo-barrage.ts`：裏ボスの扇・輪・十字交差の弾の角度と、最大HP基準の威力上限。調整値は `public/config/afterstory.json` の `damageMultiplier`・`hitPowerCapPercent`・`projectileSpeed`・`warningMs`・`ringCount` など。
- 弾幕の密度：`burstWaves`＝連続波数、`burstIntervalMs`＝波の基準間隔、`burstRotationRadians`＝1波ごとの回転、`backgroundRingCount`＝扇・十字に重ねる全方位弾、`ringGapCount`＝輪の抜け道、`maxActiveProjectiles`＝同時発射上限。`barrageAfterOtherAttack`で他の攻撃後の弾幕優先を切り替える。
- `src/afterstory-ui.ts`／`src/afterstory.css`：会話、3人の職業と武器、EXTRA1種、戦場選択。
- `src/save-game.ts`：クリア印・挑戦数・討伐数・途中再開の検証。`src/title-ui.ts`：特別な入口の表示。`src/main.ts`：本編クリア→準備→戦闘→結果を接続。
- Tiledで開く3枚：`afterstory-town.tmj`（街）、`afterstory-lake.tmj`（湖畔）、`afterstory-garden.tmj`（異界の花園）。Ground＝床、Walls＝障害物、Spawnsのplayer＝開始、BossMarkersのgod＝影の開始位置。
- マップ作成原本は `tools/create-afterstory-maps.cjs`。Tiledで編集後に実行すると3枚を作り直すため、通常は再実行せず既存マップを編集する。
- `/tools/afterstory-preview.html` は開発用の確認画面。通常の会話・準備プレビューは保存を変更しない。テスト記録作成はデータ3を退避して一時変更するので、確認後に復元する。


- `src/echo-wounds.ts`：裏ボスの回復低下・回復合計の制限。数値は `public/config/afterstory.json` の `shadowWounds`。

- src/echo-duel.ts：裏ボス専用の予兆・弾の輪・回転光線・衝撃波・移動安全円。描画と命中で同じ図形を使います。調整先は public/config/afterstory.json の duel。

- 裏ボス中の仲間の回避：src/echo-duel.ts の echoEscapeGoal が移動候補を探し、src/combat.ts の evadeEchoDuel が実際に歩かせます。先読み時間は afterstory.json の duel.npcLookAheadMs。

- 足元爆破・十字砲撃：src/echo-duel.ts の recordEchoMarks で位置を固定し、echoDuelFrame で予告・発動を共通計算。src/live-save.ts が保存を検証。反射の連続判定は src/combat.ts の enemyContact。

- 全滅後の本編復活：src/combat.ts の recoverAtEntrance。ボタンと即時保存は src/main.ts の showResult。HP割合・無敵時間は public/config/balance.json の defeatReviveHpPercent / defeatReviveInvincibleMs。開発用確認は tools/defeat-recovery-preview.html（開発サーバー専用、データ3の退避・復元付き）。
