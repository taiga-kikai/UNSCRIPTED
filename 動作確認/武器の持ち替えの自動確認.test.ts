// 装備の補正とモンスターの薬ドロップを、本番と同じ処理で確かめます。
import { test } from 'node:test';
// HPや個数の期待値を比較します。
import assert from 'node:assert/strict';
// 敵への攻撃・取得・成長をそのまま動かします。
import { Battle } from '../ゲーム本体/戦闘移動回復の中心処理.ts';
// ユーザーの設定は変更せず、検査用コピーだけを使います。
import { defaultBalance, parseBalance } from '../ゲーム本体/ゲーム設定の読み込み確認.ts';
// 検査専用の床と出現位置の型です。
import type { Room } from '../ゲーム本体/Tiledマップの読み込みと検証.ts';
// 操作対象の右側に敵を置き、薬が自動取得されない距離で撃破します。
const room = (): Room => ({ width: 30, height: 18, tileSize: 32, walls: new Set(), player: { x: 240, y: 300 }, slimes: [{ x: 300, y: 300 }], randomSpawns: false });
// 攻撃と待機に共通の入力です。
const idle = { x: 0, y: 0, aim: { x: 300, y: 300 }, attack: false, dodge: false };
// 10%の境界と0・100%を固定乱数で調べます。
test('スライムとスケルトン撃破の瞬間だけ薬を抽選し、死体から増殖しない', () => {
  // 0%・100%・10%の直前直後を、両方の敵で確認します。
  for (const skeleton of [false, true]) for (const [chance, roll, expected] of [[0, 0, 0], [100, 0.999, 1], [10, 0.0999, 1], [10, 0.1, 0]]) {
    // 攻撃と経験値を固定し、レベルアップに依存させません。
    const game = new Battle(room(), { ...defaultBalance,mimicChestPercent:0, criticalChancePercent:0,warriorCriticalBonusPercent:0, attackDamage: 100, slimeHp: 1, slimeExperience: 1, skeletonExperience: 1, potionDropPercent: chance }, () => roll); game.slimes[0].skeleton = skeleton;
    // 1体を倒し、地面に出た薬だけを数えます。
    game.step(16, { ...idle, attack: true }); assert.equal(game.drops.length, expected); if (expected) assert.equal(game.drops[0].kind, 'potion');
    // 死体へ攻撃を繰り返しても、抽選はやり直しません。
    for (let i = 0; i < 20; i++) game.step(50, { ...idle, attack: true }); assert.equal(game.drops.length, expected);
  }
});
// 剣の装備効果が数値と実ダメージの両方に現れ、重複しないことを確認します。
test('宝箱の鉄の剣を自動装備し、攻撃へ加算・強化へ反映・階層移動で保持する', () => {
  // 箱は近く、敵はHP1000にして撃破経験値を混ぜません。
  const game = new Battle({ ...room(), chests: [{ x: 260, y: 300 }] }, { ...defaultBalance,mimicChestPercent:0, slimeHp: 1000, attackDamage: 16, ironSwordAttackBonus: 8, criticalChancePercent:0,warriorCriticalBonusPercent:0, skill2AttackMultiplier: 1.5 },()=>0);
  // 開封と同時に近くの剣を取得して、攻撃16→24になります。
  game.step(16, { ...idle, interact: true, attack: true }); assert.equal(game.weaponName, '鉄の剣'); assert.equal(game.swordCount, 1); assert.equal(game.stats.attack, 24); assert.equal(game.slimes[0].hp, 976); assert.equal(game.drops.length, 0);
  // 自己強化は装備分も含めた攻撃力へ掛かります。
  game.buffUntil = game.elapsed + 1000; assert.equal(game.stats.attack, 36); game.buffUntil = 0;
  // 別階層でも装備を持ち越し、同じ剣の2本目で補正を重ねません。
  game.enterRoom({ ...room(), chests: [{ x: 260, y: 300 }] }); game.step(16, { ...idle, interact: true }); assert.equal(game.swordCount, 2); assert.equal(game.stats.attack, 24);
  // 再挑戦は初期装備へ戻り、入手した剣を残しません。
  const fresh = new Battle(room(), defaultBalance); assert.equal(fresh.swordCount, 0); assert.equal(fresh.weaponName, '初期の剣');
});
// ドロップ設定の0%は許可し、不正な割合や個数は拒否します。
test('薬ドロップと装備補正の設定を検証する', () => {
  // ドロップなし、補正なしも比較用の正当な設定です。
  assert.equal(parseBalance({ ...defaultBalance,mimicChestPercent:0, potionDropPercent: 0, ironSwordAttackBonus: 0 }).potionDropPercent, 0);
  // 上限超えや負数、小数個数は読み込ませません。
  for (const invalid of [{ potionDropPercent: 101 }, { potionDropPercent: -1 }, { potionDropCount: 1.5 }, { ironSwordAttackBonus: -1 }]) assert.throws(() => parseBalance({ ...defaultBalance,mimicChestPercent:0, ...invalid }));
});
// 装備一覧・持ち替え・初期装備への復帰を、戦闘と同じ状態で検査します。
test('所持装備だけを停止中に付け替え、攻撃力・持ち越し・再挑戦を一致させる', () => {
  // 最初は初期の剣だけ表示し、未所持の鉄の剣を拒否します。
  const game = new Battle({ ...room(), chests: [{ x: 260, y: 300 }] }, { ...defaultBalance,mimicChestPercent:0, attackDamage: 16, ironSwordAttackBonus: 8, slimeHp: 1000, criticalChancePercent:0,warriorCriticalBonusPercent:0 },()=>0);
  assert.deepEqual(game.equipment.map(item => [item.id, item.count, item.equipped]), [['starter', 1, true]]); game.paused = true; assert.equal(game.equipWeapon('iron-sword'), false); assert.equal(game.equipWeapon('unknown'), false); assert.equal(game.equipWeapon(null), false);
  // 初回取得で自動装備し、一覧に初期の剣と鉄の剣を残します。
  game.paused = false; game.step(16, { ...idle, interact: true }); assert.equal(game.equipment.length, 2); assert.equal(game.weaponName, '鉄の剣'); assert.equal(game.stats.attack, 24);
  // 戦闘中には持ち替えられず、停止メニューからだけ初期の剣へ戻せます。
  assert.equal(game.equipWeapon('starter'), false); game.paused = true; const hp = game.player.hp, time = game.elapsed, ready = [...game.skillReady]; assert.equal(game.equipWeapon('starter'), true); assert.equal(game.weaponName, '初期の剣'); assert.equal(game.stats.attack, 16); assert.equal(game.player.hp, hp); assert.equal(game.elapsed, time); assert.deepEqual(game.skillReady, ready);
  // すでに装備した物の再適用では補正を重ねません。
  assert.equal(game.equipWeapon('starter'), false); assert.equal(game.equipWeapon('iron-sword'), true); assert.equal(game.stats.attack, 24); assert.equal(game.equipWeapon('iron-sword'), false);
  // 付け替え後の実際の通常攻撃にも、選んだ武器の補正だけを反映します。
  game.equipWeapon('starter'); game.paused = false; game.step(16, { ...idle, attack: true }); assert.equal(game.slimes[0].hp, 984);
  // 初期の剣を選んだ状態で階層移動しても、装備と所持数を保持します。
  game.enterRoom({ ...room(), chests: [{ x: 260, y: 300 }] }); assert.equal(game.equippedWeapon, 'starter'); game.step(16, { ...idle, interact: true }); assert.equal(game.swordCount, 2); assert.equal(game.equippedWeapon, 'starter'); assert.equal(game.stats.attack, 16);
  // 勝敗確定後は装備を変更できず、再挑戦は初期の剣だけに戻ります。
  game.paused = true; game.result = 'won'; assert.equal(game.equipWeapon('iron-sword'), false); game.result = 'lost'; assert.equal(game.equipWeapon('iron-sword'), false); assert.equal(new Battle(room(), defaultBalance).equipment.length, 1);
});
