// 範囲技の予告・退避・FF許容人数を本番と同じ処理で確認します。
import { test } from 'node:test';
// 時間と人数の境界を比較します。
import assert from 'node:assert/strict';
// 戦闘モデルと設定を使います。
import { Battle } from '../ゲーム本体/戦闘移動回復の中心処理.ts';
// 実際のバランスを変更せず、検査用の値を固定します。
import { defaultBalance } from '../ゲーム本体/ゲーム設定の読み込み確認.ts';
// 敵が動かず、円形魔法の中心に仲間がいる部屋を作ります。
function game(friendCount = 1, friendSpeed = 155) { const b = { ...defaultBalance, areaAttackWarningMs: 800, allyFFAllowedTargets: 2, slimeHp: 10000, slimeSpeed: 0, slimeTriggerRange: 1, mageSpeed: 155, knightSpeed: friendSpeed }; const result = new Battle({ width: 40, height: 24, tileSize: 32, walls: new Set(), player: { x: 200, y: 304 }, knights: [{ x: 320, y: 304, job: 'offensive-mage' }, ...Array.from({ length: friendCount }, (_, i) => ({ x: 540 + i * 15, y: 304, job: 'knight' as const }))], slimes: [{ x: 540, y: 304 }], randomSpawns: false }, b); for (const member of result.knights) { member.rescued = true; member.attackReady = 100000; } result.knights[0].level = 4; return result; }
// 主人公は動かさず仲間の反応を見ます。
const idle = { x: 0, y: 0, aim: { x: 700, y: 304 }, attack: false, dodge: false };
// 50msずつ予告時間を進めます。
function advance(battle: Battle, frames: number) { for (let i = 0; i < frames; i++) battle.step(50, idle); }
// 許容人数は発動可否の目安で、実際のFFを無効化しません。
test('2人までなら予告を開始し、3人では位置変更して保留する', () => { for (const count of [1, 2]) { const battle = game(count); battle.step(50, idle); assert.equal(battle.attackWarnings.length, 1); assert.equal(battle.slimes[0].hp, battle.balance.slimeHp); } const crowded = game(3); crowded.step(50, idle); assert.equal(crowded.attackWarnings.length, 0); assert.equal(crowded.knights[0].skillReady[0], 0); });
// 回避できる味方には時間を与え、敵への攻撃は止めないことを確認します。
test('円形魔法は0.8秒後に発動し、仲間は範囲外へ退避してHPを保つ', () => { const battle = game(), member = battle.knights[1], before = { x: member.x, y: member.y }; battle.step(50, idle); advance(battle, 15); assert.equal(battle.slimes[0].hp, battle.balance.slimeHp); assert.ok(Math.hypot(member.x - before.x, member.y - before.y) > 20); battle.step(50, idle); assert.ok(battle.slimes[0].hp < battle.balance.slimeHp); assert.equal(member.hp, battle.balance.knightHp); assert.equal(battle.attackWarnings.length, 0); const hp = battle.slimes[0].hp; advance(battle, 2); assert.equal(battle.slimes[0].hp, hp); });
// 逃げ道や移動能力がなければ、予告があってもFFは成立します。
test('退避できない仲間は発動時にFFを受ける', () => { const battle = game(1, 0); battle.step(50, idle); advance(battle, 16); assert.ok(battle.knights[1].hp < battle.balance.knightHp); assert.ok(battle.combatTexts.some(text => text.text.startsWith('FF'))); });
// メニュー中の予告時間と、死亡・階層移動による取り消しを確認します。
test('停止中は予告が凍結し、術者死亡や階層移動で取り消す', () => { const battle = game(); battle.step(50, idle); const now = battle.elapsed; battle.paused = true; advance(battle, 30); assert.equal(battle.elapsed, now); assert.equal(battle.attackWarnings.length, 1); battle.paused = false; battle.knights[0].hp = 0; advance(battle, 20); assert.equal(battle.slimes[0].hp, battle.balance.slimeHp); const next = game(); next.step(50, idle); next.enterRoom({ width: 40, height: 24, tileSize: 32, walls: new Set(), player: { x: 200, y: 304 }, slimes: [], randomSpawns: false }); assert.equal(next.attackWarnings.length, 0); });
// 手動の戦士3も位置と向きを固定して予告し、通常攻撃は即時のままです。
test('戦士3の扇は予告地点に固定し、発動前にダメージを与えない', () => { const battle = new Battle({ width: 40, height: 24, tileSize: 32, walls: new Set(), player: { x: 400, y: 304 }, slimes: [{ x: 500, y: 304 }], randomSpawns: false }, { ...defaultBalance, areaAttackWarningMs: 800, slimeHp: 10000, slimeSpeed: 0, slimeTriggerRange: 1 }); battle.player.level = 13; battle.step(50, { ...idle, skill: 3 }); assert.equal(battle.slimes[0].hp, 10000); assert.equal(battle.attackWarnings[0].ownerId, 'player'); battle.player.x = 800; advance(battle, 16); assert.ok(battle.slimes[0].hp < 10000); assert.equal(battle.fan?.x, 400); const normal = new Battle({ width: 30, height: 18, tileSize: 32, walls: new Set(), player: { x: 400, y: 304 }, slimes: [{ x: 450, y: 304 }], randomSpawns: false }, defaultBalance); normal.step(50, { ...idle, attack: true }); assert.equal(normal.attackWarnings.length, 0); assert.ok(normal.slimes[0].hp < defaultBalance.slimeHp); });
