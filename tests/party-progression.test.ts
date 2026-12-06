// 仲間の成長と、上限到達時の経験値の再分配を検査します。
import { test } from 'node:test';
// 数値を比較して、経験値の消失や二重配布を検出します。
import assert from 'node:assert/strict';
// 実際の戦闘と共通の分配・能力計算を読みます。
import { distributeExperience, knightStats, experienceRequired } from '../src/progression.ts';
// 設定を読み、ユーザーの調整とは別に検査値を固定します。
import { defaultBalance } from '../src/balance.ts';
// 敵の撃破から仲間の表示用データまで、同じ戦闘処理で確認します。
import { Battle } from '../src/combat.ts';
// 必要経験値はLv.1が30、以後20ずつ増加する設定です。
const balance = { ...defaultBalance, maxLevel: 15, levelExperienceBase: 30, levelExperienceIncrease: 20, criticalChancePercent: 0, attackDamage: 100, slimeHp: 1, slimeExperience: 60 };
// 端数を捨てず、2人で均等分配します。
test('2人で経験値を半分ずつ受け取る', () => { const members = [{ level: 1, experience: 0 }, { level: 1, experience: 0 }]; distributeExperience(members, 11, balance); assert.deepEqual(members.map(member => member.experience), [5.5, 5.5]); });
// 既に最大レベルの人には配らず、残りの2人へ回します。
test('3人中1人がLv15なら残り2人へ均等に分配する', () => { const members = [{ level: 15, experience: 0 }, { level: 1, experience: 0 }, { level: 1, experience: 0 }]; distributeExperience(members, 20, balance); assert.deepEqual(members.map(member => member.experience), [0, 10, 10]); });
// 今回の撃破でLv15になった人の余剰も再分配します。
test('上限到達時に余った経験値を残りへ再分配する', () => { const members = [{ level: 14, experience: experienceRequired(14, balance) - 2 }, { level: 1, experience: 0 }, { level: 1, experience: 0 }]; distributeExperience(members, 30, balance); assert.deepEqual(members, [{ level: 15, experience: 0 }, { level: 1, experience: 14 }, { level: 1, experience: 14 }]); });
// 全員上限でも無限に分配を続けません。
test('全員上限は経験値0のまま終了する', () => { const members = [{ level: 15, experience: 0 }]; distributeExperience(members, 100000, balance); assert.equal(members[0].experience, 0); });
// 未救出を除外し、死亡中の成長で勝手に復活させません。
test('撃破で救出済み仲間も成長し、未救出は成長しない', () => { const game = new Battle({ width: 30, height: 18, tileSize: 32, walls: new Set(), player: { x: 240, y: 300 }, slimes: [{ x: 270, y: 300 }], knights: [{ x: 500, y: 300 }, { x: 800, y: 300 }], randomSpawns: false }, balance); game.knights[0].rescued = true; game.knights[0].hp = 0; game.step(16, { x: 0, y: 0, aim: { x: 400, y: 300 }, attack: true, dodge: false }); assert.equal(game.player.level, 2); assert.equal(game.knights[0].level, 2); assert.equal(game.knights[0].hp, 0); assert.equal(game.knights[1].level, 1); assert.equal(knightStats(2, balance).maxHp, balance.knightHp + balance.hpPerLevel); game.enterRoom({ width: 30, height: 18, tileSize: 32, walls: new Set(), player: { x: 240, y: 300 }, slimes: [], randomSpawns: false }); assert.equal(game.knights[0].level, 2); assert.equal(game.knights.length, 1); });
