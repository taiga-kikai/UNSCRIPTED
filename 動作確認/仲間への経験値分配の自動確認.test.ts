// 仲間の成長と、上限到達時の経験値の再分配を検査します。
import { test } from 'node:test';
// 数値を比較して、経験値の消失や二重配布を検出します。
import assert from 'node:assert/strict';
// 実際の戦闘と共通の分配・能力計算を読みます。
import { distributeExperience, knightStats, experienceRequired } from '../ゲーム本体/経験値レベル覚醒の計算.ts';
// 設定を読み、ユーザーの調整とは別に検査値を固定します。
import { defaultBalance } from '../ゲーム本体/ゲーム設定の読み込み確認.ts';
// 敵の撃破から仲間の表示用データまで、同じ戦闘処理で確認します。
import { Battle } from '../ゲーム本体/戦闘移動回復の中心処理.ts';
// 必要経験値はLv.1が30、以後20ずつ増加する設定です。
const balance = { ...defaultBalance, maxLevel: 15, levelExperienceBase: 30, levelExperienceIncrease: 20, criticalChancePercent:0,warriorCriticalBonusPercent:0, attackDamage: 100, slimeHp: 1, slimeExperience: 60 };
// 端数を捨てず、2人で均等分配します。
test('2人で経験値を半分ずつ受け取る', () => { const members = [{ level: 1, experience: 0 }, { level: 1, experience: 0 }]; distributeExperience(members, 11, balance); assert.deepEqual(members.map(member => member.experience), [5.5, 5.5]); });
// 既に最大レベルの人には配らず、残りの2人へ回します。
test('3人中1人がLv15なら残り2人へ均等に分配する', () => { const members = [{ level: 15, experience: 0 }, { level: 1, experience: 0 }, { level: 1, experience: 0 }]; distributeExperience(members, 20, balance); assert.deepEqual(members.map(member => member.experience), [0, 10, 10]); });
// 今回の撃破でLv15になった人の余剰も再分配します。
test('上限到達時に余った経験値を残りへ再分配する', () => { const members = [{ level: 14, experience: experienceRequired(14, balance) - 2 }, { level: 1, experience: 0 }, { level: 1, experience: 0 }]; distributeExperience(members, 30, balance); assert.deepEqual(members, [{ level: 15, experience: 0 }, { level: 1, experience: 14 }, { level: 1, experience: 14 }]); });
// 全員上限でも無限に分配を続けません。
test('全員上限は経験値0のまま終了する', () => { const members = [{ level: 15, experience: 0 }]; distributeExperience(members, 100000, balance); assert.equal(members[0].experience, 0); });
// 死亡中と未救出を除外し、生存する主人公へ経験値を回します。
test('死亡中の仲間と未救出は成長せず、生存者へ分配する', () => { const game = new Battle({ width: 30, height: 18, tileSize: 32, walls: new Set(), player: { x: 240, y: 300 }, slimes: [{ x: 270, y: 300 }], knights: [{ x: 500, y: 300 }, { x: 800, y: 300 }], randomSpawns: false }, balance); game.knights[0].rescued = true; game.knights[0].hp = 0; game.step(16, { x: 0, y: 0, aim: { x: 400, y: 300 }, attack: true, dodge: false }); assert.equal(game.player.level, 2); assert.equal(game.knights[0].level, 1); assert.equal(game.knights[0].hp, 0); assert.equal(game.knights[1].level, 1); assert.equal(knightStats(2, balance).maxHp, balance.knightHp + balance.hpPerLevel); game.enterRoom({ width: 30, height: 18, tileSize: 32, walls: new Set(), player: { x: 240, y: 300 }, slimes: [], randomSpawns: false }); assert.equal(game.knights[0].level, 1); assert.equal(game.knights.length, 1); });

// 死亡した主人公も対象外にし、蘇生後の撃破から再び分配へ参加します。
test('死亡中の主人公は経験値を受け取らず、蘇生後は再び参加する', () => {
  // 敵2体と救出済みの仲間を用意し、通常の撃破処理へ渡します。
  const game = new Battle({ width: 30, height: 18, tileSize: 32, walls: new Set(), player: { x: 240, y: 300 }, slimes: [{ x: 500, y: 300 }, { x: 600, y: 300 }], knights: [{ x: 800, y: 300 }], randomSpawns: false }, { ...balance, slimeExperience: 12 });
  // 死亡前の経験値を保持し、生存する仲間だけへ12を配ります。
  game.knights[0].rescued = true; game.player.experience = 7; game.player.hp = 0; (game as unknown as { hit: (enemy: Battle["slimes"][number], power: number, id: number, critical: boolean) => void }).hit(game.slimes[0], 100, 1, false);
  assert.equal(game.player.experience, 7); assert.equal(game.player.level, 1); assert.equal(game.knights[0].experience, 12);
  // HPが戻った後の撃破では2人が6ずつ受け取り、死亡中の分は後払いされません。
  game.player.hp = 30; (game as unknown as { hit: (enemy: Battle["slimes"][number], power: number, id: number, critical: boolean) => void }).hit(game.slimes[1], 100, 2, false);
  assert.equal(game.player.experience, 13); assert.equal(game.knights[0].experience, 18);
});
// 生存者が上限なら、死亡中の低レベル者に経験値を回さず破棄します。
test('生存者が全員上限でも死亡中の仲間には分配しない', () => {
  // 最大レベルの主人公と死亡した仲間を用意します。
  const game = new Battle({ width: 30, height: 18, tileSize: 32, walls: new Set(), player: { x: 240, y: 300 }, slimes: [{ x: 500, y: 300 }], knights: [{ x: 800, y: 300 }], randomSpawns: false }, balance);
  // 撃破しても死亡者のレベルと既存の経験値は変わりません。
  game.player.level = 15; game.knights[0].rescued = true; game.knights[0].hp = 0; game.knights[0].experience = 9; (game as unknown as { hit: (enemy: Battle["slimes"][number], power: number, id: number, critical: boolean) => void }).hit(game.slimes[0], 100, 1, false);
  assert.equal(game.knights[0].experience, 9); assert.equal(game.knights[0].level, 1); assert.equal(game.player.experience, 0);
});
