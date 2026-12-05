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
  // シーン名をPhaserへ登録します。
  constructor() { super('TrainingRoom'); }
  // マップと絵はすべて同じプロジェクトのローカルファイルです。
  preload(): void {
    // Viteの配置先が変わっても同じ相対フォルダーから読みます。
    const base = import.meta.env.BASE_URL;
    // TiledのJSONをPhaserのタイルマップとして読み込みます。
    this.load.tilemapTiledJSON('room', `${base}maps/training-room.tmj`);
    // 床と壁、スライムの仮素材を読みます。
    this.load.image('tiles', `${base}assets/world/dungeon-tiles-v1.png`); this.load.spritesheet('slime', `${base}assets/world/slime.png`, { frameWidth: 32, frameHeight: 32 });
    // 戦士は完成版の96四方の歩行と、独立した剣を使います。
    this.load.spritesheet('warrior', `${base}assets/characters/warrior/walk-v1/body-walk.png`, { frameWidth: 96, frameHeight: 96 }); this.load.image('sword', `${base}assets/characters/warrior/walk-v1/sword-layer.png`);
    // ユーザー調整済みの持ち位置と、ゲームバランスを読みます。
    this.load.json('warrior-meta', `${base}assets/characters/warrior/walk-v1/frame-metadata.json`); this.load.json('balance', `${base}config/balance.json`);
    // 読み込み失敗は無言の黒画面にせず、日本語で表示します。
    this.load.on('loaderror', (file: Phaser.Loader.File) => this.showError(`ファイルを読み込めません：${file.key}`));
  }
  // 検証後に、部屋・キャラ・操作を作成します。
  create(): void {
    // 再挑戦で残った表示状態を初期化します。
    this.enemies = new Map(); this.ended = false; this.attackQueued = false; this.dodgeQueued = false; this.row = 0; this.frame = 1; this.animationMs = 0; this.battle = undefined;
    // 不正なマップや設定があっても、理由を画面へ表示します。
    try {
      // Phaserが読んだ元のTiledデータを検証します。
      const room = parseRoom(this.cache.tilemap.get('room')?.data), balance = parseBalance(this.cache.json.get('balance'));
      // 設定から戦闘を初期化します。
      this.battle = new Battle(room, balance); this.aim = { x: room.player.x + 100, y: room.player.y };
      // 見える範囲は960×576に固定し、大きな部屋はカメラで見渡します。
      this.scale.resize(960, 576); ui('game').style.aspectRatio = '960 / 576';
      // カメラが部屋の外へ進まないよう、マップ全体を移動範囲にします。
      this.cameras.main.setBounds(0, 0, room.width * room.tileSize, room.height * room.tileSize);
      // タイルセット名とレイヤー名は、Tiledの編集契約と同じです。
      const map = this.make.tilemap({ key: 'room' }), tiles = map.addTilesetImage('training-tiles', 'tiles');
      // タイルセットが使えない場合は、編集手順へ戻れるエラーにします。
      if (!tiles) throw Error('training-tilesタイルセットを読み込めません。');
      // 床と壁を描き、当たり判定は戦闘モデル側と同じ壁データを使います。
      map.createLayer('Ground', tiles); map.createLayer('Walls', tiles);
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
      this.keys = this.input.keyboard.addKeys('W,A,S,D,SPACE,ESC') as Record<string, Phaser.Input.Keyboard.Key>;
      // Escapeは試作用の一時停止キーとして仮採用します。
      this.input.keyboard.on('keydown-ESC', (event: KeyboardEvent) => { if (!event.repeat) this.togglePause(); });
      // 画面のボタンも同じ一時停止処理を使います。
      ui('pause').onclick = () => this.togglePause();
      // メニューの再開ボタンも、Escと同じ停止・復帰処理を使います。
      ui('resume').onclick = () => this.togglePause();
      // 再挑戦は戦闘を作り直し、残HPや予兆を引き継ぎません。
      ui('retry').onclick = () => this.scene.restart();
      // タブやウィンドウを離れたら自動停止し、復帰時の不意打ちを防ぎます。
      const onBlur = () => { if (this.battle?.result === 'playing') { this.battle.paused = true; this.attackQueued = false; this.dodgeQueued = false; this.input.keyboard?.resetKeys(); this.syncPause(); } };
      // 非表示・フォーカス喪失の両方へ対応します。
      this.game.events.on(Phaser.Core.Events.BLUR, onBlur); this.game.events.on(Phaser.Core.Events.HIDDEN, onBlur);
      // 再挑戦でイベントが増え続けないよう、終了時に解除します。
      this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => { this.input.removeAllListeners(); this.input.keyboard?.removeAllListeners(); this.game.events.off(Phaser.Core.Events.BLUR, onBlur); this.game.events.off(Phaser.Core.Events.HIDDEN, onBlur); });
      // 結果表示を隠し、最初の描画を行います。
      ui('overlay').hidden = true; this.syncPause(); this.draw();
    } catch (error) { this.showError(error instanceof Error ? error.message : 'マップを読み込めません。'); }
  }
  // 一時停止と復帰は、勝敗がついていない間だけ使えます。
  private togglePause(): void { if (!this.battle || this.battle.result !== 'playing') return; this.battle.paused = !this.battle.paused; this.attackQueued = false; this.dodgeQueued = false; this.input.keyboard?.resetKeys(); this.syncPause(); }
  // 停止中の案内を表示します。
  private syncPause(): void {
    // メニューを開いている間は戦闘・敵出現の時計が止まります。
    const paused = !!this.battle?.paused; ui('pause-menu').hidden = !paused;
    // ボタンと状態表示を、実際の停止状態に合わせます。
    ui('pause').textContent = paused ? '再開する（Esc）' : 'メニュー（Esc）'; ui('battle-status').textContent = paused ? '一時停止中 — 敵の出現も停止しています' : '探索中 — スライムは時間経過で出現します';
    // メニューをキーボードでも使えるよう、再開ボタンへ移動します。
    if (paused) ui('resume').focus(); else ui('game').focus();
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
    // 戦闘モデルへ今回の入力を渡します。
    battle.step(delta, { x, y, aim: this.aim, attack: this.attackQueued, dodge: this.dodgeQueued }); this.attackQueued = false; this.dodgeQueued = false;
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
    // 結果画面は一度だけ表示します。
    if (battle.result !== 'playing' && !this.ended) this.showResult();
  }
  // 戦闘状態から体・剣・敵・予兆とHPを描きます。
  private draw(): void {
    // データがまだなければ描画を待ちます。
    const battle = this.battle; if (!battle) return;
    // よく使う現在値を取り出します。
    const p = battle.player, b = battle.balance, now = battle.elapsed;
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
      if (!this.enemies.has(slime.id)) this.enemies.set(slime.id, this.add.sprite(slime.x, slime.y, 'slime').setOrigin(0.5, 27 / 32).setScale(1.5));
      // 同じ敵には同じ画像を使い続けます。
      const sprite = this.enemies.get(slime.id)!;
      // 生きている敵は小さく上下動します。
      sprite.setPosition(slime.x, slime.y).setFrame(Math.floor(now / 180 + index) % 4).setDepth(slime.y + 1).setTint(now < slime.flashUntil ? 0xffefba : 0xffffff);
      // 敵HPの背景と残量です。
      this.effects.fillStyle(0x0a1813, 0.9).fillRect(slime.x - 18, slime.y - 46, 36, 4); this.effects.fillStyle(0xb0ce80, 1).fillRect(slime.x - 18, slime.y - 46, 36 * slime.hp / b.slimeHp, 4);
      // 赤い円は固定された攻撃範囲です。時間とともに濃くなります。
      if (slime.phase === 'warning') { const charge = 1 - (slime.until - now) / b.slimeWarningMs; this.effects.fillStyle(0xed755c, 0.08 + charge * 0.2).fillCircle(slime.blast.x, slime.blast.y, b.slimeBlastRadius); this.effects.lineStyle(2, 0xf39173, 0.95).strokeCircle(slime.blast.x, slime.blast.y, b.slimeBlastRadius); this.effects.lineStyle(2, 0xf8c2a1, 0.9).strokeCircle(slime.blast.x, slime.blast.y, Math.max(2, b.slimeBlastRadius * charge)); }
    });
    // 画面上のHPと残り敵数を更新します。
    ui('hp-fill').style.width = `${100 * p.hp / b.playerHp}%`; ui('hp-text').textContent = `${p.hp} / ${b.playerHp} HP`; ui('enemies').textContent = `スライム ${battle.slimes.filter(slime => slime.hp > 0).length} / ${b.maxMonsters}体`;
    // 回避の待ち時間を秒で案内します。
    ui('dodge-status').textContent = now < p.dodgeReady ? `回避 ${(p.dodgeReady - now) / 1000 < 0.1 ? '0.1' : ((p.dodgeReady - now) / 1000).toFixed(1)}秒` : '回避 準備完了';
  }
  // 勝敗と、根拠のある戦闘結果を表示します。
  private showResult(): void {
    // 同じ結果を繰り返し開かないようにします。
    const battle = this.battle!; this.ended = true;
    // 集計はルールと定型文だけで返します。
    const stats = analyze(battle.events, battle.elapsed);
    // 勝利と敗北を、色だけでなく文字でも区別します。
    ui('result-label').textContent = 'TRY AGAIN'; ui('result-title').textContent = '戦士が倒れた';
    // 攻撃0回の命中率を、数値として断定しません。
    ui('result-detail').textContent = `戦闘時間 ${(battle.elapsed / 1000).toFixed(1)}秒 ／ 攻撃 ${stats.attacks}回\n命中率 ${stats.hitRate === null ? 'データなし' : Math.round(stats.hitRate * 100) + '%'} ／ 被弾 ${stats.hurt}回 ／ 回避 ${stats.dodges}回\n\n${stats.advice}`;
    // 再挑戦ボタンへすぐ移れる結果画面です。
    ui('pause-menu').hidden = true; ui('overlay').hidden = false; ui('retry').focus(); ui('battle-status').textContent = '戦闘終了 — 再挑戦できます';
  }
  // マップ編集の不備を、修正可能な短い案内にします。
  private showError(message: string): void { this.battle = undefined; ui('overlay').hidden = false; ui('result-label').textContent = 'MAP / DATA ERROR'; ui('result-title').textContent = '読み込みを確認してください'; ui('result-detail').textContent = `${message}\nTILED_EDITING.mdの手順を確認し、保存してページを更新してください。`; ui('retry').textContent = 'ページを再読み込み'; ui('retry').onclick = () => window.location.reload(); ui('battle-status').textContent = '読み込みエラー'; }
}
// 画面を広げてもドットをぼかさず、部屋の縦横比を維持します。
const game = new Phaser.Game({ type: Phaser.AUTO, parent: 'game', width: 960, height: 576, backgroundColor: '#1b2920', pixelArt: true, roundPixels: true, scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH }, scene: [TrainingRoom] });
// 全画面はブラウザーの標準機能を使い、利用者のクリックから切り替えます。
ui('fullscreen').onclick = () => { if (game.scale.isFullscreen) game.scale.stopFullscreen(); else game.scale.startFullscreen(); };
