# 4テーマのマップを編集する

**素材と編集用たたき台を追加済み。ランダムな階層選択・階段・ボス戦は未実装です。**

## 開き方

1. Tiledで編集中なら、先に保存する。
2. `training-room.tiled-project` を開く。
3. 左のプロジェクト一覧か「ファイルを開く」から、下のマップを開く。
4. 右下のタイル一覧をスクロールすると、洞窟を含む全88種類を選べる。

| テーマ | 編集するファイル | たたき台の形 |
| --- | --- | --- |
| 火山 | [volcano-base.tmj](public/maps/volcano-base.tmj) | 黒い岩の広間を曲がった通路で接続 |
| 海中 | [undersea-base.tmj](public/maps/undersea-base.tmj) | 海底の遺跡に広い部屋と砂の道 |
| 草原 | [grassland-base.tmj](public/maps/grassland-base.tmj) | 広い草地に土道・木・岩 |
| 異界 | [void-realm-base.tmj](public/maps/void-realm-base.tmj) | 白と紫の遺跡の島を細い道で接続 |

すべて80×60マス、タイル32×32です。「Transitions」レイヤーの `stairs-down` 点は降り階段の位置です。まだ階層移動はしません。敵は最初は0体です。元の洞窟は `training-room.tmj` に残しています。

## どのマップでも全タイルを使える

| 一覧の段（上から） | 種類 | 置くレイヤー |
| --- | --- | --- |
| 1〜6段 | 既存の洞窟・黒タイル | 従来どおり。黒はWalls |
| 7〜8段 | 火山の床8枚 | Ground |
| 9〜10段 | 火山の壁・溶岩・飾り8枚 | Walls |
| 11〜12段 | 海中の床8枚 | Ground |
| 13〜14段 | 海中の壁・サンゴ・飾り8枚 | Walls |
| 15〜16段 | 草原の床8枚 | Ground |
| 17〜18段 | 草原の壁・木・岩など8枚 | Walls |
| 19〜20段 | 異界の床8枚 | Ground |
| 21〜22段 | 異界の壁・結晶・飾り8枚 | Walls |

タイルのプロパティの **「名前」「置くレイヤー」** でも用途を確認できます。テーマを混ぜて使ってもOKです。Wallsの絵はすべて通れません。壁の下はGroundが空欄でもOK。**Ctrl＋Alt＋C**で編集ミスを確認できます。

溶岩のダメージ・水中移動・転送門は未実装です。宝箱はEで開けて装備を取得できます。

## ゲームへの反映範囲

現在の進行は洞窟 `training-room.tmj` → 草原 `grassland-base.tmj` → 天空神殿 `boss-sanctuary.tmj`。火山・海中・異界は編集用で進行ルート未接続です。使用マップと順番は [floors.ts](src/floors.ts)、全ファイルの場所は [READMEのステージ表](README.md#ステージの場所) を参照してください。ランダム選択は未実装です。

今回の原画は `過去に使ってたデータ/イラスト/制作原本/`、ゲームとTiled共通の画像は `public/assets/world/dungeon-tiles-v2.png`、名前一覧は `public/config/tile-themes.json` にあります。元の画像とマップのバックアップも残しています。


## 階段と開始位置（実装済み）

- 降り階段：Transitionsのstairs-down点を動かす。点があるマスを階段マスにする。
- 到着地点：移動先マップのSpawns/player点を動かす。
- 共通動作：階段を踏む→「降りる／残る」→降りた先のplayer地点から開始。レベル・HP・経験値を引き継ぐ。
- 選択画面と階層移動は実装済み。ランダム抽選は未実装です。


## 共通の降り階段（追加1種類）

Tiledで保存してマップを閉じ、開き直すと、右下に **common-stairs** タブが出ます。そこの階段1枚を選び、**Ground**へ置いてください。すべてのテーマで同じ絵です。

Groundの共通階段タイルを踏むと移動確認が出ます。Transitionsのstairs-down点でも指定できます。絵の配置は自動では変更しません。元の88種類はtraining-tilesタブに残っています。

階段タブが消えた場合：Tiledで保存して閉じてから「Tiledで部屋を編集.cmd」を起動してください。保存済みの配置を維持して、不足した階段の登録を補います。



## 洞窟→草原の移動を試す（実装済み）

ゲームを再読み込みすると、第1層はtraining-room、第2層はgrassland-baseです。Groundにcommon-stairsの階段を置いて踏むと「降りる／残る」が出ます。Transitionsのレイヤーがなくても動きます。点で置く場合もstairs-downを同じマスへ置けばOK。到着地点は移動先のSpawns/playerで決めます。

残る場合は階段から一度離れて踏み直すと再選択できます。第2層の先は天空神殿のボス会場です。Tiled保存後の変更はゲームの再読み込みで反映します。階層移動そのものではHPやレベルはリセットされません。

## 天空神殿のボス会場

public/maps/boss-sanctuary.tmjをTiledで開きます。内部はGround、外周の雲・縁石・柱はWallsです。開始位置はSpawns/player。BossMarkers/godは仮ボスの初期位置です。randomSpawnsのチェックを外すと雑魚が出ません。草原の階段から入り、仮ボスの神様を倒すとクリアです。
