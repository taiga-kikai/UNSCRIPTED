// ファイルの役割：セリフの文字色・大きさ・表示間隔を制御します。詳しい場所の案内は FILE_GUIDE.md。
// 会話の演出設定を共通化し、文章はJSONで安全に変更できるようにします。
export type DialogueCue={red?:boolean;fontScale?:number;delayMs?:number;addressViewer?:boolean;singleLine?:boolean};
// 文字を巨大にしすぎたり、異常に長い待ち時間を入れたりしないようにします。
export function validDialogueCue(value:unknown):boolean {if(!value||typeof value!=='object')return false;const c=value as DialogueCue;return (c.singleLine===undefined||typeof c.singleLine==='boolean')&&(c.red===undefined||typeof c.red==='boolean')&&(c.addressViewer===undefined||typeof c.addressViewer==='boolean')&&(c.fontScale===undefined||typeof c.fontScale==='number'&&Number.isFinite(c.fontScale)&&c.fontScale>=.8&&c.fontScale<=2.5)&&(c.delayMs===undefined||typeof c.delayMs==='number'&&Number.isFinite(c.delayMs)&&c.delayMs>=0&&c.delayMs<=5000);}
// 表示前の沈黙と、表示後の読める時間を別々に数えます。
export function cueDelay(cue:DialogueCue):number{return cue.delayMs??0;}
export function cueTotalMs(cue:DialogueCue&{durationMs:number}):number{return cueDelay(cue)+cue.durationMs;}
// 赤文字・大きさ・画面の外への呼びかけを、各セリフから表示へ渡します。
export function applyDialogueCue(element:HTMLElement,cue:DialogueCue):void {element.classList.toggle('dialogue-red',!!cue.red);element.style.setProperty('--dialogue-font-scale',String(cue.fontScale??1));}
