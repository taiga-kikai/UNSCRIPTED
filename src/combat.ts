// 戦闘の数値と床の判定を読み込み、描画には依存させません。
import type { Balance } from './balance.ts';
// Pointは座標、RoomはTiledから検証した部屋です。
import { canStand, lineClear, type Point, type Room } from './map.ts';
// 戦闘イベントは結果集計へ渡すための記録です。
import type { BattleEvent } from './analysis.ts';
// 1回の更新で渡す操作です。押した瞬間だけの操作と、押し続ける移動を分けます。
export type Input = { x: number; y: number; aim: Point; attack: boolean; dodge: boolean };
// 敵は接近・予兆・攻撃後の休みを順に繰り返します。
export type Slime = Point & { id: number; hp: number; phase: 'idle' | 'chase' | 'warning' | 'recover'; until: number; blast: Point; flashUntil: number };
// Battleは画面表示を持たない戦闘本体で、テストからも同じ処理を動かせます。
export class Battle {
  // 部屋と設定を保持し、Nodeの型除去だけでもテストできる形で宣言します。
  readonly room: Room; readonly balance: Balance;
  // 戦闘内の経過時間だけを使い、一時停止中に攻撃時間が進まないようにします。
  elapsed = 0; paused = false; result: 'playing' | 'lost' = 'playing';
  // プレイヤーの位置・HP・向きをまとめます。
  player: Point & { hp: number; angle: number; dodgeUntil: number; dodgeReady: number; hurtUntil: number; dodgeX: number; dodgeY: number };
  // 敵の状態と、ルール分析用の記録です。
  slimes: Slime[]; events: BattleEvent[] = [];
  // 攻撃の次回受付時刻と、演出中の方向を保持します。
  attackReady = 0; slashUntil = 0; slashAngle = 0;
  // 重複しない攻撃番号を、この戦闘内で増やします。
  private attackId = 0; private eventId = 0;
  // 出現時刻と敵番号、抽選方法を保持します。テストでは抽選を固定できます。
  private nextSpawn = 0; private slimeId = 0; private random: () => number;
  // 部屋と設定を受け取り、出現位置へキャラを配置します。
  constructor(room: Room, balance: Balance, random: () => number = Math.random) {
    // 外から渡された部屋と設定を、この戦闘に結び付けます。
    this.room = room; this.balance = balance; this.random = random; this.nextSpawn = balance.spawnIntervalSeconds * 1000;
    // 回避や被弾の無敵は開始時にはありません。
    this.player = { ...room.player, hp: balance.playerHp, angle: 0, dodgeUntil: 0, dodgeReady: 0, hurtUntil: 0, dodgeX: 0, dodgeY: 0 };
    // 各敵は独立した番号とHPを持ちます。
    this.slimes = room.slimes.slice(0, balance.maxMonsters).map(point => this.makeSlime(point));
  }
  // 今はスライムだけを作ります。敵の生成をここへまとめ、種類追加の入口にします。
  private makeSlime(point: Point): Slime { return { ...point, id: this.slimeId++, hp: this.balance.slimeHp, phase: 'idle', until: 0, blast: { ...point }, flashUntil: 0 }; }
  // 出現間隔ごとに、プレイヤーとつながる安全な床から1マスを抽選します。
  private spawn(): void {
    // 倒れた敵を取り除き、長時間遊んでも敵データが増え続けないようにします。
    this.slimes = this.slimes.filter(slime => slime.hp > 0);
    // 同時出現数の上限に達していたら、今回は出現させません。
    if (this.slimes.length >= this.balance.maxMonsters) return;
    // プレイヤーの現在のマスを、つながる通路を探す出発点にします。
    const start = { x: Math.floor(this.player.x / this.room.tileSize), y: Math.floor(this.player.y / this.room.tileSize) };
    // 未探索のマスと訪問済みの印を用意し、同じマスを何度も調べません。
    const queue = [start], visited = new Set([`${start.x},${start.y}`]);
    // 候補を1件だけ保持する抽選で、広いマップでも余計な配列を作りません。
    let chosen: Point | undefined, count = 0;
    // 上下左右につながる、敵が通れる床を順に調べます。
    for (let index = 0; index < queue.length; index++) {
      // マスの中央を出現位置にします。
      const cell = queue[index], point = { x: (cell.x + 0.5) * this.room.tileSize, y: (cell.y + 0.5) * this.room.tileSize };
      // 壁の中・プレイヤーの近く・既存の敵との重なりを除外します。
      if (canStand(this.room, point.x, point.y, this.balance.slimeRadius) && Math.hypot(point.x - this.player.x, point.y - this.player.y) >= this.balance.spawnMinDistanceTiles * this.room.tileSize && this.slimes.every(slime => Math.hypot(point.x - slime.x, point.y - slime.y) >= this.balance.slimeRadius * 2)) {
        // 候補が増えるたびに選び直すと、全候補から均等に1つを選べます。
        count++; if (this.random() < 1 / count) chosen = point;
      }
      // 壁で分断された別の部屋には出現させません。
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        // 隣のマスの番号を作ります。
        const x = cell.x + dx, y = cell.y + dy, key = `${x},${y}`;
        // 未訪問で通れるマスだけを探索へ追加します。
        if (!visited.has(key) && canStand(this.room, (x + 0.5) * this.room.tileSize, (y + 0.5) * this.room.tileSize, this.balance.slimeRadius)) { visited.add(key); queue.push({ x, y }); }
      }
    }
    // 候補がない場合は無理に出現させず、次の間隔で再試行します。
    if (chosen) this.slimes.push(this.makeSlime(chosen));
  }
  // 移動を小分けにし、高速の回避でも壁を突き抜けないようにします。
  private move(entity: Point, dx: number, dy: number, radius: number): void {
    // 一度に動かす距離は最大4ピクセルです。
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 4));
    // 横・縦を別々に判定し、壁に沿って滑れるようにします。
    for (let step = 0; step < steps; step++) { if (canStand(this.room, entity.x + dx / steps, entity.y, radius)) entity.x += dx / steps; if (canStand(this.room, entity.x, entity.y + dy / steps, radius)) entity.y += dy / steps; }
  }
  // イベント番号を付けて、同じ記録の二重集計を防ぎます。
  private log(event: Omit<BattleEvent, 'id'>): void { this.events.push({ ...event, id: ++this.eventId }); }
  // 1フレーム分の操作と経過時間を処理します。
  step(deltaMs: number, input: Input): void {
    // 一時停止と勝敗後は、敵も経過時間も動かしません。
    if (this.paused || this.result !== 'playing') return;
    // タブ復帰直後の大きな時間差を捨て、連続被弾やワープを防ぎます。
    const dt = Math.min(50, Math.max(0, deltaMs)); this.elapsed += dt;
    // 短い名前で現在のプレイヤーと設定を参照します。
    const p = this.player, b = this.balance;
    // 一時停止中は経過時間が進まないため、出現の時計も止まります。
    if (this.elapsed >= this.nextSpawn) { this.nextSpawn = this.elapsed + b.spawnIntervalSeconds * 1000; this.spawn(); }
    // カーソルがキャラと同位置のときは、直前の方向を保ちます。
    if (Math.hypot(input.aim.x - p.x, input.aim.y - p.y) > 1) p.angle = Math.atan2(input.aim.y - p.y, input.aim.x - p.x);
    // 斜め移動を正規化し、斜めだけ速くならないようにします。
    const length = Math.hypot(input.x, input.y), mx = length ? input.x / length : 0, my = length ? input.y / length : 0;
    // 回避は移動中なら移動方向、停止中ならカーソル方向へ進みます。
    if (input.dodge && this.elapsed >= p.dodgeReady) { p.dodgeX = length ? mx : Math.cos(p.angle); p.dodgeY = length ? my : Math.sin(p.angle); p.dodgeUntil = this.elapsed + b.dodgeDurationMs; p.dodgeReady = this.elapsed + b.dodgeCooldownMs; this.log({ kind: 'dodge' }); }
    // 回避中は高速移動と無敵になり、その間は通常攻撃を受け付けません。
    const dodging = this.elapsed < p.dodgeUntil;
    // 足元の当たり判定を使って移動します。
    this.move(p, (dodging ? p.dodgeX * b.dodgeSpeed : mx * b.playerSpeed) * dt / 1000, (dodging ? p.dodgeY * b.dodgeSpeed : my * b.playerSpeed) * dt / 1000, b.playerRadius);
    // クリック1回ごとに斬撃を1回発生させ、連打間隔を制限します。
    if (input.attack && !dodging && this.elapsed >= this.attackReady) {
      // この攻撃番号は複数の敵への命中で共通です。
      const id = ++this.attackId; this.attackReady = this.elapsed + b.attackCooldownMs; this.slashUntil = this.elapsed + b.attackVisualMs; this.slashAngle = p.angle; this.log({ kind: 'attack', attackId: id });
      // 各敵に対して距離・角度・壁を調べ、一攻撃で一度だけダメージを与えます。
      for (const slime of this.slimes) {
        // 倒れた敵は攻撃対象から除きます。
        if (slime.hp <= 0) continue;
        // 角度差は-π〜πへ揃え、画面の上下左右で同じ判定にします。
        const angle = Math.atan2(slime.y - p.y, slime.x - p.x), difference = Math.atan2(Math.sin(angle - p.angle), Math.cos(angle - p.angle));
        // 有効範囲内で、間に壁がない場合に命中します。
        if (Math.hypot(slime.x - p.x, slime.y - p.y) <= b.attackRange && Math.abs(difference) <= b.attackArc * Math.PI / 360 && lineClear(this.room, p, slime)) { const damage = Math.min(slime.hp, b.attackDamage); slime.hp -= damage; slime.flashUntil = this.elapsed + 120; this.log({ kind: 'hit', attackId: id, amount: damage }); }
      }
    }
    // 敵の行動は、学習モデルを使わず固定ルールで進めます。
    for (const slime of this.slimes) {
      // 倒した敵は予兆中でも攻撃しません。
      if (slime.hp <= 0) continue;
      // 接近中は足元同士の距離を測ります。
      const dx = p.x - slime.x, dy = p.y - slime.y, distance = Math.hypot(dx, dy);
      // 待機・追跡中は、15マス以内かつ壁越しでない場合だけ反応します。
      if (slime.phase === 'idle' || slime.phase === 'chase') slime.phase = distance <= b.monsterDetectionTiles * this.room.tileSize && lineClear(this.room, slime, p) ? 'chase' : 'idle';
      // 近くて壁越しでなければ、現在位置に予兆を固定します。
      if (slime.phase === 'chase') {
        // 予兆中は追尾させず、赤い円を避けられるようにします。
        if (distance <= b.slimeTriggerRange && lineClear(this.room, slime, p)) { slime.phase = 'warning'; slime.blast = { x: slime.x, y: slime.y }; slime.until = this.elapsed + b.slimeWarningMs; }
        // 遠ければ、壁で止まりながらプレイヤーへ向かいます。
        else if (distance > 1) this.move(slime, dx / distance * b.slimeSpeed * dt / 1000, dy / distance * b.slimeSpeed * dt / 1000, b.slimeRadius);
      }
      // 予兆時間が終わった瞬間だけ攻撃します。
      else if (slime.phase === 'warning' && this.elapsed >= slime.until) {
        // 円の中・壁のない位置で、回避と被弾後の無敵がないときだけHPを減らします。
        if (Math.hypot(p.x - slime.blast.x, p.y - slime.blast.y) <= b.slimeBlastRadius + b.playerRadius && lineClear(this.room, slime.blast, p) && this.elapsed >= p.dodgeUntil && this.elapsed >= p.hurtUntil) { const damage = Math.min(p.hp, b.slimeDamage); p.hp -= damage; p.hurtUntil = this.elapsed + b.hurtInvincibleMs; this.log({ kind: 'hurt', amount: damage }); }
        // 同じ予兆で繰り返し攻撃しないよう、休み状態へ必ず移ります。
        slime.phase = 'recover'; slime.until = this.elapsed + b.slimeRecoveryMs;
      }
      // 攻撃後の休みが終われば、再び接近します。
      else if (slime.phase === 'recover' && this.elapsed >= slime.until) slime.phase = 'chase';
    }
    // クリア条件は設けず、HPが0になった場合だけ戦闘を終了します。
    if (p.hp <= 0) this.result = 'lost';
  }
}
