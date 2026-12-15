# UNSCRIPTED

## 🎮 [ここから遊べます！ UNSCRIPTEDをプレイ](https://unscripted-bf4r.onrender.com)

PCのブラウザーで遊べます。キーボード・マウス操作に対応。

**コード名を日本語で探す → [全ファイル名の日本語訳と役割一覧](ファイル名の日本語訳.md)**

例：index.html＝「ゲーム画面の土台」、main.ts＝「ゲームの起動・入力・画面表示」。

[構成図・処理の流れ・拡張子の読み方](ARCHITECTURE.md)から、プログラム全体の関係を確認できます。

**神の筋書きから外れたNPCたちが、仲間と運命に抗うブラウザー向けアクションRPG。**

敵味方に攻撃が当たるFF、8職のスキル、仲間との共闘が特徴。TypeScript / Phaser 3 / Viteで開発中。ゲームに生成AIは使用しません。

本編クリア後は「続きから」に **まだ終わらない物語 — 街に落ちた影** が解放されます。3人の職業・武器・EXTRA1種・戦場を選び、高難度の裏ボスへ再挑戦できます。難易度は調整中です。

## 公開する

Renderへの公開設定と本人の操作は [公開手順](DEPLOYMENT.md) にまとめています。公開済みです。mainへのpush後、自動デプロイが有効ならビルド成功後に更新されます。

## 初めて見る方へ

[ファイルの案内](FILE_GUIDE.md)に、各ファイルの役割と編集先をまとめました。[過去に使ってたデータ](過去に使ってたデータ/README.md)は旧素材・制作原本の保管場所です。

## 拡張子の早見表

拡張子は、ファイル名の最後にある種類の目印です。

| 拡張子 | 意味・役割 |
| --- | --- |
| `.ts` | TypeScript。ゲームの処理 |
| `.js`・`.cjs` | JavaScript。編集・開発補助など |
| `.html` | 画面の土台 |
| `.css` | 色・配置・大きさ |
| `.json` | 設定やセリフのデータ |
| `.tmj` | Tiledのマップ |
| `.cmd`・`.ps1` | 起動や制作補助の命令 |
| `.md` | 説明書 |

Phaser・Vite・Tiledは言語ではなく道具の名前です。詳しくは [構成と拡張子の案内](ARCHITECTURE.md#10-拡張子で何が分かる) を参照してください。

## 編集したいものから探す

**地形はTiled、強さ・時間・出現率はbalance.json、配置や調整の説明は下のリンクへ。**

| やりたいこと | 開く場所 | 詳しい説明 |
| --- | --- | --- |
| 神の接近演出を画面で調整する | [会話演出を編集.html](会話演出を編集.html)をダブルクリック | [手順](STORY_EDITING.md#神を確認しながら動かす) |
| 奪取技の威力・CD・成長を変える | [stolen-skills.json](public/config/stolen-skills.json) | [モンスターと技の一覧](MONSTER_SKILL_LIST.md) |
| 結末のセリフ・背景・冒険／パン屋の確率を変える | [ending.json](public/story/ending.json) | [両エンディングの確認方法](STORY_EDITING.md#神撃破後の二つの結末2026-12-12) |
| 導入のセリフ・神の質問・職業決定を変える | [opening.json](public/story/opening.json) | [ストーリーの編集](STORY_EDITING.md) |
| 床・壁・宝箱・階段を置く | [ステージ一覧](public/maps/)をTiledで開く | [Tiledの使い方](TILED_EDITING.md) |
| 洞窟・草原などの編集ファイルを選ぶ | [下のステージ表](#ステージの場所) | [テーマとタイル一覧](THEME_MAPS.md) |
| 敵を画像で選んで置く | Spawnsレイヤー＋右下monstersタブ | [画像で置く方法](TILED_EDITING.md#モンスターを画像で置く2026-12-08) |
| プレイヤー・敵・仲間の初期位置を変える | 各マップの `Spawns` レイヤー | [配置する名前の一覧](TILED_EDITING.md) |
| 敵の湧く間隔・数・種類を変える | [balance.json](public/config/balance.json) | [敵の調整](public/config/設定の説明.md#敵を調整する) |
| HP・攻撃力・移動速度・通常攻撃CDを変える | [balance.json](public/config/balance.json) | [職業の調整](public/config/設定の説明.md#職業を調整する) |
| スキルの威力・CD・効果時間を変える | [balance.json](public/config/balance.json) | [スキルの調整](public/config/設定の説明.md#スキルを調整する) |
| 経験値・成長・蘇生・毒炎を変える | [balance.json](public/config/balance.json) | [共通ルールの調整](public/config/設定の説明.md#共通ルールを調整する) |
| 武器の種類・名前・装備できる職業を変える | [weapons.ts](src/weapons.ts) | 補正・付与率の数値は [設定ガイド](public/config/設定の説明.md#アイテムと装備を調整する) |
| キャラの手と武器の位置を調整する | [装備位置編集.html](装備位置編集.html)をダブルクリック | 結果はJSONで保存して開発へ反映 |
| キャラ・敵・ステージの画像を探す | [画像の場所](#画像と画面の場所) | キャラ／敵／タイルを区別して掲載 |
| プロフィール・スロット・コメント欄の見た目を変える | [style.css](src/style.css)・[index.html](index.html) | [画面の処理](src/main.ts) |
| イベント文章・将来の天使のセリフを扱う | [comment-feed.ts](src/comment-feed.ts) | 発生条件と文章は [combat.ts](src/combat.ts)、階層到着は [main.ts](src/main.ts) |
| 今日何を変更したか確認する | [変更内容と8コミットの対応表](CHANGELOG.md#2026-12-07のコミット案内) | [GitHubの履歴](https://github.com/taiga-kikai/UNSCRIPTED/commits/main/) |

数値はJSON内の `▼ 戦士`・`▼ 敵共通` などの見出しから探せます。保存後にゲームを再読み込みすると反映され、保存があれば「続きから」で再開できます。ファイルを探すだけならGitHub、Tiledでの編集とプレイにはPC内のプロジェクトを使います。

## ステージの場所

| ステージ | Tiledで開くファイル | 現在の使われ方 |
| --- | --- | --- |
| 洞窟 | [training-room.tmj](public/maps/training-room.tmj) | 第1層 |
| 草原 | [grassland-base.tmj](public/maps/grassland-base.tmj) | 第2層 |
| 天空神殿 | [boss-sanctuary.tmj](public/maps/boss-sanctuary.tmj) | ボス会場 |
| 火山 | [volcano-base.tmj](public/maps/volcano-base.tmj) | 編集用。進行ルート未接続 |
| 海中 | [undersea-base.tmj](public/maps/undersea-base.tmj) | 編集用。進行ルート未接続 |
| 異界 | [void-realm-base.tmj](public/maps/void-realm-base.tmj) | 仮の第3層 |

順番・使うマップは [floors.ts](src/floors.ts)。到着地点は移動先の `Spawns/player`、神様の位置は天空神殿の `BossMarkers/god`。階段を踏むと「降りる／残る」を選べます。今は固定順で、マップのランダム選択は未実装です。

## 画像と画面の場所

| 対象 | 場所 |
| --- | --- |
| 8職の体・武器・歩行コマ・持ち位置データ | [characters](public/assets/characters/) → 職業名 → `walk-v1` |
| スライム・スケルトン・ドラゴン・ゴーレム・タイル | [world](public/assets/world/) |
| スロット・ポーション等のアイコン | [ui](public/assets/ui/) |
| 敵の素材を作る処理 | [現役の素材整形ツール](tools/README.md) |
| タイルの名前とGround／Wallsの判定 | [tile-themes.json](public/config/tile-themes.json)・[tile-catalog.ts](src/tile-catalog.ts) |
| HP・小地図・キャラ等の画面への反映 | [main.ts](src/main.ts)、[小地図](src/minimap.ts) |
| 下段イベント履歴の保持・表示 | [comment-feed.ts](src/comment-feed.ts) |

旧素材生成コマンドは保管フォルダーへ移動しました。現役の素材整形ツールも実行すると画像を上書きするため、必要なときだけ使います。画像を差し替えるときは、コマの大きさと透明背景を維持してください。

## 遊ぶ・編集する

1. 初回はNode.js 22.18以降を用意し、**[ゲームを起動.cmd](ゲームを起動.cmd)** をダブルクリック。初回の依存導入にはインターネットが必要です。
2. 黒い起動ウィンドウを開いたまま、ブラウザーでプレイ。基本のアドレスは `http://127.0.0.1:5173/`。
3. 地形編集は **[Tiledで部屋を編集.cmd](Tiledで部屋を編集.cmd)**。保存 → ゲーム再読み込みで確認。

WASD移動／左クリック・U攻撃／Space回避／1・2・3スキル／Qポーション／E宝箱／Escメニュー。弓の2は長押しして離すと発射。操作説明はEscメニューからも確認できます。Uは最後の移動方向へ攻撃し、その後のスキルも同じ方向を使います。マウスを動かすとマウス照準へ戻ります。

## 開発状況（2026-12-09）

**実装済み：** 目覚め・教会・神託から職業決定と探索開始までの導入、 8職から主人公1人を選択、第1・第2層で仲間を1人ずつ救出、成長・覚醒、職業スキル、FF、蘇生、レア度付き武器・レジェンド二連攻撃・攻撃力比較・入手通知・仲間の薬回復、毒炎、32種の通常敵、階層移動、仮ボスとクリア／再挑戦、HP・小地図・イベント履歴。

**仮運用・調整中：** 開始編成と数値バランス。仮編成中はTiledの救出待ち仲間を追加しません。敵や階層の最終配置は調整予定です。

**実装済み：** タイトルの「はじめから／続きから／操作方法」と独立3枠の自動保存。冒険中は約2秒ごと、メニュー・タブ終了時にも更新します。「続きから」で最後に保存した場所・レベル・装備・仲間・宝箱・敵の状態を復元します。再開直後は一時停止なので「ゲームに戻る」で再開してください。

保存操作は不要です。保存先は利用中のブラウザーで、別端末への自動同期はありません。手動JSON入出力は削除しました。**未実装：** BGM・効果音。

検証：型チェック・洞窟マップ検証・ビルド成功。テスト212件中211件成功。残る1件は海中マップの `Walls` 横80・縦40の配置エラーです。

## 開発者向け

```powershell
npm.cmd ci
npm.cmd run dev
npm.cmd run check:map
npm.cmd test
npm.cmd run build
```

`build` は型チェックと洞窟マップ検証を含み、出力は `dist/`。テストは別実行です。細かな攻撃・回復の動作は [combat.ts](src/combat.ts)、数値読み込みの検証は [balance.ts](src/balance.ts) にあります。

| 確認したいこと | 資料 |
| --- | --- |
| 確定・仮案・未決を区別した仕様の正本 | [AI_Action_RPG_仕様書.md](AI_Action_RPG_仕様書.md) |
| 今後の作業 | [ROADMAP.md](ROADMAP.md) |
| 技術構成 | [TECH_STACK.md](TECH_STACK.md) |
| コード説明・開発・GitHub運用 | [AGENTS.md](AGENTS.md) |
| 過去の変更とコミット案内 | [CHANGELOG.md](CHANGELOG.md) |


新種5体はTiledで配置した分だけ登場します。数値は仮設定、自然出現率と専用歩行アニメは今後の工程。[新素材一覧](過去に使ってたデータ/イラスト/world/monster-art-preview.png)／[Tiledの入口と関連ファイル](TILED_EDITING.md#tiledを扱うコマンドとファイル)。


追加4体（minotaur / kraken / lava-lizard / voidwalker）は、Tiledのmonsters末尾から配置できます。[4体の画像](過去に使ってたデータ/イラスト/world/biome-monsters-preview.png)。固有の突進・触手・ワープは今後の工程、現状は仮の通常行動です。


[特性付きモンスター14種の画像一覧](過去に使ってたデータ/確認画面/monster-draft-gallery.html)／[Tiled配置名と特性](TILED_EDITING.md#特性付きモンスター14種を配置する)。メタル・糸・回復・召喚・ミミック・3段攻撃を仮値で実装。配置と細かな能力は調整できます。

天使の紹介会話・サポート台詞は [STORY_EDITING.md](STORY_EDITING.md#天使のサポート実装済み) を参照。探索中の言葉は `public/story/angel.json`、FF注意の間隔は `public/config/balance.json` の `friendlyFireCommentCooldownMs` で編集できます。

現在の仮の探索順は **洞窟→草原→異界（第3層）→天空神殿**。異界を作り直すときは [TILED_EDITING.md](TILED_EDITING.md#第3層異界を編集する2026-12-09) を参照。入口の仲間は `Spawns/player` の近くに自動配置され、距離は `balance.json` の `recruitEntranceMinTiles`／`recruitEntranceMaxTiles` で調整できます。

第2層は階段の近くに中ボスが出現します。**討伐→神の割り込み会話→天使の会話**まで終わると第3層へ進めます。数値は `balance.json` のguardian項目、セリフは [guardian.json](public/story/guardian.json)、説明は [STORY_EDITING.md](STORY_EDITING.md#第2層の中ボスと神の割り込み)。

ラスボスは黒い人影からHP半分で神の姿へ変身します。各層の天使の助言と3層分の集計により、不得意に応じた攻撃の比率が変わります。調整は `balance.json` の **insight／finalBoss**、集計と助言は `src/combat-insights.ts`、仮の結末は `public/story/ending.json`。記録は冒険中に保持し、討伐後の結果画面で確認できます。

ラスボス前の神の間の会話と、HP50％での神の独白は `public/story/final-confrontation.json`。入場は手動で読み進め、変身時は天使フレームで自動再生します。編集手順は [STORY_EDITING.md](STORY_EDITING.md#最終決戦前第二形態の会話2026-12-11)。

スキル奪取のモンスター一覧と指定欄は [MONSTER_SKILL_LIST.md](MONSTER_SKILL_LIST.md)。最初はヒールスライムのヒールのみ。Esc→スキル変更で装備し、4キーで使用します。支援専用レジェンド「慈愛の杖」は攻撃力ではなく回復力が上がり、通常攻撃に回復が付きます。調整先はbalance.jsonのsupport／legendSupport／stolen項目。

### 追加した職業（2026-12-11・ローカル実装済み）

- 支援魔法使い → **僧侶**（配置名 support-mage は継続）。
- **踊り子**：全体の移動速度を常時強化。回復・攻防強化・移動する範囲攻撃。
- **ギャンブラー**：全職の武器を装備。宝箱・回復か毒・一撃必殺の運試し。
- 数値は [balance.json](public/config/balance.json) の dancer／gambler、ドット絵は [キャラ素材](public/assets/characters/)。TiledのSpawns点名は dancer／gambler。
- 確定事項と仮値は [詳細仕様書](AI_Action_RPG_仕様書.md) の2026-12-11項目へ記載。GitHubは今回未更新。

### 直近のバランス調整（ローカル・未push）

戦士の攻防HP・クリティカル率、騎士のカウンター、盗賊の「窃盗」、弓の矢、踊り子の速度、ボスへの命中判定を調整しました。数値は [balance.json](public/config/balance.json) の職業別見出しで変更できます。詳細な確定事項と仮値は仕様書の「職業・ボスのバランス調整」を参照してください。

会話シーンは話している人物の絵を右側に表示します。主人公・心の声は外見を固定せず非表示です。画像の設定は [ストーリー編集ガイド](STORY_EDITING.md) を参照してください（ローカルのみ・未push）。

2026-12-11：上記のバランス調整・会話イラストの位置統一までGitHubへまとめて反映。各項目の「未push」は作業当時の記録です。

2026-12-11（ローカルのみ）：既存6職の歩行画像をギャンブラーの絵柄へ統一。踊り子・ギャンブラー本体は維持し、全8職の顔を各walk-v1/face-icon.pngへ統一しました。神の会話画像も大きくしています。

## 2026-12-11：神の問いかけ・神託の更新（ローカル実装・未push）

中ボス後に筋書きの伏線、決戦前に画面の外のプレイヤーへ問いかける神の会話を追加。赤文字・文字倍率・沈黙をJSONで調整でき、沈黙中の連打を防止します。神託は3問とし、全8職に各3種類の回答を用意しました。編集方法はSTORY_EDITING.mdを参照。


奪取30技・Lv別詳細と職業スキル説明をローカル実装。Escの「ステータス」「スキル変更」から確認できます。[スキル一覧・調整場所](MONSTER_SKILL_LIST.md)。


ラスボスの職業・行動に応じた5パターンをローカル実装。新攻撃の半径・威力・抽選比率は[設定の説明](public/config/設定の説明.md)を参照。


会話演出を自分で調整：プロジェクト内の[会話演出を編集.html](会話演出を編集.html)をダブルクリック。[操作手順](STORY_EDITING.md)の「神を確認しながら動かす」を参照。
