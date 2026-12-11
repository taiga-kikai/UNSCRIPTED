// ファイルの役割：最終決戦前の会話データを検証します。詳しい場所の案内は FILE_GUIDE.md。
// 神の位置・大きさも、セリフごとに安全な範囲で編集できます。
import {validPortraitStage,type PortraitStage} from './portrait-staging.ts';
// 編集できる演出は、導入会話と戦闘中の神の独白で同じ範囲に制限します。
import {validDialogueCue,type DialogueCue} from './dialogue-cues.ts';
import type {GuardianLine} from './guardian.ts';
// 最終決戦前の対話と、第二形態の独白を同じ編集用JSONから読みます。
import raw from '../public/story/final-confrontation.json' with {type:'json'};
// portraitはそのセリフだけの神の画像です。省略時は通常の第二形態を使います。
// 壊れた話者・外部画像URL・無限待ち時間は、表示する前に拒否します。
export type FinalConfrontationStory={title:string;background:string;intro:(DialogueCue&{speaker:'神'|'主人公';text:string;portrait?:string;portraitStage?:PortraitStage})[];transform:(GuardianLine&{speaker:'god'})[]};
export function parseFinalConfrontation(input:unknown):FinalConfrontationStory {const d=input as FinalConfrontationStory;if(!d||typeof d.title!=='string'||!d.title.trim()||typeof d.background!=='string'||!/^assets\/story\/[a-z0-9-]+\.png$/.test(d.background)||!Array.isArray(d.intro)||!d.intro.length||d.intro.length>50||d.intro.some(l=>!validPortraitStage(l?.portraitStage)||l?.portraitStage!==undefined&&l.speaker!=='神'||l?.portrait!==undefined&&(l.speaker!=='神'||typeof l.portrait!=='string'||!/^assets\/(story|world)\/[a-z0-9-]+\.png$/.test(l.portrait))||!validDialogueCue(l)||!l||!['神','主人公'].includes(l.speaker)||typeof l.text!=='string'||!l.text.trim()||l.text.length>2000)||!Array.isArray(d.transform)||!d.transform.length||d.transform.length>20||d.transform.some(l=>!validDialogueCue(l)||!l||l.speaker!=='god'||typeof l.text!=='string'||!l.text.trim()||l.text.length>1000||typeof l.red!=='boolean'||!Number.isFinite(l.durationMs)||l.durationMs<500||l.durationMs>30000))throw Error('最終決戦の会話設定を確認してください。');return d;}
// 会話内容は実行コードに埋めず、JSONだけで変更できます。
export const finalConfrontation=parseFinalConfrontation(raw);
