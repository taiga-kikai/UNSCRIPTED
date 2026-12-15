// 魔法2職と弓使いのスキルを、実際の戦闘と同じ処理で検査します。
import { test } from 'node:test';
// 倍率・命中・持続時間を比較します。
import assert from 'node:assert/strict';
// 本体と職業型を読みます。
import { Battle, type Slime } from '../ゲーム本体/戦闘移動回復の中心処理.ts';
// 既存の素材・設定で再現します。
import { defaultBalance } from '../ゲーム本体/ゲーム設定の読み込み確認.ts';
// 仲間の型と成長計算を使います。
import type { Knight } from '../ゲーム本体/仲間の初期状態と移動.ts';
// 各職の覚醒能力も同じ式で検査します。
import { knightStats } from '../ゲーム本体/経験値レベル覚醒の計算.ts';
// 検査中の敵の動き・反撃・ランダムドロップを止めます。
const balance = { ...defaultBalance, slimeHp: 10000, slimeSpeed: 0, slimeTriggerRange: 1, slimeWarningMs: 10000, knightSpeed: 0, mageSpeed: 0, supportSpeed: 0, archerSpeed: 0, criticalChancePercent:0,warriorCriticalBonusPercent:0, potionDropPercent: 0 };
// 壁のない小部屋に指定職を1人置きます。
function game(job: Knight['job'], level = 1) { const result = new Battle({ width: 40, height: 24, tileSize: 32, walls: new Set(), player: { x: 100, y: 304 }, knights: [{ x: 300, y: 304, job }], slimes: [], randomSpawns: false }, balance); result.knights[0].rescued = true; result.knights[0].level = level; return result; }
// 純粋な命中検査では発動入口を直接呼び、移動・通常攻撃の重なりを避けます。
function actions(battle: Battle) { return battle as unknown as { fireAllyShot: (member: Knight, angle: number, multiplier?: number, homing?: boolean) => void; castMagicArea: (member: Knight, target: Slime) => void; castLaser: (member: Knight, target: Slime) => void; advanceAllyShots: (dt: number) => void; advanceRangedSkills: (member: Knight, target?: Slime) => boolean; advanceAllySkills: (member: Knight) => void }; }
// 敵を任意の位置へ追加します。
function enemy(battle: Battle, x: number, y = 304): Slime { const result: Slime = { x, y, id: battle.slimes.length, hp: balance.slimeHp, phase: 'idle', until: 0, blast: { x, y }, flashUntil: 0 }; battle.slimes.push(result); return result; }
// 主人公は動かさず、戦闘時刻だけ進めます。
const idle = { x: 0, y: 0, aim: { x: 800, y: 304 }, attack: false, dodge: false };
// 50msずつ進め、停止やCDも本番と同じ扱いにします。
function advance(battle: Battle, frames: number) { for (let i = 0; i < frames; i++) battle.step(50, idle); }
// 大きな魔力弾で、従来の小さい矢なら外れる場所にも当たります。
test('魔力弾の見た目と当たり半径を拡大し、円形魔法は味方にも命中する', () => { const battle = game('offensive-mage'), caster = battle.knights[0], target = enemy(battle, 430, 324); actions(battle).fireAllyShot(caster, 0); assert.equal(battle.allyShots[0].radius, balance.mageBoltRadius); for (let i = 0; i < 15; i++) actions(battle).advanceAllyShots(50); assert.ok(target.hp < balance.slimeHp); const area = game('offensive-mage'); const center = enemy(area, 420), second = enemy(area, 450); area.player.x = 410; const friend = { ...area.knights[0], id: 90, x: 440, hp: 1000 }; area.knights.push(friend); const hp = friend.hp; actions(area).castMagicArea(area.knights[0], center); assert.ok(center.hp < balance.slimeHp && second.hp < balance.slimeHp); assert.ok(friend.hp < hp); assert.ok(area.player.hp < balance.playerHp); });
// 壁より手前では貫通し、壁の向こうには攻撃を通しません。
test('レーザーは敵味方を貫通し、壁までの全長を各人1回だけ攻撃する', () => { const battle = game('offensive-mage'), first = enemy(battle, 370), second = enemy(battle, 450), behind = enemy(battle, 580); const friend = { ...battle.knights[0], id: 99, x: 410, hp: 1000 }; battle.knights.push(friend); battle.room.walls.add('15,9'); actions(battle).castLaser(battle.knights[0], first); const damage = knightStats(1, balance, 'offensive-mage').attack * balance.mageLaserMultiplier; assert.equal(first.hp, balance.slimeHp - damage); assert.equal(second.hp, balance.slimeHp - damage); assert.equal(behind.hp, balance.slimeHp); assert.ok(friend.hp < 1000); assert.ok(battle.laserBeams[0].to.x < 480); });
// 全体攻撃強化は重複せず、期限切れで元の値に戻ります。
test('魔法使いの全体攻撃強化は主人公にも適用し、重複乗算しない', () => { const battle = game('offensive-mage', 8), base = battle.stats.attack; battle.step(50, idle); assert.equal(battle.stats.attack, Math.floor(base * balance.mageAttackBuffMultiplier)); const until = battle.partyAttackUntil; actions(battle).advanceAllySkills(battle.knights[0]); assert.equal(battle.partyAttackUntil, until); battle.elapsed = until; assert.equal(battle.stats.attack, base); });
// 通常攻撃から回復を外し、Lv.2のヒールでのみ回復することを確認します。
test('支援はLv.1では回復せず、Lv.2ヒールは回復力から単体回復する', () => { const battle = game('support-mage'); battle.player.x = 250; battle.player.hp = 10; battle.step(50, idle); assert.equal(battle.player.hp, 10); battle.knights[0].level = 2; battle.step(50, idle); const amount = knightStats(2, balance, 'support-mage').healing * balance.supportHealMultiplier; assert.equal(battle.player.hp, Math.min(balance.playerHp, 10 + amount)); assert.ok(battle.knights[0].skillReady[0] > battle.elapsed); });
// 蘇生は距離・壁・5秒待機を無視し、HPを全快にします。
test('支援の即蘇生は遠くの主人公を1フレームで全回復し、長いCDへ入る', () => { const battle = game('support-mage', 8); battle.player.x = 1100; battle.player.hp = 0; battle.room.walls.add('20,9'); battle.step(50, idle); assert.equal(battle.player.hp, battle.stats.maxHp); assert.equal(battle.result, 'playing'); assert.equal(battle.knights[0].skillReady[1] - battle.elapsed, balance.supportSkill2CooldownSeconds * 1000); });
// 全員再生は回復力を使い、死亡者を誤って起こしません。
test('全体再生は指定秒数だけ進み、停止中に時計は動かない', () => { const battle = game('support-mage', 13); battle.knights[0].skillReady[0] = 100000; battle.player.hp = 1; battle.step(50, idle); assert.ok(battle.partyRegen); const now = battle.elapsed; battle.paused = true; advance(battle, 30); assert.equal(battle.elapsed, now); battle.paused = false; advance(battle, balance.supportRegenDurationSeconds * 20); assert.equal(battle.partyRegen, undefined); assert.ok(battle.player.hp > 1); });
// 扇の本数を確認し、非貫通の矢で後ろの敵を巻き込まないようにします。
test('マルチショットは同時に扇形発射し、矢は最初の1体で消える', () => { const battle = game('archer', 4), member = battle.knights[0], target = enemy(battle, 480); member.attackReady = 100000; battle.step(50, idle); assert.equal(battle.attackWarnings.length, 1); advance(battle, Math.ceil(balance.areaAttackWarningMs / 50)); assert.equal(battle.allyShots.length, balance.archerMultiCount); assert.ok(battle.allyShots[0].angle < battle.allyShots.at(-1)!.angle); const single = game('archer'); const first = enemy(single, 430), second = enemy(single, 500); actions(single).fireAllyShot(single.knights[0], 0); for (let i = 0; i < 25; i++) actions(single).advanceAllyShots(50); assert.ok(first.hp < balance.slimeHp); assert.equal(second.hp, balance.slimeHp); });
// 長い溜め時間も切り詰めず、追尾は効果中の溜めから発射へ引き継ぎます。
test('スナイプは溜め時間に上限なく比例し、付与終了後も追尾を保持する', () => { const battle = game('archer', 8), member = battle.knights[0], target = enemy(battle, 550); member.snipe = { started: 0, homing: false }; member.homingUntil = 500; battle.elapsed = 400; actions(battle).advanceRangedSkills(member, target); assert.equal(member.snipe.homing, true); battle.elapsed = 12000; actions(battle).advanceRangedSkills(member, target); const shot = battle.allyShots[0]; assert.ok(shot.homing); assert.equal(shot.remaining, Infinity); assert.equal(shot.damage, knightStats(8, balance, 'archer').attack * (balance.archerSnipeBaseMultiplier + 12 * balance.archerSnipeBonusPerSecond)); });
// 追尾は敵へだけ向きを変え、途中の味方に触れれば消えます。
test('ホーミングは敵だけを追い、味方への接触で消滅する', () => { const battle = game('archer'), target = enemy(battle, 600); const friend = { ...battle.knights[0], id: 90, x: 400, hp: 1000 }; battle.knights.push(friend); actions(battle).fireAllyShot(battle.knights[0], 1, 1, true); actions(battle).advanceAllyShots(50); assert.equal(battle.allyShots[0].targetId, target.id); assert.equal(battle.allyShots[0].angle, 0); for (let i = 0; i < 20; i++) actions(battle).advanceAllyShots(50); assert.ok(friend.hp < 1000); assert.equal(battle.allyShots.length, 0); assert.equal(target.hp, balance.slimeHp); });
// 覚醒後の自動回避は、1回の回避につき矢を1本だけ追加します。
test('弓聖は危険を回避し、敵へ矢を1本返す', () => { const battle = game('archer', 15), member = battle.knights[0], target = enemy(battle, 500); member.skillReady = [100000, 100000, 100000]; member.attackReady = 100000; target.phase = 'warning'; target.until = 10000; target.blast = { x: member.x, y: member.y }; const before = member.x; battle.step(50, idle); assert.ok(member.x < before); assert.equal(battle.allyShots.length, 1); battle.step(50, idle); assert.equal(battle.allyShots.length, 1); assert.ok(knightStats(15, balance, 'offensive-mage').attack > knightStats(15, balance, 'archer').attack); assert.ok(knightStats(15, balance, 'support-mage').healing > knightStats(14, balance, 'support-mage').healing * 2); });
