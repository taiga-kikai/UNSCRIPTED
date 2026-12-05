# Rule-Based Action RPG

**戦闘を振り返り、次の挑戦に生かすブラウザー向けアクションRPG。**

## 今できること（2026-12-05）

- 戦士をWASDで動かし、左クリックでマウス方向へ攻撃、Spaceで回避。
- 80×60マスのマップを、戦士に追従するカメラで探索。
- スライムが10秒ごとに1体出現（最大10体）。15マス以内・壁越しでない場合に反応。
- クリア条件なし。HP0で結果の集計と再挑戦。Escで一時停止メニューを開くと敵の出現も停止。
- ダンジョン用の床・壁・木箱・宝箱・黒タイルでマップを編集。壁の下の床は空欄でもOK。
- Tiledで床・壁・戦士と敵の出現位置を編集し、保存→ブラウザー更新で反映。
- 6職の外見・4方向歩行・装備位置は初期完成版。別の「装備位置編集.html」で調整可能。

**未実装：職業選択、仲間、ボス、LocalStorageの3枠セーブ、ゲームのセーブJSON入出力、音、Cloudflare Pages公開。** 装備位置のJSON保存はゲームのセーブとは別機能です。

## 遊ぶ

Windowsでは **「ゲームを起動.cmd」** をダブルクリック。起動用の黒いウィンドウは開いたままにします。

ブラウザーのアドレスは http://127.0.0.1:5173/ 。このPC内だけの確認画面です。起動処理が止まっていれば表示されません。

初回はNode.js（22.18以降）をインストールしてください。依存ライブラリーは起動時に自動導入します。初回だけインターネット接続が必要です。HTMLの直接ダブルクリックで遊ぶゲームではありません。起動済みなら同じゲーム画面を開きます。

## 自分でステージを編集する

**「Tiledで部屋を編集.cmd」** をダブルクリックし、[Tiledの簡単な使い方](TILED_EDITING.md)を見ながら編集します。

1. Groundを選んで床を塗る。
2. Wallsを選んで壁を置く／消す。
3. Spawnsのplayer／slimeの点を動かす。
4. Ctrl+Sで保存 → ゲームを更新。

この編集とプレイに生成AI・AI APIは不要です。編集するPCにはTiledをインストールしてください。マップの正本は [training-room.tmj](public/maps/training-room.tmj)、戦闘数値は [balance.json](public/config/balance.json) です。宝箱・松明は現在は飾りです。

## 開発コマンド

確認環境：Node.js 26.13.0、npm 11.20.0、Tiled 1.12.2。Node.jsはTypeScriptを直接検証できる22.18以降を想定します。

```powershell
npm.cmd ci
npm.cmd run dev
npm.cmd run check:map
npm.cmd test
npm.cmd run build
npm.cmd run preview
```

`build` は型チェックとマップ検証を含み、出力先は `dist`。テストは別コマンドです。公開前は本番ビルドで確認してください。

## 仕様と資料

| 内容 | 資料 |
| --- | --- |
| 確定・仮案・未決を分けた仕様の正本 | [詳細仕様書](AI_Action_RPG_仕様書.md) |
| Tiledで床・壁・敵を編集する手順 | [TILED_EDITING.md](TILED_EDITING.md) |
| 進捗と次の工程 | [ROADMAP.md](ROADMAP.md) |
| 構成と実行環境 | [TECH_STACK.md](TECH_STACK.md) |
| コード説明とGitHub運用 | [AGENTS.md](AGENTS.md) |
| 変更履歴 | [CHANGELOG.md](CHANGELOG.md) |

TypeScript / Phaser **3** / Viteを使用。戦闘分析はローカルの説明可能なルールと定型文です。ゲーム実行時に生成AI・LLM・外部AI APIを呼びません。作品名は未決で、画面のRULEBOUNDは仮称です。

HP・速度・攻撃範囲、回避中の無敵、敵の時間設定は今回の試作で採用した仮値です。スライムと床・壁はコードで作った仮素材。攻撃は既存の剣を動かす試作演出で、完成した攻撃・被弾・倒れるドットアニメはまだありません。

元仕様書との照合は未完了です。公開リポジトリー：[taiga-kikai/rule-based-action-rpg](https://github.com/taiga-kikai/rule-based-action-rpg)。Cloudflare Pagesへの公開は別工程です。

### 敵の出現と一時停止（ローカル実装済み）

スライムが10秒ごとに出現し、最大10体。15マス以内かつ壁越しでないときに反応します。クリア条件はなく、Escで一時停止メニューを開けます。数値の変更は[設定の説明](public/config/設定の説明.md)を参照してください。
