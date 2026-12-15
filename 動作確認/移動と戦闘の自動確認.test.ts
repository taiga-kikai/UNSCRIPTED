// 自動で組み立てた画像名も共通の対応表で日本語名へ統一します。
import {imagePath} from '../ゲーム本体/画像の日本語パスを解決する.ts';
// バランス変更から挙動の検査を独立させるため、戦士の比較用能力はHP100・攻撃16へ固定します。
// Node標準のテストを使い、ゲームへ追加のテスト用依存を持ち込みません。
import test from 'node:test';
// 期待した値と違えば失敗させる確認機能です。
import assert from 'node:assert/strict';
// 実際の戦闘・設定・マップ検証を読みます。
import { Battle, type Input } from '../ゲーム本体/戦闘移動回復の中心処理.ts';
// 設定の初期値と検証関数です。
import { defaultBalance as initialBalance, parseBalance } from '../ゲーム本体/ゲーム設定の読み込み確認.ts';
// 既存のダメージ検査では抽選を止め、クリティカルは専用テストで調べます。
const defaultBalance = { ...initialBalance,playerHp:100,attackDamage:16,warriorCriticalBonusPercent:0, playerDefense: 0, criticalChancePercent: 0 };
// 地形の読み込みに本番と同じ検証を使います。
import { parseRoom, type Room } from '../ゲーム本体/Tiledマップの読み込みと検証.ts';
// ルール分析を境界条件で確認します。
import { analyze } from '../ゲーム本体/戦闘記録の集計と助言.ts';
// 実ファイルを読み、Tiledの出力自体を検証します。
import fs from 'node:fs';
// 壁のない検証用の部屋です。
function room(): Room { return { width: 30, height: 18, tileSize: 32, walls: new Set(), player: { x: 240, y: 300 }, slimes: [{ x: 295, y: 300 }] }; }
// ボタンを押していない基準の入力です。
function input(overrides: Partial<Input> = {}): Input { return { x: 0, y: 0, aim: { x: 400, y: 300 }, attack: false, dodge: false, ...overrides }; }
// 当たる攻撃を連打しても、1攻撃ごと・待ち時間ごとにしか減りません。
test('剣は範囲内だけに命中し、待ち時間中の二重ヒットを防ぐ', () => {
  // 右側の敵に1回だけ攻撃します。
  const battle = new Battle(room(), defaultBalance); battle.step(16, input({ attack: true })); assert.equal(battle.slimes[0].hp, 16);
  // 直後の入力は無効です。
  battle.step(16, input({ attack: true })); assert.equal(battle.slimes[0].hp, 16); assert.equal(battle.events.filter(event => event.kind === 'attack').length, 1);
});
// 向きと壁を考慮し、見えない敵へ斬撃が通らないようにします。
test('逆向きと壁越しの攻撃は命中しない', () => {
  // 左を向いて右側の敵へ攻撃しても空振りです。
  const opposite = new Battle(room(), defaultBalance); opposite.step(16, input({ attack: true, aim: { x: 0, y: 300 } })); assert.equal(opposite.slimes[0].hp, 32);
  // 間に壁があるときも空振りです。
  const data = room(); data.walls.add('8,9'); const blocked = new Battle(data, defaultBalance); blocked.step(16, input({ attack: true })); assert.equal(blocked.slimes[0].hp, 32);
});
// 回避は壁を抜けず、待ち時間中に再発動しません。
test('高速回避の壁抜けと連続発動を防ぐ', () => {
  // プレイヤーの右に壁を置きます。
  const data = room(); data.walls.add('8,9'); const battle = new Battle(data, defaultBalance); battle.step(50, input({ x: 1, dodge: true })); assert.ok(battle.player.x < 246);
  // もう一度押しても、記録は1回です。
  battle.step(50, input({ x: 1, dodge: true })); assert.equal(battle.events.filter(event => event.kind === 'dodge').length, 1);
});
// 斜め移動で速度が増えないことを確認します。
test('斜め移動と横移動の移動距離は同じ', () => {
  // 同じ時間だけ移動します。
  const straight = new Battle(room(), defaultBalance), diagonal = new Battle(room(), defaultBalance); straight.step(50, input({ x: 1 })); diagonal.step(50, input({ x: 1, y: 1 }));
  // 移動距離の誤差は小数点以下の計算誤差だけです。
  assert.ok(Math.abs(Math.hypot(straight.player.x - 240, straight.player.y - 300) - Math.hypot(diagonal.player.x - 240, diagonal.player.y - 300)) < 0.0001);
});
// 一時停止中に予兆が終わったり、HPが減ったりしないことを確認します。
test('一時停止では戦闘時間・移動・予兆を止める', () => {
  // 停止前の予兆を記録します。
  const battle = new Battle(room(), defaultBalance); battle.step(16, input()); const before = JSON.stringify(battle); battle.paused = true;
  // 長時間の更新を受けても停止状態を維持します。
  const snapshot = JSON.stringify(battle); battle.step(10000, input({ x: 1, attack: true })); assert.equal(JSON.stringify(battle), snapshot); assert.ok(before.length > 0);
});
// 敵の攻撃は予兆を経て一度だけ発生し、回避中なら無効です。
test('敵の予兆は固定位置で一度だけ攻撃し、回避は無敵', () => {
  // 警告の中にプレイヤーを置きます。
  const battle = new Battle(room(), { ...defaultBalance,playerHp:100,attackDamage:16,warriorCriticalBonusPercent:0,playerDefense:0, slimeWarningMs: 60 }); battle.slimes[0].x = 265; battle.step(10, input()); const blast = { ...battle.slimes[0].blast };
  // 予兆終了時に一度HPが減ります。
  battle.step(50, input()); battle.step(10, input()); assert.equal(battle.player.hp, 88); assert.deepEqual(battle.slimes[0].blast, blast); battle.step(20, input()); assert.equal(battle.player.hp, 88);
  // 別の戦闘では、回避中の攻撃を無効にします。
  const dodge = new Battle(room(), { ...defaultBalance,playerHp:100,attackDamage:16,warriorCriticalBonusPercent:0,playerDefense:0, slimeWarningMs: 60 }); dodge.slimes[0].x = 265; dodge.step(10, input()); dodge.step(50, input({ dodge: true })); dodge.step(10, input()); assert.equal(dodge.player.hp, 100);
});
// 倒した敵は予兆中でも攻撃せず、撃破後も探索を続けます。
test('全滅後も探索し、HP0で敗北し、再挑戦は初期状態', () => {
  // 1撃で敵を倒す検証設定です。
  const won = new Battle(room(), { ...defaultBalance,playerHp:100,warriorCriticalBonusPercent:0,playerDefense:0, attackDamage: 100 }); won.step(16, input({ attack: true })); assert.equal(won.result, 'playing'); const time = won.elapsed; won.step(50, input({ attack: true })); assert.equal(won.elapsed, time + 50); assert.equal(analyze(won.events, won.elapsed).damage, 32);
  // HP0なら敗北です。
  const lost = new Battle(room(), defaultBalance); lost.player.hp = 0; lost.step(16, input()); assert.equal(lost.result, 'lost');
  // 新規戦闘には残HPやログが残りません。
  const retry = new Battle(room(), defaultBalance); assert.equal(retry.player.hp, 100); assert.equal(retry.events.length, 0); assert.equal(retry.result, 'playing');
});
// 不足データと二重記録を安全に扱います。
test('分析は分母0・時間0・重複記録・複数命中でも壊れない', () => {
  // 何もしていない戦闘には命中率がありません。
  assert.equal(analyze([], 0).hitRate, null);
  // 同じ攻撃が複数敵へ当たっても100%です。
  const stats = analyze([{ id: 1, kind: 'attack', attackId: 1 }, { id: 2, kind: 'hit', attackId: 1, amount: 16 }, { id: 2, kind: 'hit', attackId: 1, amount: 16 }, { id: 3, kind: 'hit', attackId: 1, amount: 16 }], 0); assert.equal(stats.hitRate, 1); assert.equal(stats.damage, 32); assert.equal(stats.attacks, 1);
});
// Tiledの編集間違いを、無言で読み込まず検出します。
test('付属マップは読め、不正タイル・開始位置の重複・壁内の敵は拒否', () => {
  // 自然出現のみで初期の敵が0体でも読めることを確認し、ユーザーのマップ自体は変更しません。
  const original = JSON.parse(fs.readFileSync(imagePath(new URL('../public/マップ/第1層洞窟のマップ.tmj', import.meta.url)), 'utf8')); assert.equal(parseRoom(original).width, original.width);
  // 間違った壁タイルは拒否します。
  const badTile = structuredClone(original); badTile.layers[1].data[0] = 999; assert.throws(() => parseRoom(badTile));
  // プレイヤーが2つある場合は拒否します。
  const duplicate = structuredClone(original); duplicate.layers[2].objects.push({ ...duplicate.layers[2].objects[0] }); assert.throws(() => parseRoom(duplicate));
  // 敵を壁へ置く場合は拒否します。
  const wall = structuredClone(original); wall.layers.find((layer: {name:string})=>layer.name==='Spawns').objects.push({id:99999,name:'slime',point:true,x:16,y:16}); assert.throws(() => parseRoom(wall));
});
// 手で設定を編集した場合も、負数や不正な回避時間を拒否します。
test('戦闘設定は有限の範囲を検証する', () => { assert.deepEqual(parseBalance(defaultBalance), defaultBalance); assert.throws(() => parseBalance({ ...defaultBalance,playerHp:100,attackDamage:16,warriorCriticalBonusPercent:0,playerDefense:0, playerSpeed: -1 })); assert.throws(() => parseBalance({ ...defaultBalance,playerHp:100,attackDamage:16,warriorCriticalBonusPercent:0,playerDefense:0, dodgeDurationMs: 2000 })); });
