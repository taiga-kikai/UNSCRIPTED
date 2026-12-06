// 装備の種類・職業との対応・宝箱の候補を、戦闘と表示から共通利用します。
import type { AllyJob } from './allies.ts';
import type { Balance } from './balance.ts';
import type { AilmentKind } from './status.ts';
// 初期装備は職業ごとの既存画像を使い、宝箱の武器は4種×3属性とします。
export type WeaponFamily = 'sword' | 'dagger' | 'staff' | 'bow';
export type LootWeaponId = `${'iron'|'fire'|'poison'}-${WeaponFamily}`;
export type WeaponId = 'starter' | LootWeaponId;
// 同じ武器を使う職業は同じ分類へまとめ、パーティー内の重複で抽選率を増やしません。
export function weaponFamily(job: AllyJob): WeaponFamily {return job==='thief'?'dagger':job==='archer'?'bow':job==='offensive-mage'||job==='support-mage'?'staff':'sword';}
// 増やすときはこの一覧へ種類・名前・属性を追加します。攻撃補正はJSONに集約します。
export const lootWeapons = (['sword','dagger','staff','bow'] as const).flatMap(family=>(['iron','fire','poison'] as const).map(element=>({id:`${element}-${family}` as LootWeaponId,family,name:({iron:'鉄の',fire:'炎の',poison:'毒の'}[element])+({sword:'剣',dagger:'ダガー',staff:'杖',bow:'弓'}[family]),ailment:element==='fire'?'burn' as AilmentKind:element==='poison'?'poison' as AilmentKind:undefined})));
// 所持品や外部の入力は、定義済みの武器だけを認めます。
export function weaponDefinition(id: unknown){return lootWeapons.find(weapon=>weapon.id===id);}
// 属性は攻撃補正を重ねず、同じ武器種なら同じ補正にします。レア度はまだ導入しません。
export function weaponBonus(id: WeaponId,b: Balance): number {const weapon=weaponDefinition(id);return !weapon?0:({sword:b.ironSwordAttackBonus,dagger:b.daggerAttackBonus,staff:b.staffAttackBonus,bow:b.bowAttackBonus})[weapon.family];}
// 操作キャラと救出済みの仲間が使う武器種だけを、宝箱候補にします。
export function chestWeaponPool(jobs: AllyJob[]): LootWeaponId[] {const families=new Set(jobs.map(weaponFamily));return lootWeapons.filter(weapon=>families.has(weapon.family)).map(weapon=>weapon.id);}
// 等確率の仮抽選です。テストでは乱数を固定し、同じ宝箱の再抽選を禁止します。
export function rollChestWeapon(jobs: AllyJob[],random:()=>number): LootWeaponId {const pool=chestWeaponPool(jobs);return pool[Math.min(pool.length-1,Math.max(0,Math.floor(random()*pool.length)))];}
// 表示では既存の職業別アイコンを使い、属性を赤・紫の色で見分けます。
export function weaponIcon(id: LootWeaponId): string {return {sword:'skill-attack',dagger:'attack-daggers',staff:'attack-staff',bow:'attack-bow'}[weaponDefinition(id)!.family];}
