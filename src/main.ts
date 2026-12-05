// Phaser 3を読み込み、ブラウザー上へゲームを描きます。
import Phaser from 'phaser';
// ページの配色と配置を読み込みます。
import './style.css';
// 戦闘処理は描画から独立した同じ実装を使います。
import { Battle } from './combat.ts';
// Tiledのマップと編集可能な戦闘設定を検証します。
import { parseRoom } from './map.ts';
// バランス設定は起動時にJSONから読みます。
import { parseBalance } from './balance.ts';
// 結果の集計と助言はローカルのルールだけで作ります。
import { analyze } from './analysis.ts';
// HPバーの色を、戦闘処理と分けた共通の判定で決めます。
import { healthState } from './hud.ts';
// 解放レベルを、設定と一致する同じ一覧から表示します。
import { skillMilestones } from './progression.ts';
// 右上の地図は、Tiledの部屋と現在のキャラ座標から描きます。
import { Minimap } from './minimap.ts';
// 今回の仮の階層順序と、階段を踏んだ判定を読み込みます。
import { floors, stairCell } from './floors.ts';
// 装備の見え方を定義します。画像編集HTMLの出力と同じ項目です。
type Display = { behind: boolean; hideGear?: boolean; flipX?: boolean; angle: number };
// 各歩行コマに、右手の接続位置と装備の角度を保持します。
type WarriorMetadata = { swordGrip: [number, number]; directions: Display[]; frames: { hand: [number, number]; gearAngle?: number; display?: Partial<Display> }[][] };
// 必須のHTML部品を取得し、存在しない場合は理由を示して止めます。
function ui<T extends HTMLElement = HTMLElement>(id: string): T { const element = document.getElementById(id); if (!element) throw Error(`画面部品がありません: ${id}`); return element as T; }
// 訓練室の表示と入力を担当する1つのシーンです。
class TrainingRoom extends Phaser.Scene {
  // 戦闘モデルは読み込み後に作ります。
  private battle?: Battle;
  // キャラと武器は別画像のまま表示し、調整済みの接続点を使います。
  private bodySprite!: Phaser.GameObjects.Sprite; private sword!: Phaser.GameObjects.Image; private shadow!: Phaser.GameObjects.Ellipse;
  // 敵画像とHP・予兆の描画先を保持します。
  private enemies = new Map<number, Phaser.GameObjects.Sprite>(); private effects!: Phaser.GameObjects.Graphics;
  // クリック・回避は一度だけ取り込む入力待ちフラグです。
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
  private skillQueued?: 1 | 2 | 3; private damageTexts = new Map<number, Phaser.GameObjects.Text>();
  // 階層移動時だけ戦闘データを受け取り、再挑戦では第1層へ戻します。
  private floorIndex = 0; private carriedBattle?: Battle; private lastStair?: string; private stairsOpen = false; private changingFloor = false;
  // シーン名をPhaserへ登録します。
  constructor() { super('TrainingRoom'); }
  // シーンを切り替える際の、内部データだけを受け取ります。
  init(data: { floorIndex?: number; carryBattle?: Battle } = {}): void { this.floorIndex = Number.isInteger(data.floorIndex) && data.floorIndex! >= 0 && data.floorIndex! < floors.length ? data.floorIndex! : 0; this.carriedBattle = data.carryBattle; }
  // マップと絵はすべて同じプロジェクトのローカルファイルです。
  preload(): void {
    // Viteの配置先が変わっても同じ相対フォルダーから読みます。
    const base = import.meta.env.BASE_URL;
    // TiledのJSONをPhaserのタイルマップとして読み込みます。
    for (const floor of floors) this.load.tilemapTiledJSON(floor.key, `${base}maps/${floor.file}`);
    // 床と壁、スライムの仮素材を読みます。
    this.load.image('tiles', `${base}assets/world/dungeon-tiles-v2.png`); this.load.spritesheet('slime', `${base}assets/world/slime.png`, { frameWidth: 32, frameHeight: 32 });
    // 全階層で同じ1枚の降り階段を使います。
    this.load.image('stairs', `${base}assets/world/common-stairs.png`);
    // 天空神殿だけは白と金の専用タイルを使います。
    this.load.image('sanctuary-tiles', `${base}assets/world/sanctuary-tiles.png`);
    // 正式デザイン前の神様は、小さなドット調SVGで表示します。
    this.load.image('god', `${base}assets/world/god-prototype.svg`);
    // 遠距離の敵は、骨の体と弓の仮画像で見分けられるようにします。
    this.load.image('skeleton', `${base}assets/world/skeleton.svg`);
    // 戦士は完成版の96四方の歩行と、独立した剣を使います。
    this.load.spritesheet('warrior', `${base}assets/characters/warrior/walk-v1/body-walk.png`, { frameWidth: 96, frameHeight: 96 }); this.load.image('sword', `${base}assets/characters/warrior/walk-v1/sword-layer.png`);
    // ユーザー調整済みの持ち位置と、ゲームバランスを読みます。
    this.load.json('warrior-meta', `${base}assets/characters/warrior/walk-v1/frame-metadata.json`); this.load.json('balance', `${base}config/balance.json`);
    // 読み込み失敗は無言の黒画面にせず、日本語で表示します。
    this.load.on('loaderror', (file: Phaser.Loader.File) => this.showError(`ファイルを読み込めません：${file.key}`));
  }
  // 検証後に、部屋・キャラ・操作を作成します。
  create(): void {
    // 再挑戦では前回のレベルアップ報告を残しません。
    this.notifiedLevel = 1; this.levelNoticeUntil = 0; ui('level-notice').hidden = true;
    // 再挑戦では、古い飛び文字や入力を引き継ぎません。
    this.damageTexts = new Map(); this.skillQueued = undefined;
    // 前の階段選択や暗転の状態を、新しい画面へ残しません。
    this.stairsOpen = false; this.changingFloor = false; ui('stairs-dialog').hidden = true; ui('boss-hud').hidden = true; ui('descend').removeAttribute('disabled'); ui('stay').removeAttribute('disabled');
    // 再挑戦で残った表示状態を初期化します。
    this.enemies = new Map(); this.ended = false; this.attackQueued = false; this.dodgeQueued = false; this.row = 0; this.frame = 1; this.animationMs = 0; this.battle = undefined;
    // 不正なマップや設定があっても、理由を画面へ表示します。
    try {
      // Phaserが読んだ元のTiledデータを検証します。
      const room = parseRoom(this.cache.tilemap.get(floors[this.floorIndex].key)?.data), balance = parseBalance(this.cache.json.get('balance'));
      // 設定から戦闘を初期化します。
      this.battle = this.carriedBattle ?? new Battle(room, balance); if (this.carriedBattle) this.battle.enterRoom(room); this.carriedBattle = undefined; this.notifiedLevel = this.battle.player.level; this.aim = { x: room.player.x + 100, y: room.player.y };
      // 到着点が階段と重なっていても、その場で再び確認を出さないようにします。
      this.lastStair = stairCell(room, this.battle.player); ui('floor-label').textContent = floors[this.floorIndex].label;
      // 地形はゲームと同じ検証済みデータを使い、食い違いを防ぎます。
      this.minimap = new Minimap(ui('minimap') as HTMLCanvasElement, room);
      // 見える範囲は960×576に固定し、大きな部屋はカメラで見渡します。
      this.scale.resize(960, 576); ui('game').style.aspectRatio = '960 / 576';
      // カメラが部屋の外へ進まないよう、マップ全体を移動範囲にします。
      this.cameras.main.setBounds(0, 0, room.width * room.tileSize, room.height * room.tileSize);
      // タイルセット名とレイヤー名は、Tiledの編集契約と同じです。
      const map = this.make.tilemap({ key: floors[this.floorIndex].key }), tiles = map.addTilesetImage('training-tiles', floors[this.floorIndex].tiles);
      // タイルセットが使えない場合は、編集手順へ戻れるエラーにします。
      if (!tiles) throw Error('training-tilesタイルセットを読み込めません。');
      // 共通階段を登録したマップでは、通常のタイルと一緒に描きます。
      const stairs = map.tilesets.some(set => set.name === 'common-stairs') ? map.addTilesetImage('common-stairs', 'stairs') : null;
      // 古いマップも読めるよう、階段が未登録なら従来のセットだけを使います。
      const tileImages = stairs ? [tiles, stairs] : [tiles];
      // 床と壁を描き、当たり判定は戦闘モデル側と同じ壁データを使います。
      map.createLayer('Ground', tileImages); map.createLayer('Walls', tileImages);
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
      this.metadata = this.cache.json.get('warrior-meta') as WarriorMetadata; this.sword = this.add.image(room.player.x, room.player.y, 'sword').setOrigin(this.metadata.swordGrip[0] / 64, this.metadata.swordGrip[1] / 64);
      // 敵画像はdrawで出現した敵ごとに作り、後から増えた敵にも対応します。
      // 予兆・HP・斬撃をまとめて描く描画面です。
      this.effects = this.add.graphics().setDepth(10000);
      // マウスがゲーム画面上にあるときだけ攻撃を受け付けます。
      this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => { if (pointer.leftButtonDown()) { ui('game').focus(); this.attackQueued = true; } });
      // マウス位置で攻撃方向を決めます。
      // マウスを止めたまま画面が動く場合も、下のupdateで狙いを更新します。
      // キー入力が使えることを確認します。
      if (!this.input.keyboard) throw Error('キーボード入力を利用できません。');
      // WASDとSpaceを登録し、移動は押し続け、回避は押した瞬間だけ使います。
      this.keys = this.input.keyboard.addKeys('W,A,S,D,SPACE,ESC,ONE,TWO,THREE') as Record<string, Phaser.Input.Keyboard.Key>;
      // キーを離す前に画面更新が来なくても、1回分の入力を保持します。
      for (const [name, skill] of [['ONE', 1], ['TWO', 2], ['THREE', 3]] as const) this.input.keyboard.on(`keydown-${name}`, (event: KeyboardEvent) => { if (!event.repeat && !this.battle?.paused && this.battle?.result === 'playing') this.skillQueued = skill; });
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
      ui('open-stats').onclick = () => this.menuPage('stats'); ui('open-controls').onclick = () => this.menuPage('controls'); ui('menu-back').onclick = () => this.menuPage('main');
      // 再挑戦は戦闘を作り直し、残HPや予兆を引き継ぎません。
      // 空の再開ではPhaserが直前の階層・引き継ぎデータを再利用するため、第1層と引き継ぎなしを明示します。
      ui('retry').onclick = () => this.scene.restart({ floorIndex: 0, carryBattle: undefined });
      // タブやウィンドウを離れたら自動停止し、復帰時の不意打ちを防ぎます。
      const onBlur = () => { if (this.battle?.result === 'playing' && !this.stairsOpen && !this.changingFloor) { this.battle.paused = true; this.attackQueued = false; this.dodgeQueued = false; this.skillQueued = undefined; this.input.keyboard?.resetKeys(); this.syncPause(); } };
      // 非表示・フォーカス喪失の両方へ対応します。
      this.game.events.on(Phaser.Core.Events.BLUR, onBlur); this.game.events.on(Phaser.Core.Events.HIDDEN, onBlur);
      // 再挑戦でイベントが増え続けないよう、終了時に解除します。
      this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => { this.input.removeAllListeners(); this.input.keyboard?.removeAllListeners(); this.game.events.off(Phaser.Core.Events.BLUR, onBlur); this.game.events.off(Phaser.Core.Events.HIDDEN, onBlur); });
      // 結果表示を隠し、最初の描画を行います。
      ui('overlay').hidden = true; this.syncPause(); this.draw();
      // 移動先は黒から明るくし、階段を降りた場面転換を短く表現します。
      if (this.floorIndex > 0) this.cameras.main.fadeIn(350, 0, 0, 0);
    } catch (error) { this.showError(error instanceof Error ? error.message : 'マップを読み込めません。'); }
  }
  // 一時停止と復帰は、勝敗がついていない間だけ使えます。
  private togglePause(): void { if (!this.battle || this.battle.result !== 'playing' || this.changingFloor) return; if (this.stairsOpen) { this.stay(); return; } this.battle.paused = !this.battle.paused; this.attackQueued = false; this.dodgeQueued = false; this.skillQueued = undefined; this.input.keyboard?.resetKeys(); this.syncPause(); }
  // 階段を踏んだら敵と時計を止め、選択を待ちます。
  private openStairs(): void {
    // 入力を持ち越して、選択を閉じた直後に攻撃しないようにします。
    this.stairsOpen = true; this.battle!.paused = true; this.attackQueued = false; this.dodgeQueued = false; this.skillQueued = undefined; this.input.keyboard?.resetKeys();
    // 未作成の第3層へ、空のマップとして移動させないようにします。
    const next = floors[this.floorIndex + 1]; ui('stairs-detail').textContent = next ? `${next.label}へ降りますか？ レベル・HP・経験値は引き継ぎます。` : '第3層は準備中です。今回はここまで探索できます。'; (ui('descend') as HTMLButtonElement).disabled = !next;
    // 確認中は通常のメニューを重ねません。
    ui('pause-menu').hidden = true; ui('stairs-dialog').hidden = false; ui('battle-status').textContent = '階段 — 選択中は一時停止'; ui(next ? 'descend' : 'stay').focus();
  }
  // 同じマスへ立ち続けている間は、確認を繰り返しません。
  private stay(): void { if (this.changingFloor || !this.battle) return; this.stairsOpen = false; this.battle.paused = false; ui('stairs-dialog').hidden = true; this.input.keyboard?.resetKeys(); this.syncPause(); }
  // 移動先のデータが使えることを先に確かめ、失敗時は現在の階層を残します。
  private descend(): void {
    // 二重クリックや未作成の階層への移動を止めます。
    const battle = this.battle, next = floors[this.floorIndex + 1]; if (!battle || !next || !this.stairsOpen || this.changingFloor) return;
    // マップの読み込み失敗で、現在のキャラ状態を失わないようにします。
    try { parseRoom(this.cache.tilemap.get(next.key)?.data); } catch (error) { ui('stairs-detail').textContent = `移動先を確認してください：${error instanceof Error ? error.message : 'マップが不正です'} 「残る」で戻れます。`; return; }
    // 短い暗転中は選択ボタンを無効にして、1回だけ移動します。
    this.changingFloor = true; (ui('descend') as HTMLButtonElement).disabled = true; (ui('stay') as HTMLButtonElement).disabled = true; this.cameras.main.fadeOut(350, 0, 0, 0);
    // 成長とHPを持つ同じ戦闘データを、移動先のシーンへ渡します。
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.restart({ floorIndex: this.floorIndex + 1, carryBattle: battle }));
  }
  // 戦闘を進めずに、メニュー内の表示だけを切り替えます。
  private menuPage(page: 'main' | 'stats' | 'controls'): void {
    // 選んだページだけを表示します。
    ui('menu-actions').hidden = page !== 'main'; ui('stats-page').hidden = page !== 'stats'; ui('controls-page').hidden = page !== 'controls'; ui('menu-back').hidden = page === 'main';
    // キーボードでも次の操作へ進めるよう、表示中のボタンに移動します。
    ui(page === 'main' ? 'resume' : 'menu-back').focus();
  }
  // 停止中の案内を表示します。
  private syncPause(): void {
    // メニューを開いている間は戦闘・敵出現の時計が止まります。
    const paused = !!this.battle?.paused; ui('pause-menu').hidden = !paused;
    // ボタンと状態表示を、実際の停止状態に合わせます。
    ui('pause').textContent = paused ? '再開する（Esc）' : 'メニュー（Esc）'; ui('battle-status').textContent = paused ? '一時停止中 — 敵の出現も停止しています' : this.battle?.room.boss ? 'ボス戦 — 赤い円から離れて光の攻撃を避けよう' : this.battle?.room.randomSpawns === false ? '探索中 — 雑魚の自然出現なし' : '探索中 — 敵は時間経過で出現します';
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
    this.aim = this.cameras.main.getWorldPoint(this.input.activePointer.x, this.input.activePointer.y);
    // キーと画面ボタンから記録した入力を、今回の更新で1回だけ使います。
    const skill = this.skillQueued;
    // 戦闘モデルへ今回の入力を渡します。
    battle.step(delta, { x, y, aim: this.aim, attack: this.attackQueued, dodge: this.dodgeQueued, skill }); this.attackQueued = false; this.dodgeQueued = false; this.skillQueued = undefined;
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
    // 階段のマスへ入った瞬間だけ、共通の選択画面を開きます。
    if (battle.result === 'playing' && !battle.paused) { const cell = stairCell(battle.room, battle.player); if (cell && cell !== this.lastStair) this.openStairs(); this.lastStair = cell; }
    // 結果画面は一度だけ表示します。
    if (battle.result !== 'playing' && !this.ended) this.showResult();
  }
  // 戦闘状態から体・剣・敵・予兆とHPを描きます。
  private draw(): void {
    // データがまだなければ描画を待ちます。
    const battle = this.battle; if (!battle) return;
    // よく使う現在値を取り出します。
    const p = battle.player, b = battle.balance, now = battle.elapsed, stats = battle.stats;
    // 体の高さに合わせて、影と描画順を揃えます。
    this.bodySprite.setPosition(p.x, p.y).setFrame(this.row * 4 + this.frame).setDepth(p.y + 1); this.shadow.setPosition(p.x, p.y + 1).setDepth(p.y - 2);
    // 回避は青緑、被弾後は短い点滅で分かるようにします。
    this.bodySprite.setTint(now < p.dodgeUntil ? 0x8ce8e0 : 0xffffff).setAlpha(now < p.hurtUntil && Math.floor(now / 70) % 2 ? 0.45 : 1);
    // 完成版JSONのコマ別の手の位置と、前後関係を反映します。
    const frame = this.metadata.frames[this.row][this.frame], direction = { ...this.metadata.directions[this.row], ...frame.display }, attacking = now < battle.slashUntil;
    // 攻撃中だけ、カーソル方向を中心に剣を振ります。
    const progress = 1 - (battle.slashUntil - now) / b.attackVisualMs, angle = attacking ? battle.slashAngle + Math.PI / 2 + (progress - 0.5) * 1.8 : (frame.gearAngle ?? direction.angle) * Math.PI / 180;
    // キャラの足元から手の座標へ変換し、柄を合わせます。
    this.sword.setPosition(p.x + frame.hand[0] - 48, p.y + frame.hand[1] - 78).setRotation(angle).setFlipX(!!direction.flipX).setVisible(!direction.hideGear).setDepth(p.y + (direction.behind && !attacking ? -1 : 2)).setAlpha(this.bodySprite.alpha);
    // 演出は毎回消し、現在の予兆だけを描き直します。
    this.effects.clear();
    // 敵の矢を飛行方向へ向け、プレイヤー用の青い斬撃と区別します。
    for (const arrow of battle.arrows) { const dx = Math.cos(arrow.angle), dy = Math.sin(arrow.angle); this.effects.lineStyle(2, 0x533a2c, 1).lineBetween(arrow.x - dx * 12, arrow.y - dy * 12, arrow.x, arrow.y); this.effects.fillStyle(0xf2e5bd, 1).fillTriangle(arrow.x + dx * 4, arrow.y + dy * 4, arrow.x - dy * 3 - dx * 3, arrow.y + dx * 3 - dy * 3, arrow.x + dy * 3 - dx * 3, arrow.y - dx * 3 - dy * 3); }
    // 自己強化中は足元へ金色の輪を表示します。
    if (now < battle.buffUntil) this.effects.lineStyle(3, 0xf1be62, 0.85).strokeEllipse(p.x, p.y, 44, 20);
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
    if (attacking) { this.effects.lineStyle(4, 0xe8d18d, 0.85); this.effects.beginPath(); this.effects.arc(p.x, p.y - 16, 48, battle.slashAngle - 0.7, battle.slashAngle + 0.7, false); this.effects.strokePath(); }
    // 足元の回避中の目印を描きます。
    if (now < p.dodgeUntil) this.effects.lineStyle(2, 0x9fe8d0, 0.8).strokeEllipse(p.x, p.y + 2, 34, 13);
    // 敵と、それぞれのHP・予兆を描きます。
    battle.slimes.forEach((slime, index) => {
      // 倒した敵は見えなくします。
      if (slime.hp <= 0) return;
      // 新しく出現した敵だけ画像を作り、敵番号に結び付けます。
      if (!this.enemies.has(slime.id)) this.enemies.set(slime.id, this.add.sprite(slime.x, slime.y, slime.boss ? 'god' : slime.skeleton ? 'skeleton' : 'slime').setOrigin(0.5, slime.boss || slime.skeleton ? 1 : 27 / 32).setScale(slime.boss || slime.skeleton ? 1 : 1.5));
      // 同じ敵には同じ画像を使い続けます。
      const sprite = this.enemies.get(slime.id)!;
      // 生きている敵は小さく上下動します。
      sprite.setPosition(slime.x, slime.y).setDepth(slime.y + 1).setTint(now < slime.flashUntil ? 0xffefba : slime.skeleton && slime.phase === 'warning' ? 0xffc781 : 0xffffff); if (!slime.boss && !slime.skeleton) sprite.setFrame(Math.floor(now / 180 + index) % 4);
      // 敵HPの背景と残量です。
      if (!slime.boss) { const top = slime.skeleton ? 70 : 46; this.effects.fillStyle(0x0a1813, 0.9).fillRect(slime.x - 18, slime.y - top, 36, 4); this.effects.fillStyle(0xb0ce80, 1).fillRect(slime.x - 18, slime.y - top, 36 * slime.hp / (slime.skeleton ? b.skeletonHp : b.slimeHp), 4); }
      // 弓を構えている間は発射方向を線で予告し、照準が固定されたことを示します。
      if (slime.skeleton) { if (slime.phase === 'warning') this.effects.lineStyle(2, 0xc46634, 0.7).lineBetween(slime.x, slime.y, slime.blast.x, slime.blast.y); return; }
      // 赤い円は固定された攻撃範囲です。時間とともに濃くなります。
      if (slime.phase === 'warning') { const radius = slime.boss ? b.bossBlastRadius : b.slimeBlastRadius, charge = 1 - (slime.until - now) / (slime.boss ? b.bossWarningMs : b.slimeWarningMs); this.effects.fillStyle(0xed755c, 0.08 + charge * 0.2).fillCircle(slime.blast.x, slime.blast.y, radius); this.effects.lineStyle(2, 0xf39173, 0.95).strokeCircle(slime.blast.x, slime.blast.y, radius); this.effects.lineStyle(2, 0xf8c2a1, 0.9).strokeCircle(slime.blast.x, slime.blast.y, Math.max(2, radius * charge)); }
    });
    // ボスが画面外でも確認できる、上部固定のHPと数値を更新します。
    const boss = battle.slimes.find(enemy => enemy.boss); ui('boss-hud').hidden = !boss; ui('game-panel').classList.toggle('has-boss', !!boss); if (boss) { ui('boss-fill').style.width = `${100 * boss.hp / b.bossHp}%`; ui('boss-hp').setAttribute('aria-valuemax', String(b.bossHp)); ui('boss-hp').setAttribute('aria-valuenow', String(boss.hp)); ui('boss-hp-text').textContent = `${boss.hp} / ${b.bossHp}`; }
    // 画面上のHPと残り敵数を更新します。
    ui('hp-fill').style.width = `${100 * p.hp / stats.maxHp}%`; ui('hp-text').textContent = `${Number(p.hp.toFixed(1))} / ${stats.maxHp} HP`;
    // 撃破で上がったレベルを、顔の隣へ反映します。
    ui('player-level').textContent = `Lv.${p.level}`;
    // 覚醒後は職業名を切り替えます。顔画像は現在の戦士のままです。
    ui('player-job').textContent = stats.awakened ? '剣聖' : '戦士';
    // 上限到達時は、次のレベルがないことを明記します。
    ui('experience-text').textContent = p.level >= b.maxLevel ? '最大レベル' : `EXP ${p.experience} / ${battle.experienceToNextLevel}`;
    // HP残量の状態をCSSへ渡し、バーと枠を同じ色へ変えます。
    ui('player-hp').dataset.state = healthState(p.hp, stats.maxHp, b.hpYellowPercent, b.hpRedPercent);
    // 死亡時は数値に加えて文字でも伝え、色だけに頼らない表示にします。
    if (p.hp <= 0) ui('hp-text').textContent = `0 / ${stats.maxHp} HP — 戦闘不能`;
    // 一度の攻撃で複数レベル上がった場合も、開始と到達レベルをまとめて報告します。
    if (p.level > this.notifiedLevel) {
      // 一度に何レベル上がっても、途中で達成した解放を取りこぼしません。
      const unlocked = skillMilestones(b).flatMap((level, index) => this.notifiedLevel < level && p.level >= level ? [`${['飛ぶ斬撃', '自己強化', '必殺斬り'][index]}を習得！`] : []);
      // 覚醒の通知は、初めて到達したときだけ追加します。
      if (this.notifiedLevel < b.awakeningLevel && stats.awakened) unlocked.push('剣聖に覚醒！ 能力大幅アップ');
      // レベルと解放の内容をまとめて知らせます。
      ui('level-notice').textContent = [`レベルアップ！ Lv.${this.notifiedLevel} → Lv.${p.level}`, ...unlocked].join('\n'); this.notifiedLevel = p.level; this.levelNoticeUntil = now + 4000;
    }
    // 報告は4秒間表示します。一時停止中はゲームの時計と一緒に止まります。
    ui('level-notice').hidden = battle.result !== 'playing' || now >= this.levelNoticeUntil;
    // HPの値を読み上げ機能にも渡し、色やバーの長さだけに頼らず確認できます。
    ui('player-hp').setAttribute('aria-valuenow', String(p.hp)); ui('player-hp').setAttribute('aria-valuemax', String(stats.maxHp));
    // メニューの数値も、戦闘と同じ能力計算から表示します。
    ui('stats-job').textContent = stats.awakened ? '剣聖（覚醒済み）' : '戦士'; ui('stats-level').textContent = `${p.level} / ${b.maxLevel}`; ui('stats-hp').textContent = `${Number(p.hp.toFixed(1))} / ${stats.maxHp}`; ui('stats-attack').textContent = `${stats.attack}${now < battle.buffUntil ? '（強化中）' : ''}`; ui('stats-defense').textContent = String(stats.defense);
    // 上限では次のレベルまでの経験値を要求しません。
    ui('stats-experience').textContent = p.level >= b.maxLevel ? '最大レベル' : `${battle.experienceToNextLevel - p.experience} EXP`;
    // スキル枠の解放と、技の未実装を区別します。
    ui('stats-skills').textContent = skillMilestones(b).map((level, index) => `${index + 1}：${['飛ぶ斬撃', '自己強化', '必殺斬り'][index]} — ${p.level >= level ? '習得済み' : `Lv.${level}で習得`}`).join('\n'); ui('stats-awakening').textContent = stats.awakened ? `覚醒：能力${b.awakeningMultiplier}倍（スキル変更なし）` : `Lv.${b.awakeningLevel}で剣聖に覚醒`;
    // 残りCDを割合へ直し、灰色の覆いを下から減らしてアイコンを見せます。
    const slot = (id: string, name: string, key: string, readyAt: number, duration: number, locked: boolean, level = 1) => {
      // 0〜100%に収め、設定変更や初期状態でも枠の外へはみ出しません。
      const remaining = Math.max(0, readyAt - now), cover = Math.max(0, Math.min(1, remaining / duration));
      // 見た目の覆いだけを変え、実際の待ち時間は戦闘本体の値を使います。
      ui(`${id}-cover`).style.setProperty('--cd-cover', `${cover * 100}%`);
      // CDは数字でも示し、未習得なら必要レベルを示します。
      const state = locked ? `Lv.${level}` : remaining > 0 ? (remaining / 1000).toFixed(1) : ''; ui(`${id}-state`).textContent = state;
      // 通常のCD中は絵を暗くしすぎず、未習得の場合だけ絵を薄くします。
      const button = ui(id) as HTMLButtonElement; button.classList.toggle('is-locked', locked); button.disabled = locked || remaining > 0 || battle.paused || battle.result !== 'playing';
      // アイコンだけで意味が分からない場合も、名前・キー・状態を確認できます。
      const description = `${name}（${key}）：${locked ? `Lv.${level}で習得` : remaining > 0 ? `あと${state}秒` : '使用可能'}`; button.setAttribute('aria-label', description); button.title = description;
    };
    // 通常攻撃の短いCDも、スキルと同じ形式で表示します。
    slot('attack', '通常攻撃', 'LMB', battle.attackReady, b.attackCooldownMs, false);
    // 3スキルはそれぞれのCD設定を使い、秒数が違っても同じ割合で表示します。
    skillMilestones(b).forEach((level, index) => slot(`skill-${index + 1}`, ['飛ぶ斬撃', '自己強化', '必殺斬り'][index], String(index + 1), battle.skillReady[index], [b.skill1CooldownSeconds, b.skill2CooldownSeconds, b.skill3CooldownSeconds][index] * 1000, p.level < level, level));
    // 自己強化の効果中は枠を金色にし、CDの灰色とは別に示します。
    ui('skill-2').classList.toggle('is-active', now < battle.buffUntil);
    // 強化の残り時間や失敗理由を、画面下の案内へ表示します。
    ui('skill-status').textContent = now < battle.skillMessageUntil ? battle.skillMessage : now < battle.buffUntil ? `自己強化：残り${((battle.buffUntil - now) / 1000).toFixed(1)}秒` : '1・2・3キー：習得したスキルを使用';
    // 新しく湧いた敵は表示し、倒れた敵は消します。仲間加入はまだ未実装です。
    this.minimap?.draw(p, [], battle.slimes.filter(slime => slime.hp > 0));
  }
  // 勝敗と、根拠のある戦闘結果を表示します。
  private showResult(): void {
    // 同じ結果を繰り返し開かないようにします。
    const battle = this.battle!; this.ended = true;
    // 集計はルールと定型文だけで返します。
    const stats = analyze(battle.events, battle.elapsed);
    // 勝利と敗北を、色だけでなく文字でも区別します。
    ui('result-label').textContent = battle.result === 'won' ? 'CLEAR!' : 'TRY AGAIN'; ui('result-title').textContent = battle.result === 'won' ? 'クリア！ 天空の守護神を倒した' : '戦士が倒れた'; ui('retry').textContent = battle.result === 'won' ? '最初からもう一度遊ぶ' : 'もう一度挑む';
    // 攻撃0回の命中率を、数値として断定しません。
    ui('result-detail').textContent = `戦闘時間 ${(battle.elapsed / 1000).toFixed(1)}秒 ／ 攻撃 ${stats.attacks}回\n命中率 ${stats.hitRate === null ? 'データなし' : Math.round(stats.hitRate * 100) + '%'} ／ 被弾 ${stats.hurt}回 ／ 回避 ${stats.dodges}回\n\n${stats.advice}`;
    // 再挑戦ボタンへすぐ移れる結果画面です。
    ui('pause-menu').hidden = true; ui('overlay').hidden = false; ui('retry').focus(); ui('battle-status').textContent = '戦闘終了 — 再挑戦できます';
  }
  // マップ編集の不備を、修正可能な短い案内にします。
  private showError(message: string): void { this.battle = undefined; ui('overlay').hidden = false; ui('result-label').textContent = 'MAP / DATA ERROR'; ui('result-title').textContent = '読み込みを確認してください'; ui('result-detail').textContent = `${message}\nTILED_EDITING.mdの手順を確認し、保存してページを更新してください。`; ui('retry').textContent = 'ページを再読み込み'; ui('retry').onclick = () => window.location.reload(); ui('battle-status').textContent = '読み込みエラー'; }
}
// 画面を広げてもドットをぼかさず、部屋の縦横比を維持します。
const game = new Phaser.Game({ type: Phaser.AUTO, parent: 'game', width: 960, height: 576, backgroundColor: '#1b2920', pixelArt: true, roundPixels: true, scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH, fullscreenTarget: 'game-panel' }, scene: [TrainingRoom] });
// 全画面はブラウザーの標準機能を使い、利用者のクリックから切り替えます。
ui('fullscreen').onclick = () => { if (game.scale.isFullscreen) game.scale.stopFullscreen(); else game.scale.startFullscreen(); };
