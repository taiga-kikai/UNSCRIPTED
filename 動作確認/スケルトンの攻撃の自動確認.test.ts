// 遠距離攻撃の予兆・衝突・回避・出現割合を本番と同じ処理で検査します。
import { test } from 'node:test';
// 期待値との比較に使います。
import assert from 'node:assert/strict';
// 戦闘本体を表示なしで動かします。
import { Battle } from '../ゲーム本体/戦闘移動回復の中心処理.ts';
// 設定の検証もゲームと共通にします。
import { defaultBalance, parseBalance } from '../ゲーム本体/ゲーム設定の読み込み確認.ts';
// 動かないプレイヤーで、矢の進行を確認します。
const idle = { x: 0, y: 0, aim: { x: 600, y: 300 }, attack: false, dodge: false };
// 射程内に1体を置き、自然出現は切って個々の攻撃を確かめます。
function setup() {
  // 検査専用の部屋なので、ユーザーのTiledファイルは変更しません。
  const battle = new Battle({ width: 30, height: 18, tileSize: 32, walls: new Set(), player: { x: 400, y: 300 }, slimes: [{ x: 600, y: 300 }], randomSpawns: false }, { ...defaultBalance, skeletonWarningMs: 100, skeletonRecoveryMs: 10000, playerDefense: 0 });
  // 初期スライムを検査用のスケルトンに切り替えます。
  battle.slimes[0].skeleton = true; battle.slimes[0].hp = battle.balance.skeletonHp; return battle;
}
// 短い更新を繰り返し、飛んでいる矢を実際に進めます。
function advance(battle: Battle, frames = 30) { for (let i = 0; i < frames; i++) battle.step(50, idle); }
// 予兆後に1発だけ撃ち、追尾せずダメージを与えることを確認します。
test('スケルトンは固定照準の予兆から矢を撃ち、停止中は動かない', () => {
  // 最初の更新で弓を構え、狙いを固定します。
  const battle = setup(); battle.step(50, idle); assert.equal(battle.slimes[0].phase, 'warning'); assert.equal(battle.slimes[0].blast.x, 400);
  // 停止中は構え時間も進みません。
  battle.paused = true; const before = JSON.stringify(battle); battle.step(50, idle); assert.equal(JSON.stringify(battle), before); battle.paused = false;
  // 予兆終了後の矢は、プレイヤーへ飛びます。
  advance(battle, 2); assert.equal(battle.arrows.length, 1); assert.equal(battle.slimes[0].phase, 'recover');
  // 飛行中も停止すると、矢の位置が変わりません。
  battle.paused = true; const arrows = JSON.stringify(battle.arrows); battle.step(50, idle); assert.equal(JSON.stringify(battle.arrows), arrows); battle.paused = false;
  // 命中は1回で、矢が消えます。
  advance(battle); assert.equal(battle.player.hp, defaultBalance.playerHp - defaultBalance.skeletonDamage); assert.equal(battle.events.filter(event => event.kind === 'hurt').length, 1); assert.equal(battle.arrows.length, 0);
});
// 壁・回避・射程・階層移動を個別に確認します。
test('矢は壁と射程で消え、移動と回避で避けられ、階層移動に持ち込まない', () => {
  // 発射直後に途中の壁を追加して、矢の壁抜けを検査します。
  const wall = setup(); advance(wall, 3); wall.room.walls.add('16,9'); advance(wall); assert.equal(wall.player.hp, defaultBalance.playerHp); assert.equal(wall.arrows.length, 0);
  // 回避中に矢が触れてもダメージは受けません。
  const dodge = setup(); dodge.player.dodgeUntil = 10000; advance(dodge); assert.equal(dodge.player.hp, defaultBalance.playerHp);
  // 発射後に横へ移動すれば、矢は元の方向へ進みます。
  const moved = setup(); advance(moved, 3); moved.player.y = 400; advance(moved); assert.equal(moved.player.hp, defaultBalance.playerHp);
  // 飛距離が尽きた矢も残しません。
  const range = setup(); range.arrows.push({ x: 600, y: 400, angle: 0, remaining: 3 }); range.step(50, idle); assert.equal(range.arrows.length, 0);
  // 到着時は前の階層の矢をすべて消します。
  const travel = setup(); advance(travel, 3); travel.enterRoom(travel.room); assert.equal(travel.arrows.length, 0);
});
// 出現率の両端を固定抽選で検査し、割合を調整可能にします。
test('自然出現率0と100で敵種を切り替え、不正な設定を拒否する', () => {
  // 初期敵が0体のマップで、最初の出現を確認します。
  for (const percent of [0, 100]) {
    // プレイヤーから離れた候補は同じにし、敵種だけを変えます。
    const game = new Battle({ width: 30, height: 18, tileSize: 32, walls: new Set(), player: { x: 400, y: 300 }, slimes: [] }, { ...defaultBalance, spawnIntervalSeconds: 0.1, skeletonSpawnPercent: percent,hobgoblinSpawnPercent:0, dragonSpawnPercent:0,golemSpawnPercent:0 }, () => 0);
    // 100ミリ秒で1体が出現し、割合に対応するHPを持ちます。
    advance(game, 2); assert.equal(game.slimes.length, 1); assert.equal(!!game.slimes[0].skeleton, percent === 100); assert.equal(game.slimes[0].hp, percent === 100 ? defaultBalance.skeletonHp : defaultBalance.slimeHp);
  }
  // 0%も正当な設定で、誤った割合や矢の値は読み込み時に止めます。
  assert.equal(parseBalance({ ...defaultBalance, skeletonSpawnPercent: 0 }).skeletonSpawnPercent, 0); for (const invalid of [{ skeletonSpawnPercent: 101 }, { skeletonArrowSpeed: 1 }, { skeletonWarningMs: 1 }, { skeletonExperience: 1.5 }]) assert.throws(() => parseBalance({ ...defaultBalance, ...invalid }));
});
