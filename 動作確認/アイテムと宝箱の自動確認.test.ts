// 自動で組み立てた画像名も共通の対応表で日本語名へ統一します。
import {imagePath} from '../ゲーム本体/画像の日本語パスを解決する.ts';
// バランス変更から挙動の検査を独立させるため、戦士の比較用能力はHP100・攻撃16へ固定します。
// 薬と宝箱は描画に頼らず、実際の戦闘処理で検査します。
import { test } from 'node:test';
// 期待する個数・HP・エラーを比較します。
import assert from 'node:assert/strict';
// 実行中の戦闘と、外部JSONの読み込み検証です。
import { Battle } from '../ゲーム本体/戦闘移動回復の中心処理.ts';
// 数値とマップの検証は本番と同じ処理を使います。
import { defaultBalance, parseBalance } from '../ゲーム本体/ゲーム設定の読み込み確認.ts';
// 部屋の型と、床の判定を読み込みます。
import { parseRoom, canStand, type Room } from '../ゲーム本体/Tiledマップの読み込みと検証.ts';
// タイルセットだけを使い、ユーザーの地形には依存しません。
import fs from 'node:fs';
// 何もしない入力を、Q・Eの検査に応じて上書きします。
const idle = { x: 0, y: 0, aim: { x: 250, y: 240 }, attack: false, dodge: false };
// 敵のいない小部屋へ、近くの宝箱を1個置きます。
const room = (): Room => ({ width: 20, height: 12, tileSize: 32, walls: new Set(), player: { x: 240, y: 240 }, slimes: [], randomSpawns: false, chests: [{ x: 272, y: 240 }] });
// 仮案の値で固定し、ユーザーが今後設定を調整しても検査の意味を保ちます。
const balance = { ...defaultBalance,playerHp:100,attackDamage:16,warriorCriticalBonusPercent:0,playerDefense:2,mimicChestPercent:0, potionStartCount: 1, potionMaxCount: 3, potionHealPercent: 30, potionDropCount: 1, chestInteractRange: 64, potionPickupRange: 32 };
// 初期数・消費・満タン・停止・死亡を検査します。
test('Qは現在の最大HPの30%回復し、満タンや0個なら消費せず、停止と死亡後は使えない', () => {
  // 最大HP108なら回復量32.4で、余分に回復しません。
  const game = new Battle(room(), balance,()=>0); game.player.level = 2; game.player.hp = 40; game.step(16, { ...idle, potion: true }); assert.ok(Math.abs(game.player.hp - 72.4) < 0.00001); assert.equal(game.potionCount, 0);
  // 使い切った後は追加で回復できません。
  game.step(16, { ...idle, potion: true }); assert.ok(Math.abs(game.player.hp - 72.4) < 0.00001);
  // 自分が80％より多く、渡せる仲間もいなければ消費しません。
  const full = new Battle(room(), balance,()=>0); full.step(16, { ...idle, potion: true }); assert.equal(full.potionCount, 1); full.player.hp--; full.step(16, { ...idle, potion: true }); assert.equal(full.player.hp, full.stats.maxHp - 1); assert.equal(full.potionCount, 1);
  // メニュー停止中は、薬も宝箱も触れません。
  const paused = new Battle(room(), balance,()=>0); paused.player.hp = 40; paused.paused = true; paused.step(16, { ...idle, potion: true, interact: true }); assert.equal(paused.player.hp, 40); assert.equal(paused.potionCount, 1); assert.equal(paused.chests[0].opened, false);
  // HP0から復活しないことを確認します。
  const dead = new Battle(room(), balance,()=>0); dead.player.hp = 0; dead.step(16, { ...idle, potion: true }); assert.equal(dead.player.hp, 0); assert.equal(dead.potionCount, 1); assert.equal(dead.result, 'lost');
});
// 開封と拾得を分け、上限時の取りこぼしと増殖を防ぎます。
test('Eは一度だけ剣を出し、薬は増やさず、壁越しと遠距離では開けない', () => {
  // 薬が満杯でも装備は拾え、宝箱から薬は増えません。
  const game = new Battle(room(), balance,()=>0); game.potionCount = 3; game.step(16, { ...idle, interact: true }); assert.equal(game.chests[0].opened, true); assert.equal(game.swordCount, 1); assert.equal(game.potionCount, 3);
  // Eを再度押しても剣は増えません。
  game.step(16, { ...idle, interact: true }); assert.equal(game.swordCount, 1);
  // 使った薬は宝箱から補充されず、装備と消耗品を分けます。
  game.player.hp = 40; game.step(16, { ...idle, potion: true }); assert.equal(game.potionCount, 2); assert.equal(game.drops.length, 0);
  // 距離が離れていれば箱は開きません。
  const far = new Battle(room(), balance,()=>0); far.player.x = 80; far.step(16, { ...idle, interact: true }); assert.equal(far.chests[0].opened, false);
  // 途中の壁で、Eと自動取得の両方を止めます。
  const blockedRoom = room(); blockedRoom.player.x = 208; blockedRoom.walls.add('7,7'); blockedRoom.potions = [{ x: 272, y: 240 }]; const blocked = new Battle(blockedRoom, { ...balance, potionPickupRange: 100 }); blocked.step(16, { ...idle, interact: true }); assert.equal(blocked.chests[0].opened, false); assert.equal(blocked.potionCount, 1); assert.equal(blocked.drops.length, 1);
  // 階層移動では薬の個数を保持し、再挑戦では開始個数から作ります。
  game.enterRoom({ ...room(), chests: [] }); assert.equal(game.potionCount, 2); assert.equal(game.swordCount, 1); assert.equal(game.drops.length, 0); assert.equal(new Battle(room(), balance).potionCount, 1);
});
// 配布の絵をGroundへ塗る方式と、点で置く方式を検査します。
test('Tiledの宝箱は通れるGround判定で、Items点とも重複せず、不正設定を拒否する', () => {
  // 地形を検査用の平らな小部屋へ置き換えます。
  const source = JSON.parse(fs.readFileSync(imagePath(new URL('../public/マップ/第1層洞窟のマップ.tmj', import.meta.url)), 'utf8')); const width = 20, height = 12; source.width = width; source.height = height; source.layers = [{ name: 'Ground', type: 'tilelayer', width, height, data: Array(width * height).fill(1) }, { name: 'Walls', type: 'tilelayer', width, height, data: Array(width * height).fill(0) }, { name: 'Spawns', type: 'objectgroup', objects: [{ name: 'player', point: true, x: 240, y: 240 }] }, { name: 'Items', type: 'objectgroup', objects: [{ name: 'chest', point: true, x: 272, y: 240 }, { name: 'potion', point: true, x: 304, y: 240 }] }];
  // 点と絵が同じマスでも宝箱は1個です。
  source.layers[0].data[7 * width + 8] = 72; let parsed = parseRoom(source); assert.equal(parsed.chests?.length, 1); assert.equal(parsed.potions?.length, 1); assert.ok(canStand(parsed, 272, 240, 10));
  // ユーザーが追加した洞窟の20番も、同じ宝箱として認識します。
  source.layers[0].data[7 * width + 8] = 20; parsed = parseRoom(source); assert.equal(parsed.chests?.length, 1); assert.ok(canStand(parsed, 272, 240, 10));
  // 旧Walls配置も通れる箱として読み取ります。
  source.layers[0].data[7 * width + 8] = 0; source.layers[1].data[7 * width + 8] = 72; parsed = parseRoom(source); assert.equal(parsed.chests?.length, 1); assert.ok(canStand(parsed, 272, 240, 10));
  // 箱を実際の壁へ重ねると、修正できる理由を示します。
  source.layers[2].objects[0].x = 200; source.layers[1].data[7 * width + 8] = 2; assert.throws(() => parseRoom(source), /Items/);
  // 開始0個は正当な設定ですが、上限超えや小数個数は拒否します。
  assert.equal(parseBalance({ ...balance, potionStartCount: 0 }).potionStartCount, 0); for (const invalid of [{ potionStartCount: 4 }, { potionMaxCount: 1.5 }, { potionHealPercent: 101 }, { potionDropCount: 0 }]) assert.throws(() => parseBalance({ ...balance, ...invalid }));
});
// 薬の満杯時には余った分を残し、使った後で拾えることを維持します。
test('地面の薬は満杯なら残り、使用後に空いた個数だけ取得する', () => {
  // 取得距離内へ薬を置いて、満杯では消えないことを確認します。
  const game = new Battle({ ...room(), potions: [{ x: 240, y: 240 }] }, balance); game.potionCount = 3; game.step(16, idle); assert.equal(game.drops.length, 1);
  // Qで空いた1枠だけを、地面の薬が埋めます。
  game.player.hp = 40; game.step(16, { ...idle, potion: true }); assert.equal(game.potionCount, 3); assert.equal(game.drops.length, 0);
});
