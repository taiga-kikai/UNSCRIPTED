// ファイルの役割：モンスターの種類・素材名・属性を定義します。詳しい場所の案内は 編集したい目的から探す案内.md。
// Tiledとゲームで、同じ原画ファイル名を参照します。
import artFiles from '../public/調整設定/モンスター画像の設定.json' with {type:'json'};
// 地形ごとの候補と重みを、編集できる設定ファイルから読みます。
import naturalPools from '../public/調整設定/地形別の自然出現モンスター.json' with {type:'json'};
// Tiledと自然出現で、同じ敵名・属性・回復役を使います。
import type { Point } from './Tiledマップの読み込みと検証.ts';
import type { Balance } from './ゲーム設定の読み込み確認.ts';
import type { AilmentKind } from './毒炎などの状態異常.ts';
// 出現時に決めた能力を、HP表示・回復・攻撃の共通参照に使います。
import type { EnemySpawnStats } from './階層とレベルに応じた敵の強さ.ts';
// 既存の通常敵も残し、属性と回復役を追加します。
// 新種の名前はTiledの点・画像配置とゲーム本体で共用します。
export const biomeEnemyKinds=['minotaur','kraken','lava-lizard','voidwalker'] as const;
export const advancedEnemyKinds=['metal-slime','treant','saber-tiger','cerberus','spider','goblin-archer','goblin-shaman','hobgoblin','goblin-king','dark-elf','necromancer','mimic','killer-machine','gargoyle'] as const;
export function enemyArtFile(kind:string):string{return (artFiles as Record<string,string>)[kind]??kind;}
export const newEnemyKinds=['goblin','lizardman','orc','wolf','demon',...biomeEnemyKinds,...advancedEnemyKinds] as const;
// Tiledパレットは新種に続けて、描き直した既存4種も選べます。
export const tiledEnemyKinds=['goblin','lizardman','orc','wolf','demon','slime','skeleton','dragon','golem',...biomeEnemyKinds,...advancedEnemyKinds,'gargoyle-statue'] as const;
export type NewEnemyKind=typeof newEnemyKinds[number];
export const enemyKinds=['slime','poison-slime','fire-slime','heal-slime','skeleton','poison-skeleton','fire-skeleton','dragon','golem',...newEnemyKinds] as const;
export type EnemyKind=typeof enemyKinds[number];
// 存在しない敵や負の重みは、公開前の検証で見つけられるよう拒否します。
const naturalEntries=Object.fromEntries(Object.entries(naturalPools).filter(([key])=>key!=='_comment').map(([key,value])=>{
 const entries=Object.entries(value);
 if(!entries.length||entries.some(([kind,weight])=>!enemyKinds.includes(kind as EnemyKind)||typeof weight!=='number'||!Number.isFinite(weight)||weight<0)||!entries.some(([,weight])=>weight>0))throw Error('自然出現設定を確認してください：'+key);
 return [key,entries as [EnemyKind,number][]];
}));
// 重みを合計して抽選します。地形が未登録の見本マップは従来の抽選へ戻します。
export function rollNaturalEnemy(roomId:string|undefined,roll:number):EnemyKind|undefined{
 const entries=roomId?naturalEntries[roomId]:undefined;
 if(!entries)return undefined;
 // 0から1未満の乱数を、候補それぞれの重みの区間へ割り当てます。
 let remaining=Math.max(0,Math.min(1-Number.EPSILON,roll))*entries.reduce((sum,[,weight])=>sum+weight,0);
 for(const [kind,weight] of entries){remaining-=weight;if(remaining<0)return kind;}
 return entries.filter(([,weight])=>weight>0).at(-1)![0];
}
export type EnemyVariant='normal'|'poison'|'fire'|'heal';
export type EnemySpawn=Point & {kind?:EnemyKind;renderScale?:number};
// 同じ毒・炎には耐性を持たせ、付与と免疫に同じ属性を使います。
export function enemyAilment(variant?:EnemyVariant): AilmentKind|undefined {return variant==='fire'?'burn':variant==='poison'?'poison':undefined;}
// ファミリー内の割合を抽選し、残りは通常種として扱います。
export function rollEnemyKind(skeleton:boolean,roll:number,b:Balance): EnemyKind {const poison=skeleton?b.poisonSkeletonSpawnPercent:b.poisonSlimeSpawnPercent,fire=skeleton?b.fireSkeletonSpawnPercent:b.fireSlimeSpawnPercent,value=roll*100;return skeleton?(value<poison?'poison-skeleton':value<poison+fire?'fire-skeleton':'skeleton'):(value<poison?'poison-slime':value<poison+fire?'fire-slime':value<poison+fire+b.healSlimeSpawnPercent?'heal-slime':'slime');}
// 名前から、既存の攻撃方式と表示素材を決めます。
export function enemyProfile(kind:EnemyKind){return {species:(newEnemyKinds.includes(kind as NewEnemyKind)?kind:undefined) as NewEnemyKind|undefined,beast:(kind==='dragon'||kind==='golem'?kind:undefined) as BeastKind|undefined,skeleton:kind.endsWith('skeleton'),variant:(kind.startsWith('poison-')?'poison':(kind.startsWith('fire-')||kind==='dragon'||kind==='lava-lizard')?'fire':kind==='heal-slime'?'heal':'normal') as EnemyVariant};}

// 大型の通常敵も、共通の敵一覧で管理します。移動の当たり判定は従来と同じです。
export type BeastKind='dragon'|'golem';
// HP参照を統一し、毒炎・回復・HPバーでも同じ最大値を使います。
export function enemyMaxHp(enemy:{spawnStats?:EnemySpawnStats;finalBoss?:{power:{maxHp:number}};guardian?:{maxHp:number};boss?:boolean;skeleton?:boolean;beast?:BeastKind;species?:NewEnemyKind},b:Balance):number{return enemy.finalBoss?enemy.finalBoss.power.maxHp:enemy.guardian?enemy.guardian.maxHp:enemy.boss?b.bossHp:enemy.spawnStats?enemy.spawnStats.hp:enemy.species?newEnemyStats(enemy.species,b).hp:enemy.beast==='dragon'?b.dragonHp:enemy.beast==='golem'?b.golemHp:enemy.skeleton?b.skeletonHp:b.slimeHp;}
// 新種の抽選を先に行い、残りの枠では既存の属性割合を維持します。
export function rollBeast(roll:number,b:Balance):BeastKind|undefined{return roll*100<b.dragonSpawnPercent?'dragon':roll*100<b.dragonSpawnPercent+b.golemSpawnPercent?'golem':undefined;}

// 名前から専用能力を取り出し、似た敵でも数値を独立して調整できます。
// 表示名のハイフンと、JSONの検索しやすい名前を対応させます。
type CamelName<S extends string>=S extends `${infer Head}-${infer Tail}`?`${Head}${Capitalize<CamelName<Tail>>}`:S;
export function enemyConfigPrefix(kind:NewEnemyKind):CamelName<NewEnemyKind>{return kind.replace(/-([a-z])/g,(_,letter:string)=>letter.toUpperCase()) as CamelName<NewEnemyKind>;}
export function newEnemyStats(kind:NewEnemyKind,b:Balance,snapshot?:EnemySpawnStats){const prefix=enemyConfigPrefix(kind),value=(suffix:string)=>(b as unknown as Record<string,number>)[prefix+suffix];return {hp:value('Hp'),damage:value('Damage'),defense:value('Defense'),speed:value('Speed'),experience:kind==='metal-slime'?b.slimeExperience*b.metalSlimeExperienceMultiplier:value('Experience'),meleeRange:value('MeleeRangeTiles')*32,rangedRange:value('RangedRangeTiles')*32,warning:value('WarningMs'),recovery:value('RecoveryMs'),projectileSpeed:value('ProjectileSpeed'),ranged:['lizardman','demon','kraken','lava-lizard','spider','goblin-archer','goblin-shaman','dark-elf','necromancer','killer-machine'].includes(kind),...snapshot};}
