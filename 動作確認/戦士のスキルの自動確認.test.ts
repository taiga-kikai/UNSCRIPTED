// バランス変更から挙動の検査を独立させるため、戦士の比較用能力はHP100・攻撃16へ固定します。
// スキルの命中・倍率・解放・CD・吸収を、描画とは独立して検査します。
import { test } from 'node:test';
// 計算結果と期待した値を比較します。
import assert from 'node:assert/strict';
// ゲームと同じ戦闘と設定検証を使います。
import { Battle, type Input } from '../ゲーム本体/戦闘移動回復の中心処理.ts';
// 既存のバランス設定を使い、テストで必要な値だけ固定します。
import { defaultBalance, parseBalance, type Balance } from '../ゲーム本体/ゲーム設定の読み込み確認.ts';
// 当たり判定用の部屋の型です。
import type { Point } from '../ゲーム本体/Tiledマップの読み込みと検証.ts';
// 敵は動かさず、スキルの結果だけを確認できる部屋を用意します。
function create(points: Point[] = [{ x: 300, y: 300 }], changes: Partial<Balance> = {}, random = () => 0.99) {
  // テスト中は自然出現を遅らせ、意図した敵だけを調べます。
  return new Battle({ width: 40, height: 30, tileSize: 32, walls: new Set(), player: { x: 240, y: 300 }, slimes: points }, { ...defaultBalance,playerHp:100,attackDamage:16,playerDefense:2, spawnIntervalSeconds: 3600, criticalChancePercent:0,warriorCriticalBonusPercent:0, slimeHp: 1000, slimeSpeed: 0, slimeTriggerRange: 1, ...changes }, random);
}
// 右側を狙う、何も押していない入力です。
const idle: Input = { x: 0, y: 0, aim: { x: 1000, y: 300 }, attack: false, dodge: false };
// 長い経過時間も、実プレイ同様に50ミリ秒以下へ分けます。
function advance(game: Battle, ms: number) { for (let t = 0; t < ms; t += 25) game.step(Math.min(25, ms - t), idle); }
// 基礎攻撃力と倍率から、通常・クリティカルの値を確かめます。
test('クリティカルは10%の境界で決まり、通常倍率と掛け合わせる', () => {
  // 0.1未満はクリティカルです。
  const crit = create(undefined, { criticalChancePercent: 10 }, () => 0.0999); crit.step(16, { ...idle, attack: true }); assert.equal(crit.slimes[0].hp, 968); assert.equal(crit.events.find(e => e.kind === 'hit')?.critical, true);
  // 境界ちょうどは通常で、倍率を変えると与ダメージへ反映されます。
  const normal = create(undefined, { criticalChancePercent: 10, normalAttackMultiplier: 1.5 }, () => 0.1); normal.step(16, { ...idle, attack: true }); assert.equal(normal.slimes[0].hp, 976); assert.equal(normal.events.find(e => e.kind === 'hit')?.critical, false);
});
// スキル1は近い敵だけを攻撃し、遠い敵へ貫通しません。
test('飛ぶ斬撃は最初の敵で消え、壁と10マスでも止まる', () => {
  // 遠い敵を配列の先頭にし、配列順で命中が決まらないようにします。
  const game = create([{ x: 430, y: 300 }, { x: 360, y: 300 }]); game.player.level = 4; game.step(16, { ...idle, skill: 1 }); advance(game, 400); assert.equal(game.slimes[0].hp, 1000); assert.equal(game.slimes[1].hp, 961); assert.equal(game.projectiles.length, 0);
  // 壁の向こうの敵には当たりません。
  const blocked = create([{ x: 430, y: 300 }]); blocked.player.level = 4; blocked.room.walls.add('10,9'); blocked.step(16, { ...idle, skill: 1 }); advance(blocked, 800); assert.equal(blocked.slimes[0].hp, 1000); assert.equal(blocked.projectiles.length, 0);
  // 10マスより先には飛ばず、敵なしでも自然に消えます。
  const far = create([{ x: 600, y: 300 }]); far.player.level = 4; far.step(16, { ...idle, skill: 1 }); advance(far, 800); assert.equal(far.slimes[0].hp, 1000); assert.equal(far.projectiles.length, 0);
});
// 自己強化は実際の基礎攻撃力を上げ、吸収は実ダメージだけを使います。
test('自己強化は全攻撃の基礎を上げ、実ダメージの10%を吸収し上限を守る', () => {
  // Lv.8の基礎30を1.5倍し、通常攻撃は45になります。
  const game = create(); game.player.level = 8; game.player.hp = 100; game.step(16, { ...idle, skill: 2 }); assert.equal(game.stats.attack, 45); game.step(16, { ...idle, attack: true }); assert.equal(game.slimes[0].hp, 955); assert.equal(game.player.hp, 104.5);
  // 残HP5の敵なら、吸収はオーバーキル45ではなく5の10%です。
  const overkill = create(undefined, { slimeHp: 5 }); overkill.player.level = 8; overkill.player.hp = 100; overkill.step(16, { ...idle, skill: 2 }); overkill.step(16, { ...idle, attack: true }); assert.equal(overkill.player.hp, 100.5);
  // 最大HPを越えて回復しません。
  const capped = create(); capped.player.level = 8; capped.player.hp = capped.stats.maxHp - 1; capped.step(16, { ...idle, skill: 2 }); capped.step(16, { ...idle, attack: true }); assert.equal(capped.player.hp, capped.stats.maxHp);
  // 効果時間が終わると基礎攻撃力は元に戻ります。
  advance(game, 8000); assert.equal(game.stats.attack, 30);
});
// 第3スキルは前方の広い扇だけに確定クリティカルを与えます。
test('必殺斬りは前方・壁判定・確定クリティカル込み倍率を使う', () => {
  // 正面・扇の外・背後・壁の奥の4体を用意します。
  const game = create([{ x: 340, y: 300 }, { x: 240, y: 150 }, { x: 150, y: 300 }, { x: 400, y: 330 }]); game.player.level = 13; game.room.walls.add('11,10'); game.step(16, { ...idle, skill: 3 }); assert.equal(game.slimes[0].hp, 1000); advance(game, defaultBalance.areaAttackWarningMs);
  // Lv.13の攻撃40×必殺4で160。通常クリティカル2倍は重ねません。
  assert.equal(game.slimes[0].hp, 840); assert.equal(game.slimes[1].hp, 1000); assert.equal(game.slimes[2].hp, 1000); assert.equal(game.slimes[3].hp, 1000); assert.equal(game.events.find(e => e.kind === 'hit')?.critical, true);
});
// 未習得・CD・回避・停止で、技が意図せず使われないようにします。
test('解放・CD・一時停止・回避を守り、再挑戦で初期化する', () => {
  // 未習得ではCDすら消費しません。
  const game = create([]); game.step(16, { ...idle, skill: 1 }); assert.equal(game.skillReady[0], 0); assert.equal(game.projectiles.length, 0);
  // 発動直後に再入力しても、斬撃は増えません。
  game.player.level = 4; game.step(16, { ...idle, skill: 1 }); const ready = game.skillReady[0]; game.step(16, { ...idle, skill: 1 }); assert.equal(game.projectiles.length, 1); assert.equal(game.skillReady[0], ready);
  // 一時停止中は飛距離とCDを含む全状態を止めます。
  game.paused = true; const snapshot = JSON.stringify(game); advance(game, 1000); assert.equal(JSON.stringify(game), snapshot);
  // 回避中の技も使えません。
  const dodge = create([]); dodge.player.level = 13; dodge.step(16, { ...idle, dodge: true, skill: 3 }); assert.equal(dodge.skillReady[2], 0);
  // 新しい戦闘には自己強化や斬撃が残りません。
  const fresh = create([]); assert.equal(fresh.buffUntil, 0); assert.deepEqual(fresh.skillReady, [0, 0, 0]); assert.equal(fresh.projectiles.length, 0);
});
// 吸収・確率・範囲などの設定値を、読み込み時に検証します。
test('不正な倍率・確率・CD・範囲を拒否する', () => {
  // 編集ミスがあっても、ゲームへ異常な数値を渡しません。
  for (const change of [{ criticalChancePercent: 101 }, { skill2LifestealPercent: 101 }, { skill3ArcDegrees: 181 }, { skill1CooldownSeconds: 0 }, { skill1DamageMultiplier: -1 }, { skill1SpeedTilesPerSecond: Infinity }]) assert.throws(() => parseBalance({ ...defaultBalance,playerHp:100,attackDamage:16,warriorCriticalBonusPercent:0,playerDefense:2, ...change }));
});
