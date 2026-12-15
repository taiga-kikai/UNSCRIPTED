// 開発用の確認画面です。ゲームの戦闘や本物のセーブには触れません。
import '../ゲーム本体/style.css';
import { guardianStory } from '../ゲーム本体/中ボスの出現と討伐イベント.ts';
import { renderGuardianTransmission } from '../ゲーム本体/中ボス討伐後の神の会話画面.ts';
import { cueTotalMs } from '../ゲーム本体/セリフの表示速度と間.ts';
// ユーザーが指定した赤い文章から再生し、次のセリフへの切り替わりまで確認できます。
const lines=guardianStory.lines.filter(line=>line.speaker==='god'),start=Math.max(0,lines.findIndex(line=>line.text.includes('意志とは別')));
let index=start,elapsed=0,paused=false,last=performance.now();
const slider=document.getElementById('time') as HTMLInputElement,clock=document.getElementById('clock')!,toggle=document.getElementById('toggle')!;
const paint=()=>{const line=lines[index];slider.max=String(cueTotalMs(line));slider.value=String(elapsed);clock.textContent=(elapsed/1000).toFixed(2)+'秒';toggle.textContent=paused?'再生する':'一時停止';renderGuardianTransmission({...line,elapsedMs:elapsed});};
document.getElementById('replay')!.onclick=()=>{index=start;elapsed=0;paused=false;last=performance.now();paint();};
toggle.onclick=()=>{paused=!paused;paint();};slider.oninput=()=>{paused=true;elapsed=Number(slider.value);paint();};
// 表示中だけ時計を進め、タブを離れた時間で会話を飛ばしません。
function frame(now:number){if(!paused&&!document.hidden){elapsed+=Math.min(50,now-last);if(elapsed>=cueTotalMs(lines[index])){index=(index+1)%lines.length;elapsed=0;}}last=now;paint();requestAnimationFrame(frame);}paint();requestAnimationFrame(frame);
