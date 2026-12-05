// 戦闘の数値と床の判定を読み込み、描画には依存させません。
import type { Balance } from './balance.ts';
// Pointは座標、RoomはTiledから検証した部屋です。
import { canStand, lineClear, type Point, type Room } from './map.ts';
// 戦闘イベントは結果集計へ渡すための記録です。
import type { BattleEvent } from './analysis.ts';
// 成長後の能力計算を、表示側と共通にします。
import { playerStats } from './progression.ts';
// 1回の更新で渡す操作です。押した瞬間だけの操作と、押し続ける移動を分けます。
export type Input = { x: number; y: number; aim: Point; attack: boolean; dodge: boolean; skill?: 1 | 2 | 3 };
// 飛ぶ斬撃は、発射時の威力・方向と残りの飛距離を持ちます。
export type FlyingSlash = Point & { angle: number; remaining: number; damage: number; critical: boolean; attackId: number };
// ダメージや回復の文字は、戦闘時刻に合わせて消します。
export type CombatText = Point & { id: number; text: string; color: string; started: number; until: number };
// 敵は接近・予兆・攻撃後の休みを順に繰り返します。
export type Slime = Point & { id: number; hp: number; boss?: boolean; skeleton?: boolean; phase: 'idle' | 'chase' | 'warning' | 'recover'; until: number; blast: Point; flashUntil: number };
// 敵の矢は発射方向と残距離を持ち、壁やプレイヤーに触れると消えます。
export type EnemyArrow = Point & { angle: number; remaining: number };
// Battleは画面表示を持たない戦闘本体で、テストからも同じ処理を動かせます。
export class Battle {
  // 部屋と設定を保持し、Nodeの型除去だけでもテストできる形で宣言します。
  room: Room; readonly balance: Balance;
  // 戦闘内の経過時間だけを使い、一時停止中に攻撃時間が進まないようにします。
  elapsed = 0; paused = false; result: 'playing' | 'lost' | 'won' = 'playing';
  // プレイヤーの位置・HP・向きをまとめます。
  player: Point & { level: number; experience: number; hp: number; angle: number; dodgeUntil: number; dodgeReady: number; hurtUntil: number; dodgeX: number; dodgeY: number };
  // 敵の状態と、ルール分析用の記録です。
  slimes: Slime[]; events: BattleEvent[] = [];
  // 攻撃の次回受付時刻と、演出中の方向を保持します。
  attackReady = 0; slashUntil = 0; slashAngle = 0;
  // 重複しない攻撃番号を、この戦闘内で増やします。
  private attackId = 0; private eventId = 0;
  // 各スキルのCDと自己強化の終了時刻は、一時停止中に進めません。
  skillReady = [0, 0, 0]; buffUntil = 0; projectiles: FlyingSlash[] = [];
  // 扇の表示位置と、短い案内・ダメージ文字を保持します。
  fan?: Point & { angle: number; until: number }; combatTexts: CombatText[] = []; private textId = 0;
  // スキルが使えない理由も画面へ伝えます。
  skillMessage = ''; skillMessageUntil = 0;
  // 敵の矢も戦闘時刻で管理し、メニュー停止中は動かしません。
  arrows: EnemyArrow[] = [];
  // 出現時刻と敵番号、抽選方法を保持します。テストでは抽選を固定できます。
  private nextSpawn = 0; private slimeId = 0; private random: () => number;
  // 部屋と設定を受け取り、出現位置へキャラを配置します。
  constructor(room: Room, balance: Balance, random: () => number = Math.random) {
    // 外から渡された部屋と設定を、この戦闘に結び付けます。
    this.room = room; this.balance = balance; this.random = random; this.nextSpawn = balance.spawnIntervalSeconds * 1000;
    // レベル1・経験値0から開始します。回避や被弾の無敵は開始時にはありません。
    this.player = { ...room.player, level: 1, experience: 0, hp: balance.playerHp, angle: 0, dodgeUntil: 0, dodgeReady: 0, hurtUntil: 0, dodgeX: 0, dodgeY: 0 };
    // 各敵は独立した番号とHPを持ちます。
    this.slimes = room.slimes.slice(0, balance.maxMonsters).map(point => this.makeSlime(point));
    // 神様は雑魚の上限と別に、Tiledで指定した1体だけを配置します。
    if (room.boss) this.slimes.push({ ...this.makeSlime(room.boss), hp: balance.bossHp, boss: true });
  }
  // 階層移動ではキャラの成長・HP・CD・自己強化・経過時間を引き継ぎます。
  enterRoom(room: Room): void {
    // 移動先のTiledで決めたplayer点へ、足元だけを移します。
    this.room = room; this.player.x = room.player.x; this.player.y = room.player.y; this.player.dodgeUntil = this.elapsed; this.player.dodgeX = 0; this.player.dodgeY = 0;
    // 新しい階層の敵を配置し、古い階層の斬撃や予兆を持ち込みません。
    this.slimes = room.slimes.slice(0, this.balance.maxMonsters).map(point => this.makeSlime(point)); this.projectiles = []; this.fan = undefined; this.combatTexts = []; this.slashUntil = 0;
    // ボス会場へ到着した時点で、神様のHPと行動を初期化します。
    if (room.boss) this.slimes.push({ ...this.makeSlime(room.boss), hp: this.balance.bossHp, boss: true });
    // 次の自然出現は、到着から設定した間隔を待ちます。
    this.nextSpawn = this.elapsed + this.balance.spawnIntervalSeconds * 1000; this.paused = false;
    // 前の階層から飛んできた矢は持ち込みません。
    this.arrows = [];
  }
  // 共通の敵データを作り、自然出現の抽選時にスケルトンの能力へ切り替えます。
  private makeSlime(point: Point): Slime { return { ...point, id: this.slimeId++, hp: this.balance.slimeHp, phase: 'idle', until: 0, blast: { ...point }, flashUntil: 0 }; }
  // 今のレベルから次へ進むための経験値を、共通設定から計算します。
  get experienceToNextLevel(): number { return this.balance.levelExperienceBase + (this.player.level - 1) * this.balance.levelExperienceIncrease; }
  // 最大HP・攻撃・防御は常に現在のレベルから計算し、覚醒倍率の二重適用を防ぎます。
  get stats() {
    // レベル・覚醒後の攻撃力を、このゲームでの基礎攻撃力とします。
    const base = playerStats(this.player.level, this.balance);
    // 自己強化は基礎攻撃力そのものに掛け、通常攻撃と全スキルへ共通反映します。
    return { ...base, attack: Math.floor(base.attack * (this.elapsed < this.buffUntil ? this.balance.skill2AttackMultiplier : 1)) };
  }
  // 与えた実ダメージを使い、撃破経験値・吸収・クリティカルを共通処理します。
  private hit(slime: Slime, power: number, attackId: number, critical: boolean): void {
    // 同じ敵を倒した後に、追加の経験値や回復を発生させません。
    if (slime.hp <= 0) return;
    // オーバーキル分を除いた、実際に減ったHPだけを記録します。
    const damage = Math.min(slime.hp, Math.max(1, Math.floor(power))); slime.hp -= damage; slime.flashUntil = this.elapsed + 120; this.log({ kind: 'hit', attackId, amount: damage, critical });
    // クリティカルは金色、通常ダメージは白で知らせます。
    this.combatTexts.push({ x: slime.x, y: slime.y - 48, id: ++this.textId, text: `${critical ? 'CRITICAL ' : ''}${damage}`, color: critical ? '#ffe39a' : '#ffffff', started: this.elapsed, until: this.elapsed + 800 });
    // 吸収は命中時点で強化が有効な場合だけで、最大HPを超えません。
    if (this.elapsed < this.buffUntil && this.player.hp > 0) {
      // 小数の回復も蓄積し、低ダメージ時の10%を切り捨てません。
      const heal = Math.min(this.stats.maxHp - this.player.hp, damage * this.balance.skill2LifestealPercent / 100); this.player.hp += heal;
      // 実際に回復した場合だけ、緑色の文字と記録を出します。
      if (heal > 0) { this.log({ kind: 'heal', amount: heal }); this.combatTexts.push({ ...this.player, y: this.player.y - 65, id: ++this.textId, text: `+${Number(heal.toFixed(1))} HP`, color: '#9cefae', started: this.elapsed, until: this.elapsed + 800 }); }
    }
    // 撃破した瞬間にだけ、1体分の経験値を加えます。
    if (slime.hp === 0) { if (slime.boss) this.result = 'won'; else this.gainExperience(slime.skeleton ? this.balance.skeletonExperience : this.balance.slimeExperience); }
  }
  // 前方の扇内にいて、壁に遮られていない敵だけへ命中させます。
  private hitFan(range: number, arcDegrees: number, power: number, id: number, critical: boolean): void {
    // 各敵の方向を、自分の向きからの角度差へ変換します。
    for (const slime of this.slimes) {
      // -π〜πへそろえると、左右どちら向きでも同じ範囲を使えます。
      const angle = Math.atan2(slime.y - this.player.y, slime.x - this.player.x), difference = Math.atan2(Math.sin(angle - this.player.angle), Math.cos(angle - this.player.angle));
      // 一つの技で各敵へ1回だけダメージを与えます。
      if (slime.hp > 0 && Math.hypot(slime.x - this.player.x, slime.y - this.player.y) <= range && Math.abs(difference) <= arcDegrees * Math.PI / 360 && lineClear(this.room, this.player, slime)) this.hit(slime, power, id, critical);
    }
  }
  // 解放レベル・CD・回避状態を確認して、押されたスキルを一度だけ発動します。
  private useSkill(skill: 1 | 2 | 3 | undefined, dodging: boolean): boolean {
    // スキル入力がないフレームでは、何も消費しません。
    if (!skill) return false;
    // 必要なレベルと、現在の待ち時間を確認します。
    const b = this.balance, level = [b.firstSkillLevel, b.secondSkillLevel, b.thirdSkillLevel][skill - 1], seconds = Math.max(0, (this.skillReady[skill - 1] - this.elapsed) / 1000);
    // 失敗理由を短く示し、失敗時にCDを消費しません。
    if (this.player.level < level || seconds > 0 || dodging) { this.skillMessage = this.player.level < level ? `スキル${skill}はLv.${level}で解放` : dodging ? '回避中はスキルを使えません' : `スキル${skill}：あと${seconds.toFixed(1)}秒`; this.skillMessageUntil = this.elapsed + 1800; return false; }
    // CDは押した時点から数え、強化の重ね掛けは行いません。
    this.skillReady[skill - 1] = this.elapsed + [b.skill1CooldownSeconds, b.skill2CooldownSeconds, b.skill3CooldownSeconds][skill - 1] * 1000;
    // 自己強化は攻撃回数として数えず、攻撃力上昇と吸収を同時に有効にします。
    if (skill === 2) { this.buffUntil = this.elapsed + b.skill2DurationSeconds * 1000; this.skillMessage = '自己強化！ 攻撃力アップ・ダメージ吸収'; this.skillMessageUntil = this.elapsed + 2200; return true; }
    // 攻撃スキルは通常攻撃と同じ記録形式を使い、命中率の集計に含めます。
    const id = ++this.attackId, critical = skill === 3 || this.random() < b.criticalChancePercent / 100; this.log({ kind: 'attack', attackId: id });
    // 発射時の基礎攻撃力で斬撃の威力を決め、最長10マスを飛ばします。
    if (skill === 1) this.projectiles.push({ x: this.player.x, y: this.player.y, angle: this.player.angle, remaining: b.skill1RangeTiles * this.room.tileSize, damage: this.stats.attack * b.skill1DamageMultiplier * (critical ? b.criticalDamageMultiplier : 1), critical, attackId: id });
    // 第3スキルの倍率は確定クリティカル込みで、通常のクリティカル倍率を二重に掛けません。
    else { this.fan = { x: this.player.x, y: this.player.y, angle: this.player.angle, until: this.elapsed + 400 }; this.hitFan(b.skill3RangeTiles * this.room.tileSize, b.skill3ArcDegrees, this.stats.attack * b.skill3DamageMultiplier, id, true); }
    // 操作が受理されたことを、画面の案内へ渡します。
    this.skillMessage = skill === 1 ? '飛ぶ斬撃！' : '必殺斬り！ 確定クリティカル'; this.skillMessageUntil = this.elapsed + 1800; return true;
  }
  // 飛ぶ斬撃を小刻みに進め、敵や壁を通り抜けないようにします。
  private advanceProjectiles(dt: number): void {
    // 消滅しなかった斬撃だけを、次のフレームへ残します。
    this.projectiles = this.projectiles.filter(shot => {
      // 今回の移動を残り飛距離に収め、最大4ピクセルずつ調べます。
      let travel = Math.min(shot.remaining, this.balance.skill1SpeedTilesPerSecond * this.room.tileSize * dt / 1000);
      // 最初に当たった敵または壁で消滅します。
      while (travel > 0) {
        // 最後の移動だけ短くし、10マスの上限を越えません。
        const step = Math.min(4, travel); shot.x += Math.cos(shot.angle) * step; shot.y += Math.sin(shot.angle) * step; shot.remaining -= step; travel -= step;
        // マップ外や壁に触れたら、ここで止めます。
        if (!canStand(this.room, shot.x, shot.y, this.balance.skill1Radius)) return false;
        // 複数の敵が近い場合は、現在位置から最も近い敵を優先します。
        const enemy = this.slimes.filter(slime => slime.hp > 0 && Math.hypot(slime.x - shot.x, slime.y - shot.y) <= this.balance.slimeRadius + this.balance.skill1Radius && lineClear(this.room, shot, slime)).sort((a, b) => Math.hypot(a.x - shot.x, a.y - shot.y) - Math.hypot(b.x - shot.x, b.y - shot.y))[0];
        // 貫通はさせず、一度命中したら斬撃を消します。
        if (enemy) { this.hit(enemy, shot.damage, shot.attackId, shot.critical); return false; }
      }
      // 最長距離に到達した斬撃は残しません。
      return shot.remaining > 0.00001;
    });
  }
  // 撃破時だけ経験値を加え、余った経験値は次のレベルへ持ち越します。
  private gainExperience(amount: number): void {
    // 最大レベル到達後は経験値を増やさず、数値が際限なく増えるのを防ぎます。
    if (this.player.level >= this.balance.maxLevel) return;
    // レベルアップ前の最大HPを覚え、増えた分だけを回復量にします。
    const previousMaxHp = this.stats.maxHp;
    // 今回倒した敵の経験値を足します。
    this.player.experience += amount;
    // 複数レベル分を一度に獲得した場合も、正しい回数だけ上がります。
    while (this.player.level < this.balance.maxLevel && this.player.experience >= this.experienceToNextLevel) {
      // 上がる前の必要量を使い、残りだけを次のレベルへ回します。
      this.player.experience -= this.experienceToNextLevel; this.player.level++;
    }
    // 上限には次のレベルがないため、経験値は0にそろえます。
    if (this.player.level >= this.balance.maxLevel) this.player.experience = 0;
    // 複数レベル上昇や覚醒の増加分も合算し、最大HPを超えず、倒れたキャラは復活させません。
    if (this.player.hp > 0) this.player.hp = Math.min(this.stats.maxHp, this.player.hp + Math.max(0, this.stats.maxHp - previousMaxHp));
  }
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
    if (chosen) { const enemy = this.makeSlime(chosen); if (this.random() < this.balance.skeletonSpawnPercent / 100) { enemy.skeleton = true; enemy.hp = this.balance.skeletonHp; } this.slimes.push(enemy); }
  }
  // 発射済みの敵の矢を細かく進め、高速でも壁やプレイヤーを飛び越えさせません。
  private advanceArrows(dt: number): void {
    // 消えなかった矢だけを次の更新に残します。
    this.arrows = this.arrows.filter(arrow => {
      // 1回の移動を残距離以内へ収めます。
      let travel = Math.min(arrow.remaining, this.balance.skeletonArrowSpeed * dt / 1000);
      // 最大4ピクセルずつ進めて衝突を確認します。
      while (travel > 0) {
        // 発射時の方向を保ち、後からプレイヤーを追尾しません。
        const step = Math.min(4, travel); arrow.x += Math.cos(arrow.angle) * step; arrow.y += Math.sin(arrow.angle) * step; arrow.remaining -= step; travel -= step;
        // 壁・マップ端に触れた矢は消えます。
        if (!canStand(this.room, arrow.x, arrow.y, 3)) return false;
        // 回避中や被弾直後はダメージを与えず、接触した矢自体は消します。
        if (Math.hypot(this.player.x - arrow.x, this.player.y - arrow.y) <= this.balance.playerRadius + 3) {
          // 防御力を引いたダメージを記録し、HPは0未満へ落としません。
          if (this.elapsed >= this.player.dodgeUntil && this.elapsed >= this.player.hurtUntil && this.player.hp > 0) { const damage = Math.min(this.player.hp, Math.max(1, this.balance.skeletonDamage - this.stats.defense)); this.player.hp -= damage; this.player.hurtUntil = this.elapsed + this.balance.hurtInvincibleMs; this.log({ kind: 'hurt', amount: damage }); }
          // 同じ矢の多重命中を防ぎます。
          return false;
        }
      }
      // 最大飛距離に達した矢は消します。
      return arrow.remaining > 0.00001;
    });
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
    if (this.room.randomSpawns !== false && this.elapsed >= this.nextSpawn) { this.nextSpawn = this.elapsed + b.spawnIntervalSeconds * 1000; this.spawn(); }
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
    // 消えたダメージ文字を片付け、長時間の戦闘でも増え続けないようにします。
    this.combatTexts = this.combatTexts.filter(text => text.until > this.elapsed);
    // スキルと通常攻撃が同時入力されたら、スキルを優先します。
    const usedSkill = this.useSkill(input.skill, dodging);
    // 通常攻撃の倍率は基礎攻撃力へ掛け、1回の攻撃につき1回だけ抽選します。
    if (input.attack && !usedSkill && !dodging && this.elapsed >= this.attackReady) {
      // 全対象へ同じ威力を使い、途中のレベルアップで威力が変わらないようにします。
      const id = ++this.attackId, critical = this.random() < b.criticalChancePercent / 100, power = this.stats.attack * b.normalAttackMultiplier * (critical ? b.criticalDamageMultiplier : 1);
      // 連打間隔と剣の表示時間を更新します。
      this.attackReady = this.elapsed + b.attackCooldownMs; this.slashUntil = this.elapsed + b.attackVisualMs; this.slashAngle = p.angle; this.log({ kind: 'attack', attackId: id });
      // 通常攻撃も扇の距離・角度・壁を共通処理で判定します。
      this.hitFan(b.attackRange, b.attackArc, power, id, critical);
    }
    // 発射済みの斬撃は、入力がなくても最大距離まで進みます。
    this.advanceProjectiles(dt);
    // 神様を倒したフレームは敵に反撃させず、ここで勝利を確定します。
    if (this.slimes.some(enemy => enemy.boss && enemy.hp <= 0)) return;
    // 敵の行動は、学習モデルを使わず固定ルールで進めます。
    for (const slime of this.slimes) {
      // 倒した敵は予兆中でも攻撃しません。
      if (slime.hp <= 0) continue;
      // 神様は専用の調整値、スライムはこれまでの調整値を使います。
      const trigger = slime.boss ? b.bossTriggerRange : b.slimeTriggerRange, warning = slime.boss ? b.bossWarningMs : b.slimeWarningMs, speed = slime.boss ? b.bossSpeed : b.slimeSpeed, radius = slime.boss ? b.bossBlastRadius : b.slimeBlastRadius;
      // 接近中は足元同士の距離を測ります。
      const dx = p.x - slime.x, dy = p.y - slime.y, distance = Math.hypot(dx, dy);
      // スケルトンは射程まで接近し、弓を構えてから固定方向へ矢を撃ちます。
      if (slime.skeleton) {
        // 反応する距離と壁越しの判定は、スライムと同じ設定を使います。
        const visible = distance <= b.monsterDetectionTiles * this.room.tileSize && lineClear(this.room, slime, p);
        // 構え中の照準は固定し、発射直前の追尾をしません。
        if (slime.phase === 'warning') { if (this.elapsed >= slime.until) { this.arrows.push({ x: slime.x, y: slime.y, angle: Math.atan2(slime.blast.y - slime.y, slime.blast.x - slime.x), remaining: b.skeletonArrowRangeTiles * this.room.tileSize }); slime.phase = 'recover'; slime.until = this.elapsed + b.skeletonRecoveryMs; } }
        // 攻撃後は決めた時間だけ休みます。
        else if (slime.phase === 'recover') { if (this.elapsed >= slime.until) slime.phase = 'idle'; }
        // 射程に入り、壁がなければ現在のプレイヤー位置へ狙いを定めます。
        else if (visible && distance <= b.skeletonRangeTiles * this.room.tileSize) { slime.phase = 'warning'; slime.blast = { x: p.x, y: p.y }; slime.until = this.elapsed + b.skeletonWarningMs; }
        // 遠い場合だけ接近し、射程内では立ち止まります。
        else { slime.phase = visible ? 'chase' : 'idle'; if (visible && distance > 1) this.move(slime, dx / distance * b.skeletonSpeed * dt / 1000, dy / distance * b.skeletonSpeed * dt / 1000, b.slimeRadius); }
        // スライムの近接攻撃処理には進みません。
        continue;
      }
      // 待機・追跡中は、15マス以内かつ壁越しでない場合だけ反応します。
      if (slime.phase === 'idle' || slime.phase === 'chase') slime.phase = (slime.boss || distance <= b.monsterDetectionTiles * this.room.tileSize) && lineClear(this.room, slime, p) ? 'chase' : 'idle';
      // 近くて壁越しでなければ、現在位置に予兆を固定します。
      if (slime.phase === 'chase') {
        // 予兆中は追尾させず、赤い円を避けられるようにします。
        if (distance <= trigger && lineClear(this.room, slime, p)) { slime.phase = 'warning'; slime.blast = slime.boss ? { x: p.x, y: p.y } : { x: slime.x, y: slime.y }; slime.until = this.elapsed + warning; }
        // 遠ければ、壁で止まりながらプレイヤーへ向かいます。
        else if (distance > 1) this.move(slime, dx / distance * speed * dt / 1000, dy / distance * speed * dt / 1000, b.slimeRadius);
      }
      // 予兆時間が終わった瞬間だけ攻撃します。
      else if (slime.phase === 'warning' && this.elapsed >= slime.until) {
        // 円の中・壁のない位置で、回避と被弾後の無敵がないときだけHPを減らします。
        if (Math.hypot(p.x - slime.blast.x, p.y - slime.blast.y) <= radius + b.playerRadius && lineClear(this.room, slime.blast, p) && this.elapsed >= p.dodgeUntil && this.elapsed >= p.hurtUntil) { const damage = Math.min(p.hp, Math.max(1, (slime.boss ? b.bossDamage : b.slimeDamage) - this.stats.defense)); p.hp -= damage; p.hurtUntil = this.elapsed + b.hurtInvincibleMs; this.log({ kind: 'hurt', amount: damage }); }
        // 同じ予兆で繰り返し攻撃しないよう、休み状態へ必ず移ります。
        slime.phase = 'recover'; slime.until = this.elapsed + (slime.boss ? b.bossRecoveryMs : b.slimeRecoveryMs);
      }
      // 攻撃後の休みが終われば、再び接近します。
      else if (slime.phase === 'recover' && this.elapsed >= slime.until) slime.phase = 'chase';
    }
    // すべての敵の行動後に矢を進め、一時停止や勝利後には処理しません。
    this.advanceArrows(dt);
    // 通常階層は全滅しても続行し、プレイヤーのHP0で敗北します。
    if (p.hp <= 0) this.result = 'lost';
  }
}
