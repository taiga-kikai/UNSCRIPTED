// Tiledと自然出現で、同じ敵名・属性・回復役を使います。
import type { Point } from './map.ts';
import type { Balance } from './balance.ts';
import type { AilmentKind } from './status.ts';
// 既存の通常敵も残し、属性と回復役を追加します。
export const enemyKinds=['slime','poison-slime','fire-slime','heal-slime','skeleton','poison-skeleton','fire-skeleton','dragon','golem'] as const;
export type EnemyKind=typeof enemyKinds[number];
export type EnemyVariant='normal'|'poison'|'fire'|'heal';
export type EnemySpawn=Point & {kind?:EnemyKind};
// 同じ毒・炎には耐性を持たせ、付与と免疫に同じ属性を使います。
export function enemyAilment(variant?:EnemyVariant): AilmentKind|undefined {return variant==='fire'?'burn':variant==='poison'?'poison':undefined;}
// ファミリー内の割合を抽選し、残りは通常種として扱います。
export function rollEnemyKind(skeleton:boolean,roll:number,b:Balance): EnemyKind {const poison=skeleton?b.poisonSkeletonSpawnPercent:b.poisonSlimeSpawnPercent,fire=skeleton?b.fireSkeletonSpawnPercent:b.fireSlimeSpawnPercent,value=roll*100;return skeleton?(value<poison?'poison-skeleton':value<poison+fire?'fire-skeleton':'skeleton'):(value<poison?'poison-slime':value<poison+fire?'fire-slime':value<poison+fire+b.healSlimeSpawnPercent?'heal-slime':'slime');}
// 名前から、既存の攻撃方式と表示素材を決めます。
export function enemyProfile(kind:EnemyKind){return {beast:(kind==='dragon'||kind==='golem'?kind:undefined) as BeastKind|undefined,skeleton:kind.endsWith('skeleton'),variant:(kind.startsWith('poison-')?'poison':(kind.startsWith('fire-')||kind==='dragon')?'fire':kind==='heal-slime'?'heal':'normal') as EnemyVariant};}

// 大型の通常敵も、共通の敵一覧で管理します。移動の当たり判定は従来と同じです。
export type BeastKind='dragon'|'golem';
// HP参照を統一し、毒炎・回復・HPバーでも同じ最大値を使います。
export function enemyMaxHp(enemy:{boss?:boolean;skeleton?:boolean;beast?:BeastKind},b:Balance):number{return enemy.boss?b.bossHp:enemy.beast==='dragon'?b.dragonHp:enemy.beast==='golem'?b.golemHp:enemy.skeleton?b.skeletonHp:b.slimeHp;}
// 新種の抽選を先に行い、残りの枠では既存の属性割合を維持します。
export function rollBeast(roll:number,b:Balance):BeastKind|undefined{return roll*100<b.dragonSpawnPercent?'dragon':roll*100<b.dragonSpawnPercent+b.golemSpawnPercent?'golem':undefined;}
