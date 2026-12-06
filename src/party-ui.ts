// 編成画面だけを管理し、戦闘やTiledの保存データから分離します。
import { allyJobs, type AllyJob } from './allies.ts';
// 決定前にも同じ検証を使い、重複した編成を作らせません。
import { validateParty, jobSkills, type PartySelection } from './party.ts';
// 職業の表示名は固定の日本語にし、外部入力をHTMLとして埋め込みません。
const names: Record<AllyJob,string>={warrior:'戦士',knight:'騎士',thief:'盗賊','offensive-mage':'攻撃魔法使い','support-mage':'支援魔法使い',archer:'弓使い'};
// 開始時と再編成時で同じ画面を使い、決定するまで戦闘を開始しません。
export function chooseParty(onStart: (party: PartySelection)=>void, previous?: PartySelection): void {
  // 選択は画面内だけに保持し、決定ボタンを押すまでゲームへ渡しません。
  const panel=document.getElementById('party-selection')!,hero=previous?.player ?? 'warrior';let selected=hero;const allies:(AllyJob|'')[] = previous ? [...previous.companions] : ['',''];
  // 主人公を中央、仲間を左右に並べ、選ぶ役割を見分けられるようにします。
  panel.hidden=false;panel.innerHTML='<div class="party-picker"><p class="eyebrow">UNSCRIPTED / 仮の編成</p><h1>職業と仲間を選ぶ</h1><p>① 操作する職業を選択 → ② 左右に仲間を1人ずつ選択</p><div class="party-columns"><section><h2>左の仲間</h2><div class="chosen-portrait" id="left-portrait"></div><select id="left-job" aria-label="左の仲間"></select></section><section class="hero-choice"><h2>操作キャラ</h2><div class="chosen-portrait" id="hero-portrait"></div><strong id="chosen-hero"></strong></section><section><h2>右の仲間</h2><div class="chosen-portrait" id="right-portrait"></div><select id="right-job" aria-label="右の仲間"></select></section></div><div id="hero-jobs" class="job-grid" role="group" aria-label="操作する職業"></div><p id="chosen-skills"></p><p id="party-selection-status" role="status">残り5職から、異なる仲間を2人選んでください。</p><button id="start-party" disabled>この3人で冒険する</button><small>WASD移動・左クリック攻撃・1/2/3スキル。弓の2は長押しして離す。再編成はEscメニューから。編成は今回の冒険のみ保存されます。</small></div>';
  // HTML内の固定IDを、この画面の要素だけに限定して取得します。
  const el=(id:string)=>panel.querySelector<HTMLElement>('#'+id)!;
  // 完成済みの歩行画像を1コマ分だけ切り出して表示します。
  const portrait=(id:string,job:AllyJob|'')=>{const target=el(id);target.style.backgroundImage=job?`url("${import.meta.env.BASE_URL}assets/characters/${job}/walk-v1/body-walk.png")`:'';target.textContent=job?'':'？';};
  // 操作職を変えたら、同じ職業だった仲間枠だけを空に戻します。
  const draw=()=>{
    el('chosen-hero').textContent=names[selected];portrait('hero-portrait',selected);el('chosen-skills').textContent=jobSkills[selected].map((name,i)=>`${i+1}：${name}`).join(' ／ ');
    // 他方の仲間と重なる選択肢を無効にし、5職から2人を選べるようにします。
    for(const [index,id] of ['left','right'].entries()){const select=el(id+'-job') as HTMLSelectElement;select.replaceChildren();const blank=new Option('仲間を選ぶ','');select.append(blank);for(const job of allyJobs.filter(job=>job!==selected)){const option=new Option(names[job],job);option.disabled=allies[1-index]===job;select.append(option);}select.value=allies[index];portrait(id+'-portrait',allies[index]);select.onchange=()=>{allies[index]=select.value as AllyJob|'';draw();};}
    // 選択済みの職業は色と読み上げ用属性の両方で示します。
    for(const button of Array.from(el('hero-jobs').querySelectorAll('button')))button.setAttribute('aria-pressed',String(button.dataset.job===selected));
    (el('start-party') as HTMLButtonElement).disabled=allies.some(job=>!job)||allies[0]===allies[1];
    el('party-selection-status').textContent=allies.every(Boolean)?`${names[selected]} ＋ ${names[allies[0] as AllyJob]} ＋ ${names[allies[1] as AllyJob]}`:'残り5職から、異なる仲間を2人選んでください。';
  };
  // 6職のボタンは一度だけ作り、切替時のフォーカスを保ちます。
  for(const job of allyJobs){const button=document.createElement('button');button.textContent=names[job];button.dataset.job=job;button.onclick=()=>{selected=job;for(let i=0;i<2;i++)if(allies[i]===job)allies[i]='';draw();};el('hero-jobs').append(button);}
  // 全3職が確定してから画面を閉じ、呼び出し元へ編成を渡します。
  el('start-party').onclick=()=>{const party:PartySelection={player:selected,companions:[allies[0] as AllyJob,allies[1] as AllyJob]};validateParty(party);panel.hidden=true;onStart(party);};draw();el('hero-jobs').querySelector('button')?.focus();
}
