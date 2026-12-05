// 成長量やスキル解放レベルは、共通の設定から読み取ります。
import type { Balance } from './balance.ts';
// レベルに応じた能力を計算します。装備の効果はまだ含めません。
export function playerStats(level: number, balance: Balance) {
  // 覚醒レベルへ到達すると、通常の成長後に倍率を掛けます。
  const awakened = level >= balance.awakeningLevel, multiplier = awakened ? balance.awakeningMultiplier : 1;
  // 小数は切り捨て、画面表示と実際の戦闘を同じ整数にします。
  return { maxHp: Math.floor((balance.playerHp + (level - 1) * balance.hpPerLevel) * multiplier), attack: Math.floor((balance.attackDamage + (level - 1) * balance.attackPerLevel) * multiplier), defense: Math.floor((balance.playerDefense + (level - 1) * balance.defensePerLevel) * multiplier), awakened };
}
// スキルの解放レベルを、表示と発動条件で共通に使えるように返します。
export function skillMilestones(balance: Balance) { return [balance.firstSkillLevel, balance.secondSkillLevel, balance.thirdSkillLevel]; }
