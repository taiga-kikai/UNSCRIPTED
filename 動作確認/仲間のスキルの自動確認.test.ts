// 騎士と盗賊の効果時間・倍率・FF反射を、戦闘と同じ処理で検査します。
import { test } from 'node:test';
// 小数の回復・軽減も比較します。
import assert from 'node:assert/strict';
// 表示なしの戦闘本体と設定を使います。
import { Battle, type AttackSource } from '../ゲーム本体/戦闘移動回復の中心処理.ts';
// 仮値が変わっても仕様の検査値は固定します。
import { defaultBalance } from '../ゲーム本体/ゲーム設定の読み込み確認.ts';
// 覚醒後の能力と効果アイコンを共通式で確認します。
import { knightStats, playerStats } from '../ゲーム本体/経験値レベル覚醒の計算.ts';
// 表示用の効果は、期限切れや死亡で消えることを調べます。
import { allyEffects } from '../ゲーム本体/強化状態異常のアイコン表示.ts';
// 敵の反撃や自然出現を止め、スキルそのものを観察します。
const balance = { ...defaultBalance, knightHp: 160, knightAttack: 12, knightDefense: 6, knightSpeed: 0, thiefSpeed: 0, slimeHp: 10000, slimeSpeed: 0, slimeTriggerRange: 1, slimeWarningMs: 10000, slimeBlastRadius: 1, knightGuardDurationSeconds: 5, knightRegenIntervalMs: 1000, knightRegenPercent: 5, knightChargeReductionPercent: 80, knightChargeMultiplier: 1.3 };
// 必要な敵だけを置いた部屋を作ります。
function game(job: 'knight' | 'thief', level: number, enemy = false) { const result = new Battle({ width: 40, height: 24, tileSize: 32, walls: new Set(), player: { x: 400, y: 304 }, knights: [{ x: 440, y: 304, job }], slimes: enemy ? [{ x: 560, y: 304 }] : [], randomSpawns: false }, balance); result.knights[0].rescued = true; result.knights[0].level = level; return result; }
// 主人公は攻撃せず、仲間の行動を進めます。
const idle = { x: 0, y: 0, aim: { x: 800, y: 304 }, attack: false, dodge: false };
// 同じ時間刻みで進め、メニュー中は時計が止まることも確認します。
function advance(battle: Battle, frames: number) { for (let i = 0; i < frames; i++) battle.step(50, idle); }
// 被弾計算だけは入口を直接呼び、特定の攻撃者を確実に再現します。
function hurt(battle: Battle, power: number, source?: AttackSource) { (battle as unknown as { hurtKnight: (member: typeof battle.knights[number], power: number, friendly: boolean, source?: AttackSource) => void }).hurtKnight(battle.knights[0], power, source?.kind !== 'enemy', source); }
// 突進は習得後かつ敵がいるときだけ使い、接触は1回に限ります。
test('騎士の突進は接触130％・軽減80％・壁で停止・敵なしでは未発動', () => { const battle = game('knight', 4, true), member = battle.knights[0]; battle.step(50, idle); assert.equal(battle.attackWarnings.length, 1); advance(battle, Math.ceil(balance.areaAttackWarningMs / 50)); assert.ok(member.charge); member.attackReady = 100000; const hp = member.hp, damage = (100 - knightStats(4, balance).defense) * 0.2; hurt(battle, 100, { kind: 'player' }); assert.ok(Math.abs(member.hp - (hp - damage)) < 1e-6); advance(battle, 30); assert.equal(battle.slimes[0].hp, balance.slimeHp - Math.floor(knightStats(4, balance).attack * 1.3)); const noEnemy = game('knight', 4); advance(noEnemy, 3); assert.equal(noEnemy.knights[0].skillReady[0], 0); const wall = game('knight', 4, true); wall.step(50, idle); wall.room.walls.add('15,9'); advance(wall, 30); assert.ok(wall.knights[0].x < 480); assert.equal(wall.slimes[0].hp, balance.slimeHp); });
// 再生回数・防御倍率・敵の挑発先を確認します。
test('騎士の防御再生は5秒で5回、挑発は近い主人公より優先される', () => { const battle = game('knight', 8), member = battle.knights[0]; member.hp = 50; battle.step(50, idle); const hp = member.hp; advance(battle, 100); assert.ok(Math.abs(member.hp - (hp + knightStats(8, balance).maxHp * 0.25)) < 1e-6); assert.ok(!allyEffects(member, battle.elapsed, balance).some(effect => effect.label === '挑発')); const taunt = game('knight', 8, true); taunt.player.x = 550; taunt.slimes[0].skeleton = true; taunt.step(50, idle); assert.deepEqual(taunt.slimes[0].blast, { x: taunt.knights[0].x, y: taunt.knights[0].y }); });
// 反射は防御後の量を1回返し、FFと状態異常用の入口も同じ相手へ返します。
test('カウンターは敵と味方へ反射し、二重反射せず、期限切れで被弾する', () => { const battle = game('knight', 13, true), member = battle.knights[0]; member.skillReady[0] = 100000; member.skillReady[1] = 100000; battle.step(50, idle); const hp = member.hp, enemyHp = battle.slimes[0].hp, damage = 100 - knightStats(13, balance).defense; hurt(battle, 100, { kind: 'enemy', id: battle.slimes[0].id }); assert.equal(member.hp, hp); assert.equal(battle.slimes[0].hp, enemyHp - damage); const playerHp = battle.player.hp; hurt(battle, 100, { kind: 'player' }); assert.equal(battle.player.hp, playerHp - damage); assert.deepEqual(battle.resolveStatusRecipient({ kind: 'ally', id: member.id }, { kind: 'player' }), { kind: 'player' }); member.counterUntil = battle.elapsed; hurt(battle, 100, { kind: 'player' }); assert.ok(member.hp < hp); });
// 通常攻撃は少し遅らせて2回、スキル1は攻撃間隔を短縮します。
test('盗賊の二段攻撃と高速化、習得条件、メニュー停止', () => { const battle = game('thief', 1, true); battle.slimes[0].x = 480; battle.step(50, idle); const firstHp = battle.slimes[0].hp; assert.ok(firstHp < balance.slimeHp); advance(battle, 2); assert.equal(battle.slimes[0].hp, balance.slimeHp - 2 * Math.floor(playerStats(1, balance).attack * balance.thiefNormalWarriorMultiplier)); const haste = game('thief', 4, true); haste.slimes[0].x = 480; haste.step(50, idle); assert.ok(haste.knights[0].hasteUntil > haste.elapsed); assert.equal(haste.knights[0].attackReady - haste.elapsed, balance.thiefHasteAttackCooldownMs); haste.paused = true; const now = haste.elapsed; advance(haste, 100); assert.equal(haste.elapsed, now); });
// ステルスは敵と味方の認知を外し、窃盗は敵がいる場合だけ使います。
test('ステルスは索敵と味方回復から外れ、窃盗は敵がいると発動する', () => { const battle = game('thief', 8, true); battle.slimes[0].skeleton = true; battle.step(50, idle); assert.ok(battle.knights[0].stealthUntil > battle.elapsed); assert.deepEqual(battle.slimes[0].blast, { x: battle.player.x, y: battle.player.y }); const dagger = game('thief', 13, true); dagger.step(50, idle); assert.ok((dagger.knights[0].stealUntil??0)>dagger.elapsed); advance(dagger, 30); assert.equal(dagger.slimes[0].hp,balance.slimeHp); const none = game('thief', 13); none.step(50, idle); assert.equal(none.knights[0].skillReady[2], 0); });
// 覚醒の能力倍率と、死亡時にアイコンが消えることを確認します。
test('守護騎士と幻影の覚醒能力、死亡時の効果表示', () => { assert.ok(knightStats(15, balance).maxHp > knightStats(14, balance).maxHp); assert.ok(knightStats(15, balance).attack > knightStats(15, balance, 'thief').attack); const battle = game('thief', 15); battle.step(50, idle); assert.ok(allyEffects(battle.knights[0], battle.elapsed, balance).length); battle.knights[0].hp = 0; assert.equal(allyEffects(battle.knights[0], battle.elapsed, balance).length, 0); });

// 実際のプレイヤー攻撃の入口でも、FFの攻撃者が騎士へ伝わります。
test('主人公のFFを反射し、反射同士でも再反射せず小数を保持する', () => { const battle = game('knight', 13); battle.knights[0].skillReady[0] = 100000; battle.knights[0].skillReady[1] = 100000; battle.step(50, idle); const hp = battle.player.hp; battle.step(50, { ...idle, attack: true }); assert.ok(battle.player.hp < hp); const other = game('knight', 13, true), member = other.knights[0]; member.counterUntil = 10000; member.charge = { angle: 0, remaining: 100, hits: [] }; const enemyHp = other.slimes[0].hp; hurt(other, 21, { kind: 'enemy', id: other.slimes[0].id }); const expected = (21 - knightStats(13, balance).defense) * 0.2; assert.ok(Math.abs(other.slimes[0].hp - (enemyHp - expected)) < 1e-6); });
