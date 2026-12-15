// 発射前のFF回避と、既に発射した攻撃のFFを分けて確認します。
import { test } from 'node:test';
// 射線・移動・CDの変化を比較します。
import assert from 'node:assert/strict';
// 共通の危険予測を直接検査します。
import { friendlyFireRisk, type AttackShape } from '../ゲーム本体/味方への誤射の安全確認.ts';
// 実際の戦闘・配置・設定を使います。
import { Battle } from '../ゲーム本体/戦闘移動回復の中心処理.ts';
// 移動先が壁を抜けないことも調べます。
import { canStand, type Room } from '../ゲーム本体/Tiledマップの読み込みと検証.ts';
// ユーザーの調整と検査の条件を分けます。
import { defaultBalance } from '../ゲーム本体/ゲーム設定の読み込み確認.ts';
// 手動でスナイプの発射時点を検査するため、仲間の型を読みます。
import type { Knight } from '../ゲーム本体/仲間の初期状態と移動.ts';
// 前方に敵がいる、壁のない小部屋です。
const room = (): Room => ({ width: 40, height: 24, tileSize: 32, walls: new Set(), player: { x: 100, y: 304 }, slimes: [{ x: 540, y: 304 }], knights: [{ x: 300, y: 304, job: 'archer' }, { x: 400, y: 304, job: 'knight' }], randomSpawns: false });
// 敵と巻き込まれる仲間は動かず、射手だけ位置を変えます。
const balance = { ...defaultBalance, allyFFAllowedTargets: 0, knightSpeed: 0, archerSpeed: 175, mageSpeed: 155, slimeHp: 10000, slimeSpeed: 0, slimeTriggerRange: 1, slimeWarningMs: 10000 };
// 1フレームずつ動かします。
const idle = { x: 0, y: 0, aim: { x: 800, y: 304 }, attack: false, dodge: false };
// 共通の射線条件を用意します。
const shape: AttackShape = { kind: 'shot', range: 600, radius: 3, arc: 100, friendRadius: 10, enemyRadius: 12, margin: 5 };
// 単発矢と貫通攻撃では、敵の後ろの味方の扱いが異なります。
test('射線の味方を検知し、単発弾は敵で止まり、レーザーは後ろまで危険を検知する', () => { const data = room(), origin = { x: 300, y: 304 }, target = { x: 560, y: 304 }; assert.ok(friendlyFireRisk(data, origin, target, [{ x: 400, y: 304 }], [target], shape)); assert.equal(friendlyFireRisk(data, origin, target, [{ x: 650, y: 304 }], [target], shape), false); assert.ok(friendlyFireRisk(data, origin, target, [{ x: 650, y: 304 }], [target], { ...shape, kind: 'laser' })); data.walls.add('15,9'); assert.equal(friendlyFireRisk(data, origin, target, [{ x: 650, y: 304 }], [], { ...shape, kind: 'laser' }), false); });
// 円・近接扇・突進・マルチの端まで確認します。
test('円形魔法・近接・突進・マルチショットの外側の矢も巻き込みを検知する', () => { const data = room(), origin = { x: 300, y: 304 }, target = { x: 560, y: 304 }; assert.ok(friendlyFireRisk(data, origin, target, [{ x: 600, y: 304 }], [target], { ...shape, kind: 'area', radius: 96 })); assert.ok(friendlyFireRisk(data, origin, target, [{ x: 340, y: 310 }], [target], { ...shape, kind: 'melee', range: 78 })); assert.ok(friendlyFireRisk(data, origin, target, [{ x: 400, y: 304 }], [target], { ...shape, kind: 'charge', radius: 14 })); assert.ok(friendlyFireRisk(data, origin, target, [{ x: 400, y: 362 }], [target], { ...shape, kind: 'multi', count: 5, arc: 60 })); });
// 実際の射手が安全な横位置へ歩き、射線が空いたら攻撃を再開します。
test('弓使いはCDを消費せず横へ移り、味方を傷つけず敵へ攻撃を再開する', () => { const battle = new Battle(room(), balance); for (const member of battle.knights) member.rescued = true; battle.knights[1].attackReady = 100000; battle.step(50, idle); assert.equal(battle.allyShots.length, 0); assert.equal(battle.knights[0].attackReady, 0); assert.ok(battle.knights[0].ffMove); for (let i = 0; i < 70; i++) battle.step(50, idle); assert.ok(Math.abs(battle.knights[0].y - 304) > 5); assert.equal(battle.knights[1].hp, balance.knightHp); assert.ok(battle.slimes[0].hp < balance.slimeHp); assert.ok(canStand(battle.room, battle.knights[0].x, battle.knights[0].y, balance.playerRadius)); });
// 範囲攻撃を保留しても、味方が離れれば同じスキルを使えます。
test('円形魔法は味方が範囲内なら保留し、範囲外へ出た後に発動する', () => { const data = room(); data.knights = [{ x: 320, y: 304, job: 'offensive-mage' }, { x: 530, y: 304, job: 'knight' }]; const battle = new Battle(data, balance); battle.knights[0].rescued = true; battle.knights[0].level = 4; battle.knights[0].attackReady = 100000; battle.step(50, idle); assert.equal(battle.magicAreas.length, 0); assert.equal(battle.knights[0].skillReady[0], 0); battle.knights[1].x = 850; for (let i = 0; i < 30; i++) battle.step(50, idle); assert.ok(battle.knights[0].skillReady[0] > battle.elapsed); assert.ok(battle.slimes[0].hp < balance.slimeHp); });
// 溜め終わりでも射線に味方がいたら、追尾の権利と溜めを捨てません。
test('スナイプは危険時に溜めと追尾を保持し、射線が空くまでCDを使わない', () => { const battle = new Battle(room(), balance), member = battle.knights[0]; member.level = 8; member.rescued = true; member.snipe = { started: 0, homing: true }; battle.elapsed = 3000; const actions = battle as unknown as { advanceRangedSkills: (member: Knight, target: typeof battle.slimes[number]) => boolean }; actions.advanceRangedSkills(member, battle.slimes[0]); assert.ok(member.snipe); assert.equal(member.skillReady[1], 0); assert.equal(battle.allyShots.length, 0); battle.knights[1].y = 500; actions.advanceRangedSkills(member, battle.slimes[0]); assert.equal(member.snipe, undefined); assert.ok(battle.allyShots[0].homing); assert.ok(member.skillReady[1] > battle.elapsed); });
// 狭い通路で安全位置がなくても、無理に壁へ入ったり射撃したりしません。
test('狭い通路では壁を守り、危険な射撃を保留する', () => { const data = room(); for (let x = 0; x < data.width; x++) { data.walls.add(x + ',8'); data.walls.add(x + ',10'); } const battle = new Battle(data, balance); battle.knights[0].rescued = true; for (let i = 0; i < 10; i++) battle.step(50, idle); assert.equal(battle.allyShots.length, 0); assert.equal(battle.knights[1].hp, balance.knightHp); assert.ok(canStand(data, battle.knights[0].x, battle.knights[0].y, balance.playerRadius)); });
