// ファイルの役割：セリフの文字色・大きさ・表示間隔を制御します。詳しい場所の案内は 編集したい目的から探す案内.md。
// 会話の演出設定を共通化し、文章はJSONで安全に変更できるようにします。
import rawTiming from '../public/story/セリフの表示速度と待ち時間.json' with {type:'json'};
export type DialogueCue={red?:boolean;fontScale?:number;delayMs?:number;addressViewer?:boolean;singleLine?:boolean;characterMs?:number;holdMs?:number};
// characterMsは1文字を出す間隔、holdMsは全文表示後の待ち時間です。単位はミリ秒です。
export function validTypingTiming(cue: {characterMs?:unknown;holdMs?:unknown}):boolean {return (cue.characterMs===undefined||typeof cue.characterMs==='number'&&Number.isFinite(cue.characterMs)&&cue.characterMs>=5&&cue.characterMs<=200)&&(cue.holdMs===undefined||typeof cue.holdMs==='number'&&Number.isFinite(cue.holdMs)&&cue.holdMs>=1000&&cue.holdMs<=5000);}
if(!validTypingTiming(rawTiming))throw Error('セリフの文字送り・待ち時間を確認してください。');
export const dialogueTiming=rawTiming;
// 文字を巨大にしすぎたり、異常に長い待ち時間を入れたりしないようにします。
export function validDialogueCue(value:unknown):boolean {if(!value||typeof value!=='object')return false;const c=value as DialogueCue;return validTypingTiming(c)&&(c.singleLine===undefined||typeof c.singleLine==='boolean')&&(c.red===undefined||typeof c.red==='boolean')&&(c.addressViewer===undefined||typeof c.addressViewer==='boolean')&&(c.fontScale===undefined||typeof c.fontScale==='number'&&Number.isFinite(c.fontScale)&&c.fontScale>=.8&&c.fontScale<=2.5)&&(c.delayMs===undefined||typeof c.delayMs==='number'&&Number.isFinite(c.delayMs)&&c.delayMs>=0&&c.delayMs<=5000);}
// 表示前の沈黙と、表示後の読める時間を別々に数えます。
export function cueDelay(cue:DialogueCue):number{return cue.delayMs??0;}
export function cueTotalMs(cue:DialogueCue&{durationMs:number;text?:string;speaker?:string}):number{return cueDelay(cue)+(cue.text!==undefined&&cue.speaker!=='angel'?Array.from(cue.text).length*(cue.characterMs??dialogueTiming.characterMs)+(cue.holdMs??dialogueTiming.holdMs):cue.durationMs);}
// 戦闘と同じ停止可能な時計から表示文字を決め、メニュー中や再開時に先走らせません。
export function transmissionFrame(cue:DialogueCue&{text:string},elapsedMs:number):{text:string;pending:boolean;complete:boolean} {
  const letters=Array.from(cue.text),elapsed=Math.max(0,Number.isFinite(elapsedMs)?elapsedMs:0),pending=elapsed<cueDelay(cue),count=pending?0:Math.min(letters.length,Math.floor((elapsed-cueDelay(cue))/(cue.characterMs??dialogueTiming.characterMs)));
  // Array.fromで日本語と絵文字を1コードポイントずつ扱い、サロゲートの途中で切りません。
  return {text:letters.slice(0,count).join(''),pending,complete:!pending&&count===letters.length};
}
// 赤文字・大きさ・画面の外への呼びかけを、各セリフから表示へ渡します。
export function applyDialogueCue(element:HTMLElement,cue:DialogueCue):void {element.classList.toggle('dialogue-red',!!cue.red);element.style.setProperty('--dialogue-font-scale',String(cue.fontScale??1));}
