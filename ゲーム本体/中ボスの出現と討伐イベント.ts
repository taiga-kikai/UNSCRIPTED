// ファイルの役割：中ボス出現・強さ・討伐イベントを管理します。詳しい場所の案内は 編集したい目的から探す案内.md。
// 文字の色・大きさ・表示前の間は、会話の共通設定で検証します。
import {validDialogueCue,type DialogueCue} from './セリフの表示速度と間.ts';
// 中ボスの調整式と自動会話を表示から分離し、テストでも同じ規則を使います。
import rawStory from '../public/会話データ/中ボス討伐後の会話.json' with {type:'json'};
import type {Balance} from './ゲーム設定の読み込み確認.ts';
// HPは最大値を別に持ち、毒・回復・上部バーも同じ値を参照します。
export type GuardianPower={maxHp:number;damage:number;defense:number;speed:number;totalLevel:number};
export type GuardianEvent={phase:'fighting'|'talking'|'complete';enemyId:number;line:number;lineElapsed:number;announcedLine?:number};
// 出現後のレベルアップで敵が突然全回復しないよう、出現時に一度だけ計算します。
export function guardianPower(totalLevel:number,b:Balance):GuardianPower{return {totalLevel,maxHp:Math.round(b.guardianHpBase+totalLevel*b.guardianHpPerLevel),damage:b.guardianDamageBase+totalLevel*b.guardianDamagePerLevel,defense:b.guardianDefenseBase+totalLevel*b.guardianDefensePerLevel,speed:b.guardianSpeed};}
// 編集した会話が無限待ちや不正な表示を生まないよう検証します。
export type GuardianLine=DialogueCue&{speaker:'god'|'angel';text:string;red:boolean;durationMs:number};
export type GuardianStory={bossName:string;lines:GuardianLine[]};
export function parseGuardianStory(input:unknown):GuardianStory {const data=input as GuardianStory;if(!data||typeof data.bossName!=='string'||!data.bossName.trim()||!Array.isArray(data.lines)||data.lines.length<2||data.lines.length>30||data.lines.some(line=>!validDialogueCue(line)||!line||!['god','angel'].includes(line.speaker)||typeof line.text!=='string'||!line.text.trim()||line.text.length>500||typeof line.red!=='boolean'||!Number.isFinite(line.durationMs)||line.durationMs<500||line.durationMs>30000)||data.lines[0].speaker!=='god'||data.lines.at(-1)?.speaker!=='angel')throw Error('中ボス後の会話設定を確認してください。');return data;}
// 画像に文字を焼き込まず、JSONだけで神と天使の言葉・表示時間を変更できます。
export const guardianStory=parseGuardianStory(rawStory);

// 画像と表示名だけを抽選し、能力と攻撃パターンは共通の守護者設定を使います。
export const guardianCandidates=[{kind:'cerberus',name:'断罪の番犬・ケルベロス'},{kind:'goblin-king',name:'断罪の王・ゴブリンキング'},{kind:'necromancer',name:'断罪の死霊術師・ネクロマンサー'}] as const;
export function rollGuardian(random:()=>number){return guardianCandidates[Math.min(guardianCandidates.length-1,Math.max(0,Math.floor(random()*guardianCandidates.length)))];}
export function guardianDisplayName(kind?:string):string{return guardianCandidates.find(candidate=>candidate.kind===kind)?.name??guardianStory.bossName;}

// 名前と同じ候補から画像を選び、全中ボスをケルベロスと同じ表示倍率・被弾半径にそろえます。
export function guardianAppearance(kind:string|undefined,b:Balance){return {texture:guardianCandidates.find(candidate=>candidate.kind===kind)?.kind??'cerberus',scale:b.guardianRenderScale,hitRadius:b.guardianHitRadius};}
