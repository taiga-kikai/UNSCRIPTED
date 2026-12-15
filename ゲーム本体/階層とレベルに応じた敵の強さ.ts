// ファイルの役割：階層とチームの平均レベルから、出現した敵の能力を一度だけ決めます。
import type { Balance } from './ゲーム設定の読み込み確認.ts';
// 能力の控えは敵ごとに保持します。後からチームが成長しても、この値は書き換えません。
export type EnemySpawnStats = Readonly<{ floor: number; level: number; teamLevel: number; hp: number; damage: number; defense: number; speed: number; experience: number }>;
// 敵の種類ごとの基本能力だけを受け取り、画像や画面の処理から独立して計算します。
export function snapshotEnemyStats(base: { hp: number; damage: number; defense: number; speed: number; experience: number }, floor: number | undefined, levels: number[], b: Balance): EnemySpawnStats | undefined {
  // 探索3層だけに適用します。ボス会場や階層未指定の検証用マップには従来の能力を残します。
  if (floor !== 1 && floor !== 2 && floor !== 3) return undefined;
  // チーム人数が増えただけで敵が極端に強くならないよう、合計ではなく平均を使います。
  const teamLevel = levels.reduce((sum, level) => sum + level, 0) / Math.max(1, levels.length);
  // 階層ごとの範囲へ収めます。目標レベルは経験値を抑え始める目安で、味方の成長上限ではありません。
  const limits = floor === 1 ? [b.floor1EnemyMinLevel, b.floor1EnemyMaxLevel, b.floor1TargetLevel] : floor === 2 ? [b.floor2EnemyMinLevel, b.floor2EnemyMaxLevel, b.floor2TargetLevel] : [b.floor3EnemyMinLevel, b.floor3EnemyMaxLevel, b.floor3TargetLevel];
  const level = Math.max(limits[0], Math.min(limits[1], Math.round(teamLevel)));
  // HPと攻撃は種類の基本値へ倍率を掛け、防御はレベル分だけ加算します。速度や予兆は速くしません。
  const hp = Math.max(1, Math.round(base.hp * (1 + (floor - 1) * b.enemyHpGrowthPercentPerFloor / 100) * (1 + (level - 1) * b.enemyHpGrowthPercentPerLevel / 100)));
  const damage = Math.max(1, Math.round(base.damage * (1 + (floor - 1) * b.enemyAttackGrowthPercentPerFloor / 100) * (1 + (level - 1) * b.enemyAttackGrowthPercentPerLevel / 100)));
  const defense = base.defense + (level - 1) * b.enemyDefensePerLevel;
  // 湧く数が増えても急成長しすぎないよう報酬を下げ、目標到達後はさらに抑えます。報酬も出現時に固定します。
  const experience = base.experience * b.enemyExperienceMultiplier * (teamLevel >= limits[2] ? b.enemyOverTargetExperienceMultiplier : 1);
  return Object.freeze({ floor, level, teamLevel, hp, damage, defense, speed: base.speed, experience });
}
