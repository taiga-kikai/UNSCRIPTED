// ファイルの役割：天使の案内とイベントごとのセリフを管理します。詳しい場所の案内は 編集したい目的から探す案内.md。
// 天使の言葉は戦闘ロジックと分け、イベントの事実を変えずに言い換えます。
import type {GameComment} from './イベントの会話履歴.ts';
// セリフの分類ごとに複数パターンを持ち、編集用JSONから読み取ります。
export type AngelLines={name:string;portrait:string;greetings:string[];growth:string[];loot:string[];treasure:string[];friendlyFire:string[];event:string[]};
const groups=['greetings','growth','loot','treasure','friendlyFire','event'] as const;
// 書き換えたJSONに不足や外部画像URLがあれば、表示前に原因を伝えます。
export function parseAngelLines(input:unknown):AngelLines {
  if(typeof input!=='object'||input===null||Array.isArray(input))throw Error('天使のセリフ設定を確認してください。');const value=input as Record<string,unknown>;
  // イラストはプロジェクト内のPNGだけを使います。
  if(typeof value.name!=='string'||!value.name.trim()||value.name.length>60||typeof value.portrait!=='string'||!/^素材\/会話シーン\/[\p{L}\p{N}-]+\.png$/u.test(value.portrait))throw Error('天使の名前とイラストを確認してください。');
  // 空の候補をなくし、入手や成長では実際の内容を必ずセリフに含めます。
  for(const group of groups){const lines=value[group];if(!Array.isArray(lines)||!lines.length||lines.length>30||lines.some(line=>typeof line!=='string'||!line.trim()||line.length>1000||['growth','loot','treasure','event'].includes(group)&&!line.includes('{detail}')))throw Error('天使のセリフ「'+group+'」を確認してください。');}
  return value as unknown as AngelLines;
}
// イベント番号で言葉を選び、戦闘に使う乱数を消費したり、再描画で言葉を変えたりしません。
export function angelComments(items:GameComment[],lines:AngelLines):GameComment[] {
  return items.map(item=>{
    // 明示的な天使の挨拶はそのまま表示し、それ以外は分類に応じたセリフへ変えます。
    if(item.kind==='dialogue')return {...item,speaker:lines.name};const pool=item.kind==='growth'?lines.growth:item.kind==='loot'?lines.loot:item.kind==='treasure'?lines.treasure:item.kind==='friendly-fire'?lines.friendlyFire:lines.event;
    // 武器名・本数・レベル等は元の記録を差し込み、内容を欠落させません。
    return {...item,speaker:lines.name,text:pool[(item.id-1)%pool.length].replaceAll('{detail}',item.text)};
  });
}
