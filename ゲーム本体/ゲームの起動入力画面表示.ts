// 自動で組み立てた画像名も共通の対応表で日本語名へ統一します。
import {imagePath} from './画像の日本語パスを解決する.ts';
// 回避戦の表示は、命中判定と同じ図形・設定を使います。
import {echoDuelFrame,duelRules} from './裏ボスの攻撃パターンと回避判定.ts';
// 裏ボスの回復低下をプロフィールに表示します。
import { echoWoundEffects } from './旧仕様の影の傷と回復制限.ts';
// 職業技の絵の場所は、説明画面と共通で管理します。
import { jobSkillArt } from './職業スキル画像の選択.ts';
// 最初の洞窟だけ、停止中に図解付きの冒険ガイドを表示します。
import { showCaveTutorial } from './最初の洞窟の遊び方ガイド.ts';
// 操作方法は、現在の職業の画像とキー図解で案内します。
import { renderControls } from './操作方法の図解画面.ts';
// タイトルと3枠セーブを、描画・戦闘の処理とは別に管理します。
import { showTitle, confirmReturnToTitle } from './タイトルと続きからの画面.ts';
import { SaveRepository, createLiveSave,createSaveGame, type SaveGame } from './自動保存3枠と読み込み.ts';
import { defaultBalance } from './ゲーム設定の読み込み確認.ts';
import './title.css';
// ファイルの役割：Phaserの起動・描画・入力と各機能を接続します。詳しい場所の案内は 編集したい目的から探す案内.md。
// ボスの予告名と判断に使った距離記録を、戦闘と共通の定義から表示します。
import {bossPatternNames,combineStyles,formatCombatStyle} from './戦い方に合わせるラスボス.ts';
import {echoVolleyAngles,echoVolleyNames} from './裏ボスの旧弾幕と威力上限.ts';
// 奪取の図柄と詳細、職業の効果説明を共通部品で表示します。
import {paintStolenIcon,renderStolenList,renderStolenAcquisition} from './奪取スキルの一覧と詳細画面.ts';
import {stolenDefinition,stolenPower,evolvedStolen} from './奪取スキルの習得と発動.ts';
import {renderJobSkills} from './職業スキルの説明文.ts';
// 最終会場では戦闘前に、神と主人公の対話を読みます。
import {playFinalConfrontation} from './神との最終会話の画面.ts';
// 結果画面では3層分の各回数と合計も表示します。
import {formatFloorRecords} from './階層ごとの戦闘の振り返り.ts';
// 最終ボス撃破後だけ二つのハッピーエンドのいずれかを読み、結果画面へ進みます。
import {playEnding} from './エンディングの会話画面.ts';
// 本編クリア後の自由編成・裏ボス会話は別の画面で準備します。
import {afterstoryConfig,afterstoryBalance,applyAfterstoryLoadout,completeAfterstoryRecord,type AfterstoryRecord,type AfterstoryLoadout} from './裏ボスの準備と再挑戦.ts';
import {showAfterstoryPreparation,playAfterstoryVictory} from './裏ボスの会話と編成画面.ts';
// 神の割り込み中だけ、天使欄を専用の大きなメッセージへ切り替えます。
import {renderGuardianTransmission} from './中ボス討伐後の神の会話画面.ts';
import {guardianStory,guardianAppearance} from './中ボスの出現と討伐イベント.ts';
// ゲーム起動時は神託の物語を先に再生し、探索開始後だけPhaserを動かします。
import {startOpening} from './導入の会話と職業選択画面.ts';
import './opening.css';
// イベント履歴は本文を安全な文字として表示し、新着時だけ更新します。
import { renderComments } from './イベントの会話履歴.ts';
// 天使の会話は編集用JSONから読み、戦闘の記録を元に表示します。
import {angelComments,parseAngelLines,type AngelLines} from './天使のサポート会話.ts';
// 敵ごとの最大HPを戦闘処理と同じ設定から読みます。
import { enemyMaxHp, enemyArtFile, newEnemyKinds, newEnemyStats } from './モンスターの種類と画像名.ts';
// 魔力弾の色は発射時の武器属性から選びます。
import { magicBoltColor,borrowedWeaponPose } from './装備する武器の画像と持ち位置.ts';
// 宝箱の武器画像と属性色を、共通カタログから読みます。
import { isLegendWeapon, rarityLabels, weaponDefinition, weaponIcon, lootWeapons } from './武器の種類装備条件抽選.ts';
// 状態異常のプロフィール色を更新し、残り時間は表示しません。
import { renderStatusProfile } from './能力と装備のメニュー画面.ts';
// 冒険を始める前に主人公の職業だけを選びます。

// 技名・解放レベル・待ち時間を戦闘側と共通にします。
import { allyNormalCooldown, jobAttacks, jobSkills, jobMilestones, jobCooldowns, type PartySelection } from './出会う仲間の選出と配置.ts';
// 一時効果をプロフィール内のアイコンとして表示します。
import { allyEffects, renderEffects } from './強化状態異常のアイコン表示.ts';
// 仲間の職業一覧と表示名を、Tiled・戦闘と共通にします。
import { allyJobs, allyProfile, allyDisplayName } from './職業ごとの仲間の基本設定.ts';
// Phaser 3を読み込み、ブラウザー上へゲームを描きます。
import Phaser from 'phaser';
// ページの配色と配置を読み込みます。
import './style.css';
// 戦闘処理は描画から独立した同じ実装を使います。
import { Battle, type WeaponId } from './戦闘移動回復の中心処理.ts';
// Tiledのマップと編集可能な戦闘設定を検証します。
import { parseRoom } from './Tiledマップの読み込みと検証.ts';
// バランス設定は起動時にJSONから読みます。
import { parseBalance } from './ゲーム設定の読み込み確認.ts';
// 結果の集計と助言はローカルのルールだけで作ります。
import { analyze } from './戦闘記録の集計と助言.ts';
// HPバーの色を、戦闘処理と分けた共通の判定で決めます。
import { healthState } from './HPレベル表示用のデータ.ts';
// 解放レベルを、設定と一致する同じ一覧から表示します。
import { knightStats, experienceRequired } from './経験値レベル覚醒の計算.ts';
// 右上の地図は、Tiledの部屋と現在のキャラ座標から描きます。
import { Minimap } from './敵味方が動く小地図.ts';
// 今回の仮の階層順序と、階段を踏んだ判定を読み込みます。
import { floors, stairCell,allFloorMaps,resolveFloor,rollDungeonRoute,legacyRoute,applyFloorRole,type DungeonRoute } from './階層の順番と階段判定.ts';
// 宝箱の絵は通れる床に戻し、開閉できる物として別に描きます。
import { isChestTile,chestFloorTile } from './タイル番号と通行判定.ts';
// 装備の見え方を定義します。画像編集HTMLの出力と同じ項目です。
type Display = { behind: boolean; hideGear?: boolean; flipX?: boolean; angle: number };
// 各歩行コマに、右手の接続位置と装備の角度を保持します。
type WarriorMetadata = { swordGrip: [number, number]; directions: Display[]; frames: { hand: [number, number]; gearAngle?: number; display?: Partial<Display> }[][] };
// 騎士は調整済みの剣と盾を、それぞれの手へ接続します。
type KnightMetadata = { gearGrip: [number, number]; directions: Display[]; frames: { hand: [number, number]; gearAngle?: number; display?: Partial<Display>; secondary?: { hand: [number, number]; gearAngle?: number; display?: Partial<Display> } }[][]; secondary?: { gearGrip: [number, number]; directions: Display[] } };
// 必須のHTML部品を取得し、存在しない場合は理由を示して止めます。
function ui<T extends HTMLElement = HTMLElement>(id: string): T { const element = document.getElementById(id); if (!element) throw Error(`画面部品がありません: ${id}`); return element as T; }
// 訓練室の表示と入力を担当する1つのシーンです。
class TrainingRoom extends Phaser.Scene {
  // 戦闘モデルは読み込み後に作ります。
  private battle?: Battle;
  // 天使は画面案内だけを担当し、戦闘人数には加えません。
  private angelLines!: AngelLines;
  // キャラと武器は別画像のまま表示し、調整済みの接続点を使います。
  private playerShield!: Phaser.GameObjects.Image; private bodySprite!: Phaser.GameObjects.Sprite; private sword!: Phaser.GameObjects.Image; private shadow!: Phaser.GameObjects.Ellipse;
  // 敵画像とHP・予兆の描画先を保持します。
  private enemies = new Map<number, Phaser.GameObjects.Sprite>(); private effects!: Phaser.GameObjects.Graphics;
  // クリック・回避は一度だけ取り込む入力待ちフラグです。
  // Uで攻撃した後は、最後の移動方向を照準に使い、マウスなしでも戦えるようにします。
  private keyboardAim = false; private keyboardFacing = 0;
  private attackQueued = false; private dodgeQueued = false; private aim = { x: 340, y: 352 };
  // キーボードの状態と、表示中のコマを覚えます。
  private keys!: Record<string, Phaser.Input.Keyboard.Key>; private row = 0; private frame = 1; private animationMs = 0; private moved = false;
  // ゲーム結果を一度だけ表示する印です。
  private ended = false; private metadata!: WarriorMetadata;
  // 通知済みレベルと、レベルアップ報告を閉じるゲーム内時刻です。
  private notifiedLevel = 1; private levelNoticeUntil = 0;
  // 小地図は部屋を読み込むたびに作り直します。
  private minimap?: Minimap;
  // クリックしたスキルは次の更新で1回だけ使い、数字の表示は番号ごとに管理します。
  private stolenQueued=false; private snipeReleaseQueued = false; private skillQueued?: 1 | 2 | 3; private damageTexts = new Map<number, Phaser.GameObjects.Text>();
  // 薬と調べる操作は、押した瞬間だけ処理し、画像は部屋ごとに作り直します。
  private potionQueued = false; private interactQueued = false; private chestSprites = new Map<number, Phaser.GameObjects.Image>(); private dropSprites = new Map<number, Phaser.GameObjects.Image>();
  // 選択中と装備中は別にし、「装備する」を押すまで攻撃力を変えません。
  private menuMemberKey = 'player'; private menuPartySignature = ''; private selectedWeapon: WeaponId = 'starter'; private equipmentSignature = '';
  // 同じ騎士には同じ体・剣・盾・名前表示を使い、毎フレーム作り直しません。
  private knightSprites = new Map<number, { body: Phaser.GameObjects.Sprite; sword: Phaser.GameObjects.Image; shield: Phaser.GameObjects.Image; label: Phaser.GameObjects.Text }>(); private partySignature = '';
  // 主人公が蘇生した瞬間だけ、待機表示から通常の探索表示へ戻します。
  private playerWasDown = false;
  // 動かない像の画像は敵の画像と別管理し、起動時に像だけ消します。
  private statueSprites = new Map<string,Phaser.GameObjects.Image>();
  // 階層移動時だけ戦闘データを受け取り、再挑戦では第1層へ戻します。
  private dungeonRoute:DungeonRoute=legacyRoute;
  private floorIndex = 0; private carriedBattle?: Battle; private lastStair?: string; private stairsOpen = false; private changingFloor = false;
  // シーン名をPhaserへ登録します。
  constructor() { super('TrainingRoom'); }
  // シーンを切り替える際の、内部データだけを受け取ります。
  init(data: { floorIndex?: number; carryBattle?: Battle } = {}): void { const floor = data.floorIndex ?? pendingRestore?.floorIndex ?? (pendingAfterstory?4+pendingAfterstory.arena:0); this.floorIndex = Number.isInteger(floor) && floor >= 0 && floor < floors.length ? floor : 0; this.carriedBattle = data.carryBattle; this.dungeonRoute=data.carryBattle?.dungeonRoute??pendingRestore?.progress.dungeonRoute??(pendingRestore?legacyRoute:rollDungeonRoute()); }
  // マップと絵はすべて同じプロジェクトのローカルファイルです。
  preload(): void {
    // Viteの配置先が変わっても同じ相対フォルダーから読みます。
    const base = import.meta.env.BASE_URL;
    // セリフを外部ファイルにして、文章だけを後から変更できます。
    this.load.json('angel-lines',base+'会話データ/天使のサポート会話.json');
    // TiledのJSONをPhaserのタイルマップとして読み込みます。
    for (const floor of allFloorMaps) this.load.tilemapTiledJSON(floor.key, `${base}マップ/${floor.file}`);
    // 床と壁、輪郭と陰影を整えた4コマのスライムを読みます。
    this.load.image('tiles', imagePath(`${base}素材/地形とモンスター/洞窟の地形タイル.png`)); this.load.spritesheet('slime', imagePath(`${base}素材/地形とモンスター/スライムの歩行コマ.png`), { frameWidth: 64, frameHeight: 64 });
    // 属性スライムは同じ4コマ、属性スケルトンは同じ体格で色違いを読みます。
    // 新種も4コマのドット画像を読み込み、待機と移動で呼吸の動きを表示します。
    // 生成した5種の静止ドット絵を読み込み、歩行アニメは後の工程で追加します。
    for(const key of ['gargoyle-statue','gargoyle-statue-glow'])this.load.image(key,imagePath(`${base}素材/地形とモンスター/${key}.png`));
    for(const kind of newEnemyKinds)this.load.image(kind,imagePath(`${base}素材/地形とモンスター/${enemyArtFile(kind)}.png`));
    for(const kind of ['dragon','golem'])this.load.spritesheet(kind,imagePath(`${base}素材/地形とモンスター/${kind}-v2-frames.png`),{frameWidth:64,frameHeight:64});
    for(const variant of ['poison','fire','heal'])this.load.spritesheet('slime-'+variant,imagePath(`${base}素材/地形とモンスター/slime-${variant}-v3-frames.png`),{frameWidth:64,frameHeight:64});
    for(const variant of ['poison','fire'])this.load.image('skeleton-'+variant,imagePath(`${base}素材/地形とモンスター/skeleton-${variant}-v3.png`));
    // 全階層で同じ1枚の降り階段を使います。
    this.load.image('stairs', imagePath(`${base}素材/地形とモンスター/共通の下り階段.png`));
    // 天空神殿だけは白と金の専用タイルを使います。
    this.load.image('sanctuary-tiles', imagePath(`${base}素材/地形とモンスター/神殿の地形タイル.png`));
    // 正式デザイン前の神様は、小さなドット調SVGで表示します。
    this.load.image('god', imagePath(`${base}素材/地形とモンスター/神の仮戦闘画像.svg`));
    // 同じHPを引き継ぐ黒い人影と神の姿を読みます。
    this.load.image('final-shadow',imagePath(base+'素材/地形とモンスター/ラスボス第一形態.png'));this.load.image('final-divine',imagePath(base+'素材/地形とモンスター/ラスボス第二形態.png'));
    // 骨の陰影と弓を描いたドット絵を読みます。表示サイズと当たり判定は変えません。
    this.load.image('skeleton', imagePath(`${base}素材/地形とモンスター/スケルトン.png`));
    // 同じ薬の絵を地面と右端スロットで使い、箱は開封前だけ表示します。
    this.load.image('potion', imagePath(`${base}素材/画面とスキルアイコン/回復ポーション.svg`)); this.load.image('chest', imagePath(`${base}素材/地形とモンスター/宝箱.svg`));
    // 拾った鉄の剣を、地面とキャラの持ち替えの両方に使います。
    this.load.image('iron-sword', imagePath(`${base}素材/地形とモンスター/鉄の剣.svg`));
    // 落ちた武器には既存のドット調アイコンを使い、武器種を見分けられるようにします。
    for(const weapon of lootWeapons){
      // 鉄の剣は直前の専用画像を再利用し、同じ名前で二重登録しません。
      if(weapon.id==='iron-sword')continue;
      // SVGは明示した大きさで画像化してから登録し、ブラウザーごとの黒い表示を防ぎます。
      if(weapon.rarity==='legend')this.load.image(weapon.id,imagePath(`${base}素材/武器画像/legend-${weapon.family}-icon.png`));
      else this.load.svg(weapon.id,imagePath(`${base}素材/画面とスキルアイコン/${weaponIcon(weapon.id)}.svg`),{width:32,height:32});
    }
    // 職業別に同じ柄位置へ整えたレジェンドを読み、既存の歩行と持ち方を引き継ぎます。
    for(const job of allyJobs)this.load.image('legend-gear-'+job,imagePath(`${base}素材/武器画像/legend-${job}.png`));
    this.load.image('legend-thief-secondary',imagePath(`${base}素材/武器画像/盗賊のレジェンド副武器.png`));
    // 死亡したキャラの体と、左上の顔の代わりに棺桶を使います。
    this.load.image('coffin', imagePath(`${base}素材/画面とスキルアイコン/戦闘不能の棺桶.svg`));
    // 完成済みの騎士素材と、ユーザー調整済みの装備位置を読み込みます。
    for (const job of allyJobs.filter(job => job !== 'warrior')) { const folder = imagePath(base + '素材/キャラクター/' + job + '/walk-v1/'); this.load.spritesheet(job, imagePath(folder + '歩行キャラ本体.png'), { frameWidth: 96, frameHeight: 96 }); this.load.image(job + '-sword', imagePath(folder + '手持ち装備の重ね画像.png')); this.load.json(job + '-meta', folder + 'frame-metadata.json'); if (job === 'knight' || job === 'thief') this.load.image(job + '-shield', imagePath(folder + '副装備の重ね画像.png')); }
    // 戦士は完成版の96四方の歩行と、独立した剣を使います。
    this.load.spritesheet('warrior', imagePath(`${base}素材/キャラクター/warrior/walk-v1/歩行キャラ本体.png`), { frameWidth: 96, frameHeight: 96 }); this.load.image('sword', imagePath(`${base}素材/キャラクター/warrior/walk-v1/剣の重ね画像.png`));
    // ユーザー調整済みの持ち位置と、ゲームバランスを読みます。
    this.load.json('warrior-meta', imagePath(`${base}素材/キャラクター/warrior/walk-v1/frame-metadata.json`)); this.load.json('balance', `${base}調整設定/強さ時間出現率の調整.json`);
    // 読み込み失敗は無言の黒画面にせず、日本語で表示します。
    this.load.on('loaderror', (file: Phaser.Loader.File) => this.showError(`ファイルを読み込めません：${file.key}`));
  }
  // 検証後に、部屋・キャラ・操作を作成します。
  create(): void {
    // 再挑戦では前回のレベルアップ報告を残しません。
    this.notifiedLevel = 1; this.levelNoticeUntil = 0; ui('level-notice').hidden = true; ui('legend-notice').hidden=true;
    // 階層移動でも表示側を作り直し、再挑戦で古い履歴が残らないようにします。
    ui('event-comments').replaceChildren(); delete ui('event-comments').dataset.comments;
    // 再挑戦では、古い飛び文字や入力を引き継ぎません。
    this.damageTexts = new Map(); this.skillQueued = undefined; this.stolenQueued=false; this.snipeReleaseQueued=false;
    // 前の階段選択や暗転の状態を、新しい画面へ残しません。
    this.stairsOpen = false; this.changingFloor = false; ui('stairs-dialog').hidden = true; ui('boss-hud').hidden = true; ui('descend').removeAttribute('disabled'); ui('stay').removeAttribute('disabled');
    // 再挑戦で残った表示状態を初期化します。
    this.statueSprites=new Map();this.enemies = new Map(); this.ended = false; this.keyboardAim = false; this.keyboardFacing = 0; this.attackQueued = false; this.dodgeQueued = false; this.row = 0; this.frame = 1; this.animationMs = 0; this.battle = undefined;
    // 前の部屋の拾い物や、押しかけのQ・Eを残しません。
    this.chestSprites = new Map(); this.dropSprites = new Map(); this.potionQueued = false; this.interactQueued = false;
    // 再挑戦で前の選択や装備変更メッセージを残しません。
    this.menuMemberKey='player';this.menuPartySignature='';this.selectedWeapon = 'starter'; this.equipmentSignature = ''; ui('equipment-status').textContent = '';
    // 仲間の表示も部屋ごとに作り直し、前の顔カードを残しません。
    this.knightSprites = new Map(); this.partySignature = ''; ui('ally-party').replaceChildren();
    // 前の冒険で出ていた蘇生ゲージを初期化します。
    this.playerWasDown = false; ui('revive-panel').hidden = true;
    // 不正なマップや設定があっても、理由を画面へ表示します。
    try {
      // Phaserが読んだ元のTiledデータを検証します。
      const room = parseRoom(this.cache.tilemap.get(resolveFloor(this.floorIndex,this.dungeonRoute).key)?.data), baseBalance = parseBalance(this.cache.json.get('balance'));
      // 裏ボス用の強さは別設定から作り、本編の値は変更しません。
      const balance=this.floorIndex>=4?afterstoryBalance(baseBalance):baseBalance;
      // 天使の設定を検証し、案内欄の顔と名前を表示します。
      this.angelLines=parseAngelLines(this.cache.json.get('angel-lines')); ui<HTMLImageElement>('angel-portrait').src=import.meta.env.BASE_URL+this.angelLines.portrait; ui('angel-heading').textContent=this.angelLines.name+'のサポート';
      const newAdventure=!this.carriedBattle && !pendingRestore;
      // ファイル名を部屋の識別名にし、再入場でも同じ像を再起動しません。
      applyFloorRole(room,this.floorIndex,this.dungeonRoute);
      // 設定から戦闘を初期化します。
      this.battle = this.carriedBattle ?? new Battle(room, balance);
      // 続きからは検証済みの現在地・成長・敵・宝箱を復元します。
      const resumed = pendingRestore;
      if (this.carriedBattle) this.battle.enterRoom(room); else if (resumed) { this.battle.restoreCheckpoint(resumed.progress); if (resumed.live) this.battle.restoreLiveState(resumed.live); } else if(pendingAfterstory){applyAfterstoryLoadout(this.battle,pendingAfterstory);pendingAfterstory=undefined;}else this.battle.configureParty(selectedParty);
      this.battle.dungeonRoute=[...this.dungeonRoute];
      this.carriedBattle = undefined; pendingRestore = undefined;
      activeBattle = this.battle; activeFloor = this.floorIndex;
      // 再開時は一時停止で迎え、不意に敵から攻撃されないようにします。旧入口保存はここで更新します。
      if (resumed?.live && !this.battle.finalIntroPending) this.battle.paused = true;
      persistAdventure(this.battle, this.floorIndex);
      this.notifiedLevel = this.battle.player.level; this.aim = { x: room.player.x + 100, y: room.player.y };
      // 初回だけ挨拶し、階層移動で挨拶を繰り返しません。
      if(newAdventure)this.battle.comments.add(this.angelLines.greetings[0],this.battle.elapsed,'dialogue',this.angelLines.name);
      // 到着点が階段と重なっていても、その場で再び確認を出さないようにします。
      this.lastStair = stairCell(room, this.battle.player); ui('floor-label').textContent = resolveFloor(this.floorIndex,this.dungeonRoute).label; this.battle.comments.add(resolveFloor(this.floorIndex,this.dungeonRoute).label+(resumed?'の冒険を再開':'へ到着'),this.battle.elapsed);
      ui('event-comments').replaceChildren(); delete ui('event-comments').dataset.comments;
      // 地形はゲームと同じ検証済みデータを使い、食い違いを防ぎます。
      this.minimap = new Minimap(ui('minimap') as HTMLCanvasElement, room);
      // 見える範囲は960×576に固定し、大きな部屋はカメラで見渡します。
      this.scale.resize(960, 576);
      // カメラが部屋の外へ進まないよう、マップ全体を移動範囲にします。
      this.cameras.main.setZoom(1).setBounds(0, 0, room.width * room.tileSize, room.height * room.tileSize);
      // タイルセット名とレイヤー名は、Tiledの編集契約と同じです。
      const map = this.make.tilemap({ key: resolveFloor(this.floorIndex,this.dungeonRoute).key }), tiles = map.addTilesetImage('training-tiles', resolveFloor(this.floorIndex,this.dungeonRoute).tiles);
      // タイルセットが使えない場合は、編集手順へ戻れるエラーにします。
      if (!tiles) throw Error('training-tilesタイルセットを読み込めません。');
      // 共通階段を登録したマップでは、通常のタイルと一緒に描きます。
      const stairs = map.tilesets.some(set => set.name === 'common-stairs') ? map.addTilesetImage('common-stairs', 'stairs') : null;
      // 古いマップも読めるよう、階段が未登録なら従来のセットだけを使います。
      const tileImages = stairs ? [tiles, stairs] : [tiles];
      // 床と壁を描き、当たり判定は戦闘モデル側と同じ壁データを使います。
      map.createLayer('Ground', tileImages); map.createLayer('Walls', tileImages);
      // 宝箱タイルを周囲と同じ土台の床へ置き換え、開閉する箱の画像を重ねます。元のTiledファイルは書き換えません。
      for (const chest of room.chests ?? []) { const col = Math.floor(chest.x / 32), row = Math.floor(chest.y / 32); for (const layer of ['Ground', 'Walls']) { const tile = map.getTileAt(col, row, false, layer); if (tile && isChestTile(tile.index)) { if (layer === 'Ground' || !map.getTileAt(col, row, false, 'Ground')) map.putTileAt(chestFloorTile(tile.index,(dx,dy)=>map.getTileAt(col+dx,row+dy,false,'Ground')?.index), col, row, false, 'Ground'); if (layer === 'Walls') map.removeTileAt(col, row, false, false, 'Walls'); } } }
      // 点で置いた階段にも同じ絵を映します。Tiledの保存データは変更しません。
      if (stairs) for (const point of room.stairs ?? []) map.putTileAt(89, Math.floor(point.x / room.tileSize), Math.floor(point.y / room.tileSize), false, 'Ground');
      // 足元の影は体画像と独立させます。
      this.shadow = this.add.ellipse(room.player.x, room.player.y + 1, 28, 10, 0x071410, 0.5);
      // キャラ画像は靴底78ピクセルを、足元の座標へ合わせます。
      this.bodySprite = this.add.sprite(room.player.x, room.player.y, 'warrior', 1).setOrigin(0.5, 78 / 96);
      // 戦士を画面中央で追います。端では止まり、小さい部屋は中央に収めます。
      this.cameras.main.startFollow(this.bodySprite, true);
      // 開始時点から戦士の場所を映し、遠い開始地点でも画面外にしません。
      this.cameras.main.centerOn(room.player.x, room.player.y);
      // 武器の原点は、柄を握る位置に置きます。
      this.metadata = this.cache.json.get('warrior-meta') as WarriorMetadata; this.playerShield = this.add.image(room.player.x,room.player.y,'knight-shield').setVisible(false); this.sword = this.add.image(room.player.x, room.player.y, 'sword').setOrigin(this.metadata.swordGrip[0] / 64, this.metadata.swordGrip[1] / 64);
      // 敵画像はdrawで出現した敵ごとに作り、後から増えた敵にも対応します。
      // 予兆・HP・斬撃をまとめて描く描画面です。
      this.effects = this.add.graphics().setDepth(10000);
      // マウスがゲーム画面上にあるときだけ攻撃を受け付けます。
      this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => { if (pointer.leftButtonDown()) { this.keyboardAim = false; ui('game').focus(); this.attackQueued = true; } });
      // マウスを動かすと、キーボードの向き照準から従来のマウス照準へ戻します。
      this.input.on('pointermove', () => { this.keyboardAim = false; });
      // マウス位置で攻撃方向を決めます。
      // マウスを止めたまま画面が動く場合も、下のupdateで狙いを更新します。
      // キー入力が使えることを確認します。
      if (!this.input.keyboard) throw Error('キーボード入力を利用できません。');
      // WASDとSpaceを登録し、移動は押し続け、回避は押した瞬間だけ使います。
      this.keys = this.input.keyboard.addKeys('W,A,S,D,U,SPACE,ESC,ONE,TWO,THREE,FOUR,Q,E') as Record<string, Phaser.Input.Keyboard.Key>;
      // Uは左クリックと同じ1回分の通常攻撃です。押しっぱなしの自動連打はせず、既存のCDを守ります。
      this.input.keyboard.on('keydown-U', (event: KeyboardEvent) => { if (!event.repeat && !this.battle?.paused && this.battle?.result === 'playing') { this.keyboardAim = true; this.attackQueued = true; } });
      // キーの押しっぱなしでは連続使用せず、操作可能な間だけ受け付けます。
      this.input.keyboard.on('keydown-Q', (event: KeyboardEvent) => { if (!event.repeat && !this.battle?.paused && this.battle?.result === 'playing') this.potionQueued = true; }); this.input.keyboard.on('keydown-E', (event: KeyboardEvent) => { if (!event.repeat && !this.battle?.paused && this.battle?.result === 'playing') this.interactQueued = true; });
      // 右端の薬瓶もQキーと同じ処理へ渡します。
      ui('potion').onclick = () => { if (!this.battle?.paused && this.battle?.result === 'playing') { this.potionQueued = true; ui('game').focus(); } };
      // キーを離す前に画面更新が来なくても、1回分の入力を保持します。
      for (const [name, skill] of [['ONE', 1], ['TWO', 2], ['THREE', 3]] as const) this.input.keyboard.on(`keydown-${name}`, (event: KeyboardEvent) => { if (!event.repeat && !this.battle?.paused && this.battle?.result === 'playing') this.skillQueued = skill; });
      // 長押しを離した瞬間を覚え、1フレームより短い入力も失いません。
      this.input.keyboard.on('keyup-TWO',()=>{this.snipeReleaseQueued=true;});
      // 画面下のボタンでも、数字キーと同じスキルを使えます。
      for (const skill of [1, 2, 3] as const) ui(`skill-${skill}`).onclick = () => { if (!this.battle?.paused && this.battle?.result === 'playing') { this.skillQueued = skill; ui('game').focus(); } };
      // 通常攻撃の枠も押せます。ゲーム画面の左クリックと同じ1回分を予約します。
      ui('attack').onclick = () => { if (!this.battle?.paused && this.battle?.result === 'playing') { this.attackQueued = true; ui('game').focus(); } };
      // Escapeは試作用の一時停止キーとして仮採用します。
      this.input.keyboard.on('keydown-ESC', (event: KeyboardEvent) => { if (!event.repeat) this.togglePause(); });
      // 画面のボタンも同じ一時停止処理を使います。
      ui('pause').onclick = () => this.togglePause();
      // メニューの再開ボタンも、Escと同じ停止・復帰処理を使います。
      ui('resume').onclick = () => this.togglePause();
      // 全階層で、同じ「降りる／残る」の選択処理を使います。
      ui('descend').onclick = () => this.descend(); ui('stay').onclick = () => this.stay();
      // 縦並びの各ボタンから、停止中の詳細ページを切り替えます。
      ui('stolen-skill').onclick=()=>{if(!this.battle?.paused&&this.battle?.result==='playing'){this.stolenQueued=true;ui('game').focus();}};ui('open-stolen').onclick=()=>this.menuPage('stolen');
      ui('open-stats').onclick = () => this.menuPage('stats'); ui('open-controls').onclick = () => this.menuPage('controls'); ui('menu-back').onclick = () => this.menuPage('main');
      // 装備画面は停止したまま開き、確定ボタンでのみ持ち替えます。
      ui('open-equipment').onclick = () => this.menuPage('equipment'); ui('equip-selected').onclick = () => { if (this.battle?.equipWeapon(this.selectedWeapon,this.menuMemberKey)) ui('equipment-status').textContent = (this.battle.equipmentFor(this.menuMemberKey).find(item=>item.equipped)?.name??'武器')+'を装備しました'; this.renderEquipment(); };
      // 再挑戦は戦闘を作り直し、残HPや予兆を引き継ぎません。
      // 空の再開ではPhaserが直前の階層・引き継ぎデータを再利用するため、第1層と引き継ぎなしを明示します。
      ui('retry').onclick = () => openTitle();
      // 再編成はレベルや所持品を初期化することをボタンに明記します。
      ui('change-party').onclick = () => { persistAdventure(this.battle!, this.floorIndex); confirmReturnToTitle(saveSucceeded, openTitle); };
      ui('back-to-title').onclick = () => { persistAdventure(this.battle!, this.floorIndex); confirmReturnToTitle(saveSucceeded, openTitle); };
      // タブやウィンドウを離れたら自動停止し、復帰時の不意打ちを防ぎます。
      const onBlur = () => { if (this.battle) persistAdventure(this.battle, this.floorIndex); if (!this.tutorialOpen && this.battle?.result === 'playing' && !this.battle.finalIntroPending && !this.stairsOpen && !this.changingFloor && ui('party-selection').hidden) { this.battle.paused = true; this.attackQueued = false; this.dodgeQueued = false; this.skillQueued = undefined; this.input.keyboard?.resetKeys(); this.syncPause(); } };
      // 非表示・フォーカス喪失の両方へ対応します。
      this.game.events.on(Phaser.Core.Events.BLUR, onBlur); this.game.events.on(Phaser.Core.Events.HIDDEN, onBlur);
      // 再挑戦でイベントが増え続けないよう、終了時に解除します。
      this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => { this.input.removeAllListeners(); this.input.keyboard?.removeAllListeners(); this.game.events.off(Phaser.Core.Events.BLUR, onBlur); this.game.events.off(Phaser.Core.Events.HIDDEN, onBlur); });
      // 結果表示を隠し、最初の描画を行います。
      ui('overlay').hidden = true; this.syncPause(); this.draw();
      // 未読の冒険だけ入口で案内し、読み終わるまで移動・被弾・敵出現を止めます。
      if (this.floorIndex === 0 && !this.battle.tutorialSeen) {
        this.tutorialOpen = true; this.battle.paused = true; ui('pause-menu').hidden = true;
        const cleanup = showCaveTutorial(this.battle.player.job, this.battle.balance, () => {
          if (!this.battle) return;
          this.battle.tutorialSeen = true; this.tutorialOpen = false; this.battle.paused = false;
          this.attackQueued = false; this.dodgeQueued = false; this.skillQueued = undefined; this.potionQueued = false; this.interactQueued = false; this.stolenQueued = false; this.snipeReleaseQueued = false;
          this.input.keyboard?.resetKeys(); this.syncPause(); persistAdventure(this.battle, this.floorIndex);
        });
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, cleanup);
      }
      // 移動先は黒から明るくし、階段を降りた場面転換を短く表現します。
      if (this.floorIndex > 0) this.cameras.main.fadeIn(350, 0, 0, 0);
      // モデル側も停止しているので、会話画面の裏で攻撃や状態異常は進みません。
      if(this.battle.finalIntroPending){const cleanup=playFinalConfrontation(()=>{this.battle?.completeFinalIntro();this.attackQueued=false;this.dodgeQueued=false;this.skillQueued=undefined;this.potionQueued=false;this.interactQueued=false;this.snipeReleaseQueued=false;this.input.keyboard?.resetKeys();ui('game').focus();});this.events.once(Phaser.Scenes.Events.SHUTDOWN,cleanup);}
    } catch (error) { this.showError(error instanceof Error ? error.message : 'マップを読み込めません。'); }
  }
  // 再編成中は敵を止め、決定後に第1層から新しい冒険を始めます。
  // 戦士だけ異なる剣の接続点を、共通の装備形式へ読み替えます。
  private gearMetadata(job: typeof allyJobs[number]): KnightMetadata { const data=this.cache.json.get(job+'-meta');return job==='warrior'?{...data,gearGrip:data.swordGrip}:data; }
  // 一時停止と復帰は、勝敗がついていない間だけ使えます。
  private tutorialOpen = false;
  private togglePause(): void { if (this.tutorialOpen || !ui('party-selection').hidden || !this.battle || this.battle.finalIntroPending || this.battle.result !== 'playing' || this.changingFloor) return; if (this.stairsOpen) { this.stay(); return; } this.battle.paused = !this.battle.paused; this.attackQueued = false; this.dodgeQueued = false; this.skillQueued = undefined; this.input.keyboard?.resetKeys(); this.syncPause(); }
  // 階段を踏んだら敵と時計を止め、選択を待ちます。
  private openStairs(): void {
    // 神と天使の一連の会話が終わるまで階段に反応させません。
    if(!this.battle?.stairsUnlocked)return;
    // 入力を持ち越して、選択を閉じた直後に攻撃しないようにします。
    this.stairsOpen = true; this.battle!.paused = true; this.attackQueued = false; this.dodgeQueued = false; this.skillQueued = undefined; this.input.keyboard?.resetKeys();
    // 未作成の第3層へ、空のマップとして移動させないようにします。
    const next = resolveFloor(this.floorIndex + 1,this.dungeonRoute); ui('stairs-detail').textContent = next ? `${next.label}へ降りますか？ レベル・HP・経験値は引き継ぎます。` : 'この先の階層は準備中です。今回はここまで探索できます。'; (ui('descend') as HTMLButtonElement).disabled = !next;
    // 確認中は通常のメニューを重ねません。
    ui('pause-menu').hidden = true; ui('stairs-dialog').hidden = false; ui('battle-status').textContent = '階段 — 選択中は一時停止'; ui(next ? 'descend' : 'stay').focus();
  }
  // 同じマスへ立ち続けている間は、確認を繰り返しません。
  private stay(): void { if (this.changingFloor || !this.battle) return; this.stairsOpen = false; this.battle.paused = false; ui('stairs-dialog').hidden = true; this.input.keyboard?.resetKeys(); this.syncPause(); }
  // 移動先のデータが使えることを先に確かめ、失敗時は現在の階層を残します。
  private descend(): void {
    // 二重クリックや未作成の階層への移動を止めます。
    const battle = this.battle, next = resolveFloor(this.floorIndex + 1,this.dungeonRoute); if (!battle || !battle.stairsUnlocked || !next || !this.stairsOpen || this.changingFloor) return;
    // マップの読み込み失敗で、現在のキャラ状態を失わないようにします。
    try { parseRoom(this.cache.tilemap.get(next.key)?.data); } catch (error) { ui('stairs-detail').textContent = `移動先を確認してください：${error instanceof Error ? error.message : 'マップが不正です'} 「残る」で戻れます。`; return; }
    // 短い暗転中は選択ボタンを無効にして、1回だけ移動します。
    this.changingFloor = true; (ui('descend') as HTMLButtonElement).disabled = true; (ui('stay') as HTMLButtonElement).disabled = true; this.cameras.main.fadeOut(350, 0, 0, 0);
    // 成長とHPを持つ同じ戦闘データを、移動先のシーンへ渡します。
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.restart({ floorIndex: this.floorIndex + 1, carryBattle: battle }));
  }
  // 戦闘を進めずに、メニュー内の表示だけを切り替えます。
  // 覚えた奪取スキルだけを表示し、装備変更の操作は停止中のモデルへ渡します。
  private renderStolenSkills():void {if(this.battle)renderStolenList(ui('stolen-list'),this.battle);}
  private menuPage(page: 'main' | 'stats' | 'controls' | 'equipment' | 'stolen'): void {
    // 選んだページだけを表示します。
    ui('stolen-page').hidden=page!=='stolen';if(page==='stolen')this.renderStolenSkills();
    ui('menu-actions').hidden = page !== 'main'; ui('stats-page').hidden = page !== 'stats'; ui('controls-page').hidden = page !== 'controls'; ui('equipment-page').hidden = page !== 'equipment'; ui('menu-back').hidden = page === 'main';ui('menu-party').hidden=page!=='stats'&&page!=='equipment';
    if (page === 'controls' && this.battle) renderControls(ui('controls-page'), this.battle.player.job, this.battle.balance);
    // 開いたときは装備中の剣を選び、所持一覧を最新の状態で表示します。
    if (page === 'equipment' && this.battle) { this.selectedWeapon = this.battle.equipmentFor(this.menuMemberKey).find(item=>item.equipped)?.id??'starter'; this.equipmentSignature = ''; ui('equipment-status').textContent = ''; this.renderEquipment(); }
    if(page==='stats'||page==='equipment'){this.menuPartySignature='';this.renderMenuMembers();this.renderMemberDetails();}
    // キーボードでも次の操作へ進めるよう、表示中のボタンに移動します。
    // 長い図解を開いた瞬間に、戻るボタンまでスクロールしてしまうことを防ぎます。
    if (page === 'controls') { ui('controls-page').querySelector<HTMLElement>('h3')?.focus({ preventScroll: true }); ui('controls-page').closest<HTMLElement>('.menu-card')!.scrollTop = 0; } else ui(page === 'main' ? 'resume' : 'menu-back').focus();
  }
  // 全員を顔・名前・レベル・HP・装備付きで並べ、選択中の人を枠色で示します。
  private renderMenuMembers(): void {
    const battle=this.battle;if(!battle)return;if(!battle.menuMember(this.menuMemberKey))this.menuMemberKey='player';
    // 停止中は一覧を作り直さず、カードを押したときのフォーカスを保ちます。
    const signature=JSON.stringify([this.menuMemberKey,battle.partyMembers.map(({key,member})=>[key,member.level,member.hp,battle.equipmentFor(key).find(item=>item.equipped)?.id])]);if(signature===this.menuPartySignature)return;this.menuPartySignature=signature;ui('menu-party').replaceChildren();
    for(const {key,member}of battle.partyMembers){const button=document.createElement('button'),face=document.createElement('span'),text=document.createElement('span'),name=document.createElement('b'),hp=document.createElement('small'),gear=document.createElement('small'),stats=battle.memberStats(key)!;button.type='button';button.className='menu-member';button.setAttribute('aria-pressed',String(key===this.menuMemberKey));button.setAttribute('aria-label',allyDisplayName(member.job,member.level,battle.balance)+' Lv.'+member.level+'のステータス・装備');face.className='portrait'+(member.hp<=0?' portrait-coffin':'');face.style.backgroundImage=imagePath("url('"+import.meta.env.BASE_URL+'素材/キャラクター/'+member.job+"/walk-v1/顔アイコン.png')");face.setAttribute('aria-hidden','true');name.textContent=(key==='player'?'操作中：':'仲間：')+allyDisplayName(member.job,member.level,battle.balance)+' Lv.'+member.level;hp.textContent=Number(member.hp.toFixed(1))+' / '+stats.maxHp+' HP'+(member.hp<=0?'（戦闘不能）':'');gear.textContent=battle.equipmentFor(key).find(item=>item.equipped)?.name??'';text.append(name,hp,gear);button.append(face,text);
      // 顔を選ぶと能力詳細と装備先を同時に切り替え、他の人へ誤装備させません。
      button.onclick=()=>{this.menuMemberKey=key;this.selectedWeapon=battle.equipmentFor(key).find(item=>item.equipped)?.id??'starter';this.equipmentSignature='';ui('equipment-status').textContent='';this.renderMenuMembers();this.renderMemberDetails();this.renderEquipment();};ui('menu-party').append(button);
    }
  }
  // 詳細は選んだ本人の能力・成長・回復力・通常攻撃CDを表示します。
  private renderMemberDetails(): void {
    const battle=this.battle,member=battle?.menuMember(this.menuMemberKey);if(!battle||!member)return;const b=battle.balance,stats=battle.memberStats(this.menuMemberKey)!,weapon=battle.equipmentFor(this.menuMemberKey).find(item=>item.equipped)!,name=allyDisplayName(member.job,member.level,b);
    // 能力は戦闘と同じ計算を使い、装備補正や強化を表示へ反映します。
    ui('stats-job').textContent=name+'のステータス';ui('equipment-owner').textContent=name+'の装備';ui('stats-level').textContent=member.level+' / '+b.maxLevel;ui('stats-hp').textContent=Number(member.hp.toFixed(1))+' / '+stats.maxHp;ui('stats-attack').textContent=String(stats.attack);ui('stats-defense').textContent=String(stats.defense);ui('stats-healing').textContent=stats.healing>0?String(stats.healing):'—';
    // CDは選択した人の操作・NPC設定を参照し、盗賊の高速化も考慮します。
    ui('stats-cooldown').textContent=((member.job==='thief'&&battle.elapsed<member.hasteUntil?b.thiefHasteAttackCooldownMs:this.menuMemberKey==='player'?allyProfile(member.job,b).cooldown:allyNormalCooldown(member.job,b))/1000)+'秒';ui('stats-weapon').textContent=weapon.name+(weapon.healingBonus?'（回復力＋'+weapon.healingBonus+'）':'（攻撃＋'+weapon.attackBonus+'）')+(weapon.ailment==='burn'?'／炎付与':weapon.ailment==='poison'?'／毒付与':'');ui('stats-experience').textContent=member.level>=b.maxLevel?'最大レベル':Number((experienceRequired(member.level,b)-member.experience).toFixed(2))+' EXP';
    // スキルと覚醒名も本人の職業・レベルから求めます。
    renderJobSkills(ui('stats-skills'),member.job,member.level,b);ui('stats-awakening').textContent=stats.awakened?'覚醒済み：'+name:'Lv.'+b.awakeningLevel+'で覚醒';
  }

  // 所持装備を一覧にし、選択状態が変わったときだけボタンを作り直します。
  private renderEquipment(): void {
    // 初期化できていない画面から、装備を操作させません。
    const battle = this.battle; if (!battle) return;
    // 所持本数・補正・装備中・選択中を比較し、毎フレームのフォーカス消失を防ぎます。
    const items = battle.equipmentFor(this.menuMemberKey).filter(item=>item.compatible).map(item=>({...item,users:item.id==='starter'?(item.equipped?[{key:this.menuMemberKey,member:battle.menuMember(this.menuMemberKey)!}]:[]):battle.partyMembers.filter(person=>battle.equipmentFor(person.key).some(gear=>gear.id===item.id&&gear.equipped))})), signature = JSON.stringify([this.menuMemberKey,items.map(item=>battle.equipmentComparison(this.menuMemberKey,item.id)),items.map(item=>({...item,users:item.users.map(person=>[person.key,person.member.job])})), this.selectedWeapon]);
    // 名前や本数は文字として表示し、HTMLとして解釈させません。
    if (signature !== this.equipmentSignature) {
      this.equipmentSignature=signature;ui('equipment-list').replaceChildren();
      // 選択職が使える武器だけを表示し、使用中の人は小さな顔で区別します。
      // 同じ種類は1項目にまとめ、装備中も含む総所持数を名前の横へ「×本数」で表示します。
      for(const item of items){const button=document.createElement('button'),summary=document.createElement('span');button.type='button';button.className='equipment-option';button.setAttribute('aria-pressed',String(item.id===this.selectedWeapon));const definition=weaponDefinition(item.id);summary.textContent=(definition?'【'+rarityLabels[definition.rarity]+'】':'')+item.name+' ×'+item.count+'\n'+(item.healingBonus?'回復力＋'+item.healingBonus:'攻撃＋'+item.attackBonus)+(item.equipped?'　【装備中】':item.available<=0?'　【使用中】':'')+(item.ailment==='burn'?'　炎付与':item.ailment==='poison'?'　毒付与':'')+(item.id==='legend-healing-staff'?'　魔力弾＋回復':definition?.rarity==='legend'?'　通常攻撃2セット':'');if(definition?.rarity==='legend'){const icon=document.createElement('img');icon.src=imagePath(import.meta.env.BASE_URL+'素材/武器画像/legend-'+definition.family+'-icon.png');icon.alt=definition.name;icon.width=40;icon.height=40;icon.style.imageRendering='pixelated';button.append(icon);}button.append(summary);
        // 各武器に装備後の攻撃力と増減を添え、選ぶ前から強さを比較できます。
        const comparison=battle.equipmentComparison(this.menuMemberKey,item.id);if(comparison){const power=document.createElement('span');power.className='equipment-power '+(comparison.difference>0?'up':comparison.difference<0?'down':'same');power.textContent='攻撃力 '+comparison.next+'（'+(comparison.difference>0?'+':'')+comparison.difference+'）'+(battle.menuMember(this.menuMemberKey)?.job==='support-mage'?'／回復力 '+comparison.nextHealing+'（'+(comparison.healingDifference>0?'+':'')+comparison.healingDifference+'）':'')+'／通常'+comparison.hits+'回'+(comparison.heals?'＋回復':'');button.append(power);}
        // アイコンの説明にも職業と操作中／仲間を含め、顔だけに頼らず確認できます。
        if(item.users.length){const users=document.createElement('span');users.className='weapon-users';const caption=document.createElement('small');caption.textContent='装備中：';users.append(caption);for(const person of item.users){const face=document.createElement('span'),label=(person.key==='player'?'操作中の':'仲間の')+allyDisplayName(person.member.job,person.member.level,battle.balance);face.className='weapon-user-face';face.style.backgroundImage=imagePath("url('"+import.meta.env.BASE_URL+'素材/キャラクター/'+person.member.job+"/walk-v1/顔アイコン.png')");face.title=label;face.setAttribute('role','img');face.setAttribute('aria-label',label);users.append(face);}button.append(users);}
        // 一覧で選ぶだけでは装備を変えず、確認ボタンで付け替えます。
        button.onclick=()=>{this.selectedWeapon=item.id;ui('equipment-status').textContent='';this.renderEquipment();ui('equipment-list').querySelectorAll<HTMLButtonElement>('button')[items.findIndex(choice=>choice.id===item.id)]?.focus();};ui('equipment-list').append(button);
      }
    }
    // 一覧で選ぶだけでは装備せず、現在の装備との差を確認できるようにします。
    const selected = items.find(item => item.id === this.selectedWeapon);
    // 現在値と候補の値を大きく示し、装備を変更する前に結果を確認できます。
    const comparison=selected?battle.equipmentComparison(this.menuMemberKey,selected.id):undefined,comparisonBox=ui('equipment-comparison');comparisonBox.textContent=comparison?'現在の攻撃力 '+comparison.current+' → 装備後 '+comparison.next+'（'+(comparison.difference>0?'+':'')+comparison.difference+'）\n通常攻撃 '+comparison.hits+'回／1回の操作・攻撃セット':'現在の攻撃力 '+battle.memberStats(this.menuMemberKey)?.attack;if(comparison&&battle.menuMember(this.menuMemberKey)?.job==='support-mage')comparisonBox.textContent+='\n回復力 '+comparison.currentHealing+' → '+comparison.nextHealing+(comparison.heals?'／魔力弾1発＋回復':'');comparisonBox.dataset.change=comparison?(comparison.difference>0?'up':comparison.difference<0?'down':'same'):'same';
    // 所持本数は攻撃力に掛けず、武器そのものの補正を説明します。
     ui('equipment-detail').textContent = selected ? `${selected.name}：${selected.healingBonus?'回復力に＋'+selected.healingBonus:'攻撃力に＋'+selected.attackBonus}${selected.equipped ? '（装備中）' : ''}${!selected.compatible?'／この職業では装備不可':''}${selected.ailment==='burn'?'／通常攻撃で炎':selected.ailment==='poison'?'／通常攻撃で毒':''}` : '装備を選んでください';
    // 同じ装備の再適用や、停止していない状態からの変更を防ぎます。
    const equipButton = ui('equip-selected') as HTMLButtonElement; equipButton.disabled = !selected || !selected.compatible || selected.available<=0 || selected.equipped || !battle.paused || battle.result !== 'playing' || (battle.menuMember(this.menuMemberKey)?.hp??0) <= 0; equipButton.textContent = selected?.equipped ? '装備中' : '装備する';
  }
  // 停止中の案内を表示します。
  private syncPause(): void {
    // メニューを開いている間は戦闘・敵出現の時計が止まります。
    const paused = !!this.battle?.paused; ui('pause-menu').hidden = !paused;
    // メニューを開いた時点でも現在地と装備を保存します。
    if (paused && this.battle && !this.changingFloor) persistAdventure(this.battle, this.floorIndex);
    // ボタンと状態表示を、実際の停止状態に合わせます。
    ui('pause').textContent = paused ? '再開する（Esc）' : 'メニュー（Esc）'; ui('battle-status').textContent = paused ? '一時停止中 — 敵の出現も停止しています' : this.battle?.room.echoBoss ? '裏ボス戦 — 回避して、守りが解けたら3人で反撃' : this.battle?.room.boss ? 'ボス戦 — 赤い円から離れて光の攻撃を避けよう' : this.battle?.room.randomSpawns === false ? '探索中 — 雑魚の自然出現なし' : '探索中 — 敵は時間経過で出現します';
    // メニューをキーボードでも使えるよう、再開ボタンへ移動します。
    if (paused) this.menuPage('main'); else ui('game').focus();
  }
  // Phaserから毎フレーム呼ばれる処理です。
  update(_time: number, delta: number): void {
    // 初期化に失敗していたら処理しません。
    const battle = this.battle; if (!battle || !this.keys) return;
    // 移動入力を、上下左右の数値へ変えます。
    const x = Number(this.keys.D.isDown) - Number(this.keys.A.isDown), y = Number(this.keys.S.isDown) - Number(this.keys.W.isDown);
    // Spaceは押した瞬間にだけ回避を要求します。
    this.dodgeQueued = Phaser.Input.Keyboard.JustDown(this.keys.SPACE);
    // 位置の変化から、歩いているかを判断します。
    const beforeX = battle.player.x, beforeY = battle.player.y;
    // 画面上のマウス位置をマップ上の位置に直し、スクロール後も正しく狙います。
    // 移動を止めても向きを保持します。U使用後はスキルもこの向きを使います。
    if (!battle.paused && (x !== 0 || y !== 0)) this.keyboardFacing = Math.atan2(y, x);
    // キーボード照準の目標点は10マス先です。マウス照準では従来の座標変換を維持します。
    this.aim = this.keyboardAim ? { x: battle.player.x + Math.cos(this.keyboardFacing) * battle.room.tileSize * 10, y: battle.player.y + Math.sin(this.keyboardFacing) * battle.room.tileSize * 10 } : this.cameras.main.getWorldPoint(this.input.activePointer.x, this.input.activePointer.y);
    // キーと画面ボタンから記録した入力を、今回の更新で1回だけ使います。
    const skill = this.skillQueued;
    // 戦闘モデルへ今回の入力を渡します。
    battle.step(delta, { stolenSkill:this.stolenQueued||Phaser.Input.Keyboard.JustDown(this.keys.FOUR),snipeHeld: this.keys.TWO.isDown, snipeReleased:this.snipeReleaseQueued, x, y, aim: this.aim, attack: this.attackQueued, dodge: this.dodgeQueued, skill, potion: this.potionQueued, interact: this.interactQueued }); this.attackQueued = false; this.dodgeQueued = false; this.skillQueued = undefined; this.potionQueued = false; this.interactQueued = false; this.snipeReleaseQueued=false; this.stolenQueued=false;
    // 壁へ向かって押しているだけでは歩行コマを進めません。
    this.moved = Math.hypot(battle.player.x - beforeX, battle.player.y - beforeY) > 0.05;
    // 攻撃中はカーソル方向、歩行中は移動方向、停止中はカーソル方向を向きます。
    const facing = this.moved && battle.elapsed >= battle.slashUntil ? Math.atan2(y, x) : battle.player.angle;
    // 4方向の画像へ、連続した向きを対応させます。
    this.row = Math.abs(Math.cos(facing)) > Math.abs(Math.sin(facing)) ? Math.cos(facing) > 0 ? 2 : 1 : Math.sin(facing) > 0 ? 0 : 3;
    // 停止中はコマを止め、歩行中だけ150ミリ秒ごとに切り替えます。
    if (!battle.paused && battle.result === 'playing') { if (this.moved) { this.animationMs += Math.min(delta, 50); this.frame = Math.floor(this.animationMs / 150) % 4; } else this.frame = 1; }
    // 現在の状態を描きます。
    this.draw();
    // 2秒ごとに現在の冒険を保存します。戦闘の時計を止めても保存は行えます。
    if (!this.changingFloor && Date.now() - lastSaveWall >= 2000) persistAdventure(battle, this.floorIndex);
    // 階段のマスへ入った瞬間だけ、共通の選択画面を開きます。
    if (battle.result === 'playing' && !battle.paused && battle.player.hp > 0) { const cell = stairCell(battle.room, battle.player); if (cell && cell !== this.lastStair && battle.stairsUnlocked) this.openStairs(); this.lastStair = battle.stairsUnlocked?cell:undefined; }
    // 結果画面は一度だけ表示します。
    if (battle.result !== 'playing' && !this.ended){this.ended=true;if(battle.room.echoBoss){finishAfterstory(battle,this.floorIndex);if(battle.result==='won')playAfterstoryVictory(()=>this.showResult());else this.showResult();}else if(battle.result==='won'&&battle.room.adaptiveBoss){saveMainClear(battle,this.floorIndex);void playEnding(()=>this.showResult());}else this.showResult();}
  }
  // 戦闘状態から体・剣・敵・予兆とHPを描きます。
  private draw(): void {
    // データがまだなければ描画を待ちます。
    const battle = this.battle; if (!battle) return;
    // よく使う現在値を取り出します。
    const p = battle.player, b = battle.balance, now = battle.elapsed, stats = battle.stats;
    // 専用戦闘では円全体が見える倍率にし、画面外からの不意打ちを防ぎます。
    const duel=battle.echoDuel,camera=this.cameras.main;
    if(duel&&duel.phase!=='approach'){camera.stopFollow();camera.setZoom(Math.min(1,camera.width/(duel.radius*2+128),camera.height/(duel.radius*2+160)));camera.centerOn(duel.center.x,duel.center.y-36/camera.zoom);}
    // 体の高さに合わせて、影と描画順を揃えます。
    this.bodySprite.setTexture(p.hp > 0 ? p.job : 'coffin', p.hp > 0 ? this.row * 4 + this.frame : undefined).setOrigin(0.5, p.hp > 0 ? 78 / 96 : 1).setPosition(p.x, p.y).setDepth(p.y + 1); this.shadow.setPosition(p.x, p.y + 1).setDepth(p.y - 2);
    // 回避は青緑、被弾後は短い点滅で分かるようにします。
    this.bodySprite.setTint(p.hp > 0 && now < p.dodgeUntil ? 0x8ce8e0 : 0xffffff).setAlpha(p.hp > 0 && now < p.hurtUntil && Math.floor(now / 70) % 2 ? 0.45 : 1);
    // 完成版JSONのコマ別の手の位置と、前後関係を反映します。
    const frame = this.metadata.frames[this.row][this.frame], direction = { ...this.metadata.directions[this.row], ...frame.display }, attacking = now < battle.slashUntil;
    // 装備の入手後だけ剣の絵を切り替え、手の位置と角度は完成済みの調整を使い続けます。
    this.sword.setTexture(battle.equippedWeapon === 'iron-sword' ? 'iron-sword' : 'sword');
    // 攻撃中だけ、カーソル方向を中心に剣を振ります。
    const progress = 1 - (battle.slashUntil - now) / b.attackVisualMs, angle = attacking ? battle.slashAngle + Math.PI / 2 + (progress - 0.5) * 1.8 : (frame.gearAngle ?? direction.angle) * Math.PI / 180;
    // キャラの足元から手の座標へ変換し、柄を合わせます。
    this.sword.setPosition(p.x + frame.hand[0] - 48, p.y + frame.hand[1] - 78).setRotation(angle).setFlipX(!!direction.flipX).setVisible(!direction.hideGear && p.hp > 0).setDepth(p.y + (direction.behind && !attacking ? -1 : 2)).setAlpha(this.bodySprite.alpha);
    // 他職業の主装備・盾・短剣も、完成済みのコマ別持ち位置に合わせます。
    if(p.job!=='warrior'){const visualJob=p.job==='gambler'?battle.normalJob(p):p.job,meta=this.gearMetadata(visualJob),pose=borrowedWeaponPose(p.job,this.gearMetadata(p.job).frames[this.row][this.frame],meta.frames[this.row][this.frame]),display={...meta.directions[this.row],...pose.display};this.sword.setTexture(visualJob==='warrior'?'sword':visualJob+'-sword').setOrigin(meta.gearGrip[0]/64,meta.gearGrip[1]/64).setPosition(p.x+pose.hand[0]-48,p.y+pose.hand[1]-78).setRotation((pose.gearAngle??display.angle)*Math.PI/180).setFlipX(!!display.flipX).setVisible(p.hp>0&&!display.hideGear).setDepth(p.y+(display.behind?-1:2));const secondary=pose.secondary;this.playerShield.setVisible(false);if(secondary&&meta.secondary){const d={...meta.secondary.directions[this.row],...secondary.display};this.playerShield.setTexture(visualJob+'-shield').setOrigin(meta.secondary.gearGrip[0]/64,meta.secondary.gearGrip[1]/64).setPosition(p.x+secondary.hand[0]-48,p.y+secondary.hand[1]-78).setRotation((secondary.gearAngle??d.angle??0)*Math.PI/180).setFlipX(!!d.flipX).setDepth(p.y+(d.behind?-1:3)).setVisible(p.hp>0&&!d.hideGear);}}else{this.sword.setOrigin(this.metadata.swordGrip[0]/64,this.metadata.swordGrip[1]/64);this.playerShield.setVisible(false);}
    // レジェンドは既存と同じ64四方・柄位置の画像なので、手の位置・左右の重なりを維持します。
    if(isLegendWeapon(battle.equippedWeapon))this.sword.setTexture('legend-gear-'+(p.job==='gambler'?battle.normalJob(p):p.job));
    if(battle.normalJob(p)==='thief'&&isLegendWeapon(battle.equippedWeapon))this.playerShield.setTexture('legend-thief-secondary');
    // ステルス中も本人には薄く見えるようにし、武器も同じ透明度にします。
    if(now<p.stealthUntil){this.bodySprite.setAlpha(.2);this.sword.setAlpha(.2);this.playerShield.setAlpha(.2);}else this.playerShield.setAlpha(this.bodySprite.alpha);
    // 属性装備の剣・杖・弓・短剣は同じ持ち位置のまま、炎を赤・毒を紫にします。
    this.sword.setTint(battle.weaponStatus==='burn'?0xffaa88:battle.weaponStatus==='poison'?0xc7a0ff:0xffffff);
    // 演出は毎回消し、現在の予兆だけを描き直します。
    this.effects.clear();
    // 騎士の向きと歩行を、既存4方向のコマへ合わせます。
    for (const knight of battle.knights) {
      // 職業ごとの完成済み装備位置を読み、見た目だけ職業に合わせます。
      const visualJob=knight.job==='gambler'?battle.normalJob(knight):knight.job, metadata = this.gearMetadata(visualJob), profile = allyProfile(battle.normalJob(knight), b);
      // 初めて表示する騎士だけ、体・剣・盾・案内を作ります。
      if (!this.knightSprites.has(knight.id)) this.knightSprites.set(knight.id, { body: this.add.sprite(knight.x, knight.y, knight.job, 1).setOrigin(0.5, 78 / 96), sword: this.add.image(knight.x, knight.y, (knight.job === 'warrior' ? 'sword' : knight.job + '-sword')).setOrigin(metadata.gearGrip[0] / 64, metadata.gearGrip[1] / 64), shield: this.add.image(knight.x, knight.y, (knight.job === 'warrior' ? 'sword' : knight.job + (metadata.secondary ? '-shield' : '-sword'))).setOrigin((metadata.secondary?.gearGrip ?? metadata.gearGrip)[0] / 64, (metadata.secondary?.gearGrip ?? metadata.gearGrip)[1] / 64), label: this.add.text(knight.x, knight.y - 88, '', { fontFamily: 'sans-serif', fontSize: '11px', color: '#d9f1df', stroke: '#152220', strokeThickness: 3 }).setOrigin(0.5).setDepth(10001) });
      // 救出待ち・死亡中は静止し、生存して動いているときだけ歩行します。
      const parts = this.knightSprites.get(knight.id)!, row = Math.abs(Math.cos(knight.angle)) > Math.abs(Math.sin(knight.angle)) ? Math.cos(knight.angle) > 0 ? 2 : 1 : Math.sin(knight.angle) > 0 ? 0 : 3, frameIndex = knight.walking && knight.hp > 0 ? Math.floor(now / 150) % 4 : 1, pose = borrowedWeaponPose(knight.job,this.gearMetadata(knight.job).frames[row][frameIndex],metadata.frames[row][frameIndex]), display = { ...metadata.directions[row], ...pose.display }, shieldDisplay = { ...metadata.secondary?.directions[row], ...pose.secondary?.display }, attacking = now < knight.slashUntil;
      // 生きている騎士は通常色、倒れた騎士は灰色にします。
      parts.body.setTexture(knight.hp > 0 ? knight.job : 'coffin', knight.hp > 0 ? row * 4 + frameIndex : undefined).setOrigin(0.5, knight.hp > 0 ? 78 / 96 : 1).setPosition(knight.x, knight.y).setDepth(knight.y + 1).setTint(knight.hp > 0 && now < knight.hurtUntil ? 0xffccaa : 0xffffff).setAlpha(battle.echoCompanionsSheltered&&knight.hp>0?.22:now < knight.stealthUntil ? 0.16 : 1);
      // 仲間の退避を青緑の結界で示します。反撃時間には通常表示へ戻ります。
      if(battle.echoCompanionsSheltered&&knight.hp>0)this.effects.lineStyle(2,0x8affdf,.8).strokeEllipse(knight.x,knight.y-28,48,74);
      // 本人の右手・左手へ接続し、付け替え後も武器画像ごとの支点を毎回使います。
      parts.sword.setOrigin(metadata.gearGrip[0]/64,metadata.gearGrip[1]/64).setPosition(knight.x + pose.hand[0] - 48, knight.y + pose.hand[1] - 78).setRotation(attacking && profile.mode === 'melee' ? knight.angle + Math.PI / 2 + (1 - (knight.slashUntil - now) / 220 - 0.5) * 1.8 : (pose.gearAngle ?? display.angle) * Math.PI / 180).setFlipX(!!display.flipX).setVisible(!display.hideGear).setDepth(knight.y + (display.behind && !attacking ? -1 : 2)).setAlpha(parts.body.alpha);
      // 盾の位置と向きも、完成済みのコマ別調整を使います。
      const secondary = pose.secondary; parts.shield.setVisible(false); if (secondary && metadata.secondary) parts.shield.setOrigin(metadata.secondary.gearGrip[0]/64,metadata.secondary.gearGrip[1]/64).setPosition(knight.x + secondary.hand[0] - 48, knight.y + secondary.hand[1] - 78).setRotation((secondary.gearAngle ?? shieldDisplay.angle ?? 0) * Math.PI / 180).setFlipX(!!shieldDisplay.flipX).setVisible(!shieldDisplay.hideGear).setDepth(knight.y + (shieldDisplay.behind ? -1 : 3)).setAlpha(parts.body.alpha);
      // 魔法の発動時は手ではなく、調整済みの杖の先端を光らせます。
      if (attacking && knight.hp > 0 && (knight.job === 'support-mage' || knight.job === 'offensive-mage')) this.effects.fillStyle(knight.job === 'support-mage' ? 0x9cefae : 0xc5a0ff, 0.9).fillCircle(parts.sword.x + Math.sin(parts.sword.rotation) * metadata.gearGrip[1], parts.sword.y - Math.cos(parts.sword.rotation) * metadata.gearGrip[1], 6);
      // 未救出の騎士へは近づく案内、倒れた騎士へは死亡状態を表示します。
      parts.label.setPosition(knight.x, knight.y - 88).setText(knight.hp <= 0 ? allyDisplayName(knight.job, knight.level, b) + '：蘇生待ち' : knight.reviveTarget ? allyDisplayName(knight.job, knight.level, b) + '：蘇生中' : now < knight.escapingUntil ? profile.name + '：範囲外へ退避' : battle.attackWarnings.some(warning => warning.ownerId === knight.id) ? profile.name + '：範囲技を準備' : now < knight.safetyWaitUntil ? profile.name + '：巻き込み回避' : now < knight.stealthUntil ? '' : knight.rescued ? '' : `${profile.name}：${b.knightRescueTiles}マス以内で救出`);
      // 仲間も装備した武器の絵を使い、歩行と攻撃の回転は既存の持ち位置に追従します。
      parts.sword.setTexture(isLegendWeapon(knight.weapon)?'legend-gear-'+visualJob:visualJob==='warrior'?'sword':visualJob+'-sword');
      if(visualJob==='thief')parts.shield.setTexture(isLegendWeapon(knight.weapon)?'legend-thief-secondary':'thief-shield');
      // 仲間の属性装備も武器の色へ反映します。
      const attribute=weaponDefinition(knight.weapon)?.ailment;parts.sword.setTint(attribute==='burn'?0xffaa88:attribute==='poison'?0xc7a0ff:0xffffff);
      // 棺桶に武器を重ねず、蘇生したら同じ装備を表示し直します。
      if (knight.hp <= 0) { parts.sword.setVisible(false); parts.shield.setVisible(false); }
      // 騎士の斬撃も、実際の扇と同じ向きへ出します。
      if (attacking && knight.hp > 0 && profile.mode === 'melee') { this.effects.lineStyle(4, 0xb9d8ef, 0.9).beginPath(); this.effects.arc(knight.x, knight.y - 12, profile.range, knight.angle - (knight.job==='dancer'?b.dancerNormalArcDegrees:b.knightAttackArc) * Math.PI / 360, knight.angle + (knight.job==='dancer'?b.dancerNormalArcDegrees:b.knightAttackArc) * Math.PI / 360); this.effects.strokePath(); }
    }
    // 救出済みの全員を顔・レベル・HPとともに左上へ追加します。
    const rescued = battle.knights.filter(knight => knight.rescued), partySignature = rescued.map(knight => knight.id).join(','); if (partySignature !== this.partySignature) { this.partySignature = partySignature; ui('ally-party').replaceChildren(); for (const knight of rescued) { const card = document.createElement('div'); card.className = 'party-member ally-member'; card.setAttribute('aria-label', `仲間の${allyProfile(knight.job, b).name}${knight.id + 1}の状態`); const portrait = document.createElement('div'); portrait.className = 'portrait'; portrait.style.backgroundImage = imagePath(`url('${import.meta.env.BASE_URL}素材/キャラクター/${knight.job}/walk-v1/顔アイコン.png')`); portrait.setAttribute('role', 'img'); portrait.setAttribute('aria-label', allyProfile(knight.job, b).name + 'の顔'); const status = document.createElement('div'); status.className = 'member-status'; const title = document.createElement('b'); title.id = `knight-title-${knight.id}`; const hp = document.createElement('div'); hp.className = 'hp-track'; hp.id = `knight-hp-${knight.id}`; hp.setAttribute('role', 'progressbar'); hp.setAttribute('aria-label', `${allyProfile(knight.job, b).name}${knight.id + 1}のHP`); const fill = document.createElement('i'); fill.id = `knight-fill-${knight.id}`; hp.append(fill); const text = document.createElement('small'); text.id = `knight-text-${knight.id}`; const effects = document.createElement('div'); effects.id = 'ally-effects-' + knight.id; effects.className = 'profile-effects'; effects.setAttribute('aria-label', '仲間の一時効果'); status.append(title, hp, text, effects); card.append(portrait, status); ui('ally-party').append(card); } }
    // HP残量による緑・黄・赤・死亡時の灰色は、プレイヤーと同じ閾値にします。
    for (const knight of rescued) { ui(`knight-title-${knight.id}`).textContent = `${allyDisplayName(knight.job, knight.level, b)} Lv.${knight.level}${knight.hp <= 0 ? '　戦闘不能' : ''}`; const maxHp = knightStats(knight.level, b, knight.job).maxHp, state = healthState(knight.hp, maxHp, b.hpYellowPercent, b.hpRedPercent), fill = ui(`knight-fill-${knight.id}`); fill.style.width = `${knight.hp / maxHp * 100}%`; fill.style.background = { healthy: '#94d866', caution: '#edcf67', danger: '#e27667', dead: '#85898e' }[state]; ui(`knight-hp-${knight.id}`).setAttribute('aria-valuenow', String(knight.hp)); ui(`knight-hp-${knight.id}`).setAttribute('aria-valuemax', String(maxHp)); ui(`knight-hp-${knight.id}`).setAttribute('aria-valuemin', '0'); ui(`knight-text-${knight.id}`).textContent = `${Number(knight.hp.toFixed(1))} / ${maxHp} HP${knight.job === 'support-mage' ? ' · 回復力' + Number(battle.healingPower(knight).toFixed(1)) : ''} · ${knight.level >= b.maxLevel ? '最大レベル' : `EXP ${Number(knight.experience.toFixed(2))} / ${experienceRequired(knight.level, b)}`}`; }
    // 仲間の防御・再生・速度・ステルスも、同じプロフィール表示へまとめます。
    for (const member of rescued) renderEffects(ui('ally-effects-' + member.id), [...allyEffects(member, now, b, battle.partyAttackUntil, battle.partyRegen?.until ?? 0,battle.partySpeedMultiplier,battle.danceBuffUntil),...battle.stolen.profileEffects(member),...echoWoundEffects(member,now,!!battle.echoDuel),...(battle.echoCompanionsSheltered?[{icon:'defense',label:'天使の結界：退避中。反撃時間に帰還します',until:now+1000}]:[])], now);
    // 開けた箱の画像は消します。開封済みの記録は残すため、同じ箱を再び開けることはできません。
    // 棺桶画像の中央（足元より32px上）を中心に薄緑サークルを描き、蘇生できる半径2マスの範囲を示します。
    if (battle.result === 'playing') for (const member of [{ ...p, eligible: true }, ...battle.knights.map(knight => ({ ...knight, eligible: knight.rescued }))]) if (member.eligible && member.hp <= 0) { this.effects.fillStyle(0x9be8ad, 0.16).fillCircle(member.x, member.y - 32, b.reviveRangeTiles * 32); this.effects.lineStyle(2, 0x9be8ad, 0.6).strokeCircle(member.x, member.y - 32, b.reviveRangeTiles * 32); }
    // 矢は細い線、魔法弾は紫の光として、実際の弾の位置を表示します。
    // スナイプだけ長さ・太さを大きくし、通常矢や当たり判定は変えません。
    for(const shot of battle.allyShots){if(shot.dagger)this.effects.lineStyle(4,0xe7f3ff,1).lineBetween(shot.x-Math.cos(shot.angle)*9,shot.y-24-Math.sin(shot.angle)*9,shot.x,shot.y-24);else if(shot.magic)this.effects.fillStyle(magicBoltColor(shot.ailment),.95).fillCircle(shot.x,shot.y-24,b.mageBoltVisualRadius);else{const scale=shot.charged?b.archerSnipeArrowVisualScale:1,length=b.archerArrowVisualLength*scale,width=b.archerArrowVisualWidth*scale,color=shot.homing?0x8ee9d9:shot.charged?0xffe5a0:0xf5d88f;this.effects.lineStyle(width,color,1).lineBetween(shot.x-Math.cos(shot.angle)*length,shot.y-24-Math.sin(shot.angle)*length,shot.x,shot.y-24);
      // 大きな矢尻を添え、光の棒ではなく矢として判別できるようにします。
      if(shot.charged)for(const turn of [-.55,.55])this.effects.lineBetween(shot.x,shot.y-24,shot.x-Math.cos(shot.angle+turn)*length*.35,shot.y-24-Math.sin(shot.angle+turn)*length*.35);}}

    // 味方と戦士の範囲スキルの予兆は黄色に統一し、敵の赤色と区別します。
    for (const warning of battle.attackWarnings) { const s = warning.shape, progress = Math.max(0, Math.min(1, (now - warning.started) / (warning.until - warning.started))), color = 0xffd064; this.effects.fillStyle(color, 0.08 + progress * 0.12); this.effects.lineStyle(2, color, 0.8);
      // 円は予告位置、レーザーと突進は壁までの固定された線を表示します。
      if (s.kind === 'area') { this.effects.fillCircle(warning.target.x, warning.target.y - 24, s.radius).strokeCircle(warning.target.x, warning.target.y - 24, s.radius); }
      else if (s.kind === 'laser' || s.kind === 'charge') { this.effects.lineStyle(Math.max(8, s.radius * 2), color, 0.2 + progress * 0.15).lineBetween(warning.origin.x, warning.origin.y - 24, warning.end.x, warning.end.y - 24); this.effects.lineStyle(2, color, 0.9).lineBetween(warning.origin.x, warning.origin.y - 24, warning.end.x, warning.end.y - 24); }
      // 扇は実際の角度・距離で描き、戦士3とマルチショットを同じ見せ方にします。
      else { const angle = Math.atan2(warning.target.y - warning.origin.y, warning.target.x - warning.origin.x), points = [{ x: warning.origin.x, y: warning.origin.y - 24 }]; for (let i = 0; i <= 24; i++) { const direction = angle + (i / 24 - 0.5) * s.arc * Math.PI / 180; points.push({ x: warning.origin.x + Math.cos(direction) * s.range, y: warning.origin.y - 24 + Math.sin(direction) * s.range }); } this.effects.fillPoints(points, true).strokePoints(points, true); }
    }
    // 円形魔法は紫の円、貫通レーザーは明るい太線で、実際の攻撃範囲を示します。
    // 奪取の弾は属性色、範囲技は円で見えるようにします。
    for(const shot of battle.stolen.shots)this.effects.fillStyle(Phaser.Display.Color.HexStringToColor(shot.skill.color).color,1).fillCircle(shot.x,shot.y-24,7);
    for(const effect of battle.stolen.visuals){const color=Phaser.Display.Color.HexStringToColor(effect.color).color;this.effects.fillStyle(color,.2).fillCircle(effect.x,effect.y-24,effect.radius);this.effects.lineStyle(2,color,.8).strokeCircle(effect.x,effect.y-24,effect.radius);}
    for (const area of battle.magicAreas) { this.effects.fillStyle(0x9763df, 0.25).fillCircle(area.x, area.y - 24, area.radius); this.effects.lineStyle(3, 0xd9a3ff, 0.85).strokeCircle(area.x, area.y - 24, area.radius); }
    // レーザーの終点は戦闘側で決めた壁の直前の位置を使います。
    for (const beam of battle.laserBeams) { this.effects.lineStyle(b.mageLaserRadius * 2, 0x9f72ed, 0.6).lineBetween(beam.from.x, beam.from.y - 24, beam.to.x, beam.to.y - 24); this.effects.lineStyle(3, 0xf5e8ff, 1).lineBetween(beam.from.x, beam.from.y - 24, beam.to.x, beam.to.y - 24); }
    // それぞれの棺桶の上にもゲージを描き、複数人の蘇生を区別します。
    for (const revival of battle.revivals) { this.effects.fillStyle(0x162230, 0.95).fillRect(revival.x - 27, revival.y - 77, 54, 6); this.effects.fillStyle(0x9adfd1, 1).fillRect(revival.x - 26, revival.y - 76, 52 * revival.progressMs / b.reviveDurationMs, 4); }
    // 画面下では主人公の蘇生を優先して、5秒の進み具合を数値とゲージで表示します。
    const revival = battle.revivals.find(item => item.target === 'player') ?? battle.revivals[0]; ui('revive-panel').hidden = !revival; if (revival) { ui('revive-title').textContent = `${battle.memberDisplayName(revival.target)}を蘇生中`; ui('revive-fill').style.width = `${revival.progressMs / b.reviveDurationMs * 100}%`; ui('revive-gauge').setAttribute('aria-valuenow', String(Math.floor(revival.progressMs))); ui('revive-gauge').setAttribute('aria-valuemax', String(b.reviveDurationMs)); ui('revive-time').textContent = `${(revival.progressMs / 1000).toFixed(1)} / ${(b.reviveDurationMs / 1000).toFixed(1)}秒`; }
    // 主人公と仲間の顔を棺桶に切り替え、蘇生後は元の顔へ戻します。
    ui('player-portrait').classList.toggle('portrait-coffin', p.hp <= 0); ui('player-portrait').setAttribute('aria-label', p.hp <= 0 ? '主人公の棺桶' : '戦士の顔'); for (const knight of rescued) { const portrait = ui('ally-party').querySelectorAll<HTMLElement>('.portrait')[rescued.indexOf(knight)]; portrait?.classList.toggle('portrait-coffin', knight.hp <= 0); portrait?.setAttribute('aria-label', allyProfile(knight.job, b).name + (knight.hp <= 0 ? 'の棺桶' : 'の顔')); }
    battle.chests.forEach((chest, index) => { if (chest.opened) { this.chestSprites.get(index)?.destroy(); this.chestSprites.delete(index); return; } if (!this.chestSprites.has(index)) this.chestSprites.set(index, this.add.image(chest.x, chest.y, 'chest').setDepth(chest.y - 3)); });
    // 拾った薬だけ画像を消し、満杯で拾えない分は表示し続けます。
    for (const [id, sprite] of this.dropSprites) if (!battle.drops.some(drop => drop.id === id)) { sprite.destroy(); this.dropSprites.delete(id); }
    // 地面の薬は足元より少し上へ表示し、箱から出たことを見やすくします。
    for (const drop of battle.drops) { if (!this.dropSprites.has(drop.id)) this.dropSprites.set(drop.id, this.add.image(drop.x, drop.y - 12, drop.kind).setDisplaySize(drop.kind !== 'potion' ? 32 : 24, drop.kind !== 'potion' ? 32 : 24)); const attribute=weaponDefinition(drop.kind)?.ailment;this.dropSprites.get(drop.id)!.setDepth(drop.y).setTint(attribute==='burn'?0xff9d77:attribute==='poison'?0xc694ff:0xffffff); }
    // 右端に個数とQキーの使い方を表示し、使えない場合はボタンだけ無効にします。
    ui('potion-count').textContent = `${battle.potionCount}/${b.potionMaxCount}`; const potionButton = ui('potion') as HTMLButtonElement; potionButton.disabled = battle.paused || battle.result !== 'playing' || battle.potionCount <= 0 || p.hp <= 0 || !battle.potionTarget; potionButton.setAttribute('aria-label', `回復ポーション（Q）：${battle.potionCount}個、最大HPの${b.potionHealPercent}%回復、自分HP${b.potionSelfPriorityPercent}%以下は自分、それ以外はHP割合が最低の仲間`); potionButton.title = `Q：ポーション（${battle.potionCount}個）`;
    // 近くの箱をEで開けられることを、戦闘中だけ案内します。
    ui('interact-hint').textContent = !battle.paused && battle.result === 'playing' && p.hp > 0 && !battle.revivals.length && battle.nearbyChest ? 'E：宝箱を開ける' : '';
    // 敵の矢を飛行方向へ向け、プレイヤー用の青い斬撃と区別します。
    for (const arrow of battle.arrows) { if(arrow.web){this.effects.lineStyle(2,0xe5e5f0,1).strokeCircle(arrow.x,arrow.y,5).lineBetween(arrow.x-6,arrow.y,arrow.x+6,arrow.y).lineBetween(arrow.x,arrow.y-6,arrow.x,arrow.y+6);continue;} if(arrow.magic){this.effects.fillStyle(arrow.ailment==='burn'?0xffbe78:0xd3a7ff,.3).fillCircle(arrow.x,arrow.y,7).fillStyle(arrow.ailment==='burn'?0xf08035:0x9f66df,1).fillCircle(arrow.x,arrow.y,4);continue;} const dx = Math.cos(arrow.angle), dy = Math.sin(arrow.angle); this.effects.lineStyle(2, arrow.ailment==='burn'?0xc93636:arrow.ailment==='poison'?0x9956d4:0x533a2c, 1).lineBetween(arrow.x - dx * 12, arrow.y - dy * 12, arrow.x, arrow.y); this.effects.fillStyle(arrow.ailment==='burn'?0xff9b65:arrow.ailment==='poison'?0xd6a4ff:0xf2e5bd, 1).fillTriangle(arrow.x + dx * 4, arrow.y + dy * 4, arrow.x - dy * 3 - dx * 3, arrow.y + dx * 3 - dy * 3, arrow.x + dy * 3 - dx * 3, arrow.y - dx * 3 - dy * 3); }
    // 自己強化中は足元へ金色の輪を表示します。
    // 戦士の自己強化は足元へ描かず、プロフィールの剣とハートで知らせます。
    // 生存中のオーラと攻防の舞を、操作職に関係なくプロフィールへ表示します。
    renderEffects(ui('player-effects'),[...allyEffects(p,now,b,battle.partyAttackUntil,battle.partyRegen?.until??0,battle.partySpeedMultiplier,battle.danceBuffUntil),...battle.stolen.profileEffects(p),...echoWoundEffects(p,now,!!battle.echoDuel),...(p.hp>0&&p.job==='warrior'&&now<battle.buffUntil?[{icon:'attack',label:'攻撃力アップ',until:battle.buffUntil},{icon:'heal',label:'与ダメージ回復',until:battle.buffUntil}]:[])],now);
    // 飛ぶ斬撃を、画像生成なしの青い光の弧で描きます。
    for (const shot of battle.projectiles) { this.effects.lineStyle(7, 0x4fafff, 0.3); this.effects.beginPath(); this.effects.arc(shot.x, shot.y - 12, 17, shot.angle - Math.PI / 2, shot.angle + Math.PI / 2); this.effects.strokePath(); this.effects.lineStyle(3, 0xc6f2ff, 1); this.effects.strokePath(); }
    // 必殺斬りの金色の扇を、判定と同じ角度・距離・発動位置で描きます。
    if (battle.fan && now < battle.fan.until) {
      // 扇の向きは発動時点で固定し、移動しても表示範囲がずれないようにします。
      const fan = battle.fan, arc = b.skill3ArcDegrees * Math.PI / 360; this.effects.fillStyle(0xffd173, 0.22).lineStyle(3, 0xffe6a5, 0.9); this.effects.beginPath(); this.effects.moveTo(fan.x, fan.y); this.effects.arc(fan.x, fan.y, b.skill3RangeTiles * battle.room.tileSize, fan.angle - arc, fan.angle + arc); this.effects.closePath(); this.effects.fillPath(); this.effects.strokePath();
    }
    // 消えたダメージ文字を破棄し、表示データが溜まらないようにします。
    for (const [id, text] of this.damageTexts) if (!battle.combatTexts.some(item => item.id === id)) { text.destroy(); this.damageTexts.delete(id); }
    // ダメージ・クリティカル・回復を、命中した位置から浮かせて表示します。
    for (const item of battle.combatTexts) {
      // 新しい文字だけ作り、次の更新からは位置と透明度を変えます。
      if (!this.damageTexts.has(item.id)) this.damageTexts.set(item.id, this.add.text(item.x, item.y, item.text, { fontFamily: 'monospace', fontSize: '14px', color: item.color, stroke: '#111827', strokeThickness: 3 }).setOrigin(0.5).setDepth(10002));
      // 一時停止中は戦闘時刻が止まるため、文字の移動も停止します。
      this.damageTexts.get(item.id)!.setY(item.y - (now - item.started) / 35).setAlpha(Math.max(0, (item.until - now) / 800));
    }
    // 消えた敵の画像を破棄し、長時間遊んでも表示データが溜まらないようにします。
    for (const [id, sprite] of this.enemies) if (!battle.slimes.some(slime => slime.id === id && slime.hp > 0)) { sprite.destroy(); this.enemies.delete(id); }
    // 攻撃方向を、細い金色の弧で示します。
    if (attacking) { this.effects.lineStyle(4, 0xe8d18d, 0.85); this.effects.beginPath(); this.effects.arc(p.x, p.y - 16, p.job==='dancer'?b.dancerRange:48, battle.slashAngle - (p.job==='dancer'?b.dancerNormalArcDegrees*Math.PI/360:0.7), battle.slashAngle + (p.job==='dancer'?b.dancerNormalArcDegrees*Math.PI/360:0.7), false); this.effects.strokePath(); }
    // 足元の回避中の目印を描きます。
    if (now < p.dodgeUntil) this.effects.lineStyle(2, 0x9fe8d0, 0.8).strokeEllipse(p.x, p.y + 2, 34, 13);
    // 敵と、それぞれのHP・予兆を描きます。
    // 下にある床はそのまま描き、像の暗い目／光る目を距離に応じて切り替えます。
    for(const statue of battle.statues){let sprite=this.statueSprites.get(statue.key);if(!sprite){sprite=this.add.image(statue.x,statue.y,'gargoyle-statue').setOrigin(.5,1);this.statueSprites.set(statue.key,sprite);}sprite.setVisible(statue.phase!=='awakened').setTexture(statue.phase==='glowing'?'gargoyle-statue-glow':'gargoyle-statue').setScale(statue.renderScale??1).setDepth(statue.y+1);}
    battle.slimes.forEach((slime, index) => {
      // 倒した敵は見えなくします。
      if (slime.hp <= 0) return;
      // 新しく出現した敵だけ画像を作り、敵番号に結び付けます。
      if (!this.enemies.has(slime.id)) this.enemies.set(slime.id, this.add.sprite(slime.x, slime.y, slime.finalBoss?(slime.finalBoss.form===1?'final-shadow':'final-divine'):slime.guardian?guardianAppearance(slime.species,b).texture:slime.boss ? 'god' : slime.species??slime.beast??(slime.skeleton?'skeleton':'slime')+(slime.variant&&slime.variant!=='normal'?'-'+slime.variant:'')).setOrigin(0.5,1).setScale(slime.renderScale??1));
      // 保存済みの中ボスも本人の画像を使い、全候補を同じ倍率で表示します。
      const sprite = this.enemies.get(slime.id)!;
      if(slime.guardian){const appearance=guardianAppearance(slime.species,b);sprite.setTexture(appearance.texture).setScale(appearance.scale);}
      // 半分以下の変身は画像だけ切り替え、サイズとHPを維持します。
      if(slime.finalBoss)sprite.setTexture(slime.finalBoss.form===1?'final-shadow':'final-divine');
      // 生きている敵は小さく上下動します。
      sprite.setPosition(slime.x, slime.y).setDepth(slime.y + 1).setTint(now < slime.flashUntil ? 0xffefba : slime.variant&&slime.variant!=='normal'?0xffffff: battle.statusKinds({kind:'enemy',id:slime.id}).includes('burn') ? 0xffaaaa : battle.statusKinds({kind:'enemy',id:slime.id}).includes('poison') ? 0xd1aaff : slime.skeleton && slime.phase === 'warning' ? 0xffc781 : 0xffffff); if (!slime.boss && !slime.skeleton && !slime.species) sprite.setFrame(Math.floor(now / 180 + index) % 4);
      // 敵HPの背景と残量です。
      if (!slime.boss) { const top = (slime.skeleton || slime.beast || slime.species ? 70 : 36)*(slime.renderScale??1); this.effects.fillStyle(0x0a1813, 0.9).fillRect(slime.x - 18, slime.y - top, 36, 4); this.effects.fillStyle(0xb0ce80, 1).fillRect(slime.x - 18, slime.y - top, 36 * slime.hp / enemyMaxHp(slime,b), 4); }
      // 新種は近接なら円、遠距離なら照準線を表示し、予兆後の発射方向を伝えます。
      if(battle.isSlowed({kind:'enemy',id:slime.id}))this.effects.lineStyle(2,0x8ecce8,.8).strokeCircle(slime.x,slime.y,14);
      // 守護者の攻撃範囲は実際の噛みつき・裁きと同じ位置と半径で表示します。
      // 近接は足元、範囲魔法は固定した標的地点、遠隔弾は発射方向を予告します。
      // 専用裏ボスは、遅い弾・光線・衝撃波・安全円を同じ位置へ描画します。
      if(battle.room.echoBoss&&slime.finalBoss?.duel){const d=slime.finalBoss.duel,f=echoDuelFrame(d,now),active=d.phase==='attack',warning=d.phase==='warning',opening=d.phase==='opening';
        this.effects.lineStyle(4,opening?0xffdf83:0xb78de8,.8).strokeCircle(d.center.x,d.center.y,d.radius);
        if(opening){sprite.setTint(0xffe7aa);this.effects.lineStyle(3,0xffe7aa,.9).strokeCircle(slime.x,slime.y,55);}
        else this.effects.lineStyle(2,0xa27ad4,.6).strokeEllipse(slime.x,slime.y-45,100,130);
        if(f.safe){this.effects.fillStyle(0xee5370,.09).fillCircle(d.center.x,d.center.y,d.radius).fillStyle(0x39dba3,active?.35:.15).fillCircle(f.safe.x,f.safe.y,duelRules.safeRadius).lineStyle(3,0x9affd5,1).strokeCircle(f.safe.x,f.safe.y,duelRules.safeRadius);if(warning)this.effects.lineStyle(2,0x9affd5,.5).lineBetween(d.safeFrom.x,d.safeFrom.y,d.safeTo.x,d.safeTo.y);}
        for(const bullet of f.bullets){const x=warning?d.center.x+(bullet.x-d.center.x)*3:bullet.x,y=warning?d.center.y+(bullet.y-d.center.y)*3:bullet.y;this.effects.fillStyle(0xa98aff,active?.95:.25).fillCircle(x,y,duelRules.bulletRadius+2).fillStyle(0xf9e7ff,active?1:.35).fillCircle(x,y,duelRules.bulletRadius);}
        for(const beam of f.beams)this.effects.lineStyle(duelRules.beamWidth,0xff668e,active?.8:.2).lineBetween(d.center.x,d.center.y,d.center.x+Math.cos(beam.angle)*beam.length,d.center.y+Math.sin(beam.angle)*beam.length).lineStyle(3,0xffe2e8,active?1:.5).lineBetween(d.center.x,d.center.y,d.center.x+Math.cos(beam.angle)*beam.length,d.center.y+Math.sin(beam.angle)*beam.length);
        // 足元の円は固定した場所を赤く予告し、塗りが満ちたら爆発します。
        for(const area of f.areas){this.effects.fillStyle(area.active?0xff944c:0xef4768,area.active?.65:.12).fillCircle(area.x,area.y,duelRules.markRadius).lineStyle(3,area.active?0xffe0a6:0xff5b7d,.95).strokeCircle(area.x,area.y,duelRules.markRadius);if(!area.active)this.effects.fillStyle(0xff6380,.2).fillCircle(area.x,area.y,duelRules.markRadius*area.progress);}
        // 十字の帯も実際の命中と同じ太さ・端点で描きます。
        for(const stripe of f.stripes)this.effects.lineStyle(duelRules.crossWidth,stripe.active?0xffa448:0xff546c,stripe.active?.8:.16+stripe.progress*.18).lineBetween(stripe.from.x,stripe.from.y,stripe.to.x,stripe.to.y).lineStyle(2,0xffd7b3,.8).lineBetween(stripe.from.x,stripe.from.y,stripe.to.x,stripe.to.y);
        for(const radius of f.shocks)this.effects.lineStyle(duelRules.shockWidth,0xffc56f,.85).strokeCircle(d.center.x,d.center.y,radius).lineStyle(2,0xfff1b2,1).strokeCircle(d.center.x,d.center.y,radius);
        if(f.shockWarning)this.effects.lineStyle(3,0xffd57e,.5+.4*Math.sin(now/70)).strokeCircle(d.center.x,d.center.y,70);
        // 弾の輪と光線を重ねても、この緑の方向には通れる隙間が残ります。
        if((warning||active)&&!f.safe&&(f.bullets.length>0||f.beams.length>0)){const a=f.angle+Math.PI/2;this.effects.lineStyle(3,0x8effca,.35).lineBetween(d.center.x+Math.cos(a)*80,d.center.y+Math.sin(a)*80,d.center.x+Math.cos(a)*(d.radius-16),d.center.y+Math.sin(a)*(d.radius-16));}
        return;
      }
      if(slime.finalBoss){if(slime.phase==='warning'){const mode=slime.finalBoss.pattern,color=slime.finalBoss.form===1?0x9c6bce:0xffcf66;
        // 全域攻撃は赤い床と緑の安全円を同時に表示します。円の中心は実際の命中判定と同じです。
        if(mode===4){const center=slime.blast,radius=b.finalBossSafeRadiusTiles*32,view=this.cameras.main.worldView;this.effects.fillStyle(0xf04d65,.2).fillRect(view.x,view.y,view.width,view.height);this.effects.fillStyle(0x1f9d73,.85).fillCircle(center.x,center.y,radius).lineStyle(4,0x9dffb9,1).strokeCircle(center.x,center.y,radius);}
        else if(mode===1){const count=b.finalBossProjectileCount+(slime.finalBoss.form===2?b.finalBossPhase2ExtraShots:0),waves=battle.room.echoBoss?afterstoryConfig.burstWaves:1;for(let wave=0;wave<waves;wave++){const angles=battle.room.echoBoss?echoVolleyAngles(slime.finalBoss.echoVolley??0,slime.attackAngle??0,count,wave):Array.from({length:count},(_,i)=>(slime.attackAngle??0)+(i-(count-1)/2)*.18);for(const angle of angles)this.effects.lineStyle(2,color,wave===0?.8:.16).lineBetween(slime.x,slime.y,slime.x+Math.cos(angle)*(300+wave*24),slime.y+Math.sin(angle)*(300+wave*24));}}
        else{const radius=(mode===0?b.finalBossMeleeRadiusTiles:mode===3?b.finalBossCloseRadiusTiles:b.finalBossAreaRadiusTiles)*32;this.effects.fillStyle(mode===3?0xf45665:color,.2).fillCircle(slime.blast.x,slime.blast.y,radius).lineStyle(3,mode===3?0xff7373:color,.9).strokeCircle(slime.blast.x,slime.blast.y,radius);}}
        return;}
      if(slime.guardian){if(slime.phase==='warning'){const mode=(slime.guardianAttack??0)%3;if(mode===2){for(const spread of [-.28,0,.28]){const angle=(slime.attackAngle??0)+spread;this.effects.lineStyle(3,0xff775b,.8).lineBetween(slime.x,slime.y,slime.x+Math.cos(angle)*240,slime.y+Math.sin(angle)*240);}}else{const radius=(mode===0?b.guardianBiteRadiusTiles:b.guardianHowlRadiusTiles)*32;this.effects.fillStyle(0xe74747,.2).fillCircle(slime.blast.x,slime.blast.y,radius).lineStyle(3,0xff715c,.95).strokeCircle(slime.blast.x,slime.blast.y,radius);}}return;}
      if(slime.species){const healing=battle.slimes.find(e=>e.id===slime.healTargetId);if(healing&&now<(slime.healVisualUntil??0))this.effects.lineStyle(3,0x92e8b9,.8).lineBetween(slime.x,slime.y-20,healing.x,healing.y-20);sprite.setFlipX(slime.species==='metal-slime'?battle.player.x>slime.x:battle.player.x<slime.x);if(slime.phase==='warning'||!slime.rangedAttack&&now<(slime.attackVisualUntil??0)){const stats=newEnemyStats(slime.species,b);if(slime.rangedAttack){const angle=slime.attackAngle??0;this.effects.lineStyle(2,slime.species==='demon'?0xb17aeb:0xe4b06c,.7).lineBetween(slime.x,slime.y,slime.x+Math.cos(angle)*stats.rangedRange,slime.y+Math.sin(angle)*stats.rangedRange);}else this.effects.fillStyle(0xf0a46e,.15).fillCircle(slime.blast.x,slime.blast.y,stats.meleeRange).lineStyle(2,0xf0a46e,.8).strokeCircle(slime.blast.x,slime.blast.y,stats.meleeRange);}return;}
      // 新種の予兆と実際の攻撃は同じ範囲を使い、炎ブレスは前方の扇形にします。
      if(slime.beast){if(slime.phase==='warning'||now<(slime.attackVisualUntil??0)){const dragon=slime.beast==='dragon',radius=(dragon?b.dragonRangeTiles:b.golemRangeTiles)*32,active=slime.phase!=='warning',color=dragon?0xff9d46:0xe4be73;this.effects.fillStyle(color,active?.5:.16).lineStyle(2,color,.9);if(dragon){const angle=slime.attackAngle??0,half=b.dragonArcDegrees*Math.PI/360,points=[new Phaser.Geom.Point(slime.blast.x,slime.blast.y)];for(let i=0;i<=20;i++){const a=angle-half+2*half*i/20;points.push(new Phaser.Geom.Point(slime.blast.x+Math.cos(a)*radius,slime.blast.y+Math.sin(a)*radius));}this.effects.fillPoints(points,true).strokePoints(points,true);}else{this.effects.fillCircle(slime.blast.x,slime.blast.y,radius).strokeCircle(slime.blast.x,slime.blast.y,radius);}}return;}
      // 回復役にはピンクの十字を付け、攻撃予兆を表示しません。
      if(slime.variant==='heal'){this.effects.fillStyle(0xffa4d4,1).fillRect(slime.x-2,slime.y-40,4,12).fillRect(slime.x-6,slime.y-36,12,4);const target=battle.slimes.find(enemy=>enemy.id===slime.healTargetId);if(target&&now<(slime.healVisualUntil??0))this.effects.lineStyle(3,0xffa4d4,.75).lineBetween(slime.x,slime.y-14,target.x,target.y-14);return;}
      // 弓を構えている間は発射方向を線で予告し、照準が固定されたことを示します。
      if (slime.skeleton) { if (slime.phase === 'warning') this.effects.lineStyle(2, 0xc46634, 0.7).lineBetween(slime.x, slime.y, slime.blast.x, slime.blast.y); return; }
      // 赤い円は固定された攻撃範囲です。時間とともに濃くなります。
      if (slime.phase === 'warning') { const radius = slime.boss ? b.bossBlastRadius : b.slimeBlastRadius, charge = 1 - (slime.until - now) / (slime.boss ? b.bossWarningMs : b.slimeWarningMs); this.effects.fillStyle(0xed755c, 0.08 + charge * 0.2).fillCircle(slime.blast.x, slime.blast.y, radius); this.effects.lineStyle(2, 0xf39173, 0.95).strokeCircle(slime.blast.x, slime.blast.y, radius); this.effects.lineStyle(2, 0xf8c2a1, 0.9).strokeCircle(slime.blast.x, slime.blast.y, Math.max(2, radius * charge)); }
    });
    // ボスが画面外でも確認できる、上部固定のHPと数値を更新します。
    const boss = battle.slimes.find(enemy => enemy.guardian&&enemy.hp>0)??battle.slimes.find(enemy => enemy.boss); const bossMax=boss?enemyMaxHp(boss,b):1; ui('boss-name').textContent=battle.room.echoBoss?afterstoryConfig.bossName:boss?.finalBoss?(boss.finalBoss.form===1?'筋書きを守る影':'世界を記す神'):boss?.guardian?battle.guardianName:'天空の守護神（仮）'; ui('boss-hp').setAttribute('aria-label',ui('boss-name').textContent+'のHP'); ui('boss-hud').hidden = !boss; ui('game-panel').classList.toggle('has-boss', !!boss); if (boss) { ui('boss-fill').style.width = `${100 * boss.hp / bossMax}%`; ui('boss-hp').setAttribute('aria-valuemax', String(bossMax)); ui('boss-hp').setAttribute('aria-valuenow', String(boss.hp)); ui('boss-hp-text').textContent = `${Math.ceil(boss.hp)} / ${bossMax}`; }
    // 名前と避け方をHPバー下へ表示し、初見でも安全地帯を理解できるようにします。
    const bossPattern=ui('boss-pattern'),state=boss?.finalBoss;bossPattern.textContent=battle.room.echoBoss?battle.echoDuelMessage:state&&boss?.phase==='warning'?(battle.room.echoBoss&&state.pattern===1?echoVolleyNames[state.echoVolley??0]:bossPatternNames[state.pattern])+(state.pattern===4?'：緑の円へ近づいて！':state.pattern===3?'：ボスの足元から離れて！':'：予兆を避けて！'):'';bossPattern.title=battle.room.echoBoss?'攻撃順は同じです。隙間と反撃の合図を覚えて攻略しよう。':state?.tendency.reasons.join('／')??'';
    // 反撃中だけ金色の合図を出し、戦闘時計の残り秒数をボスHPの下へ表示します。
    const opportunity=battle.room.echoBoss&&!!boss&&boss.hp>0&&battle.echoDuel?.phase==='opening',cue=ui('echo-opening-cue');
    cue.hidden=!opportunity;ui('game-panel').classList.toggle('echo-opening',opportunity);
    if(opportunity){const remaining=Math.max(0,(battle.echoDuel!.until-now)/1000);bossPattern.textContent='⚔ 反撃チャンス！ 攻撃が通る — 残り'+remaining.toFixed(1)+'秒';}
    // 画面上のHPと残り敵数を更新します。
    ui('hp-fill').style.width = `${100 * p.hp / stats.maxHp}%`; ui('hp-text').textContent = `${Number(p.hp.toFixed(1))} / ${stats.maxHp} HP`;
    // 選んだ職業の顔と、現在のスキル名を反映します。
    ui('player-portrait').style.backgroundImage=imagePath(`url('${import.meta.env.BASE_URL}素材/キャラクター/${p.job}/walk-v1/顔アイコン.png')`);ui('player-portrait').className='portrait portrait-'+p.job+(p.hp<=0?' portrait-coffin':'');ui('player-portrait').setAttribute('aria-label',battle.memberDisplayName('player')+'の顔');
    // 撃破で上がったレベルを、顔の隣へ反映します。
    ui('player-level').textContent = `Lv.${p.level}`;
    // 覚醒後は職業名を切り替えます。顔画像は現在の戦士のままです。
    ui('player-job').textContent = battle.memberDisplayName('player');
    // 本人と仲間のカード全体へ、炎は赤・毒は紫の薄い色を重ねます。
    renderStatusProfile(ui('player-hp').closest('.party-member') as HTMLElement,battle.statusKinds({kind:'player'}),battle.isSlowed({kind:'player'}));
    for(const member of rescued)renderStatusProfile(ui('knight-hp-'+member.id).closest('.party-member') as HTMLElement,battle.statusKinds({kind:'ally',id:member.id}),battle.isSlowed({kind:'ally',id:member.id}));
    // 上限到達時は、次のレベルがないことを明記します。
    ui('experience-text').textContent = p.level >= b.maxLevel ? '最大レベル' : `EXP ${Number(p.experience.toFixed(2))} / ${battle.experienceToNextLevel}`;
    // HP残量の状態をCSSへ渡し、バーと枠を同じ色へ変えます。
    ui('player-hp').setAttribute('aria-label',battle.memberDisplayName('player')+'のHP');ui('player-hp').closest('.party-member')?.setAttribute('aria-label',battle.memberDisplayName('player')+'の状態');
    ui('player-hp').dataset.state = healthState(p.hp, stats.maxHp, b.hpYellowPercent, b.hpRedPercent);
    // 死亡時は数値に加えて文字でも伝え、色だけに頼らない表示にします。
    if (p.hp <= 0) ui('hp-text').textContent = `0 / ${stats.maxHp} HP — 戦闘不能`;
    // 主人公が倒れても仲間が生存していれば、結果画面ではなく救助待ちを案内します。
    if (p.hp <= 0 && !battle.paused && battle.result === 'playing') ui('battle-status').textContent = '主人公は蘇生待ち — 仲間が生きている間は戦闘を続行'; else if (this.playerWasDown && p.hp > 0 && !battle.paused && battle.result === 'playing') this.syncPause(); this.playerWasDown = p.hp <= 0;
    // 一度の攻撃で複数レベル上がった場合も、開始と到達レベルをまとめて報告します。
    if (p.level > this.notifiedLevel) {
      // 一度に何レベル上がっても、途中で達成した解放を取りこぼしません。
      const unlocked = jobMilestones(p.job,b).flatMap((level, index) => this.notifiedLevel < level && p.level >= level ? [`${jobSkills[p.job][index]}を習得！`] : []);
      // 覚醒の通知は、初めて到達したときだけ追加します。
      if (this.notifiedLevel < b.awakeningLevel && stats.awakened) unlocked.push(battle.memberDisplayName('player')+'に覚醒！ 能力アップ');
      // レベルと解放の内容をまとめて知らせます。
      ui('level-notice').textContent = [`レベルアップ！ Lv.${this.notifiedLevel} → Lv.${p.level}`, ...unlocked].join('\n'); this.notifiedLevel = p.level; this.levelNoticeUntil = now + 4000;
    }
    // 報告は4秒間表示します。一時停止中はゲームの時計と一緒に止まります。
    ui('level-notice').hidden = battle.result !== 'playing' || now >= this.levelNoticeUntil;
    // 武器取得時の4秒間だけ金色の報告を出し、通常の入手コメントとは独立させます。
    const legendNotice=battle.legendAcquisitions[0],legendBox=ui('legend-notice');legendBox.hidden=battle.result!=='playing'||!legendNotice;if(legendNotice)legendBox.textContent='レジェンド武器ゲット！\n'+legendNotice.name+' ×'+legendNotice.count;
    // 解放した瞬間だけ専用絵付きで5秒表示します。停止中は残り時間も止まります。
    battle.stolen.acquisitions=battle.stolen.acquisitions.filter(n=>n.until>now);renderStolenAcquisition(ui('extra-notice'),battle.result==='playing'?battle.stolen.acquisitions[0]:undefined);
    // HPの値を読み上げ機能にも渡し、色やバーの長さだけに頼らず確認できます。
    ui('player-hp').setAttribute('aria-valuenow', String(p.hp)); ui('player-hp').setAttribute('aria-valuemax', String(stats.maxHp));
    // メニューの数値も、戦闘と同じ能力計算から表示します。
    ui('stats-job').textContent = battle.memberDisplayName('player') + (stats.awakened ? '（覚醒済み）' : ''); ui('stats-level').textContent = `${p.level} / ${b.maxLevel}`; ui('stats-hp').textContent = `${Number(p.hp.toFixed(1))} / ${stats.maxHp}`; ui('stats-attack').textContent = `${stats.attack}${now < battle.buffUntil ? '（強化中）' : ''}`; ui('stats-defense').textContent = String(stats.defense);
    // 装備名と補正、重複入手した本数もステータス画面で確認できます。
    ui('stats-weapon').textContent = `${battle.weaponName}（攻撃＋${battle.weaponAttackBonus}）`; ui('stats-equipment-count').textContent = `武器 ${battle.equipment.filter(item=>item.id!=='starter').reduce((sum,item)=>sum+item.count,0)}本`;
    // 停止中も装備の表示だけ更新し、敵や時計は進めません。
    if (!ui('equipment-page').hidden) this.renderEquipment();
    // 上限では次のレベルまでの経験値を要求しません。
    ui('stats-experience').textContent = p.level >= b.maxLevel ? '最大レベル' : `${battle.experienceToNextLevel - p.experience} EXP`;
    // スキル枠の解放と、技の未実装を区別します。
    /* 選択メンバーのスキル説明はrenderMemberDetailsで更新します。 */ ui('stats-awakening').textContent = stats.awakened ? '覚醒：'+battle.memberDisplayName('player') : `Lv.${b.awakeningLevel}で職業ごとの覚醒`;
    // 残りCDを割合へ直し、灰色の覆いを下から減らしてアイコンを見せます。
    const slot = (id: string, name: string, key: string, readyAt: number, duration: number, locked: boolean, level = 1) => {
      // 0〜100%に収め、設定変更や初期状態でも枠の外へはみ出しません。
      const remaining = Math.max(0, readyAt - now), cover = Math.max(0, Math.min(1, remaining / duration));
      // 見た目の覆いだけを変え、実際の待ち時間は戦闘本体の値を使います。
      ui(`${id}-cover`).style.setProperty('--cd-cover', `${cover * 100}%`);
      // CDは数字でも示し、未習得なら必要レベルを示します。
      const state = locked ? `Lv.${level}` : remaining > 0 ? (remaining / 1000).toFixed(1) : ''; ui(`${id}-state`).textContent = state;
      // 通常のCD中は絵を暗くしすぎず、未習得の場合だけ絵を薄くします。
      const button = ui(id) as HTMLButtonElement; button.classList.toggle('is-locked', locked); button.disabled = locked || remaining > 0 || battle.paused || battle.result !== 'playing' || p.hp <= 0;
      // アイコンだけで意味が分からない場合も、名前・キー・状態を確認できます。
      const description = `${name}（${key}）：${locked ? `Lv.${level}で習得` : remaining > 0 ? `あと${state}秒` : '使用可能'}`; button.setAttribute('aria-label', description); button.title = description;
    };
    // 通常攻撃の短いCDも、スキルと同じ形式で表示します。
    slot('attack', jobAttacks[battle.normalJob(p)].name, 'LMB/U', battle.attackReady, allyProfile(p.job,b).cooldown, false);
    // 通常攻撃のイラストを、選択職の剣・弓・魔力弾・杖・短剣へ切り替えます。
    const attackArt=ui('attack').querySelector('img')!,attack=jobAttacks[battle.normalJob(p)];attackArt.src=imagePath(import.meta.env.BASE_URL+'素材/画面とスキルアイコン/'+attack.icon+'.svg');attackArt.alt=attack.name;
    // 3スキルはそれぞれのCD設定を使い、秒数が違っても同じ割合で表示します。
    jobMilestones(p.job,b).forEach((level, index) => slot(`skill-${index + 1}`, jobSkills[p.job][index], String(index + 1), battle.skillReady[index], jobCooldowns(p.job,b)[index], p.level < level, level));
    // 24技それぞれの専用絵を表示し、読み上げには実際の技名を添えます。
    for(const index of [0,1,2]){const image=ui('skill-'+(index+1)).querySelector('img')!;image.src=jobSkillArt(p.job,index);image.alt=jobSkills[p.job][index];}
    // 自己強化の効果中は枠を金色にし、CDの灰色とは別に示します。
    ui('skill-2').classList.toggle('is-active', now < battle.buffUntil || !!p.snipe);
    // 溜めに満タンはないため、上限のあるゲージではなく時間と倍率を表示します。
    const charge=battle.playerSnipeCharge,panel=ui('snipe-charge');panel.hidden=!charge;
    if(charge){panel.textContent='チャージ中 '+charge.seconds.toFixed(1)+'秒\n攻撃力 ×'+charge.multiplier.toFixed(1)+' ／ 威力 '+charge.damage+'\n2を離して発射';ui('skill-2-state').textContent='溜め';ui('skill-2').setAttribute('aria-label',panel.textContent);ui('skill-2').title=panel.textContent;}

    // 強化の残り時間や失敗理由を、画面下の案内へ表示します。
    // 職業スキルと独立した4枠は、付け替え禁止時間と通常CDの長い方を表示します。
    // 現在装備している技の絵・Lv・固有CDをホットバーへ反映します。
    const stolenRemaining=Math.max(0,battle.stolenReady-now),stolen=ui<HTMLButtonElement>('stolen-skill'),definition=stolenDefinition(battle.stolenEquipped),skillLevel=definition?battle.stolen.level(definition.id):0;
    stolen.disabled=!definition||stolenRemaining>0||battle.paused||p.hp<=0||battle.result!=='playing';paintStolenIcon(ui('stolen-icon'),definition,skillLevel>=4);ui('stolen-state').textContent=!definition?'未装備':stolenRemaining>0?(stolenRemaining/1000).toFixed(1):skillLevel>=4?'EXTRA':'Lv.'+skillLevel;
    const cooldown=definition?stolenPower(definition,skillLevel,b).cooldown*1000:1;ui('stolen-cover').style.height=(definition?Math.min(100,stolenRemaining/(battle.stolenSwapReady>=(battle.stolen.ready[definition.id]??0)?b.stolenSwapLockMs:cooldown)*100):0)+'%';stolen.setAttribute('aria-label',definition?evolvedStolen(definition,skillLevel).name+'（4） '+(skillLevel>=4?'EXTRA':'Lv.'+skillLevel):'奪取スキル未装備（4）');
    ui('skill-status').textContent = p.hp <= 0 ? '仲間の蘇生を待っています' : charge ? 'スナイプ：チャージ時間に比例して威力上昇（上限なし）' : now < battle.skillMessageUntil && !/宝箱|入手|装備|拾った|ポーションで|蘇生！|救出！/.test(battle.skillMessage) ? battle.skillMessage : now < battle.buffUntil ? `自己強化：残り${((battle.buffUntil - now) / 1000).toFixed(1)}秒` : '1・2・3：職業／4：奪取スキル';
    // 入手品や蘇生は最新スキルの文章で上書きせず、右隣の履歴へ残します。
    renderComments(ui('event-comments'),{items:angelComments(battle.comments.items,this.angelLines)},true);
    renderGuardianTransmission(battle.finalBossLine??battle.guardianLine);
    // メニュー中は選択した本人の能力と装備へ詳細を合わせます。
    if(!ui('menu-party').hidden){this.renderMenuMembers();this.renderMemberDetails();}
    // 新しく湧いた敵は表示し、倒れた敵は消します。仲間加入はまだ未実装です。
    this.minimap?.draw(p, battle.knights.filter(knight => knight.rescued && knight.hp > 0 && now >= knight.stealthUntil), battle.slimes.filter(slime => slime.hp > 0));
  }
  // 勝敗と、根拠のある戦闘結果を表示します。
  private showResult(): void {
    // 同じ結果を繰り返し開かないようにします。
    const battle = this.battle!; this.ended = true;
    // 集計はルールと定型文だけで返します。
    const stats = analyze(battle.events, battle.elapsed);
    // 毎回ボタンを既定の動作へ戻し、以前の復活処理を勝利画面へ残しません。
    // 勝利と敗北を、色だけでなく文字でも区別します。
    ui('result-label').textContent = battle.result === 'won' ? 'CLEAR!' : 'GAME OVER'; ui('result-title').textContent = battle.result === 'won' ? (battle.room.echoBoss?'討伐成功！ ノクスの暴走を止めた':battle.room.adaptiveBoss?'クリア！ 神の筋書きを乗り越えた':'クリア！ 天空の守護神を倒した') : 'チームが全滅した'; ui('retry').textContent = 'タイトルへ戻る';ui('retry').onclick=()=>openTitle();
    // 攻撃0回の命中率を、数値として断定しません。
    ui('result-detail').textContent = `戦闘時間 ${(battle.elapsed / 1000).toFixed(1)}秒 ／ 攻撃 ${stats.attacks}回\n命中率 ${stats.hitRate === null ? 'データなし' : Math.round(stats.hitRate * 100) + '%'} ／ 被弾 ${stats.hurt}回 ／ 回避 ${stats.dodges}回\n\n${stats.advice}`;
    // 3層分の回数と率の分子・分母を、勝利後にも読み返せます。
    if(battle.floorReports.length)ui('result-detail').textContent+='\n\n'+formatFloorRecords(battle.floorReports)+'\n'+formatCombatStyle(combineStyles(battle.floorStyles));
    // 再挑戦ボタンへすぐ移れる結果画面です。
    ui('pause-menu').hidden = true; ui('overlay').hidden = false; ui('retry').focus(); ui('battle-status').textContent = '戦闘終了 — 再挑戦できます';
    // 本編では初期化せず、全滅時のデータを持ったまま入口で復活します。
    if(battle.result==='lost'&&!battle.room.echoBoss){ui('retry').textContent='HP'+battle.balance.defeatReviveHpPercent+'％で階層の入口へ復活';ui('result-detail').textContent+='\n\nレベル・装備・所持品・探索状況はそのままです。';ui('retry').onclick=()=>{if(!battle.recoverAtEntrance())return;this.ended=false;ui('overlay').hidden=true;this.lastStair=stairCell(battle.room,battle.player);this.syncPause();this.draw();this.cameras.main.centerOn(battle.player.x,battle.player.y);persistAdventure(battle,this.floorIndex);};}
    // 高難度戦はタイトルを経ず編成へ戻れます。保存失敗時には既存記録を選び直します。
    if(battle.room.echoBoss&&saveSucceeded&&activeAfterstory){ui('retry').textContent=battle.result==='won'?'別の編成で再戦する':'編成を選んで再挑戦';ui('retry').onclick=()=>prepareAfterstory({...activeAfterstory!});}
  }
  // マップ編集の不備を、修正可能な短い案内にします。
  private showError(message: string): void { this.battle = undefined; ui('overlay').hidden = false; ui('result-label').textContent = 'MAP / DATA ERROR'; ui('result-title').textContent = '読み込みを確認してください'; ui('result-detail').textContent = `${message}\nTiledでマップを作る手順.mdの手順を確認し、保存してページを更新してください。`; ui('retry').textContent = 'ページを再読み込み'; ui('retry').onclick = () => window.location.reload(); ui('battle-status').textContent = '読み込みエラー'; }
}
// 画面を広げてもドットをぼかさず、部屋の縦横比を維持します。
let game: Phaser.Game | undefined;
// 編成決定後にだけPhaserを起動し、選択中の被弾や敵出現を防ぎます。
let selectedParty: PartySelection;
// 保存先は選んだ1枠だけです。再開時には検証済みデータをSceneへ一度だけ渡します。
const saves = new SaveRepository(() => window.localStorage, defaultBalance);
let activeSlot = 1, expectedSaveRaw: string | null = null, pendingRestore: SaveGame | undefined, saveSucceeded = false;
// 挑戦回数は保存枠ごとに持ち、通常の新規冒険へ混ぜません。
let activeAfterstory:AfterstoryRecord|undefined,pendingAfterstory:AfterstoryLoadout|undefined;
function startGame(party: PartySelection): void { selectedParty = party; game = new Phaser.Game({ type: Phaser.AUTO, parent: 'game', width: 960, height: 576, backgroundColor: '#1b2920', pixelArt: true, roundPixels: true, scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH, fullscreenTarget: 'game-panel' }, scene: [TrainingRoom] }); }
// 保存は2秒ごととメニュー・タブ終了時。全滅時は最後に生存していた記録を残します。
let activeBattle: Battle | undefined, activeFloor = 0, lastSaveWall = 0;
function persistAdventure(battle: Battle, floor: number): void {
  lastSaveWall = Date.now();
  if (battle.result !== 'playing') return;
  try { const data = createLiveSave(floor, battle.checkpointProgress(), battle.liveState(), battle.balance,activeAfterstory); const result = saves.write(activeSlot, data, expectedSaveRaw); expectedSaveRaw = result.raw; saveSucceeded = true; ui('save-status').textContent = '自動保存済み：' + resolveFloor(floor,battle.dungeonRoute).label + ' ／ ' + new Date(data.savedAt).toLocaleTimeString('ja-JP'); }
  catch (error) { saveSucceeded = false; ui('save-status').textContent = error instanceof Error ? error.message : '自動保存できませんでした。'; }
}
// 終了時の保存は同期処理で行います。ブラウザーの強制終了時は直近2秒以内の保存から再開します。
window.addEventListener('pagehide', () => { if (activeBattle) persistAdventure(activeBattle, activeFloor); });
document.addEventListener('visibilitychange', () => { if (document.hidden && activeBattle) persistAdventure(activeBattle, activeFloor); });
// タイトルへ戻るとゲームを破棄し、背後で敵や入力イベントが動き続けないようにします。
function openTitle(): void {
  activeBattle = undefined;
  if (game?.scale.isFullscreen) game.scale.stopFullscreen(); game?.destroy(true); game = undefined;
  ui('pause-menu').hidden = true; ui('stairs-dialog').hidden = true; ui('overlay').hidden = true; ui('boss-hud').hidden = true;
  ui('extra-notice').hidden=true;
  showTitle(saves, slot => { activeSlot = slot.slot; expectedSaveRaw = slot.raw; pendingRestore = undefined;activeAfterstory=undefined;pendingAfterstory=undefined; saveSucceeded = false; startOpening(startGame); }, slot => { activeSlot = slot.slot; expectedSaveRaw = slot.raw;activeAfterstory=slot.data!.afterstory?{...slot.data!.afterstory}:undefined;pendingAfterstory=undefined;saveSucceeded=true;
    if(activeAfterstory&&!activeAfterstory.inBattle){prepareAfterstory(activeAfterstory);}else{pendingRestore=slot.data!;startGame({player:slot.data!.progress.player.job,companions:[]});}
  });
}
// 神を倒した瞬間にクリア済みの入口を保存し、エンディングを閉じても解放を失いません。
function saveMainClear(battle:Battle,floor:number){activeAfterstory={attempts:0,victories:0,inBattle:false};try{const result=saves.write(activeSlot,createSaveGame(floor,battle.checkpointProgress(),battle.balance,activeAfterstory),expectedSaveRaw);expectedSaveRaw=result.raw;saveSucceeded=true;}catch(error){saveSucceeded=false;ui('save-status').textContent='クリア記録の保存失敗：'+(error instanceof Error?error.message:'保存を確認してください。');}}
// 勝利は現在の成績、敗北は最後の生存記録を保って、次の挑戦準備へ戻します。
function finishAfterstory(battle:Battle,floor:number){if(!activeAfterstory)return;activeAfterstory=completeAfterstoryRecord(activeAfterstory,battle.result==='won');try{const current=saves.inspect(activeSlot);const data=battle.result==='won'?createSaveGame(floor,battle.checkpointProgress(),battle.balance,activeAfterstory):current.state==='ready'?{...current.data!,afterstory:activeAfterstory,savedAt:new Date().toISOString()}:undefined;if(!data)throw Error('保存枠を確認してください。');const result=saves.write(activeSlot,data,expectedSaveRaw);expectedSaveRaw=result.raw;saveSucceeded=true;}catch(error){saveSucceeded=false;ui('save-status').textContent='挑戦記録の保存失敗：'+(error instanceof Error?error.message:'保存を確認してください。');}}
// メニューを閉じて新しい編成を選び、出撃時だけ挑戦回数を増やします。
function prepareAfterstory(record:AfterstoryRecord){activeBattle=undefined;if(game?.scale.isFullscreen)game.scale.stopFullscreen();game?.destroy(true);game=undefined;pendingRestore=undefined;ui('overlay').hidden=true;ui('pause-menu').hidden=true;ui('boss-hud').hidden=true;ui('extra-notice').hidden=true;showAfterstoryPreparation(record,value=>{pendingAfterstory=value;activeAfterstory={attempts:record.attempts+1,victories:record.victories,inBattle:true};startGame(value.party);},openTitle);}
openTitle();
// 全画面はブラウザーの標準機能を使い、利用者のクリックから切り替えます。
ui('fullscreen').onclick = () => { if (!game) return; if (game.scale.isFullscreen) game.scale.stopFullscreen(); else game.scale.startFullscreen(); };

// 情報欄や全画面切替で操作領域が変わったら、縦横比を保ってキャンバスを収めます。
const viewportObserver = new ResizeObserver(() => game?.scale.refresh());
// ウィンドウだけでなく、ゲーム用の枠そのものの大きさを監視します。
viewportObserver.observe(ui('game'));
