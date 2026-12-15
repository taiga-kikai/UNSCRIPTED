// 自動で組み立てた画像名も共通の対応表で日本語名へ統一します。
import {imagePath} from '../ゲーム本体/画像の日本語パスを解決する.ts';
// 追加マップと全64タイルを、実際のゲームと同じ読み込み規則で確認します。
import { test } from 'node:test';
// 枚数や通行条件が違っていれば、成功扱いにしません。
import assert from 'node:assert/strict';
// 編集用JSONを、書き換えずに読みます。
import fs from 'node:fs';
// マップ検証と足元の壁判定です。
import { parseRoom, canStand } from '../ゲーム本体/Tiledマップの読み込みと検証.ts';
// 共通タイルの用途判定を使います。
import { isFloorTile, isWallTile, isChestTile } from '../ゲーム本体/タイル番号と通行判定.ts';
// Tiled用スクリプトも同じ用途判定か、別環境で照合します。
import vm from 'node:vm';
// 各テーマを検査し、開始から出口候補へ歩けることを確認します。
test('4テーマは全88タイルを共有し、開始から出口候補へ到達できる', () => {
  // 保存されたテーマ一覧から、検査するマップを取得します。
  const catalog = JSON.parse(fs.readFileSync(imagePath(new URL('../public/調整設定/地形タイルと通行判定の設定.json', import.meta.url)), 'utf8'));
  // 元24種類と追加64種類の合計を確認します。
  assert.equal(catalog.tileCount, 88); assert.equal(catalog.themes.length, 4);
  // テーマごとに、地形・タイル設定・到達可能性を確認します。
  for (const theme of catalog.themes) {
    // 実際のTiledファイルを、ゲーム本体の処理へ渡します。
    const data = JSON.parse(fs.readFileSync(imagePath(new URL(`../public/マップ/${theme.map}`, import.meta.url)), 'utf8')), room = parseRoom(data);
    // 全マップで同じパレットを使い、64枚が別のテーマでも選べるようにします。
    assert.equal(data.tilesets[0].tilecount, 88); assert.equal(data.tilesets[0].image, '../素材/地形とモンスター/洞窟の地形タイル.png'); assert.equal(data.tilesets[0].tiles.length, 88);
    // 床8枚・壁8枚が重複せず、正しい番号として検査を通ります。
    for (let i = 0; i < 16; i++) { assert.equal(isFloorTile(theme.firstGid + i), i < 8 || isChestTile(theme.firstGid + i)); assert.equal(isWallTile(theme.firstGid + i), i >= 8); }
    // 開始地点から、上下左右の歩けるマスを調べます。
    const start = [Math.floor(room.player.x / 32), Math.floor(room.player.y / 32)], goal = room.stairs![0]; const queue = [start], visited = new Set([start.join(',')]);
    // 敵の半径より大きい半径16でも、道を通れるか確かめます。
    for (let index = 0; index < queue.length; index++) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      // 同じマスを何度も検査しません。
      const x = queue[index][0] + dx, y = queue[index][1] + dy, key = `${x},${y}`;
      // 床と壁の実際の判定が通るマスだけを探索します。
      if (!visited.has(key) && canStand(room, (x + 0.5) * 32, (y + 0.5) * 32, 16)) { visited.add(key); queue.push([x, y]); }
    }
    // 行き止まりの孤島へ出口候補を置いていないことを確かめます。
    assert.ok(visited.has(`${Math.floor(goal.x / 32)},${Math.floor(goal.y / 32)}`), `${theme.name}の出口候補へ到達できません`);
  }
  // 未定義の絵や反転番号は、用途のどちらにも含めません。
  assert.equal(isFloorTile(89), true); assert.equal(isWallTile(89), false); assert.equal(isFloorTile(90), false); assert.equal(isFloorTile(2147483649), false);
});
// 階段の絵を床として使え、壁として使わないことを確認します。
test('共通階段はGroundへ配置し、タイルセット未登録なら拒否する', () => {
  // ユーザーのファイルを変更しない検査用コピーです。
  const data = JSON.parse(fs.readFileSync(imagePath(new URL('../public/マップ/火山ステージの基盤マップ.tmj', import.meta.url)), 'utf8'));
  // 階段候補の床だけを、共通階段の絵へ置き換えます。
  const cell = 12 * data.width + 68; data.layers.find((layer: { name: string }) => layer.name === 'Ground').data[cell] = 89;
  // 通行可能な床として受け入れます。
  assert.doesNotThrow(() => parseRoom(data));
  // 階段を壁レイヤーへ置く間違いは検出します。
  const wrongLayer = structuredClone(data); wrongLayer.layers.find((layer: { name: string }) => layer.name === 'Walls').data[cell] = 89; assert.throws(() => parseRoom(wrongLayer), /Walls/);
  // 登録を消して番号だけ残すと、画像を表示できないため止めます。
  data.tilesets = data.tilesets.filter((set: { name: string }) => set.name !== 'common-stairs'); assert.throws(() => parseRoom(data), /Ground|common-stairs/);
});
// ゲームとTiledで、新しい絵の置き先が食い違わないようにします。
test('全88タイルの用途がゲームとTiledで一致する', () => {
  // 登録処理だけを模し、マップの保存や画面操作は行いません。
  const context = vm.createContext({ tiled: { registerAction: () => ({}), extendMenu: () => {} } });
  // 実際に配布するTiled拡張を読みます。
  vm.runInContext(fs.readFileSync(imagePath(new URL('../Tiled編集補助/check-training-map.js', import.meta.url)), 'utf8'), context);
  // Tiled内部の0始まり番号と、ゲームの1始まり番号を対応させます。
  for (let gid = 1; gid <= 88; gid++) { assert.equal(vm.runInContext(`floorTile(${gid - 1})`, context), isFloorTile(gid)); assert.equal(vm.runInContext(`wallTile(${gid - 1})`, context), isWallTile(gid)); }
});
