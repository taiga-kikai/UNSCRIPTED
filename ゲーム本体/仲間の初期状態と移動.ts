// ファイルの役割：仲間の初期データと共通処理を管理します。詳しい場所の案内は 編集したい目的から探す案内.md。
// 各仲間の装備を保持し、階層移動でも同じ武器を使います。
import type { WeaponId } from './武器の種類装備条件抽選.ts';
// 盗賊の二段目は、攻撃時点の武器属性も覚えます。
import type { AilmentKind } from './毒炎などの状態異常.ts';
// 全職を共通の仲間状態へ登録します。
import { allyProfile, type AllyJob } from './職業ごとの仲間の基本設定.ts';
// 騎士の行動は固定ルールだけで決め、表示や画像には依存させません。
import { canStand, lineClear, type Point, type Room } from './Tiledマップの読み込みと検証.ts';
// 救出距離・行動範囲・能力は編集可能な設定から読みます。
import type { Balance } from './ゲーム設定の読み込み確認.ts';
// 未救出・救出済み・死亡と、歩行や攻撃の表示に必要な状態です。
// 裏ボスの傷も本人の状態として保持し、途中保存へ含めます。
import type { EchoWounds } from './旧仕様の影の傷と回復制限.ts';
export type Knight = Point & EchoWounds & { stealUntil?:number; dance?:{until:number;next:number;angle:number}; slowUntil?: number; slowPercent?:number; weapon?: WeaponId; warriorBuffUntil?: number; warningMove?: Point; escapingUntil: number; ffMove?: Point; ffMoveUntil: number; safetyWaitUntil: number; homingUntil: number; snipe?: { started: number; homing: boolean }; dodgeAngle: number; dodgeUntil: number; dodgeReady: number; skillReady: number[]; guardUntil: number; counterUntil: number; hasteUntil: number; stealthUntil: number; regenNext: number; charge?: { angle: number; remaining: number; hits: string[] }; doubleHit?: { at: number; angle: number; damage: number; ailment?: AilmentKind }; id: number; job: AllyJob; hp: number; level: number; experience: number; rescued: boolean; angle: number; walking: boolean; hurtUntil: number; attackReady: number; slashUntil: number; targetId?: number; reviveTarget?: string; wander?: Point; wanderUntil: number; waypoint?: Point; navigateAt: number };
// 新しく配置した騎士は救出待ちで、その場から動きません。
export function makeKnight(point: Point & { job?: AllyJob }, id: number, balance: Balance): Knight { return { ...point, escapingUntil: 0, ffMoveUntil: 0, safetyWaitUntil: 0, homingUntil: 0, dodgeAngle: 0, dodgeUntil: 0, dodgeReady: 0, skillReady: [0, 0, 0], guardUntil: 0, counterUntil: 0, hasteUntil: 0, stealthUntil: 0, regenNext: 0, id, job: point.job ?? 'knight', hp: allyProfile(point.job ?? 'knight', balance).hp, level: 1, experience: 0, rescued: false, angle: Math.PI / 2, walking: false, hurtUntil: 0, attackReady: 0, slashUntil: 0, wanderUntil: 0, navigateAt: 0 }; }
// 壁で直進できない場合は、床をたどって次の1マスを探します。
export function waypoint(room: Room, start: Point, goal: Point, radius: number): Point | undefined {
  // 上下左右の床を探索し、斜めの壁を抜けない経路にします。
  const key = (point: Point) => `${Math.floor(point.x / 32)},${Math.floor(point.y / 32)}`, startKey = key(start), goalKey = key(goal), queue = [startKey], previous = new Map<string, string | undefined>([[startKey, undefined]]);
  // 訪れたマスを記録し、同じ場所を繰り返し調べません。
  for (let i = 0; i < queue.length && !previous.has(goalKey); i++) { const [x, y] = queue[i].split(',').map(Number); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const next = `${x + dx},${y + dy}`; if (!previous.has(next) && canStand(room, (x + dx) * 32 + 16, (y + dy) * 32 + 16, radius)) { previous.set(next, queue[i]); queue.push(next); } } }
  // つながっていない部屋へ、壁抜けや瞬間移動で追従させません。
  if (!previous.has(goalKey)) return undefined;
  // 見つけた道の最初のマスだけを返します。
  let next = goalKey; while (previous.get(next) && previous.get(next) !== startKey) next = previous.get(next)!; const [x, y] = next.split(',').map(Number); return { x: x * 32 + 16, y: y * 32 + 16 };
}
// 仲間の周囲移動と追従に、同じ壁判定を使います。
export function moveKnight(knight: Knight, target: Point, room: Room, balance: Balance, now: number, dt: number, move: (point: Point, dx: number, dy: number, radius: number) => void): void {
  // 直進できれば目標へ向かい、壁があれば経路を500ミリ秒ごとに調べ直します。
  let goal: Point | undefined = target; if (!lineClear(room, knight, target)) { if (now >= knight.navigateAt || knight.waypoint && Math.hypot(knight.x - knight.waypoint.x, knight.y - knight.waypoint.y) < 6) { knight.waypoint = waypoint(room, knight, target, balance.playerRadius); knight.navigateAt = now + 500; } goal = knight.waypoint; }
  // 道がない場合はその場で待ち、勝手にワープしません。
  if (!goal) return;
  // 目標を通り越さない距離だけ動かします。
  const dx = goal.x - knight.x, dy = goal.y - knight.y, distance = Math.hypot(dx, dy); if (distance < 4) return; const travel = Math.min(distance, (knight.job==='dancer'?balance.dancerSpeed:knight.job==='gambler'?balance.gamblerSpeed:knight.job === 'thief' ? balance.thiefSpeed * (knight.level >= balance.awakeningLevel ? balance.thiefAwakeningSpeedMultiplier : 1) * (now < knight.hasteUntil ? balance.thiefHasteSpeedMultiplier : 1) : knight.job === 'archer' ? balance.archerSpeed : knight.job === 'offensive-mage' ? balance.mageSpeed : knight.job === 'support-mage' ? balance.supportSpeed : balance.knightSpeed) * dt / 1000), before = { x: knight.x, y: knight.y }; move(knight, dx / distance * travel, dy / distance * travel, balance.playerRadius);
  // 壁で止まっている間は歩行コマを進めません。
  knight.walking = Math.hypot(knight.x - before.x, knight.y - before.y) > 0.05; if (knight.walking) knight.angle = Math.atan2(dy, dx);
}
