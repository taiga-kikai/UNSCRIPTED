// ファイルの役割：神の会話演出を調整する編集画面を制御する開発補助ツールです。
// サーバーを立てずに神の接近演出を調整できる、ローカルHTML用の操作部分です。
import {finalConfrontation,parseFinalConfrontation,type FinalConfrontationStory} from '../src/final-confrontation.ts';
import {playFinalConfrontation} from '../src/final-confrontation-ui.ts';
import {applyPortraitStage,portraitStageAt,type PortraitStage} from '../src/portrait-staging.ts';
import {applyDialogueCue} from '../src/dialogue-cues.ts';
// 編集中の値は元データと別に持ち、読み込み失敗で現在の編集を失いません。
let story:FinalConfrontationStory=structuredClone(finalConfrontation),original=structuredClone(story),index=0,cleanup:undefined|(()=>void);
const get=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const picker=get<HTMLSelectElement>('editor-line'),notice=get('editor-notice');
// スライダーはゲームの検証範囲と揃え、極端な値で人物が消えないようにします。
const stageKeys=['scale','x','y','durationMs'] as const;
function updateControls(){const line=story.intro[index],stage=portraitStageAt(story.intro,index);picker.value=String(index);for(const key of stageKeys){get<HTMLInputElement>('editor-'+key).value=String(stage[key]);get('value-'+key).textContent=String(stage[key]);get<HTMLInputElement>('editor-'+key).disabled=line.speaker!=='神';}get<HTMLTextAreaElement>('editor-text').value=line.text;get<HTMLInputElement>('editor-red').checked=!!line.red;get<HTMLInputElement>('editor-viewer').checked=!!line.addressViewer;get<HTMLInputElement>('editor-delay').value=String(line.delayMs??0);get<HTMLInputElement>('editor-font').value=String(line.fontScale??1);get<HTMLSelectElement>('editor-form').value=line.portrait?.includes('final-shadow')?'shadow':'divine';get<HTMLSelectElement>('editor-form').disabled=line.speaker!=='神';}
// 本番と同じ会話部品を再生します。「待ち時間を省略」を外すと本番の間も確認できます。
function play(at=index){cleanup?.();index=Math.max(0,Math.min(story.intro.length-1,at));cleanup=playFinalConfrontation(()=>{notice.textContent='最後まで再生しました。「この場面を再生」で確認できます。';},{story,startIndex:index,skipDelay:get<HTMLInputElement>('editor-skip').checked,editor:true,onLineChange:next=>{index=next;updateControls();}});}
function populate(){picker.replaceChildren();story.intro.forEach((line,i)=>{const option=document.createElement('option');option.value=String(i);option.textContent=(i+1)+' '+line.speaker+'：'+line.text.slice(0,38);picker.append(option);});}
// 倍率・位置は入力した瞬間に反映し、ボタンで移動アニメーションを再確認します。
for(const key of stageKeys)get<HTMLInputElement>('editor-'+key).oninput=()=>{const line=story.intro[index];if(line.speaker!=='神')return;const stage:PortraitStage={...portraitStageAt(story.intro,index),[key]:Number(get<HTMLInputElement>('editor-'+key).value)};line.portraitStage=stage;get('value-'+key).textContent=String(stage[key]);const figure=document.querySelector<HTMLElement>('.confrontation-screen .dialogue-speaker-portrait');if(figure)applyPortraitStage(figure,stage,false);notice.textContent='画面へ反映しました。動きは「この場面を再生」で確認できます。';};
// セリフを変更してもHTMLとして扱わず、文字だけを更新します。
get<HTMLTextAreaElement>('editor-text').oninput=()=>{story.intro[index].text=get<HTMLTextAreaElement>('editor-text').value;const words=document.querySelector<HTMLElement>('.confrontation-screen .ending-dialog p');if(words)words.textContent=story.intro[index].text;};
for(const key of ['red','viewer'] as const)get<HTMLInputElement>('editor-'+key).onchange=()=>{const line=story.intro[index];if(key==='red')line.red=get<HTMLInputElement>('editor-red').checked;else line.addressViewer=get<HTMLInputElement>('editor-viewer').checked;const root=document.querySelector<HTMLElement>('.confrontation-screen'),words=root?.querySelector<HTMLElement>('.ending-dialog p');if(root&&words){applyDialogueCue(words,line);root.classList.toggle('viewer-address',!!line.addressViewer);}};
// 大きさと待ち時間もJSONに保存し、本番とプレビューを同じ値にします。
get<HTMLInputElement>('editor-font').oninput=()=>{story.intro[index].fontScale=Number(get<HTMLInputElement>('editor-font').value);const words=document.querySelector<HTMLElement>('.confrontation-screen .ending-dialog p');if(words)applyDialogueCue(words,story.intro[index]);};
get<HTMLInputElement>('editor-delay').onchange=()=>story.intro[index].delayMs=Number(get<HTMLInputElement>('editor-delay').value);
get<HTMLSelectElement>('editor-form').onchange=()=>{if(get<HTMLSelectElement>('editor-form').value==='shadow')story.intro[index].portrait='assets/world/final-shadow-v1.png';else delete story.intro[index].portrait;play();};
picker.onchange=()=>play(Number(picker.value));get('editor-prev').onclick=()=>play(index-1);get('editor-next').onclick=()=>play(index+1);get('editor-play').onclick=()=>play();get('editor-from-start').onclick=()=>play(0);
// ゲーム用のファイルへ自動上書きせず、内容を確認してからJSONを保存します。
get('editor-save').onclick=()=>{try{parseFinalConfrontation(story);const url=URL.createObjectURL(new Blob([JSON.stringify(story,null,2)+'\n'],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='final-confrontation.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);notice.textContent='保存したJSONをpublic/story/final-confrontation.jsonへ置き換え、ゲームを再読み込みしてください。';}catch(error){notice.textContent='保存できません：'+(error as Error).message;}};
// 外から読み込むJSONは先に検証し、成功した場合だけ編集内容を入れ替えます。
get<HTMLInputElement>('editor-load').onchange=async()=>{const file=get<HTMLInputElement>('editor-load').files?.[0];if(!file)return;try{if(file.size>500000)throw Error('JSONは500KB以下にしてください。');const next=parseFinalConfrontation(JSON.parse(await file.text()));story=structuredClone(next);original=structuredClone(next);populate();play(0);notice.textContent='JSONを読み込みました。';}catch(error){notice.textContent='読み込めません。現在の編集は残しています：'+(error as Error).message;}get<HTMLInputElement>('editor-load').value='';};
// 元に戻す操作は選択中の行だけへ適用します。
get('editor-reset').onclick=()=>{story.intro[index]=structuredClone(original.intro[index]);populate();play();};
get('editor-toggle').onclick=()=>{const panel=get('editor-panel');panel.hidden=!panel.hidden;get('editor-toggle').textContent=panel.hidden?'設定を表示':'設定を隠す';};
populate();play();
