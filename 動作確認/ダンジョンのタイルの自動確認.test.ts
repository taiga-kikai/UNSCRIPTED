// 自動で組み立てた画像名も共通の対応表で日本語名へ統一します。
import {imagePath} from '../ゲーム本体/画像の日本語パスを解決する.ts';
// 新しい床は歩け、壁・木箱などは通れないことを確認します。
import { test } from 'node:test';
// 期待した当たり判定との比較に使います。
import assert from 'node:assert/strict';
// ユーザーのマップを変更せず、テスト用のコピーを読みます。
import fs from 'node:fs';
// ゲーム本体と同じマップ検査・壁判定を使います。
import { parseRoom, canStand } from '../ゲーム本体/Tiledマップの読み込みと検証.ts';
// マップの編集状態に左右されない、小さな検査用の部屋を作ります。
function fixture() {
  // タイルセット設定だけを使い、出現位置や床はテスト専用にします。
  const source = JSON.parse(fs.readFileSync(imagePath(new URL('../public/マップ/第1層洞窟のマップ.tmj', import.meta.url)), 'utf8'));
  // 10×8の床と空の壁、離れた2つの出現点で十分に検査できます。
  return { ...source, width: 10, height: 8, layers: [{ name: 'Ground', type: 'tilelayer', width: 10, height: 8, data: Array(80).fill(1) }, { name: 'Walls', type: 'tilelayer', width: 10, height: 8, data: Array(80).fill(0) }, { name: 'Spawns', type: 'objectgroup', objects: [{ name: 'player', point: true, x: 64, y: 64 }, { name: 'slime', point: true, x: 240, y: 176 }] }] };
}
// 床8種類と障害物8種類を、1種類ずつ確かめます。
test('追加の床は歩け、壁・飾りは衝突し、置くレイヤーも検証する', () => {
  // 床はGroundでだけ使え、Wallsに置くと編集エラーになります。
  for (let gid = 5; gid <= 12; gid++) {
    // 検査用コピーの1マスだけを新しい床に変えます。
    const map = fixture(); map.layers[0].data![44] = gid;
    // 歩ける床として受け入れることを確かめます。
    assert.equal(canStand(parseRoom(map), 144, 144, 0), true);
    // 同じ床を壁として使う間違いは拒否します。
    map.layers[1].data![44] = gid; assert.throws(() => parseRoom(map));
  }
  // 壁と障害物はWallsへ置き、当たり判定に含めます。
  for (let gid = 13; gid <= 24; gid++) {
    // ユーザーが宝箱に指定した20番は、通れる調べ物として別の検査で扱います。
    if (gid === 20) continue;
    // 開始位置に重ならないマスを、壁へ変えます。
    const map = fixture(); map.layers[1].data![44] = gid;
    // 木箱や宝箱も、壁と同じように足を止めます。
    assert.equal(canStand(parseRoom(map), 144, 144, 0), false);
    // 障害物を床レイヤーへ描く間違いは拒否します。
    map.layers[0].data![44] = gid; assert.throws(() => parseRoom(map));
  }
});
// 床の空欄を許可する条件と、引き続き拒否する条件を確かめます。
test('壁の下の床は空欄でよく、壁なし・不正な壁・不正な床は拒否する', () => {
  // 通常の壁から黒タイルまで、床なしでも通れないことを確かめます。
  for (const gid of [2, ...Array.from({ length: 12 }, (_, i) => i + 13)]) {
    // 宝箱の下の床は表示時に補うため、通常の壁の検査から除きます。
    if (gid === 20) continue;
    // 検査用の1マスを、床なしの壁にします。
    const map = fixture(); map.layers[0].data![44] = 0; map.layers[1].data![44] = gid;
    // 壁の下の空欄は認めても、移動は認めません。
    assert.equal(canStand(parseRoom(map), 144, 144, 0), false);
    // 壁がなければ、歩ける場所の床不足として拒否します。
    map.layers[1].data![44] = 0; assert.throws(() => parseRoom(map), /床が空欄/);
    // 床を壁レイヤーへ置いても、正しい壁の代わりにはなりません。
    map.layers[1].data![44] = 5; assert.throws(() => parseRoom(map), /Walls/);
    // 壁の下でも、空欄以外の不正な床番号は拒否します。
    map.layers[1].data![44] = gid; map.layers[0].data![44] = 999; assert.throws(() => parseRoom(map), /Ground/);
  }
});

// 宝箱の土台はテーマではなく周囲の床へ合わせ、固定の緑色や別の宝箱を複製しません。
import {chestFloorTile} from '../ゲーム本体/タイル番号と通行判定.ts';
test('洞窟と火山の宝箱は周囲の石床へ戻り、階段と箱は床候補にしない',()=>{assert.equal(chestFloorTile(20,()=>5),5);assert.equal(chestFloorTile(20,()=>25),25);assert.equal(chestFloorTile(20,(dx,dy)=>dx===0&&dy===-1?89:dx===1&&dy===0?20:6),6);});
test('宝箱が並ぶ場所は少し先の床を探し、周囲が空ならテーマの床へ戻す',()=>{assert.equal(chestFloorTile(20,(dx,dy)=>Math.abs(dx)+Math.abs(dy)===1?20:7),7);assert.equal(chestFloorTile(20,()=>undefined),5);assert.equal(chestFloorTile(56,()=>undefined),41);assert.equal(chestFloorTile(72,()=>undefined),57);assert.equal(chestFloorTile(88,()=>undefined),73);});
