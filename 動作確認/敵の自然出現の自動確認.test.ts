// 出現と索敵は描画から独立した戦闘本体で確かめます。
import { test } from 'node:test';
// 結果が期待した状態と同じか比較します。
import assert from 'node:assert/strict';
// ゲームと同じ戦闘処理を使います。
import { Battle } from '../ゲーム本体/戦闘移動回復の中心処理.ts';
// 時間と距離の初期設定を読み込みます。
import { defaultBalance as initialBalance, parseBalance } from '../ゲーム本体/ゲーム設定の読み込み確認.ts';
// この検査では10秒・10体を使い、実プレイの出現設定は変更しません。
const defaultBalance = { ...initialBalance, spawnIntervalSeconds: 10, maxMonsters: 10, spawnMinDistanceTiles: 8 };
// テスト専用の部屋の型です。
import type { Room } from '../ゲーム本体/Tiledマップの読み込みと検証.ts';
// 初期敵が0体の広い部屋で、ユーザーのマップとは独立して検査します。
const room = (): Room => ({ width: 80, height: 60, tileSize: 32, walls: new Set(), player: { x: 640, y: 640 }, slimes: [] });
// 何も操作しない入力で、敵だけを観察します。
const idle = { x: 0, y: 0, aim: { x: 700, y: 640 }, attack: false, dodge: false };
// 実際と同じ短い更新を繰り返し、指定した時間だけ進めます。
function advance(battle: Battle, ms: number) { for (let t = 0; t < ms; t += 50) battle.step(Math.min(50, ms - t), idle); }
// 境界時刻・出現距離・上限・停止・撃破後の補充を検査します。
test('10秒で1体、上限で停止、撃破後は補充し、一時停止中は増えない', () => {
  // 抽選は最初の候補を選ぶ形に固定します。
  const battle = new Battle(room(), { ...defaultBalance, maxMonsters: 1 }, () => 0.999);
  // 10秒未満では敵0体のまま探索が続きます。
  advance(battle, 9950); assert.equal(battle.slimes.length, 0); assert.equal(battle.result, 'playing');
  // 出現直後も、プレイヤーから最低8マス離れています。
  advance(battle, 50); assert.equal(battle.slimes.length, 1); assert.ok(Math.hypot(battle.slimes[0].x - battle.player.x, battle.slimes[0].y - battle.player.y) >= 8 * 32 - 3);
  // 停止中は時計も敵の位置も変化しません。
  battle.paused = true; const before = JSON.stringify(battle); advance(battle, 10000); assert.equal(JSON.stringify(battle), before);
  // 上限に達している間は増えません。
  battle.paused = false; advance(battle, 10000); assert.equal(battle.slimes.length, 1);
  // 撃破後は新しい番号で補充し、古い敵データは取り除きます。
  const id = battle.slimes[0].id; battle.slimes[0].hp = 0; advance(battle, 10000); assert.equal(battle.slimes.length, 1); assert.ok(battle.slimes[0].id > id);
});
// ちょうど15マスの境界と、壁越しの見え方を確かめます。
test('15マス外では待機、内側では追跡、壁越しでは待機する', () => {
  // 15マスより1ピクセル遠いところへ敵を置きます。
  const map = room(); map.slimes = [{ x: 1121, y: 640 }]; const battle = new Battle(map, defaultBalance);
  // 遠い敵は動きません。
  advance(battle, 50); assert.equal(battle.slimes[0].x, 1121); assert.equal(battle.slimes[0].phase, 'idle');
  // ちょうど15マスなら、プレイヤーへ近づきます。
  battle.slimes[0].x = 1120; advance(battle, 50); assert.ok(battle.slimes[0].x < 1120); assert.equal(battle.slimes[0].phase, 'chase');
  // 間の壁で視線が切れれば追跡を止めます。
  map.walls.add('25,20'); const x = battle.slimes[0].x; advance(battle, 50); assert.equal(battle.slimes[0].x, x); assert.equal(battle.slimes[0].phase, 'idle');
});
// 出現できる床がない場合、壁の中へ無理に出しません。
test('分断された床や安全な候補がない場合は出現を見送る', () => {
  // プレイヤーの周りだけを狭い部屋にします。
  const map = room(); for (let y = 18; y <= 22; y++) for (let x = 18; x <= 22; x++) if (x === 18 || x === 22 || y === 18 || y === 22) map.walls.add(`${x},${y}`);
  // 別の部屋に広い床があっても、隔離された場所には出しません。
  const battle = new Battle(map, defaultBalance); advance(battle, 20000); assert.equal(battle.slimes.length, 0); assert.equal(battle.result, 'playing');
});
// 手で数値を変更しても、無限出現や小数の体数を受け入れません。
test('出現設定の異常値を拒否する', () => {
  // 設定画面の代わりとなるJSONの境界値を確認します。
  for (const invalid of [{ maxMonsters: 1.5 }, { maxMonsters: 101 }, { spawnIntervalSeconds: 0 }, { monsterDetectionTiles: Infinity }]) assert.throws(() => parseBalance({ ...defaultBalance, ...invalid }));
});
// 地形の全候補が抽選され、別地形やイベント専用の敵が混ざらないことを確認します。
import pools from '../public/調整設定/地形別の自然出現モンスター.json' with {type:'json'};
import {rollNaturalEnemy,enemyKinds} from '../ゲーム本体/モンスターの種類と画像名.ts';
test('地形ごとの全候補を重みに応じて抽選し、範囲外を出さない',()=>{
 for(const [map,pool] of Object.entries(pools)){
  if(typeof pool==='string')continue;
  const entries=Object.entries(pool),total=entries.reduce((sum,[,w])=>sum+w,0);let offset=0;
  for(const [kind,weight] of entries){assert.equal(rollNaturalEnemy(map,(offset+weight/2)/total),kind);offset+=weight;}
  const allowed=new Set(Object.keys(pool));
  for(let n=0;n<=1000;n++)assert.ok(allowed.has(rollNaturalEnemy(map,n/1000)!));
  assert.ok(entries.every(([kind])=>enemyKinds.includes(kind as typeof enemyKinds[number])&&!['mimic','goblin-king','cerberus','necromancer'].includes(kind)));
 }
 assert.equal(rollNaturalEnemy(undefined,0.5),undefined);
 assert.equal(rollNaturalEnemy('未登録.tmj',0.5),undefined);
});
