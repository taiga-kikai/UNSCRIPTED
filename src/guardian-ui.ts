// ファイルの役割：中ボス後の神による会話乗っ取りを表示します。詳しい場所の案内は FILE_GUIDE.md。
// 神の通信はJSONの色・大きさ・一行指定を反映し、文字を画像へ埋め込みません。
import {applyDialogueCue} from './dialogue-cues.ts';
import {guardianStory} from './guardian.ts';
// 枠のサイズが変わった時だけ計り直し、毎フレームの再計算を避けます。
let observed:HTMLElement|undefined,observer:ResizeObserver|undefined;
function fitTransmission(message:HTMLElement):void {
  const text=message.querySelector<HTMLElement>('.guardian-message-text');if(!text||message.hidden)return;
  // 基準サイズへ戻して必要な横幅を測り、一行指定の時だけ枠に合わせて縮めます。
  text.style.fontSize='';if(message.dataset.singleLine!=='true')return;
  const base=parseFloat(getComputedStyle(message).fontSize),available=Math.max(1,message.clientWidth-20),natural=text.scrollWidth;
  if(natural>available)text.style.fontSize=base*available/natural+'px';
}
// 同じ文章の間は中身を作り直さず、ちらつきと読み上げの繰り返しを防ぎます。
export function renderGuardianTransmission(line:(typeof guardianStory.lines[number]&{pending?:boolean})|undefined):void {
  const panel=document.querySelector<HTMLElement>('.angel-panel'),message=document.getElementById('guardian-transmission');if(!panel||!message)return;
  const takeover=line?.speaker==='god';panel.classList.toggle('god-transmission',takeover);message.hidden=!takeover;
  // 再挑戦で画面を作り直した場合は、前の要素の監視を解除します。
  if(observed!==message){observer?.disconnect();observed=message;observer=new ResizeObserver(()=>fitTransmission(message));observer.observe(message);}
  if(!takeover){message.replaceChildren();delete message.dataset.signature;return;}
  const text=line.pending?'':line.text.replaceAll('{boss}',guardianStory.bossName),signature=JSON.stringify([text,line.pending,line.red,line.fontScale,line.singleLine]);if(message.dataset.signature===signature)return;
  // 未信頼の文章も文字として追加し、HTMLとして解釈させません。
  message.dataset.signature=signature;message.dataset.singleLine=String(!!line.singleLine);applyDialogueCue(message,line);message.setAttribute('aria-busy',String(!!line.pending));message.classList.toggle('shock',line.red&&!line.pending);
  const words=document.createElement('span');words.className='guardian-message-text';words.textContent=text;message.replaceChildren(words);fitTransmission(message);
}
