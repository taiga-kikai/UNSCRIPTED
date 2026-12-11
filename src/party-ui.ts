// ファイルの役割：パーティー選択と仲間の顔表示を管理します。詳しい場所の案内は FILE_GUIDE.md。
// 開始時は主人公の職業だけを選び、仲間はダンジョンで救出します。
import { allyJobs, type AllyJob } from './allies.ts';
// 職業の技と入力検証は戦闘と同じ定義を使います。
import { validateParty, jobSkills, type PartySelection } from './party.ts';
// 内部名を、初めて遊ぶ人にも読める日本語へ変えます。
const names: Record<AllyJob,string>={dancer:'踊り子',gambler:'ギャンブラー',warrior:'戦士',knight:'騎士',thief:'盗賊','offensive-mage':'魔法使い','support-mage':'僧侶',archer:'弓使い'};
// 再選択でも冒険を最初から始め、仲間を最初から同行させません。
export function chooseParty(onStart:(party:PartySelection)=>void,previous?:PartySelection):void {
  // 確定前の選択を画面内だけに保持します。
  const panel=document.getElementById('party-selection')!;let selected=previous?.player??'warrior';
  // 仲間の選択欄は設けず、途中で出会うことを案内します。
  panel.hidden=false;panel.innerHTML='<div class="party-picker"><p class="eyebrow">UNSCRIPTED</p><h1>主人公の職業を選ぶ</h1><div class="chosen-portrait" id="hero-portrait"></div><strong id="chosen-hero"></strong><div id="hero-jobs" class="job-grid" role="group" aria-label="操作する職業"></div><p id="chosen-skills"></p><p>最初は主人公1人。第1層・第2層で1人ずつ仲間と出会います。</p><button id="start-party">この職業で冒険する</button></div>';
  // この画面の部品だけを取得し、職業変更時に表示を更新します。
  const el=(id:string)=>panel.querySelector<HTMLElement>('#'+id)!;
  // 顔と技名を選んだ職業へ揃え、選択状態も読み上げへ伝えます。
  const draw=()=>{el('chosen-hero').textContent=names[selected];el('hero-portrait').style.backgroundImage='url("'+import.meta.env.BASE_URL+'assets/characters/'+selected+'/walk-v1/body-walk.png")';el('chosen-skills').textContent=jobSkills[selected].map((name,i)=>(i+1)+'：'+name).join(' ／ ');for(const button of Array.from(el('hero-jobs').querySelectorAll('button')))button.setAttribute('aria-pressed',String(button.dataset.job===selected));};
  // 8職のボタンを作り、押した職業へ表示を切り替えます。
  for(const job of allyJobs){const button=document.createElement('button');button.textContent=names[job];button.dataset.job=job;button.onclick=()=>{selected=job;draw();};el('hero-jobs').append(button);}
  // 空の仲間枠で冒険を開始し、救出相手は階層側で抽選します。
  el('start-party').onclick=()=>{const party:PartySelection={player:selected,companions:[]};validateParty(party);panel.hidden=true;onStart(party);};draw();el('hero-jobs').querySelector('button')?.focus();
}
