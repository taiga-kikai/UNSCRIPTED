// ファイルの役割：仲間の職業・能力・行動条件を定義します。詳しい場所の案内は 編集したい目的から探す案内.md。
// Tiledの点の名前と、素材・職業名を共通の一覧で管理します。
import type { Balance } from './ゲーム設定の読み込み確認.ts';
// 主人公にも仲間にも使える8職を、配置時の名前として使います。
export const allyJobs = ['warrior', 'knight', 'offensive-mage', 'support-mage', 'thief', 'archer', 'dancer', 'gambler'] as const;
// 職業名の入力を、この一覧に限定します。
export type AllyJob = typeof allyJobs[number];
// 名前・行動方式・調整値をまとめ、描画と戦闘で同じ情報を使います。
export function allyProfile(job: AllyJob, balance: Balance) {
  // 戦士も選択と仲間の共通一覧に加え、既存の主人公設定を再利用します。
  if (job === 'warrior') return { name: '戦士', mode: 'melee', hp: balance.playerHp, attack: balance.attackDamage, defense: balance.playerDefense, range: balance.attackRange, cooldown: balance.attackCooldownMs };
  // 騎士はこれまでの値を使い、既存マップやバランスを保ちます。
  if (job === 'knight') return { name: '騎士', mode: 'melee', hp: balance.knightHp, attack: balance.knightAttack, defense: balance.knightDefense, range: balance.knightAttackRange, cooldown: balance.knightAttackCooldownMs };
  // 新職は独立した数値を読み、通常攻撃は近距離として扱います。
  if(job==='dancer'||job==='gambler')return {name:job==='dancer'?'踊り子':'ギャンブラー',mode:'melee',hp:balance[job+'Hp' as 'dancerHp'],attack:balance[job+'Attack' as 'dancerAttack'],defense:balance[job+'Defense' as 'dancerDefense'],range:balance[job+'Range' as 'dancerRange'],cooldown:balance[job+'CooldownMs' as 'dancerCooldownMs']};
  // 残り4職の能力は強さ時間出現率の調整.jsonの職業別の仮値を読みます。
  const key = { 'offensive-mage': 'mage', 'support-mage': 'support', thief: 'thief', archer: 'archer' }[job] as 'mage' | 'support' | 'thief' | 'archer';
  // 支援も低威力の魔力弾を使い、盗賊だけを近接攻撃にします。
  return { name: { 'offensive-mage': '魔法使い', 'support-mage': '僧侶', thief: '盗賊', archer: '弓使い' }[job], mode: job === 'thief' ? 'melee' : 'ranged', hp: balance[key + 'Hp' as 'mageHp'], attack: balance[key + 'Attack' as 'mageAttack'], defense: balance[key + 'Defense' as 'mageDefense'], range: balance[key + 'Range' as 'mageRange'], cooldown: balance[key + 'CooldownMs' as 'mageCooldownMs'] };
}

// 覚醒しても職業の内部名は変えず、プロフィールの表示名だけを切り替えます。
export function allyDisplayName(job: AllyJob, level: number, balance: Balance): string { return level>=balance.awakeningLevel&&job==='dancer'?'スーパースター':level>=balance.awakeningLevel&&job==='gambler'?'勝負師':level >= balance.awakeningLevel && job === 'warrior' ? '剣聖' : level >= balance.awakeningLevel && job === 'knight' ? '守護騎士' : level >= balance.awakeningLevel && job === 'thief' ? '幻影' : level >= balance.awakeningLevel && job === 'offensive-mage' ? '魔導士' : level >= balance.awakeningLevel && job === 'support-mage' ? '聖者' : level >= balance.awakeningLevel && job === 'archer' ? '弓聖' : allyProfile(job, balance).name; }
