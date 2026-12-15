// バランス変更から挙動の検査を独立させるため、戦士の比較用能力はHP100・攻撃16へ固定します。
// レベルアップとHP色の境界を、画面表示とは独立して確かめます。
import { test } from 'node:test';
// 期待値と実際の結果を比較します。
import assert from 'node:assert/strict';
// 実際の戦闘処理と、HP表示の判定を使います。
import { Battle } from '../ゲーム本体/戦闘移動回復の中心処理.ts';
// 検証に使う初期設定を読み込みます。
import { defaultBalance as initialBalance, parseBalance } from '../ゲーム本体/ゲーム設定の読み込み確認.ts';
// 経験値の境界検査は10EXPで固定し、ユーザーが調整した実プレイの値は変更しません。
const defaultBalance = { ...initialBalance,playerHp:100,attackDamage:16, playerDefense: 0, criticalChancePercent:0,warriorCriticalBonusPercent:0, slimeExperience: 10 };
// 残量の色を判定する共通処理です。
import { healthState } from '../ゲーム本体/HPレベル表示用のデータ.ts';
// 能力計算と、スキルの到達レベルも同じ設定から確かめます。
import { playerStats, skillMilestones } from '../ゲーム本体/経験値レベル覚醒の計算.ts';
// 一撃で倒せる近くの敵を用意し、経験値処理を再現します。
function battle(count = 1, overrides = {}) {
  // ユーザーの編集マップを使わず、壁のない小部屋を作ります。
  return new Battle({ width: 30, height: 18, tileSize: 32, walls: new Set(), player: { x: 240, y: 300 }, slimes: Array.from({ length: count }, (_, i) => ({ x: 270 + i * 10, y: 300 })) }, { ...defaultBalance,playerHp:100,warriorCriticalBonusPercent:0,playerDefense:0, attackDamage: 100, ...overrides });
}
// 右側へ剣を振る入力です。
const attack = { x: 0, y: 0, aim: { x: 400, y: 300 }, attack: true, dodge: false };
// 非致死ダメージ・撃破・重複入力を区別します。
test('経験値は撃破時に一度だけ、必要量ちょうどでレベルアップする', () => {
  // 3体同時に倒すと、10×3でLv.2へちょうど進みます。
  const game = battle(3); game.step(16, attack); assert.equal(game.player.level, 2); assert.equal(game.player.experience, 0); assert.equal(game.experienceToNextLevel, 50);
  // 倒した敵へ再び攻撃しても経験値は増えません。
  game.step(450, attack); game.step(450, attack); assert.equal(game.player.level, 2); assert.equal(game.player.experience, 0);
  // 倒しきれなければ経験値はまだ入りません。
  const hurt = battle(1, { attackDamage: 1 }); hurt.step(16, attack); assert.equal(hurt.player.experience, 0);
});
// 覚醒は一度だけ適用し、成長と画面に同じ値を使います。
test('Lv.15で剣聖となり、最大HPの増加分を回復し、倍率は重複しない', () => {
  // 大量の経験値でも、設定した15で必ず止まります。
  const game = battle(1, { slimeExperience: 10000 }); game.player.hp = 72; game.step(16, attack);
  // 成長後の最大HP・攻撃・防御へ1.5倍を掛けます。
  assert.equal(game.player.level, 15); assert.equal(game.stats.maxHp, 318); assert.equal(game.stats.attack, 192); assert.equal(game.stats.defense, 21); assert.equal(game.stats.awakened, true); assert.equal(game.player.hp, 290);
  // 何回表示しても倍率が増えません。
  assert.deepEqual(game.stats, game.stats); assert.equal(game.player.experience, 0);
  // 通常設定の攻撃力と、覚醒直前の能力を比較します。
  assert.equal(playerStats(15, defaultBalance).attack, 66); assert.equal(playerStats(14, defaultBalance).awakened, false);
  // 指定されたスキル枠の解放順序を保ちます。
  assert.deepEqual(skillMilestones(defaultBalance), [4, 8, 13]);
});
// 全回復ではなく、増えた最大HPだけを現在HPへ足すことを確認します。
test('レベルアップのHP回復は増加分だけで、複数上昇・上限・成長0にも対応する', () => {
  // 60/100からレベルが1つ上がると、68/108になります。
  const single = battle(1, { slimeExperience: 30 }); single.player.hp = 60; single.step(16, attack); assert.equal(single.player.hp, 68); assert.equal(single.stats.maxHp, 108);
  // 3レベル分をまとめて上げる場合は、24回復します。
  const multiple = battle(1, { slimeExperience: 200 }); multiple.player.hp = 60; multiple.step(16, attack); assert.equal(multiple.player.hp, 84);
  // 元が満タンなら成長後も満タンになり、設定したレベル上限までの分だけ回復します。
  const capped = battle(1, { slimeExperience: 200, maxLevel: 3 }); capped.step(16, attack); assert.equal(capped.player.hp, 116); assert.equal(capped.stats.maxHp, 116);
  // 最大HPが増えない設定では回復しません。
  const flat = battle(1, { slimeExperience: 30, hpPerLevel: 0 }); flat.player.hp = 60; flat.step(16, attack); assert.equal(flat.player.hp, 60);
  // 経験値が足りないときや、すでに最大レベルなら回復しません。
  const unchanged = battle(); unchanged.player.hp = 60; unchanged.step(16, attack); assert.equal(unchanged.player.hp, 60);
  // 最大レベルでの撃破も、回復を繰り返す手段にはしません。
  const maximum = battle(); maximum.player.level = 15; maximum.player.hp = 60; maximum.step(16, attack); assert.equal(maximum.player.hp, 60);
});
// 表示だけでなく、能力値が実際のダメージにも反映されることを確かめます。
test('成長後の攻撃を使い、防御しても最低1ダメージを受ける', () => {
  // 覚醒した戦士の攻撃力を、敵の残HPとの差で確認します。
  const awakened = battle(1, { slimeHp: 1000 }); awakened.player.level = 15; awakened.step(16, attack); assert.equal(awakened.slimes[0].hp, 1000 - awakened.stats.attack);
  // 高防御でも、ダメージを完全に0にはしません。
  const guarded = battle(1, { playerDefense: 100 });
  // 操作せずに予兆の終了を待ちます。
  for (let i = 0; i < 18; i++) guarded.step(50, { ...attack, attack: false });
  // 1回分の最低ダメージがHPへ反映されます。
  assert.equal(guarded.player.hp, 99); assert.equal(guarded.events.filter(event => event.kind === 'hurt').length, 1);
  // 解放順序・覚醒倍率・負の防御は、設定読み込み時に止めます。
  for (const invalid of [{ secondSkillLevel: 4 }, { awakeningMultiplier: 0 }, { playerDefense: -1 }]) assert.throws(() => parseBalance({ ...defaultBalance,playerHp:100,attackDamage:16,warriorCriticalBonusPercent:0,playerDefense:0, ...invalid }));
});
// 大きな経験値でも、持ち越しと上限を正しく処理します。
test('経験値の持ち越し・複数レベル上昇・最大レベル・再挑戦', () => {
  // 30+50+70を消費し、Lv.4に50EXP残ります。
  const game = battle(1, { slimeExperience: 200 }); game.step(16, attack); assert.equal(game.player.level, 4); assert.equal(game.player.experience, 50);
  // 上限Lv.3の場合はそこで止め、余分な経験値を残しません。
  const capped = battle(1, { slimeExperience: 200, maxLevel: 3 }); capped.step(16, attack); assert.equal(capped.player.level, 3); assert.equal(capped.player.experience, 0);
  // 再挑戦と停止中の入力では、不意にレベルが増えません。
  const fresh = battle(); fresh.paused = true; fresh.step(16, attack); assert.equal(fresh.player.level, 1); assert.equal(fresh.player.experience, 0);
});
// 割合と境界を確認し、最大HPが変わっても同じ表示になります。
test('HPの50%・25%・0で色が変わり、設定の逆転を拒否する', () => {
  // 境界の直前・直後を、それぞれ比較します。
  for (const [hp, expected] of [[100, 'healthy'], [51, 'healthy'], [50, 'caution'], [26, 'caution'], [25, 'danger'], [1, 'danger'], [0, 'dead']] as const) assert.equal(healthState(hp, 100, 50, 25), expected);
  // 数値ではなく割合で変わることも確認します。
  assert.equal(healthState(50, 200, 50, 25), 'danger');
  // 色の順序や経験値の小数は、設定の読み込み時に拒否します。
  for (const invalid of [{ hpRedPercent: 60 }, { hpYellowPercent: 100 }, { slimeExperience: 0.5 }, { maxLevel: 1000 }]) assert.throws(() => parseBalance({ ...defaultBalance,playerHp:100,attackDamage:16,warriorCriticalBonusPercent:0,playerDefense:0, ...invalid }));
});
