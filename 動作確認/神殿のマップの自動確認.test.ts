// 自動で組み立てた画像名も共通の対応表で日本語名へ統一します。
import {imagePath} from '../ゲーム本体/画像の日本語パスを解決する.ts';
// 完成した会場の地形と、雑魚が出現しないことをゲームと同じ処理で確かめます。
import { test } from 'node:test';
// 条件に合わない場合は、検証を失敗にします。
import assert from 'node:assert/strict';
// Tiledの保存ファイルを読み込みます。
import fs from 'node:fs';
// 床・壁・開始位置をゲームと同じ規則で検査します。
import { parseRoom, canStand } from '../ゲーム本体/Tiledマップの読み込みと検証.ts';
// 実際の時間経過による敵出現も確認します。
import { Battle } from '../ゲーム本体/戦闘移動回復の中心処理.ts';
// バランスは検査用の値を使い、ユーザーの調整を変更しません。
import { defaultBalance } from '../ゲーム本体/ゲーム設定の読み込み確認.ts';
// マップを1回読み取り、この検査内だけで使います。
const data = JSON.parse(fs.readFileSync(imagePath(new URL('../public/マップ/本編ラスボスの神殿マップ.tmj', import.meta.url)), 'utf8'));
// 障害物のない会場と、越えられない外周をまとめて確認します。
test('天空神殿は内部に障害物がなく、外周を越えず、雑魚が自然出現しない', () => {
  // 実ファイルから部屋を組み立てます。
  const room = parseRoom(data), battle = new Battle(room, { ...defaultBalance, spawnIntervalSeconds: 1, bossDamage: 1, finalBossDamageBase: 1, finalBossDamagePerLevel: 0 });
  // 内部の全マスで戦士が立てることを確認します。
  for (let y = 4; y <= 25; y++) for (let x = 4; x <= 35; x++) assert.ok(canStand(room, x * 32 + 16, y * 32 + 16, 10));
  // 上下左右の外周は、通れない状態を維持します。
  for (let x = 3; x <= 36; x++) { assert.ok(room.walls.has(`${x},3`)); assert.ok(room.walls.has(`${x},26`)); }
  // 左右の境界も途切れないことを確認します。
  for (let y = 3; y <= 26; y++) { assert.ok(room.walls.has(`3,${y}`)); assert.ok(room.walls.has(`36,${y}`)); }
  // ボス用の目印は敵として扱わず、階段も作りません。
  assert.equal(room.slimes.length, 0); assert.equal(room.stairs?.length, 0); assert.equal(room.randomSpawns, false);
  // 通常なら敵が出る30秒を経過させても、この会場には出現しません。
  for (let i = 0; i < 600; i++) battle.step(50, { x: 0, y: 0, aim: room.player, attack: false, dodge: false });
  // 会場確認中は、戦闘が勝手に始まらないことを確かめます。
  assert.equal(battle.slimes.length, 1); assert.equal(battle.slimes[0].boss, true); assert.equal(battle.result, 'playing');
});
