// Tiledの点の名前と、素材・職業名を共通の一覧で管理します。
import type { Balance } from './balance.ts';
// 主人公以外の5職を、配置時の名前として使います。
export const allyJobs = ['warrior', 'knight', 'offensive-mage', 'support-mage', 'thief', 'archer'] as const;
// 職業名の入力を、この一覧に限定します。
export type AllyJob = typeof allyJobs[number];
// 名前・行動方式・調整値をまとめ、描画と戦闘で同じ情報を使います。
export function allyProfile(job: AllyJob, balance: Balance) {
  // 戦士も選択と仲間の共通一覧に加え、既存の主人公設定を再利用します。
  if (job === 'warrior') return { name: '戦士', mode: 'melee', hp: balance.playerHp, attack: balance.attackDamage, defense: balance.playerDefense, range: balance.attackRange, cooldown: balance.attackCooldownMs };
  // 騎士はこれまでの値を使い、既存マップやバランスを保ちます。
  if (job === 'knight') return { name: '騎士', mode: 'melee', hp: balance.knightHp, attack: balance.knightAttack, defense: balance.knightDefense, range: balance.knightAttackRange, cooldown: balance.knightAttackCooldownMs };
  // 残り4職の能力はbalance.jsonの職業別の仮値を読みます。
  const key = { 'offensive-mage': 'mage', 'support-mage': 'support', thief: 'thief', archer: 'archer' }[job] as 'mage' | 'support' | 'thief' | 'archer';
  // 支援の通常攻撃は杖の近接攻撃、魔法と弓は飛び道具、盗賊は近接で行動します。
  return { name: { 'offensive-mage': '攻撃魔法使い', 'support-mage': '支援魔法使い', thief: '盗賊', archer: '弓使い' }[job], mode: job === 'support-mage' || job === 'thief' ? 'melee' : 'ranged', hp: balance[key + 'Hp' as 'mageHp'], attack: balance[key + 'Attack' as 'mageAttack'], defense: balance[key + 'Defense' as 'mageDefense'], range: balance[key + 'Range' as 'mageRange'], cooldown: balance[key + 'CooldownMs' as 'mageCooldownMs'] };
}

// 覚醒しても職業の内部名は変えず、プロフィールの表示名だけを切り替えます。
export function allyDisplayName(job: AllyJob, level: number, balance: Balance): string { return level >= balance.awakeningLevel && job === 'warrior' ? '剣聖' : level >= balance.awakeningLevel && job === 'knight' ? '守護騎士' : level >= balance.awakeningLevel && job === 'thief' ? '幻影' : level >= balance.awakeningLevel && job === 'offensive-mage' ? '魔導士' : level >= balance.awakeningLevel && job === 'support-mage' ? '聖者' : level >= balance.awakeningLevel && job === 'archer' ? '弓聖' : allyProfile(job, balance).name; }
