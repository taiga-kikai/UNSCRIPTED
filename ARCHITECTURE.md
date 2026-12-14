# UNSCRIPTEDの構造と処理の流れ

この文書は、プログラミング未経験の人が「何がどこで動くか」を探すための案内です。現在の実装を説明します。仕様の正本は [AI_Action_RPG_仕様書.md](AI_Action_RPG_仕様書.md)、全ソースの一覧は [FILE_GUIDE.md](FILE_GUIDE.md) です。

## 1. 全体像

UNSCRIPTEDはブラウザー内でゲームを動かす構成です。現在、戦闘計算をする専用サーバー・データベース・認証機能・生成AI APIはありません。仲間の自動行動とボスの戦術選択も、プログラムの条件分岐で判断します。

| 役割 | 担当 | 実際の場所 |
| --- | --- | --- |
| 画面の土台 | HTML | [index.html](index.html) |
| 見た目 | CSS | [style.css](src/style.css)、[opening.css](src/opening.css) |
| 全体をつなぐ進行役 | TypeScript | [main.ts](src/main.ts) |
| 戦闘の計算 | TypeScript | [combat.ts](src/combat.ts)と関連モジュール |
| キャラ・地形・エフェクトの描画 | Phaser 3というライブラリー | main.tsから利用 |
| 能力値・会話・素材の対応表 | JSON | [config](public/config/)、[story](public/story/) |
| マップの地形と配置 | Tiledで作るJSON形式のデータ | [maps](public/maps/) |
| 開発中の起動と公開用の変換 | Viteという開発ツール | [package.json](package.json)、[vite.config.ts](vite.config.ts) |

「モジュール」は、仕事ごとに分けたプログラムの部品です。別ファイルの機能をimportで読み込み、関数を呼び出してつなぎます。別々のアプリが同時に起動するという意味ではありません。

## 2. 起動から探索開始まで

~~~mermaid
flowchart TD
  A[ゲームを起動.cmd] --> B[依存部品の確認・マップ検証]
  B --> C[Viteの開発サーバー]
  C --> D[ブラウザーがindex.htmlを開く]
  D --> E[src/main.ts]
  E --> T[title-ui.ts：タイトル・枠選択]
  T --> F[opening-ui.ts：導入会話と神託]
  T --> S[save-game.ts：続きからの検証]
  S --> J
  F --> G[opening-story.ts：会話・回答・職業の判定]
  H[public/story/opening.json] --> F
  G --> I[決まった職業をmain.tsへ渡す]
  I --> J[Phaser.Gameを作り探索画面を開始]
  J --> K[マップ・画像・設定を読み込む]
  K --> L[検証済みの部屋と設定からBattleを作る]
~~~

1. [ゲームを起動.cmd](ゲームを起動.cmd)がプロジェクトへ移動し、必要ならnpmで依存部品を導入します。マップ検証と既存サーバーの確認も行います。
2. ブラウザーがindex.htmlを開くと、末尾のscriptからmain.tsが読み込まれます。開発中はViteがTypeScriptをブラウザーで動くJavaScriptへ変換します。
3. main.tsはまずstartOpeningを呼び、導入会話と職業選択を進めます。選択完了後にPhaser.Gameを作るため、選択中に戦闘は進みません。
4. main.tsのTrainingRoomシーンが画像・マップ・設定を読み込みます。シーンはゲーム画面をまとめるPhaserの単位です。現在はこの名前のシーンで各階層を扱います。
5. map.tsのparseRoomとbalance.tsのparseBalanceでデータを検証し、戦闘を担当するBattleを初期化します。不正データならエラー画面へ進みます。

## 3. 探索中に繰り返す処理

~~~mermaid
sequenceDiagram
  participant P as プレイヤー
  participant M as main.ts
  participant B as combat.tsのBattle
  participant R as 関連する判定部品
  participant V as PhaserとHTML画面
  P->>M: キーボード・マウス操作
  M->>M: 移動方向・照準・押したキーを整理
  M->>B: step(delta, input)
  B->>R: 通行・攻撃・状態異常・成長などを判定
  R-->>B: 判定結果
  B->>B: 座標・HP・CD・イベント記録を更新
  M->>B: 更新後の状態を参照
  M->>V: キャラ・攻撃・HP・小地図・ログを更新
~~~

deltaは「前の更新から何ミリ秒経ったか」、inputは「今回の操作」をまとめたものです。main.tsのupdateからBattle.stepへ渡します。ブラウザーの更新に合わせてこの流れを繰り返し、移動が続いて見えます。

**戦闘上の正しい状態はBattleが保持し、画面はその結果を表示する**という分担です。たとえばHPバーを短くするだけでは敵のHPは減りません。Battle側でHPが変わり、それを画面が反映します。

一時停止中は戦闘の時計を進めない仕組みがあります。処理の入口と描画はmain.ts、戦闘時間や攻撃の成立はcombat.tsを確認します。

## 4. 戦闘計算を支える部品

| 中心になるファイル | 関係するファイル | 分担 |
| --- | --- | --- |
| [combat.ts](src/combat.ts) | [map.ts](src/map.ts) | 移動先へ立てるか、壁で射線が遮られるか |
| combat.ts | [party.ts](src/party.ts)、[allies.ts](src/allies.ts)、[knights.ts](src/knights.ts) | 職業の共通定義・仲間の能力・移動処理。knights.tsは初期の騎士実装に由来する名前 |
| combat.ts | [weapons.ts](src/weapons.ts)、[weapon-visuals.ts](src/weapon-visuals.ts) | 武器の効果・装備条件と、描画用の素材対応 |
| combat.ts | [progression.ts](src/progression.ts) | 必要経験値・分配・レベル別の能力値 |
| combat.ts | [status.ts](src/status.ts) | 毒・炎などの残り時間と効果 |
| combat.ts | [stolen-skills.ts](src/stolen-skills.ts) | 奪取技の定義・成長・効果 |
| combat.ts | [attack-warning.ts](src/attack-warning.ts)、[friendly-fire.ts](src/friendly-fire.ts) | 予兆範囲と味方の巻き込みの予測 |
| combat.ts | [snipe.ts](src/snipe.ts) | 弓のチャージ時間と威力の計算 |
| combat.ts | [enemy-scaling.ts](src/enemy-scaling.ts) | 出現時の階層・チーム平均Lvから能力と報酬を固定 |
| combat.ts | [enemy-types.ts](src/enemy-types.ts) | 敵の種類・能力・画像名の対応 |
| combat.ts | [guardian.ts](src/guardian.ts)、[final-boss.ts](src/final-boss.ts) | 中ボス・最終ボスの進行と能力 |

combat.tsは現在、多くの戦闘処理をまとめる大きな中心です。すべてが独立した小さな部品になっているわけではありません。将来の分割時も「計算」と「表示」の分担を保つ方針です。

## 5. 画面は二つの仕組みを組み合わせる

| 表示するもの | 仕組み | 主なファイル |
| --- | --- | --- |
| キャラ・敵・地形・攻撃のエフェクト | Phaserがゲーム用の描画領域へ描く | main.ts |
| HPプロフィール・装備メニュー・スロット | HTMLの部品を書き換え、CSSで配置 | index.html、style.css、main.ts |
| HPの色・一時効果・状態異常 | 判定結果をプロフィールへ反映 | [hud.ts](src/hud.ts)、[effects-ui.ts](src/effects-ui.ts)、[status-ui.ts](src/status-ui.ts) |
| 小地図 | 地形と現在座標を使って描く | [minimap.ts](src/minimap.ts) |
| ステータス・職業スキル説明 | メニューの内容を組み立てる | [status-ui.ts](src/status-ui.ts)、[skill-details.ts](src/skill-details.ts) |
| 奪取スキルの一覧・詳細 | 選んだ技の情報を表示 | [stolen-ui.ts](src/stolen-ui.ts) |

キャラの描画は「体の画像＋武器の画像＋手の接続点」を組み合わせます。各職業のpublic/assets/characters/職業名/walk-v1にあるPNGとframe-metadata.jsonが対応します。武器の持ち位置を直すときは、装備位置編集.htmlを使います。

## 6. Tiledとゲームのつながり

~~~mermaid
flowchart LR
  A[Tiledで編集] --> B[public/maps/*.tmjへ保存]
  B --> C[main.tsが読み込む]
  C --> D[map.tsがデータを検証・部屋へ変換]
  D --> E[combat.ts：通行・配置・イベント判定]
  D --> F[main.ts：地形を描画]
  D --> G[minimap.ts：小地図を描画]
  H[floors.ts：階層の順番] --> C
~~~

Tiledは制作時の編集アプリです。公開したゲームを遊ぶ人のPCにTiledを入れる必要はありません。ゲームが読むのは、Tiledで保存したデータと画像です。

- Ground／Walls：床と壁。通行判定と描画へ使います。
- Spawns：プレイヤー・敵・仲間の配置。登録名と画像の対応はTILED_EDITING.mdを参照します。
- tilesets：タイルや敵画像の登録先。画像名を変えた場合はこの参照も関係します。
- [floors.ts](src/floors.ts)：洞窟→草原→異界→天空神殿の順番と階段判定。
- 階層移動ではmain.tsがBattleを引き継ぎ、enterRoomで部屋を切り替えます。毎回全員を初期状態へ戻す構成ではありません。

## 7. 会話・戦闘記録・ボスの適応

| 流れ | データ | 読み取り・判定 | 表示・利用 |
| --- | --- | --- | --- |
| 導入・神託 | opening.json | opening-story.ts | opening-ui.ts |
| 中ボス後の神の会話 | guardian.json | guardian.ts | guardian-ui.ts、main.ts |
| 最終決戦前の会話 | final-confrontation.json | final-confrontation.ts | final-confrontation-ui.ts |
| 結末 | ending.json | ending-story.ts | ending-ui.ts |
| 天使の案内 | angel.json、戦闘イベント | angel-support.ts、comment-feed.ts | main.tsが案内欄へ反映 |
| 戦い方の分析 | 攻撃・被弾・回避などの記録 | analysis.ts、combat-insights.ts、boss-adaptation.ts | 助言やラスボスの攻撃傾向へ反映 |

会話の文字色・大きさ・間はdialogue-cues.ts、人物の画像はstory-portrait.ts、拡大率・位置・接近時間はportrait-staging.tsが関係します。これらを各会話画面が利用します。

分析はルールと集計に基づくもので、LLMに相談する処理ではありません。

## 8. JSONの変更が反映されるタイミング

JSONはすべて同じ読み方ではありません。

| 読み方 | 現在の例 | 公開時の注意 |
| --- | --- | --- |
| 実行時に読み込む | opening.json、ending.json、Phaserが読むbalance.json・angel.json・マップ | 配信側のファイル更新後、再読み込みなどで読み直す必要がある |
| importでプログラムへ取り込む | stolen-skills.json、monster-art.json、guardian.json、balance.tsの標準値 | 公開版への反映には再ビルドが必要 |

balance.jsonのように、実行時設定とプログラムの標準値の両方で参照するものもあります。**公開版を更新するときは、JSONだけを差し替えるより、プロジェクトを再ビルドしてdist一式を反映する運用が確実です。** ローカルでも設定変更後はゲームを再読み込みしてください。

## 9. 開発補助と公開時の構成

~~~mermaid
flowchart LR
  A[src・index.html・依存部品] --> B[npm.cmd run build]
  C[publicの現役素材・データ] --> B
  B --> D[型チェック・起動用マップ検証・Vite変換]
  D --> E[dist：公開用HTML・CSS・JavaScript・素材]
  E -. 今後の工程 .-> F[Render Static Site]
  F -. 配信 .-> G[利用者のブラウザーで実行]
~~~

Render Static Siteは2026-12-11に公開先として変更決定しましたが、公開設定と実際の公開確認は次工程です。公開後も現在の構成では戦闘計算はブラウザーが担当します。

- [package.json](package.json)：起動・テスト・ビルドの命令と、使う部品を宣言。
- [package-lock.json](package-lock.json)：依存部品のバージョンを固定し、同じ構成を導入するための記録。手編集は通常不要。
- [tsconfig.json](tsconfig.json)：TypeScriptの型チェック対象と規則。
- [vite.config.ts](vite.config.ts)：開発サーバー・公開用パスなど。
- [tools/README.md](tools/README.md)：編集HTMLの生成、素材登録、検証など。通常のプレイ中にすべて動くわけではありません。
- [tests/README.md](tests/README.md)：ゲーム計算などの自動検証。
- [過去に使ってたデータ](過去に使ってたデータ/README.md)：制作原本・旧素材・旧コマンド。distへ含めません。

装備位置編集.htmlは画像・処理を埋め込んだ単体HTMLです。会話演出を編集.htmlは処理をまとめていますが、画像は同じプロジェクトのpublic/assetsを参照します。後者のHTMLだけを別の場所へ移すと、画像が表示されなくなることがあります。

## 10. 拡張子で何が分かる？

拡張子はファイル名の最後にある種類の目印です。例：combat.tsの拡張子は.ts。言語の種類を示すものと、画像・設定などのデータ形式を示すものがあります。PhaserやViteのような道具の名前そのものとは別です。

| 拡張子・名前 | 言語／形式 | この作品での用途 | 通常の編集方法 |
| --- | --- | --- | --- |
| .ts | TypeScript | ゲーム本体・一部の開発補助。vite.config.tsも同じ言語 | コードエディター |
| .js | JavaScript | 編集画面やTiled拡張。ブラウザーで動く場合とツールで動く場合がある | コードエディター |
| .cjs | JavaScriptのCommonJS形式 | Node.jsで実行する生成・検証コマンド | コードエディター、実行はnode |
| .html | HTML | 画面の土台・単体の編集画面 | コードエディター、表示はブラウザー |
| .css | CSS | 画面の色・配置・大きさ | コードエディター |
| .json | JSONというデータ形式 | バランス・セリフ・素材対応・開発設定 | エディター。通常のコメント構文は使えない |
| .tmj | TiledのJSON形式マップ | 地形・床・壁・出現位置 | 基本はTiled |
| .tiled-project | Tiledのプロジェクト設定 | 作業フォルダーと拡張の指定 | Tiled |
| .tiled-session | Tiledの作業状態 | 開いた画面など端末ごとの記録 | 通常は編集・共有しない |
| .cmd | Windowsのバッチコマンド | ゲームやTiledの起動 | Windowsで実行。編集はエディター |
| .ps1 | PowerShell | 原画の整形・属性色生成などの制作補助 | PowerShellで実行 |
| .cs | C# | 保管原本にある画像加工用の補助コード | 通常は触らない。ゲーム本体の言語ではない |
| .md | Markdown | README・仕様書・この案内 | エディター、GitHubで閲覧 |
| .png | ラスター画像 | キャラ・敵・背景・タイル | ドット絵や画像の編集ソフト |
| .svg | SVGの画像形式 | 武器・スキルなどの図形アイコン | ベクター画像ソフトかコードエディター |
| .gif | GIF画像 | 保管したアニメーション確認画像 | 画像ソフト |
| .txt / .log | プレーンテキスト | 制作指示や実行記録 | エディター |
| .gitignore | Gitの除外規則。一般的な拡張子ではなく特定のファイル名 | node_modules・端末内記録などを登録対象外にする | エディター |
| .gitattributes | Gitのファイル取扱規則 | 改行や画像・保管資料の保存方法 | エディター |

TypeScriptは公開用ビルドでJavaScriptへ変換されます。利用者のブラウザーがそのまま.tsを理解してゲームを動かすわけではありません。Node.jsはJavaScriptをPC上で動かす実行環境、npmは必要な部品とコマンドを管理する道具です。

## 11. GitHubの最終コミット欄の読み方

各ファイルの横には、そのファイルを最後に変更したコミットの件名が表示されます。別途設定する説明欄ではありません。

- srcの44ファイルは、前回追加した役割コメントと個別コミットで用途を記載済み。
- 今回の構成案内も、ファイルの役割が伝わる件名でコミットする。
- 今後も、実際の変更内容と用途が一致する件名にする。説明欄を更新するためだけの空コミットや、既存履歴の書き換えはしない。
- フォルダー行の最終コミットは、その中の一部の変更で変わる場合がある。全体の用途はREADME・FILE_GUIDE・この文書から確認する。

例：docs: ARCHITECTUREは起動・戦闘・描画の関係と拡張子を案内。

## タイトルと保存の流れ（2026-12-12）

起動時はmain.ts → title-ui.ts。「はじめから」は枠選択 → 導入会話 → 職業決定 → Phaser起動。「続きから」はsave-game.tsの検証 → 保存階層のマップ読み込み → Battle.restoreCheckpointで成長を復元 → Battle.restoreLiveStateで現在地・敵・宝箱・会話を復元。

約2秒ごと・メニュー・終了時にBattle.checkpointProgressとliveState → save-game.ts／live-save.tsで検証 → 選んだLocalStorage1枠へ保存。手動のJSON入出力はありません。値のみを保存し、実行関数は保存対象外。データはブラウザー内にあり、GitHub・Renderへ送信しません。
## クリア後の追加経路（2026-12-13）

本編ラスボス討伐 → `main.ts`がクリア印を保存 → `title-ui.ts`の特別な入口 → `afterstory-ui.ts`の会話・編成・EXTRA・武器・戦場選択 → `afterstory.ts`で専用Battleを準備 → 既存の戦闘・カメラ・HP表示 → 成績を保存して再挑戦。

会話の正本は `public/story/afterstory.json`、専用調整値は `public/config/afterstory.json`。本編のbalance.jsonを直接書き換えず、裏ボス入場時だけ専用の値を組み合わせる。途中保存は既存のLiveStateを再利用し、SaveGameの任意項目afterstoryで解放・挑戦・勝利・戦闘中を区別する。

全方位の連続弾幕は `echo-barrage.ts` で各波の角度を作り、`main.ts` の予兆と `combat.ts` の実弾が共用する。ボスの `echoBurst` が次の発射時刻・固定原点・波数を持ち、LiveStateの検証を経て途中保存へ含まれる。

- 裏ボス実被弾 → `echo-wounds.ts` で傷を更新 → `combat.ts` の共通回復入口で制限 → `main.ts` がプロフィール表示。傷と回復枠は `live-save.ts` が検証・保存。本編とAI通信には影響しない。

- 裏ボスの新戦闘：echo-duel.ts が時刻から図形を計算 → combat.ts が命中・段階・結界を処理 → main.ts が同じ図形と戦場全体を描画。状態は final-boss.ts の duel にまとまり、live-save.ts で検証・復元。旧保存の項目は互換のため保持。

- 最新の裏ボスNPC：結界を無効化。echoEscapeGoal が将来の図形を一度計算して移動候補へ再利用し、evadeEchoDuel が通常速度と共通CDで回避。安全時には既存の職業別戦闘へ戻り、回避中も僧侶のヒールを進めます。

- 追加の範囲攻撃：戦闘が生存者の現在座標を recordEchoMarks へ渡し、座標と発動期限だけを保存。echoDuelFrame の円と帯を描画・命中・NPC退避が共用。古い保存には marks がなくても復元でき、次の予告から追加する。
