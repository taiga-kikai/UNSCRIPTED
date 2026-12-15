// 自動で組み立てた画像名も共通の対応表で日本語名へ統一します。
import {imagePath} from '../ゲーム本体/画像の日本語パスを解決する.ts';
// 階段の検出と、階層移動で守るべきキャラ状態を確認します。
import { test } from 'node:test';
// 期待する結果を比較します。
import assert from 'node:assert/strict';
// 実際の戦闘・マップ・階段判定を使います。
import { Battle } from '../ゲーム本体/戦闘移動回復の中心処理.ts';
// 共通設定と、部屋の検証処理です。
import { defaultBalance } from '../ゲーム本体/ゲーム設定の読み込み確認.ts';
// ユーザーのマップを変更しない検査用コピーを作ります。
import fs from 'node:fs';
// 階段の入力形式を、ゲーム本体と同じ方法で確かめます。
import { parseRoom } from '../ゲーム本体/Tiledマップの読み込みと検証.ts';
// 階段は足元のマスで判定します。
import { stairCell } from '../ゲーム本体/階層の順番と階段判定.ts';
// 小さい固定マップを使い、編集中の配置とテストを切り離します。
function data() {
  // タイルセットだけを実際のデータから使います。
  const tilesets = JSON.parse(fs.readFileSync(imagePath(new URL('../public/マップ/第1層洞窟のマップ.tmj', import.meta.url)), 'utf8')).tilesets;
  // 階段の絵は横6・縦5、開始地点は離れた床に置きます。
  const ground = Array(80).fill(1); ground[45] = 89;
  // Transitionsがなくても、階段の絵だけで動く形式です。
  return { type: 'map', orientation: 'orthogonal', infinite: false, width: 10, height: 8, tilewidth: 32, tileheight: 32, tilesets, layers: [{ name: 'Ground', type: 'tilelayer', width: 10, height: 8, data: ground }, { name: 'Walls', type: 'tilelayer', width: 10, height: 8, data: Array(80).fill(0) }, { name: 'Spawns', type: 'objectgroup', objects: [{ name: 'player', point: true, x: 80, y: 80 }] }] };
}
// 絵だけ・点だけ・両方を、同じ階段として扱います。
test('階段の絵だけで検出し、同じマスの点を重複させない', () => {
  // training-roomにTransitionsがなくても、階段を使えます。
  const map = data(); let room = parseRoom(map); assert.deepEqual(room.stairs, [{ x: 176, y: 144 }]); assert.equal(stairCell(room, { x: 175, y: 143 }), '5,4'); assert.equal(stairCell(room, { x: 159, y: 143 }), undefined);
  // 同じマスに置いた点は、1回分へまとめます。
  const duplicate = { ...map, layers: [...map.layers, { name: 'Transitions', type: 'objectgroup', objects: [{ name: 'stairs-down', point: true, x: 170, y: 140 }] }] }; room = parseRoom(duplicate); assert.equal(room.stairs!.length, 1);
  // 絵がなくても、点から同じ階段を作れます。
  duplicate.layers[0].data![45] = 1; assert.equal(parseRoom(duplicate).stairs!.length, 1);
  // 壁の中へ置いた階段は、場所を示して拒否します。
  duplicate.layers[1].data![45] = 2; assert.throws(() => parseRoom(duplicate), /階段/);
});
// 成長・HP・待ち時間を持ち越し、敵と攻撃演出は新しい階層へ切り替えます。
test('移動先のplayer位置へ移り、成長とCDを引き継ぐ', () => {
  // 通常プレイの状態を用意します。
  const oldRoom = parseRoom(data()), game = new Battle(oldRoom, defaultBalance); game.player.level = 8; game.player.experience = 17; game.player.hp = 55.5; game.elapsed = 5000; game.skillReady = [8000, 9000, 10000]; game.buffUntil = 12000; game.paused = true;
  // 到着点と敵は、新しいTiledデータに従います。
  const next = { ...oldRoom, player: { x: 240, y: 176 }, slimes: [{ x: 80, y: 176 }] }; game.enterRoom(next);
  // HPや経験値をリセットしたり、勝手に回復させたりしません。
  assert.equal(game.player.x, 240); assert.equal(game.player.y, 176); assert.equal(game.player.level, 8); assert.equal(game.player.experience, 17); assert.equal(game.player.hp, 55.5); assert.deepEqual(game.skillReady, [8000, 9000, 10000]); assert.equal(game.buffUntil, 12000); assert.equal(game.elapsed, 5000); assert.equal(game.paused, false); assert.equal(game.slimes.length, 1);
  // 階層を越える飛び道具・回避移動・斬撃は残しません。
  assert.equal(game.projectiles.length, 0); assert.equal(game.player.dodgeUntil, game.elapsed); assert.equal(game.slashUntil, 0);
});
