// GitHub上のコードを、日本語の呼び名と役割で探せる一覧へまとめます。
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
// ゲーム処理とマップは日本語名を使い、現在の実ファイルを案内します。画像の未登録試作は含めません。
const root=path.resolve(__dirname,'..'),guide=fs.readFileSync(path.join(root,'編集したい目的から探す案内.md'),'utf8'),roles={};
for(const m of guide.matchAll(/\| \[([^\]]+)\]\(([^)]+)\) \| ([^|]+) \|/g))roles[m[2]]=m[3].trim();
// 英語名と日本語の呼び名を対応させます。名称は実際の担当機能に合わせます。
const source={
'afterstory-ui':'裏ボスの会話と編成画面','afterstory':'裏ボスの準備と再挑戦','allies':'職業ごとの仲間の基本設定','analysis':'戦闘記録の集計と助言','angel-support':'天使のサポート会話','attack-warning':'範囲攻撃の予兆','balance':'ゲーム設定の読み込み確認','boss-adaptation':'戦い方に合わせるラスボス','cave-tutorial':'最初の洞窟の遊び方ガイド','combat-insights':'階層ごとの戦闘の振り返り','combat':'戦闘・移動・回復の中心処理','comment-feed':'イベントの会話履歴','controls-ui':'操作方法の図解画面','controls':'操作説明の見た目','dialogue-cues':'セリフの表示速度と間','echo-barrage':'裏ボスの旧弾幕と威力上限','echo-duel':'裏ボスの攻撃パターンと回避判定','echo-wounds':'旧仕様の影の傷と回復制限','effects-ui':'強化・状態異常のアイコン表示','ending-story':'エンディング文章の読み込み確認','ending-ui':'エンディングの会話画面','enemy-scaling':'階層とレベルに応じた敵の強さ','enemy-types':'モンスターの種類と画像名','final-boss':'本編ラスボスの能力と形態','final-confrontation-ui':'神との最終会話の画面','final-confrontation':'神との最終会話の読み込み確認','floors':'階層の順番と階段判定','friendly-fire':'味方への誤射の安全確認','guardian-ui':'中ボス討伐後の神の会話画面','guardian':'中ボスの出現と討伐イベント','hud':'HP・レベル表示用のデータ','job-skill-art':'職業スキル画像の選択','knights':'仲間の初期状態と移動','live-save':'途中再開データの検証と復元形式','main':'ゲームの起動・入力・画面表示','map':'Tiledマップの読み込みと検証','minimap':'敵味方が動く小地図','opening-story':'導入の会話と神託の職業判定','opening-ui':'導入の会話と職業選択画面','opening':'導入の会話画面の見た目','party-ui':'職業を選ぶカード画面','party':'出会う仲間の選出と配置','portrait-staging':'会話人物の位置・大きさ・接近演出','progression':'経験値・レベル・覚醒の計算','save-game':'自動保存3枠と読み込み','skill-details':'職業スキルの説明文','snipe':'弓の溜め時間と威力','status-ui':'能力と装備のメニュー画面','status':'毒・炎などの状態異常','stolen-skills':'奪取スキルの習得と発動','stolen-ui':'奪取スキルの一覧と詳細画面','story-portrait':'話している人物の画像選択','style':'ゲーム画面全体の見た目','tile-catalog':'タイル番号と通行判定','title-ui':'タイトルと続きからの画面','title':'タイトル画面の見た目','weapon-visuals':'装備する武器の画像と持ち位置','weapons':'武器の種類・装備条件・抽選'
};
// 改名した実ファイル名を、元の役割説明へ結び付けます。
source["裏ボスの会話と編成画面"]=source["afterstory-ui"];
source["裏ボスの準備と再挑戦"]=source["afterstory"];
source["職業ごとの仲間の基本設定"]=source["allies"];
source["戦闘記録の集計と助言"]=source["analysis"];
source["天使のサポート会話"]=source["angel-support"];
source["範囲攻撃の予兆"]=source["attack-warning"];
source["ゲーム設定の読み込み確認"]=source["balance"];
source["戦い方に合わせるラスボス"]=source["boss-adaptation"];
source["最初の洞窟の遊び方ガイド"]=source["cave-tutorial"];
source["階層ごとの戦闘の振り返り"]=source["combat-insights"];
source["戦闘移動回復の中心処理"]=source["combat"];
source["イベントの会話履歴"]=source["comment-feed"];
source["操作方法の図解画面"]=source["controls-ui"];
source["セリフの表示速度と間"]=source["dialogue-cues"];
source["裏ボスの旧弾幕と威力上限"]=source["echo-barrage"];
source["裏ボスの攻撃パターンと回避判定"]=source["echo-duel"];
source["旧仕様の影の傷と回復制限"]=source["echo-wounds"];
source["強化状態異常のアイコン表示"]=source["effects-ui"];
source["エンディング文章の読み込み確認"]=source["ending-story"];
source["エンディングの会話画面"]=source["ending-ui"];
source["階層とレベルに応じた敵の強さ"]=source["enemy-scaling"];
source["モンスターの種類と画像名"]=source["enemy-types"];
source["本編ラスボスの能力と形態"]=source["final-boss"];
source["神との最終会話の画面"]=source["final-confrontation-ui"];
source["神との最終会話の読み込み確認"]=source["final-confrontation"];
source["階層の順番と階段判定"]=source["floors"];
source["味方への誤射の安全確認"]=source["friendly-fire"];
source["中ボス討伐後の神の会話画面"]=source["guardian-ui"];
source["中ボスの出現と討伐イベント"]=source["guardian"];
source["HPレベル表示用のデータ"]=source["hud"];
source["職業スキル画像の選択"]=source["job-skill-art"];
source["仲間の初期状態と移動"]=source["knights"];
source["途中再開データの検証と復元形式"]=source["live-save"];
source["ゲームの起動入力画面表示"]=source["main"];
source["Tiledマップの読み込みと検証"]=source["map"];
source["敵味方が動く小地図"]=source["minimap"];
source["導入の会話と神託の職業判定"]=source["opening-story"];
source["導入の会話と職業選択画面"]=source["opening-ui"];
source["職業を選ぶカード画面"]=source["party-ui"];
source["出会う仲間の選出と配置"]=source["party"];
source["会話人物の位置大きさ接近演出"]=source["portrait-staging"];
source["経験値レベル覚醒の計算"]=source["progression"];
source["自動保存3枠と読み込み"]=source["save-game"];
source["職業スキルの説明文"]=source["skill-details"];
source["弓の溜め時間と威力"]=source["snipe"];
source["能力と装備のメニュー画面"]=source["status-ui"];
source["毒炎などの状態異常"]=source["status"];
source["奪取スキルの習得と発動"]=source["stolen-skills"];
source["奪取スキルの一覧と詳細画面"]=source["stolen-ui"];
source["話している人物の画像選択"]=source["story-portrait"];
source["タイル番号と通行判定"]=source["tile-catalog"];
source["タイトルと続きからの画面"]=source["title-ui"];
source["装備する武器の画像と持ち位置"]=source["weapon-visuals"];
source["武器の種類装備条件抽選"]=source["weapons"];
const tools={
'build-file-catalog':'ファイルの日本語案内を更新する','build-equipment-editor':'装備位置編集画面を作り直す','build-story-editor':'会話演出の編集画面を作り直す','build-walk-data':'キャラの歩行データをまとめる','build-monster-variants':'モンスターの属性違い画像を作る','build-stolen-atlas':'奪取スキル画像を1枚のシートにまとめる','check-map':'マップの床・壁・配置を確認する','check-equipment-editor':'装備位置編集画面を確認する','check-ending':'エンディングの設定と画像を確認する','check-project-layout':'素材の参照切れと保管状況を確認する','check-running-game':'起動済みゲームの二重起動を防ぐ','check-story-editor':'会話演出編集の保存を確認する','create-afterstory-maps':'裏ボス用マップの原形を作る','create-job-skill-icons':'職業スキルのアイコンを作る','create-stolen-extra-icons':'EXTRAスキルのアイコンを作る','defeat-recovery-preview':'全滅から入口復活を確認する','afterstory-preview':'裏ボスの会話と編成を確認する','ending-preview':'戦闘せずエンディングを確認する','ensure-common-stairs':'Tiledに共通階段を登録する','ensure-monster-palette':'Tiledに敵画像の一覧を登録する','import-equipment-settings':'調整した武器位置を取り込む','job-skill-preview':'職業スキル画像を一覧で見る','prepare-legend-weapons':'レジェンド武器の原画を整える','prepare-monster-art':'モンスターの原画をゲーム用に整える','stolen-extra-catalog':'スキル画像と効果の一覧を作る','stolen-extra-catalog-1':'EXTRAスキルの資料1ページ目','stolen-extra-catalog-2':'EXTRAスキルの資料2ページ目','stolen-extra-catalog-3':'EXTRAスキルの資料3ページ目','stolen-extra-preview':'EXTRA解放前後の表示を確認する','story-editor':'神の位置と接近演出を編集する','transmission-preview':'神の通信セリフを確認する',
'add-common-stairs':'共通階段を追加する旧ツール','build-class-walks':'職業別の歩行画像を作る旧ツール','build-dungeon-tiles':'洞窟タイルを作る旧ツール','build-sanctuary':'ボス神殿を作る旧ツール','build-themed-worlds':'テーマ別の地形を作る旧ツール','build-void-prototype':'異界マップを作る旧ツール','check-thief-revision':'盗賊の修正版を確認する旧ツール','check-warrior-walk':'戦士の歩行を確認する旧ツール','create-enemy-textures':'敵の仮画像を作る旧ツール','create-training-assets':'訓練室の仮素材を作る旧ツール','preview-themed-worlds':'テーマ別素材を確認する旧ツール','serve-walk-preview':'歩行確認サーバーを起動する旧ツール'
};
// 日本語に改名した道具も、元の用途説明に結び付けます。
tools["裏ボスの会話と編成を確認する"]=tools["afterstory-preview"];
tools["装備位置編集画面を作り直す"]=tools["build-equipment-editor"];
tools["ファイルの日本語案内を更新する"]=tools["build-file-catalog"];
tools["モンスターの属性違い画像を作る"]=tools["build-monster-variants"];
tools["奪取スキル画像を1枚のシートにまとめる"]=tools["build-stolen-atlas"];
tools["会話演出の編集画面を作り直す"]=tools["build-story-editor"];
tools["キャラの歩行データをまとめる"]=tools["build-walk-data"];
tools["エンディングの設定と画像を確認する"]=tools["check-ending"];
tools["装備位置編集画面を確認する"]=tools["check-equipment-editor"];
tools["マップの床壁配置を確認する"]=tools["check-map"];
tools["素材の参照切れと保管状況を確認する"]=tools["check-project-layout"];
tools["起動済みゲームの二重起動を防ぐ"]=tools["check-running-game"];
tools["会話演出編集の保存を確認する"]=tools["check-story-editor"];
tools["裏ボス用マップの原形を作る"]=tools["create-afterstory-maps"];
tools["職業スキルのアイコンを作る"]=tools["create-job-skill-icons"];
tools["EXTRAスキルのアイコンを作る"]=tools["create-stolen-extra-icons"];
tools["全滅から入口復活を確認する"]=tools["defeat-recovery-preview"];
tools["戦闘せずエンディングを確認する"]=tools["ending-preview"];
tools["戦闘せずエンディングを確認する"]=tools["ending-preview"];
tools["Tiledに共通階段を登録する"]=tools["ensure-common-stairs"];
tools["Tiledに敵画像の一覧を登録する"]=tools["ensure-monster-palette"];
tools["調整した武器位置を取り込む"]=tools["import-equipment-settings"];
tools["職業スキル画像を一覧で見る"]=tools["job-skill-preview"];
tools["レジェンド武器の原画を整える"]=tools["prepare-legend-weapons"];
tools["モンスターの原画をゲーム用に整える"]=tools["prepare-monster-art"];
tools["EXTRAスキルの資料1ページ目"]=tools["stolen-extra-catalog-1"];
tools["EXTRAスキルの資料2ページ目"]=tools["stolen-extra-catalog-2"];
tools["EXTRAスキルの資料3ページ目"]=tools["stolen-extra-catalog-3"];
tools["スキル画像と効果の一覧を作る"]=tools["stolen-extra-catalog"];
tools["EXTRA解放前後の表示を確認する"]=tools["stolen-extra-preview"];
tools["神の位置と接近演出を編集する"]=tools["story-editor"];
tools["神の通信セリフを確認する"]=tools["transmission-preview"];
tools["神の通信セリフを確認する"]=tools["transmission-preview"];
const topics={
'advanced-enemies':'強敵と召喚','afterstory':'裏ボスの準備と再戦','ally-jobs':'仲間の職業','ally-potions':'仲間のポーション拾い','ally-skills':'仲間のスキル','angel-support':'天使の会話','area-warning':'範囲攻撃の予兆','beasts':'ドラゴン・ゴーレム','boss-adaptation':'戦い方へのボスの対応','boss-hitboxes':'ボスの当たり判定','boss':'ボス戦','combat':'移動と戦闘','comment-feed':'イベントの会話履歴','defeat-recovery':'全滅後の入口復活','dungeon-tiles':'ダンジョンのタイル','echo-duel':'裏ボスの回避戦','ending-story':'エンディングの会話','enemy-scaling':'階層ごとの敵の成長','enemy-variants':'敵の属性違い','equipment-feedback':'装備の比較と入手通知','equipment':'武器の持ち替え','final-boss':'本編ラスボス','final-confrontation':'最終決戦の会話','floors':'階層移動','friendly-fire-avoidance':'仲間の誤射回避','gargoyle':'ガーゴイルの石像','guardian':'中ボスのイベント','horror-story':'不穏な会話演出','items':'アイテムと宝箱','job-balance':'職業の能力差','knights':'仲間の移動と救出','legend-weapons':'レジェンド武器','new-class-skills':'職業別の追加スキル','new-jobs':'踊り子・ギャンブラー','new-monsters':'追加モンスター','opening-story':'導入の会話と神託','party-progression':'仲間への経験値分配','party-selection':'職業の選択','portrait-staging':'会話人物の位置と拡大','potion-sharing':'仲間へのポーション使用','progression':'経験値・レベル・覚醒','random-recruit':'出会う仲間の抽選','revival':'仲間の蘇生','sanctuary':'神殿のマップ','save-game':'自動保存と途中再開','skeleton':'スケルトンの攻撃','skills':'戦士のスキル','spawning':'敵の自然出現','status':'毒・炎などの状態異常','stolen-catalog':'奪取スキルの資料一覧','stolen-extra':'EXTRA解放と効果','story-portrait':'会話人物の画像','support-theft':'僧侶とスキル奪取','themed-maps':'テーマ別マップ','tiled-check':'Tiledの入力チェック','transmission':'神の通信セリフ','void-floor':'異界の階層','weapon-status':'属性武器の効果'
};
// 日本語の実ファイル名でも、確認対象を元の説明へ対応させます。
topics["仲間の誤射回避の自動確認"]=topics["friendly-fire-avoidance"];
topics["最終決戦の会話の自動確認"]=topics["final-confrontation"];
topics["装備の比較と入手通知の自動確認"]=topics["equipment-feedback"];
topics["仲間への経験値分配の自動確認"]=topics["party-progression"];
topics["強敵と召喚の自動確認"]=topics["advanced-enemies"];
topics["職業別の追加スキルの自動確認"]=topics["new-class-skills"];
topics["会話人物の位置と拡大の自動確認"]=topics["portrait-staging"];
topics["戦い方へのボスの対応の自動確認"]=topics["boss-adaptation"];
topics["全滅後の入口復活の自動確認"]=topics["defeat-recovery"];
topics["職業の選択の自動確認"]=topics["party-selection"];
topics["敵の属性違いの自動確認"]=topics["enemy-variants"];
topics["レジェンド武器の自動確認"]=topics["legend-weapons"];
topics["仲間へのポーション使用の自動確認"]=topics["potion-sharing"];
topics["出会う仲間の抽選の自動確認"]=topics["random-recruit"];
topics["奪取スキルの資料一覧の自動確認"]=topics["stolen-catalog"];
topics["会話人物の画像の自動確認"]=topics["story-portrait"];
topics["天使の会話の自動確認"]=topics["angel-support"];
topics["ボスの当たり判定の自動確認"]=topics["boss-hitboxes"];
topics["ダンジョンのタイルの自動確認"]=topics["dungeon-tiles"];
topics["階層ごとの敵の成長の自動確認"]=topics["enemy-scaling"];
topics["導入の会話と神託の自動確認"]=topics["opening-story"];
topics["僧侶とスキル奪取の自動確認"]=topics["support-theft"];
topics["属性武器の効果の自動確認"]=topics["weapon-status"];
topics["仲間のポーション拾いの自動確認"]=topics["ally-potions"];
topics["範囲攻撃の予兆の自動確認"]=topics["area-warning"];
topics["イベントの会話履歴の自動確認"]=topics["comment-feed"];
topics["エンディングの会話の自動確認"]=topics["ending-story"];
topics["不穏な会話演出の自動確認"]=topics["horror-story"];
topics["追加モンスターの自動確認"]=topics["new-monsters"];
topics["EXTRA解放と効果の自動確認"]=topics["stolen-extra"];
topics["神の通信セリフの自動確認"]=topics["transmission"];
topics["仲間のスキルの自動確認"]=topics["ally-skills"];
topics["職業の能力差の自動確認"]=topics["job-balance"];
topics["経験値レベル覚醒の自動確認"]=topics["progression"];
topics["テーマ別マップの自動確認"]=topics["themed-maps"];
topics["Tiledの入力チェックの自動確認"]=topics["tiled-check"];
topics["裏ボスの準備と再戦の自動確認"]=topics["afterstory"];
topics["本編ラスボスの自動確認"]=topics["final-boss"];
topics["異界の階層の自動確認"]=topics["void-floor"];
topics["仲間の職業の自動確認"]=topics["ally-jobs"];
topics["裏ボスの回避戦の自動確認"]=topics["echo-duel"];
topics["武器の持ち替えの自動確認"]=topics["equipment"];
topics["神殿のマップの自動確認"]=topics["sanctuary"];
topics["自動保存と途中再開の自動確認"]=topics["save-game"];
topics["ガーゴイルの石像の自動確認"]=topics["gargoyle"];
topics["中ボスのイベントの自動確認"]=topics["guardian"];
topics["踊り子ギャンブラーの自動確認"]=topics["new-jobs"];
topics["スケルトンの攻撃の自動確認"]=topics["skeleton"];
topics["敵の自然出現の自動確認"]=topics["spawning"];
topics["仲間の移動と救出の自動確認"]=topics["knights"];
topics["仲間の蘇生の自動確認"]=topics["revival"];
topics["ドラゴンゴーレムの自動確認"]=topics["beasts"];
topics["移動と戦闘の自動確認"]=topics["combat"];
topics["階層移動の自動確認"]=topics["floors"];
topics["戦士のスキルの自動確認"]=topics["skills"];
topics["毒炎などの状態異常の自動確認"]=topics["status"];
topics["アイテムと宝箱の自動確認"]=topics["items"];
topics["ボス戦の自動確認"]=topics["boss"];
source['画像の日本語パスを解決する']='IDと日本語の画像名の対応';
tools['画像の日本語名を解決する']='制作時の画像名を日本語へそろえる';
topics['日本語画像名と自動生成の自動確認']='日本語画像名と自動生成';
tools['全マップを作成する']='全12マップの地形と宝箱を作成する';
tools['マップ一覧を作る']='マップ一覧HTMLを作り直す';
tools['マップ見取り図を描く']='全マップの見取り図画像を作る';
topics['全マップの到達性と宝箱の自動確認']='全マップの到達性と宝箱';
topics['ランダム階層と中ボス抽選の自動確認']='ランダム階層と中ボスの抽選';
topics['ギャンブラーの借用武器の持ち方の自動確認']='ギャンブラーの借用武器の持ち方';
const names={
'public/調整設定/地形別の自然出現モンスター.json':['地形ごとの自然出現候補と割合','洞窟・草原・火山・海中・異界のモンスター候補と抽選の重みを調整する。'],
'全マップの一覧.html':['全12マップを拡大して見比べる','ダブルクリックで開ける制作資料。開始・階段・宝箱・敵・ボスの位置を確認する。'],
'制作補助/マップ制作の一覧.json':['完成マップのサイズと配置数の一覧','12枚の地形の説明、宝箱数、敵数、入口と階段を確認する制作結果。'],
'public/調整設定/画像ファイル名の対応.json':['画像IDと日本語ファイル名の対応表','自動生成とゲームの読み込みで同じ日本語画像名を使うための設定。'],
'ファイル名の変更対応表.json':['改名前と日本語名の対応表','以前のファイル名から、現在のゲーム処理・マップの名前を調べる資料。'],
'ゲーム本体/README.md':['ゲーム本体の日本語案内','srcを開いた人向けの入口。全ファイル名の日本語一覧へのリンク。'],
'index.html':['ゲーム画面の土台','画面の枠・ボタン・表示欄を用意する。ゲーム起動は「ゲームを起動.cmd」。'],
'package.json':['使う部品と起動命令の一覧','Phaser・Viteなどの部品、dev・test・buildの命令を定義する。'],
'package-lock.json':['部品のバージョン固定表','npmが生成する。部品を同じ版で入れ直すための記録。手編集しない。'],
'vite.config.ts':['開発サーバーと公開用変換の設定','ローカル起動・ビルド時のViteの設定。'],
'tsconfig.json':['TypeScriptのチェック設定','コードの書き方・型を確認するルール。'],
'render.yaml':['Renderの公開設定','GitHubの更新から公開する際のビルド命令と配信先を指定する。'],
'.node-version':['Node.jsの使用バージョン','開発と公開で使う実行環境の版をそろえる。'],
'.gitignore':['GitHubへ載せないファイルの一覧','導入部品やビルド結果などを履歴から除外する。'],
'.gitattributes':['Gitの改行とファイルの扱い','WindowsとGitHub間の改行などをそろえる。'],
'Tiledで部屋を編集.cmd':['Tiledでマップ編集を始める','Tiledを開き、編集前の素材登録などを補助する。'],
'ゲームを起動.cmd':['ゲームを起動する','必要な確認をして開発サーバーとゲームを開く。'],
'スキル画像と効果の一覧.html':['スキルの画像と効果を一覧で見る','ダブルクリックで開ける制作用の資料。'],
'会話演出を編集.html':['会話人物の位置と接近を編集する','ブラウザーで神の会話演出を調整する。'],
'装備位置編集.html':['武器の持ち位置を編集する','体と装備の重ね方を調整し、結果をJSONへ保存する。'],
'マップ編集.tiled-project':['Tiled編集用のプロジェクト','マップと編集補助をひとまとめにしたTiledの入口。'],
'public/調整設定/強さ時間出現率の調整.json':['強さ・時間・出現率の数値設定','HP・攻撃力・経験値・回復・出現間隔など。普段のバランス調整はここ。'],
'public/調整設定/裏ボスの難易度調整.json':['裏ボス専用の数値設定','弾幕・範囲攻撃・予兆・反撃時間・NPCの回避を調整する。'],
'public/調整設定/奪取スキルの効果と成長設定.json':['奪取スキルの名前・効果・成長設定','習得元の敵、技の威力、レベルとEXTRAの条件。'],
'public/調整設定/モンスター画像の設定.json':['モンスター画像の対応表','敵の種類と使用画像を結び付ける。'],
'public/調整設定/地形タイルと通行判定の設定.json':['地形のテーマとタイル対応表','床・壁・飾りなど、タイルの種類と通行ルール。'],
'public/会話データ/導入と神託のセリフ.json':['導入と神託のセリフ','幼馴染・神官・神との会話と職業を決める質問。'],
'public/会話データ/天使のサポート会話.json':['天使のサポートのセリフ','入手・成長・FFなど、戦闘中の案内。'],
'public/会話データ/中ボス討伐後の会話.json':['中ボス討伐後のセリフ','神による会話欄の乗っ取りと天使の反応。'],
'public/会話データ/神との最終決戦の会話.json':['神との最終決戦のセリフ','決戦前の会話と第二形態への変化時の独白。'],
'public/会話データ/エンディングの会話と分岐.json':['エンディングのセリフと分岐','冒険・パン屋の結末と背景・抽選を指定する。'],
'public/会話データ/裏ボスの挑戦と再戦の会話.json':['裏ボスの挑戦・再戦・勝利のセリフ','本編クリア後の物語を編集する。'],
'public/会話データ/セリフの表示速度と待ち時間.json':['セリフの速度と待ち時間','文字の表示速度や、次のセリフまでの間を調整する。'],
'public/マップ/第1層洞窟のマップ.tmj':['第1層・洞窟のマップ','Tiledで編集する本編の最初の階層。'],
'public/マップ/第2層草原のマップ.tmj':['第2層・草原のマップ','Tiledで編集する本編の第2層。'],
'public/マップ/第3層異界のマップ.tmj':['第3層・異界のマップ','Tiledで編集する本編の第3層。'],
'public/マップ/本編ラスボスの神殿マップ.tmj':['本編ラスボスの神殿マップ','神と戦う会場の地形。'],
'public/マップ/火山ステージの基盤マップ.tmj':['火山ステージの基盤マップ','追加制作向け。本編の階層順には未接続。'],
'public/マップ/海中ステージの基盤マップ.tmj':['海中ステージの基盤マップ','追加制作向け。本編の階層順には未接続。'],
'public/マップ/裏ボス薄明の外縁街のマップ.tmj':['裏ボス・薄明の外縁街のマップ','裏ボスで選べる戦場。'],
'public/マップ/裏ボス星映しの湖畔のマップ.tmj':['裏ボス・星映しの湖畔のマップ','裏ボスで選べる戦場。'],
'public/マップ/裏ボス忘却の花園のマップ.tmj':['裏ボス・忘却の花園のマップ','裏ボスで選べる戦場。'],
'public/マップ/モンスター配置の見本マップ.tmj':['モンスター配置の見本マップ','Tiledで敵素材の配置を確認する制作資料。'],
'public/マップ/追加モンスター配置の見本マップ.tmj':['追加モンスター配置の見本マップ','Tiledで追加した敵の配置を確認する制作資料。'],
'public/マップ/ガーゴイルの石像の見本マップ.tmj':['ガーゴイルの石像の見本マップ','石像の配置や変化を確認する制作資料。'],
'Tiled編集補助/check-training-map.js':['Tiledの編集チェック機能','Tiled内で床・壁・配置の問題を知らせる。'],
'日付ごとの進捗.md':['日付ごとの進捗','追加した機能と変更点を日付ごとに短く確認する。'],
'見やすい説明.md':['初めて見る人向けの総合案内','使用技術・フォルダーと主要ファイルの役割・編集先。'],
'README.md':['この作品の入口','遊べるリンク・作品の説明・制作状況・各案内への入口。'],
'AGENTS.md':['Codex向けの開発ルール','コードの説明方法、仕様管理、検証とGitの作業方針。'],
'ゲームの正式な仕様書.md':['ゲームの正式な仕様書','確定事項・仮案・未決事項を管理する仕様の正本。'],
'編集したい目的から探す案内.md':['編集したい目的から探す案内','強さ・マップ・セリフなど、何を編集するかから探す。'],
'ファイル名の日本語訳.md':['全ファイル名の日本語訳と役割','英語の名前から日本語の意味と担当機能を調べる、この一覧。'],
'プログラムのつながりと構成図.md':['プログラムのつながりと構成図','どの処理がどのファイルへ渡るか、拡張子の読み方。'],
'インターネットへ公開する手順.md':['インターネットへ公開する手順','Renderへの初回設定と更新方法。'],
'変更履歴.md':['変更履歴','いつ、何を追加・修正したかの記録。'],
'これから作るものの一覧.md':['これから作るものの一覧','実装済みと未実装の開発予定。'],
'使っている言語と道具の説明.md':['使っている言語と道具の説明','TypeScript・Phaser・Viteなどの技術構成。'],
'モンスターと奪取スキルの一覧.md':['モンスターと奪取スキルの一覧','敵の種類と奪取できる技を調べる資料。'],
'ストーリーと会話を編集する手順.md':['ストーリーと会話を編集する手順','セリフ・背景・会話演出の編集方法。'],
'ステージのテーマと素材の案内.md':['ステージのテーマと素材の案内','洞窟・火山・海中・草原・異界などの素材。'],
'Tiledでマップを作る手順.md':['Tiledでマップを作る手順','床・壁・敵・仲間・階段の配置方法。'],
'CODEX_HANDOVER.md':['Codexへの引き継ぎ資料','過去の引き継ぎ内容。最新方針はAGENTSと仕様書を優先。'],
};
// 職業名を添えて、同名の画像設定や旧資料も見分けられるようにします。
const jobs={warrior:'戦士',knight:'騎士','offensive-mage':'魔法使い','support-mage':'僧侶',thief:'盗賊',archer:'弓使い',dancer:'踊り子',gambler:'ギャンブラー'};
const own='制作補助/ファイルの日本語案内を更新する.cjs',catalog='ファイル名の日本語訳.md';
const files=[...new Set([...execFileSync('git',['-c','core.quotepath=false','ls-files','-z'],{cwd:root,encoding:'utf8'}).split('\0').filter(Boolean).map(p=>{const parts=p.split('/');const names={
'public/調整設定/地形別の自然出現モンスター.json':['地形ごとの自然出現候補と割合','洞窟・草原・火山・海中・異界のモンスター候補と抽選の重みを調整する。'],"src":"ゲーム本体","tools":"制作補助","tests":"動作確認","extensions":"Tiled編集補助","equipment-editor":"装備位置編集の元データ"};if(names[parts[0]])parts[0]=names[parts[0]];if(parts[0]==='制作補助'&&parts[1]==='equipment-editor')parts[1]=names['equipment-editor'];if(parts[0]==='public')parts[1]=({maps:'マップ',config:'調整設定',story:'会話データ',assets:'素材'})[parts[1]]??parts[1];if(parts[0]==='public'&&parts[1]==='素材')parts[2]=({"characters":"キャラクター","world":"地形とモンスター","story":"会話シーン","ui":"画面とスキルアイコン","weapons":"武器画像"})[parts[2]]??parts[2];return parts.join('/');}),own,catalog,'マップ編集.tiled-project','ゲーム本体/README.md'])].filter(p=>fs.existsSync(path.join(root,p))||p===catalog||p==='ゲーム本体/README.md').sort();
// 改名前のGit登録と改名後の作業中ファイルの両方に対応します。
for(const folder of ['ゲーム本体','public/マップ','public/調整設定','public/会話データ','制作補助','制作補助/装備位置編集の元データ','動作確認'])for(const name of fs.readdirSync(path.join(root,folder)))if(fs.statSync(path.join(root,folder,name)).isFile()&&!files.includes(folder+'/'+name))files.push(folder+'/'+name);
if(!files.includes('ファイル名の変更対応表.json'))files.push('ファイル名の変更対応表.json');
// 改名直後でGit登録前の説明書も、現在の実ファイル名で掲載します。
for(const name of fs.readdirSync(root).filter(name=>name.endsWith('.md')))if(!files.includes(name))files.push(name);
const selected=files.filter(p=>fs.existsSync(path.join(root,p))).filter(p=>/\.(ts|js|cjs|ps1|cmd|html|css|json|ya?ml|tmj|tsj|tsx|tiled-project|md)$/i.test(p)||['.gitignore','.gitattributes','.node-version'].includes(p));
const missing=[];
function explain(p){
 if(names[p])return names[p];
 const base=path.posix.basename(p),stem=base.replace(/\.[^.]+$/,'');
 if(p.startsWith('動作確認/')&&p.endsWith('.test.ts')){const topic=topics[base.slice(0,-8)];if(topic){const match=fs.readFileSync(path.join(root,p),'utf8').match(/test\(['"]([^'"]+)/);return [topic+'の自動確認',match?'確認例：'+match[1]:'処理が期待どおり動くかを自動で確認する。'];}}
 if(p.startsWith('ゲーム本体/')){const name=source[stem];if(name){const css=p.endsWith('.css'),text=fs.readFileSync(path.join(root,p),'utf8'),comment=text.match(/ファイルの役割：([^。\r\n]+)/)?.[1]??text.match(/^\/\/ ([^\r\n]+)/)?.[1];return [name+(css&&!name.includes('見た目')?'の見た目':''),roles[p]??(css?'色・位置・大きさ・画面幅への対応を指定する。':comment??'この機能のデータ・処理をまとめる。')];}}
 if(p.startsWith('public/素材/キャラクター/')&&base==='frame-metadata.json'){const job=jobs[p.split('/')[3]];return [job+'の体と武器の接続設定','前後左右のコマ、手の位置、武器の角度と前後関係。編集画面から調整する。'];}
 if(p.startsWith('制作補助/装備位置編集の元データ/')){const set={'装備編集に渡す画像と接続データ.js':['装備編集に渡す画像と接続データ','体・武器の画像と持ち位置を編集画面へ渡す。'],'武器位置のドラッグ保存操作.js':['武器位置のドラッグ・保存操作','位置・角度・前後の操作とJSON入出力。'],'体と装備を重ねて描く処理.js':['体と装備を重ねて描く処理','歩行のコマに合わせて武器を描画する。'],'装備編集の比較表示.js':['装備編集の比較表示','方向や再生状態を管理し、各方向のカードを表示する。'],'装備位置編集画面の元になるHTML.html':['装備位置編集画面の元になるHTML','ルートの装備位置編集.htmlを生成するための元ファイル。'],'保存した装備位置の調整値.json':['保存した装備位置の調整値','編集で決めた位置・角度などの接続データ。']};if(set[base])return set[base];}
 if(p.startsWith('過去に使ってたデータ/')){
  const job=Object.entries(jobs).find(([key])=>p.includes('/'+key+'/'))?.[1]??'キャラ';
  if(base==='verification.json')return [job+'の歩行確認記録（旧版）','過去の画像確認の結果。現在のゲーム設定には使わない。'];
  if(base.includes('prompts')&&p.endsWith('.json'))return ['イラスト制作時の指示メモ（旧版）','原画を制作したときの資料。ゲーム中にAIを呼ぶ処理ではない。'];
  if(base==='prepare.ps1')return ['制作原画を整える処理（旧版）','当時の画像加工手順。保管資料として参照し、そのまま実行しない。'];
  if(tools[stem])return [tools[stem],'過去の制作コマンド。現在の編集先は現役ファイルの案内を参照。'];
  if(base==='ending-prototype-v1.json')return ['仮エンディングの会話（旧版）','過去の文章案。現在の会話はpublic/会話データ/エンディングの会話と分岐.json。'];
  if(base==='移動一覧.json')return ['職業別の移動素材一覧（旧版）','過去の歩行素材の対応資料。'];
  if(base==='animation.js')return ['戦士の歩行を再生する処理（旧版）','当時の歩行確認画面の動作。'];
  if(p.endsWith('.html'))return [base.includes('monster')?'敵画像の試作一覧（旧版）':base.includes('盗賊')?'盗賊の装備位置確認画面（旧版）':base==='preview.html'?'体と装備の重ね方の確認画面（旧版）':'戦士の歩行確認画面（旧版）','保管用の過去の確認画面。現在のゲームの入口には使わない。'];
 }
 if(p.startsWith('制作補助/')&&stem.startsWith('EXTRAスキルの資料'))return [tools[stem],'ダブルクリックで見られる単体HTML。入口はルートのスキル画像と効果の一覧.html。'];
 if(p==='制作補助/裏ボス用マップの原形を作る.cjs')return [tools[stem],'裏ボスマップの制作原本。再実行は地形の再生成になるため、普段の編集はTiledで行う。'];
 if(p.startsWith('制作補助/')&&tools[stem]){const text=fs.readFileSync(path.join(root,p),'utf8'),comment=text.match(/ファイルの役割：([^。\r\n]+)/)?.[1]??text.match(/^(?:\/\/|#) ([^\r\n]+)/)?.[1];return [tools[stem],p.endsWith('.html')?'制作用の確認画面。特記がないものは開発サーバー起動中に開く。':roles[p]??comment??'開発用の補助処理。素材や資料を作成・確認する。'];}
 if(p.endsWith('.md')){const title=fs.readFileSync(path.join(root,p),'utf8').match(/^# (.+)/m)?.[1];if(title)return [title,'このフォルダーの役割や操作方法を説明する文書。'];}
 missing.push(p);return ['未記入','役割の確認が必要。'];
}
// GitHubの表から実ファイルへ移れるよう、リンクを相対パスで作ります。
const clean=t=>String(t).replaceAll('|','／').replaceAll('\n',' '),link=p=>'['+p+'](<'+p+'>)';
const groups=[['entry','最初に開く画面・起動・公開設定',p=>!p.includes('/')&&!p.endsWith('.md')],['game','ゲーム本体',p=>p.startsWith('ゲーム本体/')&&!p.endsWith('.md')],['settings','強さ・スキル・会話の設定',p=>!p.endsWith('.md')&&(p.startsWith('public/調整設定/')||p.startsWith('public/会話データ/'))],['maps','Tiledのマップ',p=>p.startsWith('public/マップ/')&&!p.endsWith('.md')],['connections','体・武器の接続データ',p=>p.startsWith('public/素材/')&&!p.endsWith('.md')],['tools','制作と確認の道具',p=>p.startsWith('制作補助/')&&!p.endsWith('.md')],['tiled','Tiledの編集補助',p=>p.startsWith('Tiled編集補助/')&&!p.endsWith('.md')],['tests','動作確認のテスト',p=>p.startsWith('動作確認/')&&!p.endsWith('.md')],['documents','説明書',p=>p.endsWith('.md')&&!p.startsWith('過去に使ってたデータ/')],['archive','過去に使っていたコード・資料',p=>p.startsWith('過去に使ってたデータ/')]];
// 各ファイルが必ず1つの区分に入ることを確認し、掲載漏れや二重掲載を防ぎます。
for(const p of selected)if(groups.filter(([, ,accept])=>accept(p)).length!==1)throw Error('案内の区分を確認：'+p);
const rows=new Map(selected.map(p=>[p,explain(p)]));if(missing.length)throw Error('日本語案内の未登録ファイル：\n'+missing.join('\n'));
let output='# ファイル名の日本語訳と役割一覧\n\n**英語のファイル名が分からないときは、この一覧で探してください。**\n\nゲーム処理とマップの実ファイル名は日本語に変更済みです。index.htmlなど道具が指定する名前は維持しています。名前のリンクを押すと実物が開きます。プログラムの入口と、普段編集する設定を分けて掲載しています。\n\n- 目的から探す：[編集先の案内](編集したい目的から探す案内.md)\n- 処理のつながりを知る：[構成図](プログラムのつながりと構成図.md)\n- この一覧を更新する：プロジェクト直下で node 制作補助/ファイルの日本語案内を更新する.cjs\n\n';
output+='**目次：** '+groups.map(([id,title])=>'['+title+'](#'+id+')').join(' ／ ')+'\n\n';
output+='| よくある目的 | 日本語での呼び名 | 実ファイル |\n| --- | --- | --- |\n| ゲームを起動 | ゲームを起動する | '+link('ゲームを起動.cmd')+' |\n| 画面の土台を変える | ゲーム画面の土台 | '+link('index.html')+' |\n| 画面と操作を変える | ゲームの起動・入力・画面表示 | '+link('ゲーム本体/ゲームの起動入力画面表示.ts')+' |\n| 敵や回復の強さを変える | 数値設定 | '+link('public/調整設定/強さ時間出現率の調整.json')+' |\n| 裏ボスを変える | 裏ボス専用の数値設定 | '+link('public/調整設定/裏ボスの難易度調整.json')+' |\n| マップを編集 | Tiledでマップ編集を始める | '+link('Tiledで部屋を編集.cmd')+' |\n\n';
for(const [id,title,predicate]of groups){const matches=selected.filter(predicate);output+='<a id="'+id+'"></a>\n\n## '+title+'\n\n| 実ファイル | 日本語の呼び名 | 何をするファイル？ |\n| --- | --- | --- |\n';for(const p of matches){const [name,role]=rows.get(p);output+='| '+link(p)+' | '+clean(name)+' | '+clean(role)+' |\n';}output+='\n';}
output+='## 一覧に個別掲載しないもの\n\n画像（PNG・SVGなど）はコードではありません。現役の画像は public/素材/、旧画像は「過去に使ってたデータ/イラスト/」にまとまっています。node_modules/ は導入した部品、dist/ は公開用の生成物で、通常は直接編集しません。Gitに未登録の試作はこの一覧に含めません。\n';
fs.writeFileSync(path.join(root,catalog),output);
// srcをGitHubで開いたときも、日本語の案内へすぐ戻れるようにします。
let sourceDoc='# ゲーム本体のコードと日本語名\n\n[全フォルダーの日本語一覧を見る](../ファイル名の日本語訳.md)\n\n強さの数値は [強さ時間出現率の調整.json](../public/調整設定/強さ時間出現率の調整.json)、裏ボス専用の数値は [裏ボスの難易度調整.json](../public/調整設定/裏ボスの難易度調整.json) で調整します。ここにはゲームの動きを決める処理と、画面の見た目が入っています。\n\n| ファイル | 日本語の呼び名 | 何をするファイル？ |\n| --- | --- | --- |\n';
for(const p of selected.filter(p=>p.startsWith('ゲーム本体/')&&!p.endsWith('.md'))){const [name,role]=rows.get(p),file=path.posix.basename(p);sourceDoc+='| ['+file+']('+file+') | '+clean(name)+' | '+clean(role)+' |\n';}
fs.writeFileSync(path.join(root,'ゲーム本体/README.md'),sourceDoc);
// 一覧から開くリンクが実在することを確認します。
for(const p of selected)if(!fs.existsSync(path.join(root,p)))throw Error('参照先が見つかりません：'+p);
console.log('日本語の案内を更新：'+selected.length+'ファイル。掲載漏れ・重複・リンク先を確認済み。');

// テストの一覧も共通の説明から作り、ファイルと案内をそろえます。
let testDoc="# 自動テスト\n\nプロジェクトのルートで npm.cmd test を実行すると、下記のテストをまとめて確認します。\n\n日本語名に変更しても、末尾の.test.tsは実行対象の目印として維持しています。\n\n[全ファイルの案内](../ファイル名の日本語訳.md#tests) ／ [制作補助の確認方法](../制作補助/README.md)\n\nテストだけでは実ブラウザーの見た目まで保証しません。\n\n| ファイル | 確認すること |\n| --- | --- |\n";
for(const p of selected.filter(p=>p.startsWith('動作確認/')&&p.endsWith('.test.ts'))){const file=path.posix.basename(p);testDoc+='| ['+file+']('+file+') | '+clean(rows.get(p)[1])+' |\n';}
fs.writeFileSync(path.join(root,'動作確認/README.md'),testDoc);
