// ファイルの役割：エンディング文章の形式を検証します。詳しい場所の案内は FILE_GUIDE.md。
// エンディングの文章はJSONで編集し、勝利後だけ会話画面を開きます。
export type EndingStory={title:string;lines:{speaker:string;text:string}[]};
// 不正なデータでも勝利結果へ戻れるよう、参照前に文章の型を検証します。
export function parseEnding(input:unknown):EndingStory {const d=input as EndingStory;if(!d||typeof d.title!=='string'||!d.title.trim()||!Array.isArray(d.lines)||!d.lines.length||d.lines.length>50||d.lines.some(l=>!l||typeof l.speaker!=='string'||typeof l.text!=='string'||!l.text.trim()||l.text.length>2000))throw Error('ending.jsonの文章を確認してください。');return d;}
