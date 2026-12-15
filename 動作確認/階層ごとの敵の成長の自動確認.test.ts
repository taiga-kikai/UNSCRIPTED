// 階層別の敵が出現後に変化しないことを、実際の戦闘と共通の計算で確認します。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { snapshotEnemyStats } from '../ゲーム本体/階層とレベルに応じた敵の強さ.ts';
import { defaultBalance as b, parseBalance } from '../ゲーム本体/ゲーム設定の読み込み確認.ts';
import { Battle, type Slime } from '../ゲーム本体/戦闘移動回復の中心処理.ts';
import { enemyMaxHp, newEnemyStats } from '../ゲーム本体/モンスターの種類と画像名.ts';
import type { Room } from '../ゲーム本体/Tiledマップの読み込みと検証.ts';
// 壁や個人のマップ編集に左右されない、十分に広い検証用の床です。
const room = (floor = 1): Room => ({ analysisFloor: floor, width: 80, height: 60, tileSize: 32, walls: new Set(), player: { x: 640, y: 640 }, slimes: [] });
const idle = { x: 0, y: 0, aim: { x: 700, y: 640 }, attack: false, dodge: false };
const base = { hp: 100, damage: 20, defense: 2, speed: 80, experience: 100 };
// 多人数を合計せず平均で扱い、階層の下限と上限を守ります。
test('階層の範囲で敵レベルを決め、同じ平均なら人数で強さが変わらない', () => {
  assert.deepEqual(snapshotEnemyStats(base, 2, [6], b), snapshotEnemyStats(base, 2, [4, 8], b));
  assert.equal(snapshotEnemyStats(base, 1, [15, 15], b)!.level, 3);
  assert.equal(snapshotEnemyStats(base, 2, [1], b)!.level, 4);
  assert.equal(snapshotEnemyStats(base, 3, [1], b)!.level, 9);
  assert.equal(snapshotEnemyStats(base, 3, [15], b)!.level, 13);
  assert.equal(snapshotEnemyStats(base, undefined, [15], b), undefined);
});
// 目標到達時の報酬だけを抑え、メタルなど基本報酬の比率は維持します。
test('経験値は25％、目標レベル以上でさらに20％、敵の速度は増やさない', () => {
  assert.equal(snapshotEnemyStats(base, 1, [1], b)!.experience, 25);
  assert.equal(snapshotEnemyStats(base, 1, [3], b)!.experience, 5);
  assert.equal(snapshotEnemyStats({ ...base, experience: 300 }, 1, [1], b)!.experience, 75);
  const strong = snapshotEnemyStats(base, 3, [12], b)!;
  assert.ok(strong.hp > base.hp && strong.damage > base.damage && strong.defense > base.defense);
  assert.equal(strong.speed, base.speed);
  assert.ok(Object.isFrozen(strong));
});
// 現在の敵を残したままチームが成長した場合、新たに湧く敵だけへ反映します。
test('1.5秒後に新しい敵が湧き、成長・死亡・仲間加入で既存能力は再計算しない', () => {
  const r = room(2); r.slimes = [{ x: 1200, y: 1000, kind: 'slime' }];
  const game = new Battle(r, { ...b, maxMonsters: 10 }, () => 0.999);
  game.configureParty({ player: 'warrior', companions: ['knight', 'archer'] });
  const existing = game.slimes[0], saved = { ...existing.spawnStats! };
  game.player.level = 8; game.knights[0].level = 4; game.knights[1].level = 6; game.knights[0].hp = 0;
  for (let time = 0; time < 1450; time += 50) game.step(50, idle);
  assert.equal(game.slimes.length, 1);
  game.step(50, idle);
  assert.equal(game.slimes.length, 2);
  assert.equal(game.slimes[1].spawnStats!.teamLevel, 6);
  assert.equal(game.slimes[1].spawnStats!.level, 6);
  assert.deepEqual(existing.spawnStats, saved);
  assert.equal(enemyMaxHp(existing, b), saved.hp);
});
// 近接・遠距離・大型・新種の各経路で同じ能力を保持します。
test('既存4種と新種のHP・防御・攻撃・報酬は出現時の控えを参照する', () => {
  for (const kind of ['slime', 'skeleton', 'dragon', 'golem', 'goblin', 'metal-slime'] as const) {
    const r = room(3); r.slimes = [{ x: 1000, y: 640, kind }];
    const game = new Battle(r, b), enemy = game.slimes[0], saved = enemy.spawnStats!;
    assert.equal(enemy.hp, saved.hp);
    assert.equal(enemyMaxHp(enemy, b), saved.hp);
    if (enemy.species) {
      const stats = newEnemyStats(enemy.species, { ...b, goblinDamage: 999, goblinHp: 999 }, saved);
      assert.equal(stats.damage, saved.damage); assert.equal(stats.hp, saved.hp); assert.equal(stats.defense, saved.defense);
    }
    game.player.level = 15;
    assert.equal(enemyMaxHp(enemy, b), saved.hp);
  }
});
// 出現時の攻撃力を矢へコピーし、着弾時のチームレベルから威力を作り直しません。
test('スケルトンの矢へ固定攻撃力が渡り、撃破経験値も出現時のまま', () => {
  const r = room(2); r.slimes = [{ x: 1000, y: 640, kind: 'skeleton' }];
  const game = new Battle(r, b), enemy = game.slimes[0], saved = enemy.spawnStats!;
  enemy.phase = 'warning'; enemy.until = 0; enemy.blast = { ...game.player };
  game.step(50, idle);
  assert.equal(game.arrows[0].damage, saved.damage);
  const hit = (game as unknown as { hit(enemy: Slime, damage: number, id: number, critical: boolean): void }).hit.bind(game);
  hit(enemy, 100000, 1, false);
  assert.equal(game.player.experience, saved.experience);
  hit(enemy, 100000, 1, false);
  assert.equal(game.player.experience, saved.experience);
});
// 入力ミスで階層の範囲が逆になったり、極端な倍率になったりする設定を拒否します。
test('敵レベルと経験値の不正な設定を拒否する', () => {
  for (const invalid of [{ floor1EnemyMinLevel: 4 }, { floor2EnemyMaxLevel: 3 }, { floor3TargetLevel: 15 }, { enemyExperienceMultiplier: 2 }, { enemyOverTargetExperienceMultiplier: 0 }, { enemyHpGrowthPercentPerLevel: 101 }, { floor1EnemyMaxLevel: 2.5 }]) assert.throws(() => parseBalance({ ...b, ...invalid }));
  assert.equal(parseBalance(b).spawnIntervalSeconds, 1.5);
});
