// 自動で組み立てた画像名も共通の対応表で日本語名へ統一します。
import {imagePath} from '../ゲーム本体/画像の日本語パスを解決する.ts';
// Tiledがなくても、問題の場所と選択操作が正しいか確認します。
import { test } from 'node:test';
// 期待した結果との比較に使います。
import assert from 'node:assert/strict';
// 実際にTiledへ配るスクリプトを読みます。
import fs from 'node:fs';
// TiledのAPIを模した安全な別環境で実行します。
import vm from 'node:vm';
// 床の空欄、床への壁、壁への床を同時に検査します。
test('Tiledチェックは問題マスを選び、絵を変更せず、再検査で解消する', () => {
  // Tiled内部は0始まりの絵番号です。
  const tiles = [0, 1, 2, 3].map(id => ({ id, tileset: { name: 'training-tiles' } }));
  // 編集可能な絵を配列で表します。
  const ground = [tiles[0], null, tiles[1]], walls = [null, tiles[0], tiles[1]];
  // 選択範囲と問題一覧への登録を記録します。
  const selected: unknown[] = [], warnings: { message: string; activate: () => void }[] = [];
  // マスを読むAPIだけを用意し、書き換えAPIは提供しません。
  const layers = [ground, walls].map((data, i) => ({ name: i ? 'Walls' : 'Ground', isTileLayer: true, visible: true, opacity: 1, offset: { x: 0, y: 0 }, tileAt: (x: number) => data[x], flagsAt: () => 0 }));
  // Tiledのマップと、選択範囲を再現します。
  const map = { isTileMap: true, width: 3, height: 1, layerCount: 2, layerAt: (i: number) => layers[i], currentLayer: layers[0], selectedArea: { set: (r: unknown) => { selected.length = 0; selected.push(r); }, add: (r: unknown) => selected.push(r) } };
  // 登録されたアクションを取得します。
  let action: () => unknown = () => undefined;
  // Tiled用スクリプトを、そのまま読み込んで実行します。
  vm.runInNewContext(fs.readFileSync(imagePath(new URL('../Tiled編集補助/check-training-map.js', import.meta.url)), 'utf8'), { Qt: { rect: (x: number, y: number, width: number, height: number) => ({ x, y, width, height }) }, tiled: { activeAsset: map, registerAction: (_id: string, fn: () => unknown) => { action = fn; return {}; }, extendMenu: () => {}, alert: () => {}, warn: (message: string, activate: () => void) => warnings.push({ message, activate }) } });
  // 3つの誤りが、それぞれ理由とともに見つかります。
  action(); assert.equal(warnings.length, 3); assert.match(warnings[0].message, /横2・縦1.*空欄/); assert.match(warnings[1].message, /壁など/); assert.match(warnings[2].message, /Walls.*床など/);
  // 問題を選ぶと、該当レイヤーだけを修正対象にします。
  warnings[2].activate(); assert.equal(map.currentLayer, layers[1]); assert.equal(selected.length, 1); assert.equal(ground[1], null);
  // ユーザーが直した後の再検査で、警告と選択が消えます。
  ground[1] = tiles[0]; ground[2] = tiles[2]; walls[1] = null; warnings.length = 0; action(); assert.equal(warnings.length, 0); assert.equal(selected.length, 1);
  // 黒い壁の下の空欄は、Tiledでも問題にしません。
  ground[1] = null; walls[1] = { ...tiles[1], id: 23 }; warnings.length = 0; action(); assert.equal(warnings.length, 0);
  // 壁を消したら、床の空欄を再び案内します。
  walls[1] = null; action(); assert.equal(warnings.length, 1); assert.match(warnings[0].message, /空欄/);
  // 共通階段の絵はGroundへ置けば、Tiledの検査でも受け入れます。
  ground[1] = { id: 0, tileset: { name: 'common-stairs' } }; warnings.length = 0; action(); assert.equal(warnings.length, 0);
});
