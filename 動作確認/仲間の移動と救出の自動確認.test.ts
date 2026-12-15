// 自動で組み立てた画像名も共通の対応表で日本語名へ統一します。
import {imagePath} from '../ゲーム本体/画像の日本語パスを解決する.ts';
// 仲間の救出・追従・攻撃対象と、敵味方に当たる攻撃を検査します。
import { test } from 'node:test';
// 救出状態やHP、壁の通過を比較します。
import assert from 'node:assert/strict';
// 本番と同じ戦闘本体を動かします。
import { Battle } from '../ゲーム本体/戦闘移動回復の中心処理.ts';
// 既存の設定やマップ検証を使い、実ファイルは書き換えません。
import { defaultBalance, parseBalance } from '../ゲーム本体/ゲーム設定の読み込み確認.ts';
// Tiledからの配置と、移動先が床かを確認します。
import { parseRoom, canStand, type Room } from '../ゲーム本体/Tiledマップの読み込みと検証.ts';
// タイルセットだけを検査用コピーへ受け継ぎます。
import fs from 'node:fs';
// 敵の攻撃を遅らせ、騎士のルールを独立して確かめます。
const balance = { ...defaultBalance, allyFFAllowedTargets: 0, knightRescueTiles: 2, knightRoamTiles: 10, knightHp: 160, knightAttack: 18, knightDefense: 4, knightSpeed: 165, slimeWarningMs: 10000, slimeSpeed: 1, criticalChancePercent:0,warriorCriticalBonusPercent:0, potionDropPercent: 0 };
// 壁のない検査用マップに騎士を1体だけ置きます。
const room = (): Room => ({ width: 40, height: 24, tileSize: 32, walls: new Set(), player: { x: 400, y: 304 }, slimes: [], knights: [{ x: 500, y: 304 }], randomSpawns: false });
// プレイヤーは移動・攻撃せず、仲間の行動だけを観察します。
const idle = { x: 0, y: 0, aim: { x: 600, y: 304 }, attack: false, dodge: false };
// 短いフレームを繰り返し、一時停止の影響も同じ処理で確認します。
function advance(game: Battle, frames: number) { for (let i = 0; i < frames; i++) game.step(50, idle); }
// 救出は1回限りのきっかけで、後から2マスを離れても失効しません。
test('未救出は静止し、2マス境界で救出、その後は10マスを超えると追従する', () => {
  // 65ピクセルでは何もせず、64ピクセルちょうどで仲間になります。
  const game = new Battle(room(), balance, () => 0); const knight = game.knights[0]; advance(game, 5); assert.equal(knight.rescued, false); assert.equal(knight.x, 500); game.player.x = 435; game.step(50, idle); assert.equal(knight.rescued, false); game.player.x = 436; game.step(50, idle); assert.equal(knight.rescued, true);
  // 救出後に大きく離れても待機に戻らず、プレイヤーを追います。
  game.player.x = 1100; const before = knight.x; advance(game, 20); assert.equal(knight.rescued, true); assert.ok(knight.x > before); assert.equal(knight.targetId, undefined);
  // 一時停止中は仲間の移動と時計も止まります。
  game.paused = true; const state = JSON.stringify(game); advance(game, 20); assert.equal(JSON.stringify(game), state);
});
// 壁を挟んで離れた場合も、空いている通路を使います。
test('救出後の追従は壁を通り抜けず、離れた仲間は道を探す', () => {
  // 縦の壁は下端だけ空け、回り道が必要な形にします。
  const data = room(); data.height = 18; data.player = { x: 800, y: 304 }; data.knights = [{ x: 400, y: 304 }]; for (let y = 0; y < 17; y++) data.walls.add(`15,${y}`); const game = new Battle(data, balance, () => 0.5); game.knights[0].rescued = true;
  // 毎フレーム、騎士が壁に入っていないことを確かめます。
  for (let i = 0; i < 400; i++) { game.step(50, idle); assert.ok(canStand(data, game.knights[0].x, game.knights[0].y, balance.playerRadius)); }
  // 最終的に壁の反対側へ回り込みます。
  assert.ok(game.knights[0].x > 480); assert.equal(game.knights[0].rescued, true);
});
// 仲間を狙うことと、敵狙いの攻撃が仲間へ当たることを区別します。
test('騎士は巻き込みを予測して保留するが、発動後の攻撃にはFFが残る', () => {
  // 敵がいなければ、プレイヤーの近くでも攻撃しません。
  const peaceful = room(); peaceful.player = { x: 300, y: 300 }; peaceful.knights = [{ x: 260, y: 300 }]; const idleGame = new Battle(peaceful, balance, () => 0); advance(idleGame, 30); assert.equal(idleGame.player.hp, balance.playerHp); assert.equal(idleGame.knights[0].targetId, undefined); assert.equal(idleGame.knights[0].slashUntil, 0);
  // 敵へ向かう扇にプレイヤーと別の騎士を入れます。
  const battleRoom = { ...peaceful, slimes: [{ x: 320, y: 300 }], knights: [{ x: 260, y: 300 }, { x: 285, y: 300 }] }; const game = new Battle(battleRoom, { ...balance, slimeHp: 1000 }, () => 0); game.step(50, idle);
  // 狙いは敵番号ですが、安全確認で通常攻撃を保留します。
  assert.equal(game.player.hp, balance.playerHp); assert.equal(game.knights[1].hp, balance.knightHp);
  // 発動済みの攻撃の判定自体は残し、後から味方が入った状況を再現します。
  (game as unknown as { allyMelee: (member: typeof game.knights[number], angle: number, power: number) => void }).allyMelee(game.knights[0], 0, balance.knightAttack);
  assert.equal(game.knights[0].targetId, game.slimes[0].id); assert.ok(game.slimes[0].hp < 1000); assert.ok(game.player.hp < balance.playerHp); assert.ok(game.knights[1].hp < balance.knightHp); assert.ok(game.combatTexts.some(text => text.text.startsWith('FF')));
});
// プレイヤーの3種類の攻撃も、射線へ入った仲間に当たります。
test('通常攻撃・飛ぶ斬撃・必殺斬りで味方にも当たり、壁越しでは防ぐ', () => {
  // 味方を近い右側に置き、各攻撃を別々の戦闘で試します。
  for (const skill of [undefined, 1, 3] as const) { const data = room(); data.player = { x: 240, y: 300 }; data.knights = [{ x: 280, y: 300 }]; const game = new Battle(data, { ...balance, knightHp: 1000, knightSpeed: 0 }, () => 0); game.player.level = 15; game.step(50, { ...idle, aim: { x: 400, y: 300 }, attack: !skill, skill }); advance(game, 20); assert.ok(game.knights[0].hp < 1000); }
  // 壁に遮られた騎士には剣の扇が当たりません。
  const blocked = room(); blocked.player = { x: 240, y: 300 }; blocked.knights = [{ x: 300, y: 300 }]; blocked.walls.add('8,9'); const game = new Battle(blocked, balance); game.step(50, { ...idle, attack: true }); assert.equal(game.knights[0].hp, balance.knightHp);
});
// 敵同士の誤爆と、敵の矢による味方の被弾を確認します。
test('敵の矢と範囲攻撃は騎士や他の敵にも当たり、自分には当たらない', () => {
  // 矢の間へ未救出の騎士を置き、プレイヤーより先に受け止めさせます。
  const data = room(); data.player = { x: 400, y: 300 }; data.knights = [{ x: 500, y: 300 }]; data.slimes = [{ x: 600, y: 300 }]; const game = new Battle(data, balance); game.slimes[0].skeleton = true; game.arrows.push({ x: 600, y: 300, angle: Math.PI, remaining: 400, ownerId: game.slimes[0].id }); advance(game, 20); assert.ok(game.knights[0].hp < balance.knightHp); assert.equal(game.player.hp, balance.playerHp); assert.equal(game.slimes[0].hp, balance.slimeHp);
  // 別の敵を手前に置く場合は、その敵へ矢が当たります。
  const other = new Battle({ ...data, knights: [], slimes: [{ x: 600, y: 300 }, { x: 500, y: 300 }] }, { ...balance, slimeHp: 1000 }); other.arrows.push({ x: 600, y: 300, angle: Math.PI, remaining: 400, ownerId: other.slimes[0].id }); advance(other, 20); assert.equal(other.slimes[0].hp, 1000); assert.ok(other.slimes[1].hp < 1000); assert.equal(other.player.experience, 0);
  // 同じ円へ別の敵と騎士を置いても、攻撃者本人は傷つきません。
  const area = new Battle({ ...room(), player: { x: 360, y: 300 }, knights: [{ x: 460, y: 300 }], slimes: [{ x: 480, y: 300 }, { x: 510, y: 300 }] }, { ...balance, slimeHp: 1000, slimeBlastRadius: 150 }); area.slimes[0].phase = 'warning'; area.slimes[0].until = 0; area.step(50, idle); assert.equal(area.slimes[0].hp, 1000); assert.ok(area.slimes[1].hp < 1000); assert.ok(area.knights[0].hp < balance.knightHp);
});
// 救出した仲間だけを持ち越し、死亡状態や再挑戦を区別します。
test('救出済みの仲間はHPを保って次の階層へ移り、死亡した仲間は動かない', () => {
  // 1体目だけ仲間にし、2体目は救出前として残します。
  const data = room(); data.knights = [{ x: 440, y: 304 }, { x: 700, y: 304 }]; const game = new Battle(data, balance); game.step(50, idle); const id = game.knights[0].id; game.knights[0].hp = 0; advance(game, 5); const position = { x: game.knights[0].x, y: game.knights[0].y }; advance(game, 10); assert.equal(game.knights[0].x, position.x); assert.equal(game.knights[0].y, position.y);
  // 地形切り替えで未救出の騎士を連れ去らず、死亡も回復しません。
  game.enterRoom({ ...room(), knights: [] }); assert.equal(game.knights.length, 1); assert.equal(game.knights[0].id, id); assert.equal(game.knights[0].hp, 0); assert.ok(canStand(game.room, game.knights[0].x, game.knights[0].y, balance.playerRadius)); assert.equal(new Battle(data, balance).knights[0].rescued, false);
});
// Tiledの実際の読み取り規則と、騎士用設定の入力ミスを検査します。
test('Spawnsのknight点を読み、壁内や不正な騎士設定を拒否する', () => {
  // ユーザーのマップではなく、検査用の床へknight点を追加します。
  const source = JSON.parse(fs.readFileSync(imagePath(new URL('../public/マップ/第1層洞窟のマップ.tmj', import.meta.url)), 'utf8')); source.width = 20; source.height = 12; source.layers = [{ name: 'Ground', type: 'tilelayer', width: 20, height: 12, data: Array(240).fill(1) }, { name: 'Walls', type: 'tilelayer', width: 20, height: 12, data: Array(240).fill(0) }, { name: 'Spawns', type: 'objectgroup', objects: [{ name: 'player', point: true, x: 240, y: 240 }, { name: 'knight', point: true, x: 304, y: 240 }] }]; assert.deepEqual(parseRoom(source).knights, [{ x: 304, y: 240, job: 'knight' }]); source.layers[1].data[7 * 20 + 9] = 2; assert.throws(() => parseRoom(source), /出現位置/);
  // 0防御は許可しますが、救出より狭い行動範囲や極端な角度は拒否します。
  assert.equal(parseBalance({ ...balance, knightDefense: 0 }).knightDefense, 0); for (const invalid of [{ knightRoamTiles: 1 }, { knightAttackArc: 181 }, { knightAttackCooldownMs: 1 }]) assert.throws(() => parseBalance({ ...balance, ...invalid }));
});

// 主人公が生きている間も、近い騎士を敵が選ぶことを確認します。
test('スライム・スケルトン・ボスは生存中の近い騎士を狙う', () => {
  // 仲間の移動と攻撃を止め、敵の照準とダメージだけを調べます。
  for (const kind of ['slime', 'skeleton', 'boss']) { const game = new Battle({ ...room(), knights: [{ x: 550, y: 304 }], slimes: [{ x: 600, y: 304 }] }, { ...balance, knightSpeed: 0, slimeWarningMs: 100, bossWarningMs: 100, skeletonWarningMs: 100, slimeBlastRadius: 60, bossBlastRadius: 60 }); const knight = game.knights[0], enemy = game.slimes[0]; knight.rescued = true; knight.attackReady = 100000; enemy.skeleton = kind === 'skeleton'; enemy.boss = kind === 'boss'; game.step(50, idle); assert.equal(enemy.phase, 'warning'); if (kind !== 'slime') assert.deepEqual(enemy.blast, { x: knight.x, y: knight.y }); advance(game, 20); assert.ok(knight.hp < balance.knightHp, kind); assert.equal(game.player.hp, game.balance.playerHp, kind); }
});
// 未救出や死亡状態は攻撃対象にせず、見える生存者へ向かいます。
test('敵は未救出・死亡した騎士を狙わず、壁越しの騎士より見える主人公を優先する', () => {
  // 近い騎士が対象外なら、遠い主人公を弓で狙います。
  for (const state of ['unrescued', 'dead', 'wall']) { const data = room(); data.slimes = [{ x: 600, y: 304 }]; data.knights = [{ x: 600, y: 368 }]; if (state === 'wall') data.walls.add('18,10'); const game = new Battle(data, { ...balance, knightSpeed: 0 }); game.knights[0].rescued = state !== 'unrescued'; if (state === 'dead') game.knights[0].hp = 0; game.slimes[0].skeleton = true; game.step(50, idle); assert.equal(game.slimes[0].phase, 'warning', state); assert.deepEqual(game.slimes[0].blast, { x: game.player.x, y: game.player.y }, state); }
});
