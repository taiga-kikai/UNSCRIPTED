// ファイルの役割：武器の種類・装備条件・属性と抽選を管理します。詳しい場所の案内は 編集したい目的から探す案内.md。
// 装備の種類・職業との対応・宝箱の候補を、戦闘と表示から共通利用します。
import type { AllyJob } from './職業ごとの仲間の基本設定.ts';
import { defaultBalance, type Balance } from './ゲーム設定の読み込み確認.ts';
import type { AilmentKind } from './毒炎などの状態異常.ts';
// 宝箱の武器は4系統にレア・エピック2属性・レジェンドを用意します。
export type WeaponFamily = 'sword' | 'dagger' | 'staff' | 'bow';
export type LootWeaponId = `${'iron'|'fire'|'poison'|'legend'}-${WeaponFamily}` | 'legend-healing-staff';
export type WeaponId = 'starter' | LootWeaponId;
// 同じ武器を使う職業は同じ分類へまとめ、パーティー内の重複で抽選率を増やしません。
export function weaponFamily(job: AllyJob): WeaponFamily {return job==='thief'?'dagger':job==='archer'?'bow':job==='dancer'||job==='offensive-mage'||job==='support-mage'?'staff':'sword';}
// 増やすときはこの一覧へ種類・名前・属性を追加します。攻撃補正はJSONに集約します。
export const lootWeapons = [...(['sword','dagger','staff','bow'] as const).flatMap(family=>(['iron','fire','poison','legend'] as const).map(element=>({id:`${element}-${family}` as LootWeaponId,family,name:element==='legend'?({sword:'双刻の剣',dagger:'幻影の双刃',staff:'双星の杖',bow:'残響の弓'}[family]):({iron:'鉄の',fire:'炎の',poison:'毒の'}[element])+({sword:'剣',dagger:'ダガー',staff:'杖',bow:'弓'}[family]),rarity:element==='legend'?'legend' as const:element==='iron'?'rare' as const:'epic' as const,ailment:element==='fire'?'burn' as AilmentKind:element==='poison'?'poison' as AilmentKind:undefined}))),{id:'legend-healing-staff' as LootWeaponId,family:'staff' as const,name:'慈愛の杖',rarity:'legend' as const,ailment:undefined as AilmentKind|undefined}];
// 所持品や外部の入力は、定義済みの武器だけを認めます。
export function weaponDefinition(id: unknown){return lootWeapons.find(weapon=>weapon.id===id);}
// 属性は攻撃補正を重ねず、同じ武器種なら同じ補正にします。レジェンドだけ専用の高い攻撃補正を使います。
export function weaponBonus(id: WeaponId,b: Balance): number {const weapon=weaponDefinition(id);return id==='legend-healing-staff'?0:!weapon?0:(weapon.rarity==='legend'?{sword:b.legendSwordAttackBonus,dagger:b.legendDaggerAttackBonus,staff:b.legendStaffAttackBonus,bow:b.legendBowAttackBonus}:{sword:b.ironSwordAttackBonus,dagger:b.daggerAttackBonus,staff:b.staffAttackBonus,bow:b.bowAttackBonus})[weapon.family];}
// 操作キャラと救出済みの仲間が使う武器種だけを、宝箱候補にします。
export function chestWeaponPool(jobs: AllyJob[]): LootWeaponId[] {return lootWeapons.filter(weapon=>jobs.some(job=>weaponCompatible(weapon.id,job))).map(weapon=>weapon.id);}
// レア度別の確率を使う仮抽選です。テストでは乱数を固定し、同じ宝箱の再抽選を禁止します。
export function rollChestWeapon(jobs: AllyJob[],random:()=>number,b:Balance=defaultBalance): LootWeaponId {
  // まずレア度を抽選し、その区間内の位置で対応する武器を均等に選びます。
  const roll=Math.min(1-Number.EPSILON,Math.max(0,random()))*100,rare=roll<b.chestRarePercent,epic=roll<b.chestRarePercent+b.chestEpicPercent,rarity=rare?'rare':epic?'epic':'legend',start=rare?0:epic?b.chestRarePercent:b.chestRarePercent+b.chestEpicPercent,width=rare?b.chestRarePercent:epic?b.chestEpicPercent:b.chestLegendPercent;
  // 空の編成を黙って抽選せず、候補がない入力は原因を明示します。
  const pool=chestWeaponPool(jobs).filter(id=>weaponDefinition(id)!.rarity===rarity);if(!pool.length)throw Error('宝箱の武器候補がありません。');return pool[Math.min(pool.length-1,Math.floor((roll-start)/width*pool.length))];
}
// 表示では既存の職業別アイコンを使い、属性を赤・紫の色で見分けます。
export function weaponIcon(id: LootWeaponId): string {return {sword:'skill-attack',dagger:'attack-daggers',staff:'attack-staff',bow:'attack-bow'}[weaponDefinition(id)!.family];}

// 日本語のレア度名を入手通知と装備一覧で共有します。
export const rarityLabels={rare:'レア',epic:'エピック',legend:'レジェンド'} as const;
// 装備中のレジェンドだけ通常攻撃を2セットにします。スキルには使いません。
export function isLegendWeapon(id:unknown):boolean{return weaponDefinition(id)?.rarity==='legend';}

// 同じ杖でも、攻撃用レジェンドと支援用レジェンドを取り違えて装備しないようにします。
export function weaponCompatible(id:WeaponId,job:AllyJob):boolean {if(job==='gambler')return id==='starter'||!!weaponDefinition(id);if(id==='starter')return true;if(id==='legend-healing-staff')return job==='support-mage'||job==='dancer';if(id==='legend-staff')return job==='offensive-mage';return weaponDefinition(id)?.family===weaponFamily(job);}
// 慈愛の杖は攻撃補正を持たず、回復量の元になる回復力だけを加算します。
export function weaponHealingBonus(id:WeaponId,b:Balance):number{return id==='legend-healing-staff'?b.legendSupportHealingBonus:0;}
