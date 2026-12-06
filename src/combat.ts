// 職業ごとの通常行動と表示名を共通設定から読みます。
import { allyProfile } from './allies.ts';
// 戦闘の数値と床の判定を読み込み、描画には依存させません。
import type { Balance } from './balance.ts';
// Pointは座標、RoomはTiledから検証した部屋です。
import { canStand, lineClear, type Point, type Room } from './map.ts';
// 戦闘イベントは結果集計へ渡すための記録です。
import type { BattleEvent } from './analysis.ts';
// 成長後の能力計算を、表示側と共通にします。
import { knightStats, experienceRequired, distributeExperience, playerStats } from './progression.ts';
// 騎士の状態と、壁を避ける移動を表示から独立して使います。
import { makeKnight, moveKnight, type Knight } from './knights.ts';
// 1回の更新で渡す操作です。押した瞬間だけの操作と、押し続ける移動を分けます。
export type Input = { x: number; y: number; aim: Point; attack: boolean; dodge: boolean; skill?: 1 | 2 | 3; potion?: boolean; interact?: boolean };
// 飛ぶ斬撃は、発射時の威力・方向と残りの飛距離を持ちます。
export type FlyingSlash = Point & { angle: number; remaining: number; damage: number; critical: boolean; attackId: number };
// ダメージや回復の文字は、戦闘時刻に合わせて消します。
export type CombatText = Point & { id: number; text: string; color: string; started: number; until: number };
// 敵は接近・予兆・攻撃後の休みを順に繰り返します。
export type Slime = Point & { id: number; hp: number; boss?: boolean; skeleton?: boolean; phase: 'idle' | 'chase' | 'warning' | 'recover'; until: number; blast: Point; flashUntil: number };
// 敵の矢は発射方向と残距離を持ち、壁やプレイヤーに触れると消えます。
export type EnemyArrow = Point & { angle: number; remaining: number; ownerId?: number };
// 武器の種類を固定し、所持していない名前や不正な値を装備させません。
export type WeaponId = 'starter' | 'iron-sword';
// 攻撃者の陣営と番号を持ち、FFでも元の攻撃者へ反射できるようにします。
export type AttackSource = { kind: 'player' } | { kind: 'ally' | 'enemy'; id: number };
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
  // 仲間の矢と魔法弾は、発射した人・威力・飛距離を覚えて進めます。
  allyShots: (Point & { ownerId: number; angle: number; damage: number; remaining: number; magic: boolean; dagger?: boolean })[] = [];
  // 薬の所持数は階層移動でも保持し、宝箱と落ちた薬は現在の部屋ごとに管理します。
  potionCount: number; swordCount = 0; chests: (Point & { opened: boolean })[] = []; drops: (Point & { id: number; count: number; kind: 'potion' | 'iron-sword' })[] = []; private dropId = 0;
  // 所持本数と装備中の武器を分け、初期の剣へ戻せるようにします。
  equippedWeapon: WeaponId = 'starter';
  // 救出前の騎士と仲間になった騎士を、同じ番号で追跡します。
  knights: Knight[] = []; private knightId = 0;
  // 蘇生は対象ごとに1人が5秒続け、人数による加速はさせません。
  revivals: (Point & { target: string; helper: string; progressMs: number })[] = [];
  // 出現時刻と敵番号、抽選方法を保持します。テストでは抽選を固定できます。
  private nextSpawn = 0; private slimeId = 0; private random: () => number;
  // 部屋と設定を受け取り、出現位置へキャラを配置します。
  constructor(room: Room, balance: Balance, random: () => number = Math.random) {
    // 外から渡された部屋と設定を、この戦闘に結び付けます。
    this.room = room; this.balance = balance; this.random = random; this.nextSpawn = balance.spawnIntervalSeconds * 1000;
    // 新しい冒険だけ開始個数を配り、部屋の宝箱と薬を配置します。
    this.potionCount = balance.potionStartCount; this.prepareItems(room);
    // レベル1・経験値0から開始します。回避や被弾の無敵は開始時にはありません。
    this.player = { ...room.player, level: 1, experience: 0, hp: balance.playerHp, angle: 0, dodgeUntil: 0, dodgeReady: 0, hurtUntil: 0, dodgeX: 0, dodgeY: 0 };
    // 各敵は独立した番号とHPを持ちます。
    this.slimes = room.slimes.slice(0, balance.maxMonsters).map(point => this.makeSlime(point));
    // 神様は雑魚の上限と別に、Tiledで指定した1体だけを配置します。
    if (room.boss) this.slimes.push({ ...this.makeSlime(room.boss), hp: balance.bossHp, boss: true });
    // Tiledのknight点は、最初は救出待ちの騎士として配置します。
    this.knights = (room.knights ?? []).map(point => makeKnight(point, this.knightId++, balance));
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
    this.arrows = []; this.allyShots = [];
    // 薬の所持数は残したまま、到着先に置かれた物を準備します。
    this.prepareItems(room);
    // 救出済みの仲間だけを次の階層へ連れて行き、未救出の騎士は元の部屋へ残します。
    this.knights = this.knights.filter(knight => knight.rescued);
    // 到着先の壁のない場所へ配置し、HPや死亡状態はそのまま保持します。
    const used: Point[] = [room.player]; for (const knight of this.knights) { let spot = { ...room.player }; find: for (let radius = 1; radius <= Math.max(room.width, room.height); radius++) for (let y = -radius; y <= radius; y++) for (let x = -radius; x <= radius; x++) { const point = { x: (Math.floor(room.player.x / 32) + x) * 32 + 16, y: (Math.floor(room.player.y / 32) + y) * 32 + 16 }; if (canStand(room, point.x, point.y, this.balance.playerRadius) && lineClear(room, room.player, point) && used.every(other => Math.hypot(other.x - point.x, other.y - point.y) >= 34)) { spot = point; break find; } } knight.x = spot.x; knight.y = spot.y; knight.walking = false; knight.charge = undefined; knight.doubleHit = undefined; knight.wander = undefined; knight.waypoint = undefined; knight.navigateAt = 0; used.push(spot); }
    // 次の部屋で新しく救出できる騎士も追加します。
    this.knights.push(...(room.knights ?? []).map(point => makeKnight(point, this.knightId++, this.balance)));
    // 階層を越えて途中の蘇生時間は持ち越しません。
    this.revivals = [];
  }
  // 生きている救出済みの仲間がいれば、主人公の死亡だけでは終了しません。
  private checkTeamDefeat(): void { if (this.player.hp <= 0 && !this.knights.some(knight => knight.rescued && knight.hp > 0)) { this.result = 'lost'; this.revivals = []; } }
  // 蘇生できるのは主人公と救出済みの仲間です。救出前の騎士はチームに数えません。
  private deadMembers(): { key: string; point: Point; knight?: Knight }[] { const members: { key: string; point: Point; knight?: Knight }[] = []; if (this.player.hp <= 0) members.push({ key: 'player', point: this.player }); for (const knight of this.knights) if (knight.rescued && knight.hp <= 0) members.push({ key: `knight:${knight.id}`, point: knight, knight }); return members; }
  // 2マス以内で行動中でも同じ人が、同じ対象へ5秒間付き添ったか確認します。
  private advanceRevivals(dt: number): void {
    // 死亡・勝利後に進捗を残さず、蘇生で全滅を取り消しません。
    if (this.finished) { this.revivals = []; return; }
    // 主人公は近い棺桶を自動で蘇生し、追加キーは不要です。
    const dead = this.deadMembers(), playerTarget = this.player.hp > 0 ? [...dead].sort((a, b) => Math.hypot(a.point.x - this.player.x, a.point.y - this.player.y) - Math.hypot(b.point.x - this.player.x, b.point.y - this.player.y))[0] : undefined, candidates: { key: string; point: Point; target: string }[] = [];
    // 主人公は移動・攻撃・回避中も、範囲内なら付き添い時間を数えます。
    if (playerTarget) candidates.push({ key: 'player', point: this.player, target: playerTarget.key });
    // 騎士も移動状態に関係なく、範囲内なら付き添います。
    for (const knight of this.knights) if (knight.rescued && knight.hp > 0 && knight.reviveTarget) candidates.push({ key: `knight:${knight.id}`, point: knight, target: knight.reviveTarget });
    // 過去の進捗は対象と担当者が同じ場合だけ使い、離脱や交代なら0からにします。
    const next: typeof this.revivals = []; for (const target of dead) { const previous = this.revivals.find(item => item.target === target.key), helpers = candidates.filter(helper => helper.target === target.key && Math.hypot(helper.point.x - target.point.x, helper.point.y - target.point.y) <= this.balance.reviveRangeTiles * 32 && lineClear(this.room, helper.point, target.point)), helper = helpers.find(helper => helper.key === previous?.helper) ?? helpers[0]; if (!helper) continue; const progressMs = (previous?.helper === helper.key ? previous.progressMs : 0) + dt;
      // 必要時間に届かない間は、対象の位置と進捗を画面へ渡します。
      if (progressMs < this.balance.reviveDurationMs) { next.push({ ...target.point, target: target.key, helper: helper.key, progressMs }); continue; }
      // 完了したら最大HPの30%で起こし、短い被弾無敵は既存設定と共通にします。
      if (target.knight) { target.knight.hp = Math.max(1, knightStats(target.knight.level, this.balance, target.knight.job).maxHp * this.balance.reviveHpPercent / 100); target.knight.hurtUntil = this.elapsed + this.balance.hurtInvincibleMs; target.knight.reviveTarget = undefined; target.knight.wander = undefined; } else { this.player.hp = Math.max(1, this.stats.maxHp * this.balance.reviveHpPercent / 100); this.player.hurtUntil = this.elapsed + this.balance.hurtInvincibleMs; this.player.dodgeUntil = this.elapsed; }
      // 起きたことを知らせ、顔の復帰は描画側が現在HPから行います。
      this.skillMessage = `${target.knight ? allyProfile(target.knight.job, this.balance).name : '主人公'}がHP${this.balance.reviveHpPercent}%で蘇生！`; this.skillMessageUntil = this.elapsed + 2800;
    }
    // 条件を失った対象のゲージは、次の更新へ持ち越しません。
    this.revivals = next;
  }
  // 呼び出した処理内で決まった勝敗を、同じフレームの後続処理へ伝えます。
  private get finished(): boolean { return this.result !== 'playing'; }
  // プレイヤーは回避・被弾直後の無敵と防御力で、敵味方どちらの攻撃も防ぎます。
  private hurtPlayer(power: number, friendly = false): void { const p = this.player; if (this.finished || p.hp <= 0 || this.elapsed < p.dodgeUntil || this.elapsed < p.hurtUntil) return; const damage = Math.min(p.hp, Math.max(1, Math.floor(power - this.stats.defense))); p.hp -= damage; p.hurtUntil = this.elapsed + this.balance.hurtInvincibleMs; this.log({ kind: 'hurt', amount: damage }); if (friendly) this.combatTexts.push({ ...p, y: p.y - 65, id: ++this.textId, text: `FF -${damage}`, color: '#ffbc87', started: this.elapsed, until: this.elapsed + 800 }); this.checkTeamDefeat(); }
  // 騎士は防御強化・突進中の軽減・カウンターを、敵味方どちらの攻撃にも適用します。
  private hurtKnight(knight: Knight, power: number, friendly: boolean, source?: AttackSource): void {
    // 死亡後の再命中を防ぎ、防御後に本来受けるダメージを計算します。
    if (this.finished || knight.hp <= 0) return; const defense = knightStats(knight.level, this.balance, knight.job).defense * (this.elapsed < knight.guardUntil ? this.balance.knightGuardDefenseMultiplier : 1), damage = Math.max(1, Math.floor(power - defense)) * (knight.charge ? 1 - this.balance.knightChargeReductionPercent / 100 : 1);
    // カウンター中はHPを減らさず、そのままの量を攻撃者へ1回だけ返します。
    if (this.elapsed < knight.counterUntil) { if (source) this.reflectDamage(source, damage); this.combatTexts.push({ ...knight, y: knight.y - 65, id: ++this.textId, text: 'カウンター！', color: '#8cdbff', started: this.elapsed, until: this.elapsed + 800 }); return; }
    // 通常被弾は既存の短い無敵時間を守ります。
    if (this.elapsed < knight.hurtUntil) return; const dealt = Math.min(knight.hp, damage); knight.hp -= dealt; knight.hurtUntil = this.elapsed + this.balance.hurtInvincibleMs; this.combatTexts.push({ ...knight, y: knight.y - 65, id: ++this.textId, text: (friendly ? 'FF ' : '') + '-' + Number(dealt.toFixed(1)), color: friendly ? '#ffbc87' : '#ffffff', started: this.elapsed, until: this.elapsed + 800 });
    // 倒れたら一時効果や突進・二段目の予約も消し、全滅を確認します。
    if (knight.hp <= 0) this.clearAllyEffects(knight); this.checkTeamDefeat();
  }
  // 今後の状態異常付与はこの入口で受け手を決め、カウンター中なら付与者へ返します。
  resolveStatusRecipient(target: AttackSource, source?: AttackSource): AttackSource { const member = target.kind === 'ally' ? this.knights.find(member => member.id === target.id) : undefined; return member && member.hp > 0 && this.elapsed < member.counterUntil && source ? source : target; }
  // 反射ダメージは再び防御・反射させず、攻撃者のHPから直接引きます。
  private reflectDamage(source: AttackSource, damage: number): void {
    // 敵への反射撃破も、仲間による撃破として経験値を分配します。
    if (source.kind === 'enemy') { const enemy = this.slimes.find(member => member.id === source.id); if (enemy) this.hit(enemy, damage, 0, false, 'knight', true); return; }
    // FFした主人公や仲間へも返しますが、反射同士の無限ループは発生させません。
    const member = source.kind === 'player' ? this.player : this.knights.find(member => member.id === source.id); if (!member || member.hp <= 0) return; const dealt = Math.min(member.hp, damage); member.hp -= dealt; this.combatTexts.push({ ...member, y: member.y - 65, id: ++this.textId, text: '反射 -' + Number(dealt.toFixed(1)), color: '#8cdbff', started: this.elapsed, until: this.elapsed + 900 }); if (source.kind === 'player') this.log({ kind: 'hurt', amount: dealt }); else if (member.hp <= 0) this.clearAllyEffects(member as Knight); this.checkTeamDefeat();
  }
  // 死亡・階層移動で途中の突進や二段攻撃を持ち越しません。
  private clearAllyEffects(member: Knight): void { member.guardUntil = 0; member.counterUntil = 0; member.hasteUntil = 0; member.stealthUntil = 0; member.charge = undefined; member.doubleHit = undefined; }
  // 同じ扇・同じ壁判定を、敵と味方の両方に使います。
  private inFan(origin: Point, point: Point, angle: number, range: number, arc: number): boolean { const direction = Math.atan2(point.y - origin.y, point.x - origin.x), difference = Math.atan2(Math.sin(direction - angle), Math.cos(direction - angle)); return Math.hypot(point.x - origin.x, point.y - origin.y) <= range && Math.abs(difference) <= arc * Math.PI / 360 && lineClear(this.room, origin, point); }
  // 共通の扇攻撃を仲間の通常攻撃・二段目へ使い、FFも同じ範囲で判定します。
  private allyMelee(member: Knight, angle: number, damage: number): void {
    // 当たり判定はその瞬間の距離と壁を使い、離れた相手には命中しません。
    const range = allyProfile(member.job, this.balance).range, arc = this.balance.knightAttackArc; for (const enemy of this.slimes) if (enemy.hp > 0 && this.inFan(member, enemy, angle, range, arc)) { this.hit(enemy, damage, 0, false, 'knight'); if (this.finished) return; }
    // 仲間を狙う意思はなくても、扇に重なれば主人公や他の仲間へ誤爆します。
    if (this.inFan(member, this.player, angle, range, arc)) this.hurtPlayer(damage, true); for (const other of this.knights) if (other.id !== member.id && this.inFan(member, other, angle, range, arc)) { this.hurtKnight(other, damage, true, { kind: 'ally', id: member.id }); if (this.finished || member.hp <= 0) return; }
  }
  // 習得済みの自己強化はCD後に自動発動し、必要時間は戦闘の時計だけで進めます。
  private advanceAllySkills(member: Knight): void {
    // 騎士の再生は1秒ごとに最大HPの5％。長いフレームでも回数を欠かしません。
    const b = this.balance, now = this.elapsed; while (member.regenNext > 0 && member.regenNext <= now && member.regenNext <= member.guardUntil) { member.hp = Math.min(knightStats(member.level, b, member.job).maxHp, member.hp + knightStats(member.level, b, member.job).maxHp * b.knightRegenPercent / 100); member.regenNext += b.knightRegenIntervalMs; }
    // 騎士は防御強化と挑発を5秒間、カウンターを仮に3秒間使います。
    if (member.job === 'knight') { if (member.level >= b.secondSkillLevel && now >= member.skillReady[1]) { member.guardUntil = now + b.knightGuardDurationSeconds * 1000; member.regenNext = now + b.knightRegenIntervalMs; member.skillReady[1] = now + b.knightSkill2CooldownSeconds * 1000; } if (member.level >= b.thirdSkillLevel && now >= member.skillReady[2]) { member.counterUntil = now + b.knightCounterDurationSeconds * 1000; member.skillReady[2] = now + b.knightSkill3CooldownSeconds * 1000; } }
    // 盗賊は高速行動とステルスを、習得後にそれぞれのCDで使います。
    if (member.job === 'thief') { if (member.level >= b.firstSkillLevel && now >= member.skillReady[0]) { member.hasteUntil = now + b.thiefHasteDurationSeconds * 1000; member.skillReady[0] = now + b.thiefSkill1CooldownSeconds * 1000; } if (member.level >= b.secondSkillLevel && now >= member.skillReady[1]) { member.stealthUntil = now + b.thiefStealthDurationSeconds * 1000; member.skillReady[1] = now + b.thiefSkill2CooldownSeconds * 1000; } }
    // 盗賊の二段目は少し遅れて発生し、動いた相手への命中を再判定します。
    if (member.doubleHit && now >= member.doubleHit.at) { const second = member.doubleHit; member.doubleHit = undefined; member.slashUntil = now + 160; this.allyMelee(member, second.angle, second.damage); }
  }
  // 騎士の突進は小刻みに移動し、壁を抜けず、触れた生物へ1回ずつ当てます。
  private advanceCharge(member: Knight, dt: number): void {
    // 突進方向は開始時に固定し、途中で敵へ曲がりません。
    const charge = member.charge; if (!charge) return; const travel = Math.min(charge.remaining, this.balance.knightChargeSpeed * dt / 1000), steps = Math.max(1, Math.ceil(travel / 5));
    // 攻撃者本人を除き、敵・主人公・仲間へ同じ130％の攻撃を適用します。
    for (let i = 0; i < steps && member.hp > 0 && !this.finished; i++) { const before = { x: member.x, y: member.y }; this.move(member, Math.cos(charge.angle) * travel / steps, Math.sin(charge.angle) * travel / steps, this.balance.playerRadius); charge.remaining -= travel / steps; member.walking = true; const power = knightStats(member.level, this.balance, member.job).attack * this.balance.knightChargeMultiplier; for (const target of [...this.slimes.filter(enemy => enemy.hp > 0).map(point => ({ key: 'enemy:' + point.id, point, kind: 'enemy' })), ...this.knights.filter(other => other.id !== member.id && other.hp > 0).map(point => ({ key: 'ally:' + point.id, point, kind: 'ally' })), ...(this.player.hp > 0 ? [{ key: 'player', point: this.player, kind: 'player' }] : [])]) if (!charge.hits.includes(target.key) && Math.hypot(target.point.x - member.x, target.point.y - member.y) <= this.balance.playerRadius * 2 + 4 && lineClear(this.room, member, target.point)) { charge.hits.push(target.key); if (target.kind === 'enemy') this.hit(target.point as Slime, power, 0, false, 'knight'); else if (target.kind === 'ally') this.hurtKnight(target.point as Knight, power, true, { kind: 'ally', id: member.id }); else this.hurtPlayer(power, true); if (this.finished || member.hp <= 0) break; } if (Math.hypot(member.x - before.x, member.y - before.y) < 0.01) { charge.remaining = 0; break; } }
    // 壁か最大距離へ到達すると軽減も終了します。
    if (charge.remaining <= 0 || member.hp <= 0) member.charge = undefined;
  }
  // 救出と救出後の行動を、ゲーム内の時間で進めます。
  private advanceKnights(dt: number): void {
    // 敵だけを攻撃対象として選び、プレイヤーや騎士を狙うことはありません。
    for (const knight of this.knights) {
      // 死亡や勝敗確定後は移動・攻撃をしません。
      knight.walking = false; knight.targetId = undefined; knight.reviveTarget = undefined; if (this.finished) break; if (knight.hp <= 0) continue;
      // 最初に2マスへ近づいた一度だけ救出し、その後は距離が離れても仲間状態を維持します。
      const distance = Math.hypot(knight.x - this.player.x, knight.y - this.player.y), roam = this.balance.knightRoamTiles * 32; if (!knight.rescued && distance <= this.balance.knightRescueTiles * 32 && lineClear(this.room, knight, this.player)) { knight.rescued = true; this.skillMessage = allyProfile(knight.job, this.balance).name + 'を救出！ 仲間になりました（FFあり）'; this.skillMessageUntil = this.elapsed + 3000; } if (!knight.rescued) continue;
      // 途中の再生・二段目・自己強化を進め、突進中は通常移動へ重ねません。
      this.advanceAllySkills(knight); if (this.finished || knight.hp <= 0) continue; if (knight.charge) { this.advanceCharge(knight, dt); continue; }
      // 主人公の蘇生を最優先し、ほかの仲間も倒れていれば敵への攻撃より救助を優先します。
      const revive = this.deadMembers().filter(member => member.knight?.id !== knight.id && (!member.knight || this.elapsed >= member.knight.stealthUntil)).sort((a, b) => a.key === 'player' ? -1 : b.key === 'player' ? 1 : Math.hypot(a.point.x - knight.x, a.point.y - knight.y) - Math.hypot(b.point.x - knight.x, b.point.y - knight.y))[0]; if (revive) { knight.reviveTarget = revive.key; knight.slashUntil = this.elapsed; if (Math.hypot(knight.x - revive.point.x, knight.y - revive.point.y) > this.balance.reviveRangeTiles * 32 || !lineClear(this.room, knight, revive.point)) moveKnight(knight, revive.point, this.room, this.balance, this.elapsed, dt, (point, dx, dy, radius) => this.move(point, dx, dy, radius)); continue; }
      // 10マスより離れたら敵を狙わず、プレイヤーへ戻る移動を優先します。
      if (distance > roam) { moveKnight(knight, this.player, this.room, this.balance, this.elapsed, dt, (point, dx, dy, radius) => this.move(point, dx, dy, radius)); continue; }
      // 職業別の射程・行動を読み、成長後の能力も共通式から求めます。
      const profile = allyProfile(knight.job, this.balance);
      // 支援役は負傷した生存者を探し、蘇生とは別に通常回復します。
      if (profile.mode === 'heal') { const injured = [...(this.player.hp > 0 ? [this.player] : []), ...this.knights.filter(member => member.rescued && member.hp > 0 && this.elapsed >= member.stealthUntil)].map(member => ({ member, maxHp: member === this.player ? this.stats.maxHp : knightStats(member.level, this.balance, (member as Knight).job).maxHp })).filter(item => item.member.hp < item.maxHp && Math.hypot(item.member.x - this.player.x, item.member.y - this.player.y) <= roam).sort((a, b) => a.member.hp / a.maxHp - b.member.hp / b.maxHp)[0];
        // 射程外や壁越しなら近づき、射程内なら杖を向けて最大HPの一定割合を回復します。
        if (injured) { if (Math.hypot(injured.member.x - knight.x, injured.member.y - knight.y) > profile.range || !lineClear(this.room, knight, injured.member)) moveKnight(knight, injured.member, this.room, this.balance, this.elapsed, dt, (point, dx, dy, radius) => this.move(point, dx, dy, radius)); else if (this.elapsed >= knight.attackReady) { const heal = Math.min(injured.maxHp - injured.member.hp, injured.maxHp * this.balance.supportHealPercent / 100); injured.member.hp += heal; knight.angle = Math.atan2(injured.member.y - knight.y, injured.member.x - knight.x); knight.attackReady = this.elapsed + (knight.job === 'thief' && this.elapsed < knight.hasteUntil ? this.balance.thiefHasteAttackCooldownMs : profile.cooldown); knight.slashUntil = this.elapsed + 220; this.combatTexts.push({ ...injured.member, y: injured.member.y - 65, id: ++this.textId, text: '+' + Number(heal.toFixed(1)) + ' HP', color: '#9cefae', started: this.elapsed, until: this.elapsed + 900 }); } continue; }
      }
      // 見通せる索敵範囲の敵から、最も近い1体を狙います。
      const target = profile.mode === 'heal' ? undefined : this.slimes.filter(enemy => enemy.hp > 0 && Math.hypot(enemy.x - knight.x, enemy.y - knight.y) <= this.balance.knightDetectionTiles * 32 && lineClear(this.room, knight, enemy)).sort((a, b) => Math.hypot(a.x - knight.x, a.y - knight.y) - Math.hypot(b.x - knight.x, b.y - knight.y))[0]; knight.targetId = target?.id;
      // 攻撃スキルは敵が見える場合だけ発動し、習得前にはCDを消費しません。
      if (target && knight.job === 'knight' && knight.level >= this.balance.firstSkillLevel && this.elapsed >= knight.skillReady[0] && Math.hypot(target.x - knight.x, target.y - knight.y) <= this.balance.knightChargeRangeTiles * 32) { knight.angle = Math.atan2(target.y - knight.y, target.x - knight.x); knight.charge = { angle: knight.angle, remaining: this.balance.knightChargeRangeTiles * 32, hits: [] }; knight.skillReady[0] = this.elapsed + this.balance.knightSkill1CooldownSeconds * 1000; this.advanceCharge(knight, dt); continue; }
      // ダガーも固定方向の非貫通弾とし、味方へ当たる判定を矢と共用します。
      if (target && knight.job === 'thief' && knight.level >= this.balance.thirdSkillLevel && this.elapsed >= knight.skillReady[2]) { knight.angle = Math.atan2(target.y - knight.y, target.x - knight.x); this.allyShots.push({ x: knight.x, y: knight.y, ownerId: knight.id, angle: knight.angle, damage: knightStats(knight.level, this.balance, knight.job).attack * this.balance.thiefDaggerMultiplier, remaining: this.balance.thiefDaggerRangeTiles * 32, magic: false, dagger: true }); knight.skillReady[2] = this.elapsed + this.balance.thiefSkill3CooldownSeconds * 1000; }
      // 周囲の行き先を時々選び直し、同じ場所に立ち続けないようにします。
      if (!knight.wander || this.elapsed >= knight.wanderUntil) { const angle = this.random() * Math.PI * 2, radius = Math.min(roam - 12, Math.max(32, roam * (0.15 + this.random() * 0.65))); knight.wander = { x: this.player.x + Math.cos(angle) * radius, y: this.player.y + Math.sin(angle) * radius }; knight.wanderUntil = this.elapsed + 1300; }
      // 敵へ向かう場合もプレイヤー中心の10マス以内へ目標を収めます。
      let goal: Point = target ?? knight.wander; const gx = goal.x - this.player.x, gy = goal.y - this.player.y, length = Math.hypot(gx, gy); if (length > roam - 12) goal = { x: this.player.x + gx / length * (roam - 12), y: this.player.y + gy / length * (roam - 12) }; if (!canStand(this.room, goal.x, goal.y, this.balance.playerRadius)) goal = this.player;
      // 壁を避けながら動き、射程に入れば敵へ向けて剣を振ります。
      if (!target || Math.hypot(target.x - knight.x, target.y - knight.y) > profile.range) moveKnight(knight, goal, this.room, this.balance, this.elapsed, dt, (point, dx, dy, radius) => this.move(point, dx, dy, radius)); if (!target || Math.hypot(target.x - knight.x, target.y - knight.y) > profile.range || this.elapsed < knight.attackReady) continue;
      // 発動時の向き・待ち時間を固定し、1撃で同じ相手へ二重に当てません。
      knight.angle = Math.atan2(target.y - knight.y, target.x - knight.x); knight.attackReady = this.elapsed + (knight.job === 'thief' && this.elapsed < knight.hasteUntil ? this.balance.thiefHasteAttackCooldownMs : profile.cooldown); knight.slashUntil = this.elapsed + 220;
      // 弓と魔法は敵の方向へ弾を飛ばし、途中に味方がいれば誤爆します。
      if (profile.mode === 'ranged') { this.allyShots.push({ x: knight.x, y: knight.y, ownerId: knight.id, angle: knight.angle, damage: knightStats(knight.level, this.balance, knight.job).attack, remaining: profile.range, magic: knight.job === 'offensive-mage' }); continue; }
      // 近接攻撃は共通処理へ渡し、盗賊だけ二段目を予約します。
      const damage = knightStats(knight.level, this.balance, knight.job).attack; this.allyMelee(knight, knight.angle, damage); if (knight.job === 'thief' && knight.hp > 0) knight.doubleHit = { at: this.elapsed + this.balance.thiefDoubleHitDelayMs, angle: knight.angle, damage };
    }
  }
  // 高速の弾が壁やキャラを飛び越さないよう、6px以下に区切って命中を調べます。
  private advanceAllyShots(dt: number): void {
    // 弾ごとに動かし、最初に当たった1人へだけダメージを与えます。
    this.allyShots = this.allyShots.filter(shot => { if (this.finished) return false; const travel = Math.min(shot.remaining, this.balance.allyProjectileSpeed * dt / 1000), steps = Math.max(1, Math.ceil(travel / 6)); for (let i = 0; i < steps; i++) {
      // 壁へ入った弾は、その場で消します。
      const before = { x: shot.x, y: shot.y }; shot.x += Math.cos(shot.angle) * travel / steps; shot.y += Math.sin(shot.angle) * travel / steps; shot.remaining -= travel / steps; if (!canStand(this.room, shot.x, shot.y, 2) || !lineClear(this.room, before, shot)) return false;
      // 撃った本人と棺桶を除外し、敵味方のうち最初に接触した相手へ当てます。
      const targets = [...this.slimes.filter(enemy => enemy.hp > 0).map(enemy => ({ point: enemy, kind: 'enemy' })), ...this.knights.filter(member => member.hp > 0 && member.id !== shot.ownerId).map(member => ({ point: member, kind: 'ally' })), ...(this.player.hp > 0 ? [{ point: this.player, kind: 'player' }] : [])].filter(item => Math.hypot(item.point.x - shot.x, item.point.y - shot.y) <= this.balance.playerRadius + 3).sort((a, b) => Math.hypot(a.point.x - shot.x, a.point.y - shot.y) - Math.hypot(b.point.x - shot.x, b.point.y - shot.y)); const hit = targets[0]; if (hit) { if (hit.kind === 'enemy') this.hit(hit.point as Slime, shot.damage, 0, false, 'knight'); else if (hit.kind === 'ally') this.hurtKnight(hit.point as Knight, shot.damage, true, { kind: 'ally', id: shot.ownerId }); else this.hurtPlayer(shot.damage, true); return false; }
    } return shot.remaining > 0; });
  }
  // マップの点を実行中の状態へコピーし、Tiledの保存データを変更しません。
  private prepareItems(room: Room): void { this.chests = (room.chests ?? []).map(point => ({ ...point, opened: false })); this.drops = (room.potions ?? []).map(point => ({ ...point, id: ++this.dropId, count: 1, kind: 'potion' })); }
  // まずは剣1種類だけとし、入手した1本を自動装備します。同じ剣を集めても攻撃力は重ねません。
  get weaponName(): string { return this.equippedWeapon === 'iron-sword' ? '鉄の剣' : '初期の剣'; }
  // 装備の加算値を一箇所から返し、画面と攻撃の計算を一致させます。
  get weaponAttackBonus(): number { return this.equippedWeapon === 'iron-sword' ? this.balance.ironSwordAttackBonus : 0; }
  // 一覧には所持している武器だけを出し、同じ剣は本数をまとめます。
  get equipment(): { id: WeaponId; name: string; attackBonus: number; count: number; equipped: boolean }[] {
    // 初期の剣は最初から1本持ち、いつでも持ち替える先として残します。
    const items: { id: WeaponId; name: string; attackBonus: number; count: number; equipped: boolean }[] = [{ id: 'starter', name: '初期の剣', attackBonus: 0, count: 1, equipped: this.equippedWeapon === 'starter' }];
    // 宝箱で入手してから、鉄の剣を選べるようにします。
    if (this.swordCount > 0) items.push({ id: 'iron-sword', name: '鉄の剣', attackBonus: this.balance.ironSwordAttackBonus, count: this.swordCount, equipped: this.equippedWeapon === 'iron-sword' });
    // 一覧は毎回新しい配列にし、表示側の操作で所持状態を変えさせません。
    return items;
  }
  // 装備の変更は停止メニュー内だけで受け付け、死亡後・勝利後・未所持の武器を拒否します。
  equipWeapon(id: unknown): boolean {
    // 外から渡された値を所持一覧と照合し、装備中なら変更しません。
    const item = this.equipment.find(item => item.id === id); if (!this.paused || this.result !== 'playing' || this.player.hp <= 0 || !item || item.equipped) return false;
    // 選択した武器だけを装備し、所持数・HP・CDは変更しません。
    this.equippedWeapon = item.id; return true;
  }
  // 調べる距離以内で壁に遮られていない、最も近い未開封の宝箱を探します。
  get nearbyChest() { return this.chests.filter(chest => !chest.opened && Math.hypot(chest.x - this.player.x, chest.y - this.player.y) <= this.balance.chestInteractRange && lineClear(this.room, this.player, chest)).sort((a, b) => Math.hypot(a.x - this.player.x, a.y - this.player.y) - Math.hypot(b.x - this.player.x, b.y - this.player.y))[0]; }
  // Qキーと右端ボタンで共通の薬を使用します。
  private usePotion(): void {
    // HP0のキャラを薬で復活させず、敗北後の状態を守ります。
    if (this.player.hp <= 0) return;
    // 所持0・HP満タンなら消費せず、理由を短く表示します。
    if (this.potionCount <= 0 || this.player.hp >= this.stats.maxHp) { this.skillMessage = this.potionCount <= 0 ? 'ポーションがありません' : 'HPは満タンです'; this.skillMessageUntil = this.elapsed + 1800; return; }
    // 最大HPの一定割合だけ回復し、余剰回復で上限を超えません。
    const heal = Math.min(this.stats.maxHp - this.player.hp, this.stats.maxHp * this.balance.potionHealPercent / 100); this.potionCount--; this.player.hp += heal;
    // 回復量を集計と緑色の文字で報告します。
    this.log({ kind: 'heal', amount: heal }); this.combatTexts.push({ ...this.player, y: this.player.y - 65, id: ++this.textId, text: `+${Number(heal.toFixed(1))} HP`, color: '#9cefae', started: this.elapsed, until: this.elapsed + 800 }); this.skillMessage = `ポーションで${Number(heal.toFixed(1))}回復`; this.skillMessageUntil = this.elapsed + 1800;
  }
  // 宝箱は1度だけ開けて剣を1本出し、ポーションは出しません。
  private openChest(): void { const chest = this.nearbyChest; if (!chest) return; chest.opened = true; this.drops.push({ x: chest.x, y: chest.y, id: ++this.dropId, count: 1, kind: 'iron-sword' }); this.skillMessage = '宝箱から鉄の剣！ 近づくと拾えます'; this.skillMessageUntil = this.elapsed + 2200; }
  // 近くの薬や装備を自動取得し、薬の上限を超える分は残します。
  private collectPotions(): void {
    // 壁越しの取得はできず、歩いて近づいたときだけ所持数へ足します。
    for (const drop of this.drops) {
      // 薬と装備で共通の取得距離を使い、壁越しには取得しません。
      if (Math.hypot(drop.x - this.player.x, drop.y - this.player.y) > this.balance.potionPickupRange || !lineClear(this.room, this.player, drop)) continue;
      // 剣は所持本数を記録し、初回だけ初期装備から持ち替えます。
      if (drop.kind === 'iron-sword') { const first = this.swordCount === 0; this.swordCount += drop.count; drop.count = 0; if (first) this.equippedWeapon = 'iron-sword'; this.skillMessage = first ? `鉄の剣を装備！ 攻撃力＋${this.weaponAttackBonus}` : '鉄の剣を入手（Esc→装備で持ち替えできます）'; this.skillMessageUntil = this.elapsed + 2600; continue; }
      // 薬は空いている個数だけ受け取り、満杯なら地面へ残します。
      const count = Math.min(this.balance.potionMaxCount - this.potionCount, drop.count); if (count > 0) { this.potionCount += count; drop.count -= count; this.skillMessage = `ポーションを${count}個拾った`; this.skillMessageUntil = this.elapsed + 1800; }
    }
    // 拾い切った物だけ消し、余った薬はあとで回収できます。
    this.drops = this.drops.filter(drop => drop.count > 0);
  }
  // 共通の敵データを作り、自然出現の抽選時にスケルトンの能力へ切り替えます。
  private makeSlime(point: Point): Slime { return { ...point, id: this.slimeId++, hp: this.balance.slimeHp, phase: 'idle', until: 0, blast: { ...point }, flashUntil: 0 }; }
  // 今のレベルから次へ進むための経験値を、共通設定から計算します。
  get experienceToNextLevel(): number { return experienceRequired(this.player.level, this.balance); }
  // 最大HP・攻撃・防御は常に現在のレベルから計算し、覚醒倍率の二重適用を防ぎます。
  get stats() {
    // レベル・覚醒後の攻撃力を、このゲームでの基礎攻撃力とします。
    const base = playerStats(this.player.level, this.balance);
    // 自己強化は基礎攻撃力そのものに掛け、通常攻撃と全スキルへ共通反映します。
    return { ...base, attack: Math.floor((base.attack + this.weaponAttackBonus) * (this.elapsed < this.buffUntil ? this.balance.skill2AttackMultiplier : 1)) };
  }
  // 与えた実ダメージを使い、撃破経験値・吸収・クリティカルを共通処理します。
  private hit(slime: Slime, power: number, attackId: number, critical: boolean, source: 'player' | 'knight' | 'enemy' = 'player', exact = false): void {
    // 同じ敵を倒した後に、追加の経験値や回復を発生させません。
    if (slime.hp <= 0 || this.finished) return;
    // オーバーキル分を除いた、実際に減ったHPだけを記録します。
    const damage = Math.min(slime.hp, exact ? Math.max(0, power) : Math.max(1, Math.floor(power))); slime.hp -= damage; slime.flashUntil = this.elapsed + 120; if (source === 'player') this.log({ kind: 'hit', attackId, amount: damage, critical });
    // クリティカルは金色、通常ダメージは白で知らせます。
    this.combatTexts.push({ x: slime.x, y: slime.y - 48, id: ++this.textId, text: `${critical ? 'CRITICAL ' : ''}${damage}`, color: critical ? '#ffe39a' : '#ffffff', started: this.elapsed, until: this.elapsed + 800 });
    // 吸収は命中時点で強化が有効な場合だけで、最大HPを超えません。
    if (source === 'player' && this.elapsed < this.buffUntil && this.player.hp > 0) {
      // 小数の回復も蓄積し、低ダメージ時の10%を切り捨てません。
      const heal = Math.min(this.stats.maxHp - this.player.hp, damage * this.balance.skill2LifestealPercent / 100); this.player.hp += heal;
      // 実際に回復した場合だけ、緑色の文字と記録を出します。
      if (heal > 0) { this.log({ kind: 'heal', amount: heal }); this.combatTexts.push({ ...this.player, y: this.player.y - 65, id: ++this.textId, text: `+${Number(heal.toFixed(1))} HP`, color: '#9cefae', started: this.elapsed, until: this.elapsed + 800 }); }
    }
    // 撃破した瞬間にだけ、1体分の経験値を加えます。
    if (slime.hp === 0) {
      // 神様は撃破クリアを優先し、通常モンスターだけ薬のドロップを抽選します。
      if (slime.boss) this.result = 'won';
      // 抽選はHPが0になった瞬間に1回だけ行い、死体への追撃で増やせません。
      else { if (source !== 'enemy') this.gainExperience(slime.skeleton ? this.balance.skeletonExperience : this.balance.slimeExperience); if (this.random() < this.balance.potionDropPercent / 100) this.drops.push({ x: slime.x, y: slime.y, id: ++this.dropId, count: this.balance.potionDropCount, kind: 'potion' }); }
    }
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
    // プレイヤーの通常攻撃・必殺斬りは、扇に入った騎士にも当たります。
    for (const knight of this.knights) if (this.inFan(this.player, knight, this.player.angle, range, arcDegrees)) this.hurtKnight(knight, power, true, { kind: 'player' });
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
      // 別の斬撃で勝敗が決まったら、残りの斬撃を命中させません。
      if (this.finished) return false;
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
        // 騎士が手前にいる場合は、飛ぶ斬撃も味方へ当たって消えます。
        const ally = this.knights.filter(knight => knight.hp > 0 && Math.hypot(knight.x - shot.x, knight.y - shot.y) <= this.balance.playerRadius + this.balance.skill1Radius && lineClear(this.room, shot, knight)).sort((a, b) => Math.hypot(a.x - shot.x, a.y - shot.y) - Math.hypot(b.x - shot.x, b.y - shot.y))[0]; if (ally && (!enemy || Math.hypot(ally.x - shot.x, ally.y - shot.y) <= Math.hypot(enemy.x - shot.x, enemy.y - shot.y))) { this.hurtKnight(ally, shot.damage, true, { kind: 'player' }); return false; }
        // 貫通はさせず、一度命中したら斬撃を消します。
        if (enemy) { this.hit(enemy, shot.damage, shot.attackId, shot.critical); return false; }
      }
      // 最長距離に到達した斬撃は残しません。
      return shot.remaining > 0.00001;
    });
  }
  // 撃破経験値を主人公と救出済み仲間へ均等分配し、上限到達者の余りも再分配します。
  private gainExperience(amount: number): void {
    // 戦闘不能中も成長できますが、レベルアップだけでは蘇生しません。
    const members = [this.player, ...this.knights.filter(knight => knight.rescued)], before = members.map(member => ({ level: member.level, maxHp: member === this.player ? this.stats.maxHp : knightStats(member.level, this.balance, (member as Knight).job).maxHp }));
    // 仲間にも主人公と共通の必要経験値・最大レベルを適用します。
    distributeExperience(members, amount, this.balance);
    // 上昇した最大HP分だけ生存者を回復し、各人のレベルアップを通知します。
    members.forEach((member, index) => { const maxHp = member === this.player ? this.stats.maxHp : knightStats(member.level, this.balance, (member as Knight).job).maxHp; if (member.hp > 0) member.hp = Math.min(maxHp, member.hp + Math.max(0, maxHp - before[index].maxHp)); if (member.level > before[index].level) { this.combatTexts.push({ ...member, y: member.y - 80, id: ++this.textId, text: (member === this.player ? '戦士' : allyProfile((member as Knight).job, this.balance).name) + ' Lv.' + member.level + ' レベルアップ！', color: '#ffe39a', started: this.elapsed, until: this.elapsed + 2500 }); } });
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
      // 他の矢で勝敗が決まった場合、後続の矢で結果を上書きしません。
      if (this.finished) return false;
      // 1回の移動を残距離以内へ収めます。
      let travel = Math.min(arrow.remaining, this.balance.skeletonArrowSpeed * dt / 1000);
      // 最大4ピクセルずつ進めて衝突を確認します。
      while (travel > 0) {
        // 発射時の方向を保ち、後からプレイヤーを追尾しません。
        const step = Math.min(4, travel); arrow.x += Math.cos(arrow.angle) * step; arrow.y += Math.sin(arrow.angle) * step; arrow.remaining -= step; travel -= step;
        // 壁・マップ端に触れた矢は消えます。
        if (!canStand(this.room, arrow.x, arrow.y, 3)) return false;
        // 発射した本人以外の敵や騎士にも当たり、最初の接触で矢を消します。
        const enemy = this.slimes.filter(enemy => enemy.hp > 0 && enemy.id !== arrow.ownerId && Math.hypot(enemy.x - arrow.x, enemy.y - arrow.y) <= this.balance.slimeRadius + 3 && lineClear(this.room, arrow, enemy)).sort((a, b) => Math.hypot(a.x - arrow.x, a.y - arrow.y) - Math.hypot(b.x - arrow.x, b.y - arrow.y))[0]; const knight = this.knights.find(knight => knight.hp > 0 && Math.hypot(knight.x - arrow.x, knight.y - arrow.y) <= this.balance.playerRadius + 3 && lineClear(this.room, arrow, knight));
        // プレイヤーに先に触れた場合は、回避を含む共通の被弾処理へ進みます。
        const heroDistance = this.player.hp > 0 ? Math.hypot(this.player.x - arrow.x, this.player.y - arrow.y) : Infinity; if (heroDistance > this.balance.playerRadius + 3 || (enemy && Math.hypot(enemy.x - arrow.x, enemy.y - arrow.y) < heroDistance) || (knight && Math.hypot(knight.x - arrow.x, knight.y - arrow.y) < heroDistance)) { if (knight && (!enemy || Math.hypot(knight.x - arrow.x, knight.y - arrow.y) <= Math.hypot(enemy.x - arrow.x, enemy.y - arrow.y))) { this.hurtKnight(knight, this.balance.skeletonDamage, false, arrow.ownerId === undefined ? undefined : { kind: 'enemy', id: arrow.ownerId }); return false; } if (enemy) { this.hit(enemy, this.balance.skeletonDamage, 0, false, 'enemy'); return false; } }
        // 回避中や被弾直後はダメージを与えず、接触した矢自体は消します。
        if (this.player.hp > 0 && Math.hypot(this.player.x - arrow.x, this.player.y - arrow.y) <= this.balance.playerRadius + 3) {
          // 防御力を引いたダメージを記録し、HPは0未満へ落としません。
          this.hurtPlayer(this.balance.skeletonDamage);
          // 同じ矢の多重命中を防ぎます。
          return false;
        }
      }
      // 最大飛距離に達した矢は消します。
      return arrow.remaining > 0.00001;
    });
  }
  // 敵の範囲攻撃も自分以外の全員に当たり、壁越しには当たりません。
  private enemyArea(attacker: Slime, radius: number, power: number): void {
    // 円へ入ったかと、壁に遮られていないかを共通で調べます。
    const inside = (point: Point, size: number) => Math.hypot(point.x - attacker.blast.x, point.y - attacker.blast.y) <= radius + size && lineClear(this.room, attacker.blast, point);
    // プレイヤーへの攻撃には回避・防御・無敵を適用します。
    if (inside(this.player, this.balance.playerRadius)) this.hurtPlayer(power); if (this.finished) return;
    // 味方の騎士と、攻撃者以外の敵へも同じ円で判定します。
    for (const knight of this.knights) if (inside(knight, this.balance.playerRadius)) this.hurtKnight(knight, power, false, { kind: 'enemy', id: attacker.id }); if (this.finished) return; for (const enemy of this.slimes) if (enemy.id !== attacker.id && enemy.hp > 0 && inside(enemy, this.balance.slimeRadius)) { this.hit(enemy, power, 0, false, 'enemy'); if (this.finished) break; }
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
    // 全員が倒れたら、そのフレームで終了します。未救出の騎士は救助役になりません。
    this.checkTeamDefeat(); if (this.finished) return;
    // タブ復帰直後の大きな時間差を捨て、連続被弾やワープを防ぎます。
    const dt = Math.min(50, Math.max(0, deltaMs)); this.elapsed += dt;
    // 短い名前で現在のプレイヤーと設定を参照します。
    const p = this.player, b = this.balance;
    // 主人公が棺桶の間は入力を止めますが、生存する仲間と敵の時間は進めます。
    if (p.hp <= 0) input = { x: 0, y: 0, aim: { x: p.x, y: p.y }, attack: false, dodge: false };
    // 一時停止中は経過時間が進まないため、出現の時計も止まります。
    if (this.room.randomSpawns !== false && this.elapsed >= this.nextSpawn) { this.nextSpawn = this.elapsed + b.spawnIntervalSeconds * 1000; this.spawn(); }
    // カーソルがキャラと同位置のときは、直前の方向を保ちます。
    if (Math.hypot(input.aim.x - p.x, input.aim.y - p.y) > 1) p.angle = Math.atan2(input.aim.y - p.y, input.aim.x - p.x);
    // 斜め移動を正規化し、斜めだけ速くならないようにします。
    const length = Math.hypot(input.x, input.y), mx = length ? input.x / length : 0, my = length ? input.y / length : 0;
    // 回避は移動中なら移動方向、停止中ならカーソル方向へ進みます。
    if (input.dodge && this.elapsed >= p.dodgeReady) { p.dodgeX = length ? mx : Math.cos(p.angle); p.dodgeY = length ? my : Math.sin(p.angle); p.dodgeUntil = this.elapsed + b.dodgeDurationMs; p.dodgeReady = this.elapsed + b.dodgeCooldownMs; this.log({ kind: 'dodge' }); }
    // 回避中は高速移動と無敵になり、その間は通常攻撃を受け付けません。
    const dodging = p.hp > 0 && this.elapsed < p.dodgeUntil;
    // 足元の当たり判定を使って移動します。
    this.move(p, (dodging ? p.dodgeX * b.dodgeSpeed : mx * b.playerSpeed) * dt / 1000, (dodging ? p.dodgeY * b.dodgeSpeed : my * b.playerSpeed) * dt / 1000, b.playerRadius);
    // 消えたダメージ文字を片付け、長時間の戦闘でも増え続けないようにします。
    this.combatTexts = this.combatTexts.filter(text => text.until > this.elapsed);
    // 押した瞬間の操作だけを受け取り、停止中・死亡後・勝利後は冒頭の判定で何も使いません。
    if (p.hp > 0) { if (input.potion) this.usePotion(); if (input.interact) this.openChest(); this.collectPotions(); }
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
    if (this.finished) return;
    // 救出済みの仲間だけを動かし、味方攻撃による勝敗もここで止めます。
    this.advanceKnights(dt); if (this.finished) return;
    // 敵の行動は、学習モデルを使わず固定ルールで進めます。
    for (const slime of this.slimes) {
      // 倒した敵は予兆中でも攻撃しません。
      if (this.finished) break; if (slime.hp <= 0) continue;
      // 神様は専用の調整値、スライムはこれまでの調整値を使います。
      const trigger = slime.boss ? b.bossTriggerRange : b.slimeTriggerRange, warning = slime.boss ? b.bossWarningMs : b.slimeWarningMs, speed = slime.boss ? b.bossSpeed : b.slimeSpeed, radius = slime.boss ? b.bossBlastRadius : b.slimeBlastRadius;
      // 生存中の主人公と救出済み仲間を候補にし、棺桶や未救出の人を狙いません。
      const candidates = [...(p.hp > 0 ? [p] : []), ...this.knights.filter(knight => knight.rescued && knight.hp > 0 && this.elapsed >= knight.stealthUntil)].sort((a, b) => Math.hypot(a.x - slime.x, a.y - slime.y) - Math.hypot(b.x - slime.x, b.y - slime.y));
      // 壁で見えない近い人より、見えている最も近い人を優先します。予兆の照準は従来どおり固定です。
      const taunters = this.knights.filter(member => member.job === 'knight' && member.rescued && member.hp > 0 && this.elapsed < member.guardUntil && Math.hypot(member.x - slime.x, member.y - slime.y) <= b.monsterDetectionTiles * 32 && lineClear(this.room, slime, member)).sort((a, b) => Math.hypot(a.x - slime.x, a.y - slime.y) - Math.hypot(b.x - slime.x, b.y - slime.y)); const target = taunters[0] ?? candidates.find(member => lineClear(this.room, slime, member)) ?? candidates[0]; if (!target) continue; const dx = target.x - slime.x, dy = target.y - slime.y, distance = Math.hypot(dx, dy);
      // スケルトンは射程まで接近し、弓を構えてから固定方向へ矢を撃ちます。
      if (slime.skeleton) {
        // 反応する距離と壁越しの判定は、スライムと同じ設定を使います。
        const visible = distance <= b.monsterDetectionTiles * this.room.tileSize && lineClear(this.room, slime, target);
        // 構え中の照準は固定し、発射直前の追尾をしません。
        if (slime.phase === 'warning') { if (this.elapsed >= slime.until) { this.arrows.push({ x: slime.x, y: slime.y, angle: Math.atan2(slime.blast.y - slime.y, slime.blast.x - slime.x), remaining: b.skeletonArrowRangeTiles * this.room.tileSize, ownerId: slime.id }); slime.phase = 'recover'; slime.until = this.elapsed + b.skeletonRecoveryMs; } }
        // 攻撃後は決めた時間だけ休みます。
        else if (slime.phase === 'recover') { if (this.elapsed >= slime.until) slime.phase = 'idle'; }
        // 射程に入り、壁がなければ選んだ主人公または仲間へ狙いを定めます。
        else if (visible && distance <= b.skeletonRangeTiles * this.room.tileSize) { slime.phase = 'warning'; slime.blast = { x: target.x, y: target.y }; slime.until = this.elapsed + b.skeletonWarningMs; }
        // 遠い場合だけ接近し、射程内では立ち止まります。
        else { slime.phase = visible ? 'chase' : 'idle'; if (visible && distance > 1) this.move(slime, dx / distance * b.skeletonSpeed * dt / 1000, dy / distance * b.skeletonSpeed * dt / 1000, b.slimeRadius); }
        // スライムの近接攻撃処理には進みません。
        continue;
      }
      // 待機・追跡中は、15マス以内かつ壁越しでない場合だけ反応します。
      if (slime.phase === 'idle' || slime.phase === 'chase') slime.phase = (slime.boss || distance <= b.monsterDetectionTiles * this.room.tileSize) && lineClear(this.room, slime, target) ? 'chase' : 'idle';
      // 近くて壁越しでなければ、現在位置に予兆を固定します。
      if (slime.phase === 'chase') {
        // 予兆中は追尾させず、赤い円を避けられるようにします。
        if (distance <= trigger && lineClear(this.room, slime, target)) { slime.phase = 'warning'; slime.blast = slime.boss ? { x: target.x, y: target.y } : { x: slime.x, y: slime.y }; slime.until = this.elapsed + warning; }
        // 遠ければ、壁で止まりながら選んだ相手へ向かいます。
        else if (distance > 1) this.move(slime, dx / distance * speed * dt / 1000, dy / distance * speed * dt / 1000, b.slimeRadius);
      }
      // 予兆時間が終わった瞬間だけ攻撃します。
      else if (slime.phase === 'warning' && this.elapsed >= slime.until) {
        // 円の中・壁のない位置で、回避と被弾後の無敵がないときだけHPを減らします。
        this.enemyArea(slime, radius, slime.boss ? b.bossDamage : b.slimeDamage);
        // 同じ予兆で繰り返し攻撃しないよう、休み状態へ必ず移ります。
        slime.phase = 'recover'; slime.until = this.elapsed + (slime.boss ? b.bossRecoveryMs : b.slimeRecoveryMs);
      }
      // 攻撃後の休みが終われば、再び接近します。
      else if (slime.phase === 'recover' && this.elapsed >= slime.until) slime.phase = 'chase';
    }
    // すべての敵の行動後に矢を進め、一時停止や勝利後には処理しません。
    if (!this.finished) this.advanceArrows(dt);
    // 仲間の弾も戦闘時刻で進め、メニュー中や勝敗確定後には動かしません。
    if (!this.finished) this.advanceAllyShots(dt);
    // 敵がいなくても探索を続け、主人公と救出済み仲間の全滅だけで敗北します。
    this.checkTeamDefeat(); this.advanceRevivals(dt);
  }
}
