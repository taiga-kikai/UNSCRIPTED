// ファイルの役割：中ボス後の神による会話乗っ取りを表示します。詳しい場所の案内は 編集したい目的から探す案内.md。
// 神の通信はJSONの色・大きさ・一行指定を反映し、文字を画像へ埋め込みません。
import {applyDialogueCue,transmissionFrame} from './セリフの表示速度と間.ts';
import {guardianStory} from './中ボスの出現と討伐イベント.ts';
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
export function renderGuardianTransmission(line:(typeof guardianStory.lines[number]&{pending?:boolean;elapsedMs?:number})|undefined):void {
  const panel=document.querySelector<HTMLElement>('.angel-panel'),message=document.getElementById('guardian-transmission');if(!panel||!message)return;
  const takeover=line?.speaker==='god';panel.classList.toggle('god-transmission',takeover);message.hidden=!takeover;
  // 再挑戦で画面を作り直した場合は、前の要素の監視を解除します。
  if(observed!==message){observer?.disconnect();observed=message;observer=new ResizeObserver(()=>fitTransmission(message));observer.observe(message);}
  if(!takeover){message.replaceChildren();delete message.dataset.signature;return;}
  const text=line.text.replaceAll('{boss}',guardianStory.bossName),signature=JSON.stringify([text,line.red,line.fontScale,line.singleLine]),frame=transmissionFrame({...line,text},line.elapsedMs??(line.pending?0:1e12));
  // 全文の透明な下敷きで最終的な幅・高さを確保し、文字送りで改行や大きさが揺れないようにします。
  if(message.dataset.signature!==signature){
    message.dataset.signature=signature;message.dataset.singleLine=String(!!line.singleLine);applyDialogueCue(message,line);
    const words=document.createElement('span'),layout=document.createElement('span'),visible=document.createElement('span');words.className='guardian-message-text';layout.className='transmission-layout';layout.setAttribute('aria-hidden','true');layout.textContent=text;visible.className='transmission-visible';words.append(layout,visible);message.replaceChildren(words);fitTransmission(message);
  }
  // 変化した文字だけを差し替え、HTMLとして実行させません。全文表示までは読み上げを保留します。
  const visible=message.querySelector<HTMLElement>('.transmission-visible')!;if(visible.textContent!==frame.text)visible.textContent=frame.text;
  message.setAttribute('aria-busy',String(!frame.complete));message.classList.toggle('shock',line.red&&!frame.pending);message.classList.toggle('is-typing',!frame.pending&&!frame.complete);
}
