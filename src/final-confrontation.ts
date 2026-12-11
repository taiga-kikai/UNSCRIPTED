// 最終決戦前の対話と、第二形態の独白を同じ編集用JSONから読みます。
import raw from '../public/story/final-confrontation.json' with {type:'json'};
// 壊れた話者・外部画像URL・無限待ち時間は、表示する前に拒否します。
export function parseFinalConfrontation(input:unknown):typeof raw {const d=input as typeof raw;if(!d||typeof d.title!=='string'||!d.title.trim()||typeof d.background!=='string'||!/^assets\/story\/[a-z0-9-]+\.png$/.test(d.background)||!Array.isArray(d.intro)||!d.intro.length||d.intro.length>50||d.intro.some(l=>!l||!['神','主人公'].includes(l.speaker)||typeof l.text!=='string'||!l.text.trim()||l.text.length>2000)||!Array.isArray(d.transform)||!d.transform.length||d.transform.length>20||d.transform.some(l=>!l||l.speaker!=='god'||typeof l.text!=='string'||!l.text.trim()||l.text.length>1000||typeof l.red!=='boolean'||!Number.isFinite(l.durationMs)||l.durationMs<500||l.durationMs>30000))throw Error('最終決戦の会話設定を確認してください。');return d;}
// 会話内容は実行コードに埋めず、JSONだけで変更できます。
export const finalConfrontation=parseFinalConfrontation(raw);
