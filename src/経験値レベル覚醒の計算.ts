// ファイルの役割：経験値・レベル・覚醒・成長を計算します。詳しい場所の案内は 編集したい目的から探す案内.md。
// 職業ごとの初期能力を、共通の成長式へ渡します。
import { allyProfile, type AllyJob } from './職業ごとの仲間の基本設定.ts';
// 成長量やスキル解放レベルは、共通の設定から読み取ります。
import type { Balance } from './ゲーム設定の読み込み確認.ts';
// レベルに応じた能力を計算します。装備の効果はまだ含めません。
export function playerStats(level: number, balance: Balance) {
  // 覚醒レベルへ到達すると、通常の成長後に倍率を掛けます。
  const awakened = level >= balance.awakeningLevel, multiplier = awakened ? balance.awakeningMultiplier : 1;
  // 小数は切り捨て、画面表示と実際の戦闘を同じ整数にします。
  return { maxHp: Math.floor((balance.playerHp + (level - 1) * balance.hpPerLevel) * multiplier), attack: Math.floor((balance.attackDamage + (level - 1) * balance.attackPerLevel) * multiplier), defense: Math.floor((balance.playerDefense + (level - 1) * balance.defensePerLevel) * multiplier), awakened };
}
// スキルの解放レベルを、表示と発動条件で共通に使えるように返します。
export function skillMilestones(balance: Balance) { return [balance.firstSkillLevel, balance.secondSkillLevel, balance.thirdSkillLevel]; }

// 仲間の成長は仮に主人公と同じ増加量を使い、職業固有の初期能力に加えます。
export function knightStats(level: number, balance: Balance, job: AllyJob = 'knight') {
  // 仲間の戦士も、操作する戦士と同じ能力・覚醒倍率にします。
  if (job === 'warrior') return { ...playerStats(level, balance), healing: 0 };
  // 職業ごとの覚醒倍率を選び、魔導士は攻撃、聖者は回復を特に伸ばします。
  const base = allyProfile(job, balance), awakened = level >= balance.awakeningLevel, multiplier = !awakened ? 1 : { dancer:balance.dancerAwakeningMultiplier,gambler:balance.gamblerAwakeningMultiplier, knight: balance.knightAwakeningMultiplier, thief: balance.thiefAwakeningMultiplier, 'offensive-mage': balance.mageAwakeningMultiplier, 'support-mage': balance.supportAwakeningMultiplier, archer: balance.archerAwakeningMultiplier }[job];
  // 回復力は僧侶と踊り子が持ち、他職は回復武器の補正を別に加えます。
  return { maxHp: Math.floor((base.hp + (level - 1) * balance.hpPerLevel) * multiplier), attack: Math.floor((base.attack + (level - 1) * balance.attackPerLevel) * (awakened && job === 'offensive-mage' ? balance.mageAwakeningAttackMultiplier : multiplier)), defense: Math.floor((base.defense + (level - 1) * balance.defensePerLevel) * multiplier), healing: job==='dancer'?(balance.dancerHealPower+(level-1)*balance.dancerHealPerLevel)*multiplier:job === 'support-mage' ? (balance.supportHealPower + (level - 1) * balance.supportHealPerLevel) * (awakened ? balance.supportAwakeningHealMultiplier : 1) : 0, awakened };
}
// 次のレベルまでの必要経験値は、主人公と仲間で同じ式を使います。
export function experienceRequired(level: number, balance: Balance): number { return balance.levelExperienceBase + (level - 1) * balance.levelExperienceIncrease; }
// 経験値を人数で均等に分け、上限で余った分を残りのメンバーへ配り直します。
export function distributeExperience(members: { level: number; experience: number }[], amount: number, balance: Balance): void {
  // 端数も保存するため、奇数の経験値でも分配による損失を出しません。
  let remaining = amount;
  // 上限到達者は配分から外し、全員上限なら余剰を破棄します。
  while (remaining > 1e-9) {
    // 今回成長できるメンバーだけを選び、均等な取り分を計算します。
    const eligible = members.filter(member => member.level < balance.maxLevel); if (!eligible.length) break; const share = remaining / eligible.length; remaining = 0;
    // 各人へ経験値を加え、必要量を満たす限り複数回レベルアップします。
    for (const member of eligible) { member.experience += share; while (member.level < balance.maxLevel && member.experience + 1e-9 >= experienceRequired(member.level, balance)) { member.experience = Math.max(0, member.experience - experienceRequired(member.level, balance)); member.level++; }
      // 上限に達した人の余りだけを、次の分配へ戻します。
      if (member.level >= balance.maxLevel) { remaining += member.experience; member.experience = 0; }
    }
  }
}
