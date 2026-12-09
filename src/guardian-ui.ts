// 通信の表示だけを担当します。戦闘停止や階段解放はBattle側の状態で決まります。
import {guardianStory} from './guardian.ts';
// 同じセリフの間はDOMを書き換えず、点滅や読み上げの繰り返しを防ぎます。
export function renderGuardianTransmission(line:typeof guardianStory.lines[number]|undefined):void {const panel=document.querySelector<HTMLElement>('.angel-panel'),message=document.getElementById('guardian-transmission');if(!panel||!message)return;const takeover=line?.speaker==='god';panel.classList.toggle('god-transmission',takeover);message.hidden=!takeover;if(!takeover){message.textContent='';return;}const text=line.text.replaceAll('{boss}',guardianStory.bossName);if(message.textContent!==text){message.textContent=text;message.classList.toggle('shock',line.red);}}
