// 自動で組み立てた画像名も共通の対応表で日本語名へ統一します。
import {imagePath} from './画像の日本語パスを解決する.ts';
// クリア後の会話、3人編成、全装備・EXTRAの選択をまとめて表示します。
import {afterstoryConfig,afterstoryBackground,afterstoryLines,afterstoryVictory,validateAfterstoryLoadout,type AfterstoryLoadout,type AfterstoryRecord} from './裏ボスの準備と再挑戦.ts';
import {allyJobs,allyDisplayName,type AllyJob} from './職業ごとの仲間の基本設定.ts';
import {defaultBalance} from './ゲーム設定の読み込み確認.ts';
import {lootWeapons,weaponCompatible,weaponBonus,weaponHealingBonus,type WeaponId} from './武器の種類装備条件抽選.ts';
import {stolenSkills,stolenDetails} from './奪取スキルの習得と発動.ts';
import {paintStolenIcon} from './奪取スキルの一覧と詳細画面.ts';
import './afterstory.css';
// 画面を閉じるときには、背後の操作禁止状態も元に戻します。
function frame(label:string){const root=document.createElement('section'),panel=document.createElement('div'),background=Array.from(document.querySelectorAll<HTMLElement>('body > main,body > header')),previous=background.map(e=>e.inert);root.className='afterstory-screen';root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label',label);panel.className='afterstory-panel';root.append(panel);background.forEach(e=>e.inert=true);document.body.append(root);root.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape')e.preventDefault();});return {root,panel,close:()=>{root.remove();background.forEach((e,i)=>e.inert=previous[i]);}};}
// 文章はJSONを参照します。クリック・Enterで進み、ゲームへ入力を漏らしません。
function dialogue(panel:HTMLElement,lines:{speaker:string;text:string}[],done:()=>void,lastLabel='さて、討伐に向かおう！'){let index=0;const speaker=document.createElement('h2'),words=document.createElement('p'),next=document.createElement('button');words.className='afterstory-words';next.type='button';panel.replaceChildren(speaker,words,next);const draw=()=>{speaker.textContent=lines[index].speaker;words.textContent=lines[index].text;next.textContent=index===lines.length-1?lastLabel:'次へ';};next.onclick=()=>{if(index===lines.length-1)done();else{index++;draw();}};draw();next.focus();}
// 勝利後には専用の短い後日談を読み、本編エンディングは再生しません。
export function playAfterstoryVictory(done:()=>void){const screen=frame('影との戦いのその後');dialogue(screen.panel,afterstoryVictory,()=>{screen.close();done();},'討伐の記録を見る');}
export function showAfterstoryPreparation(record:AfterstoryRecord,onStart:(value:AfterstoryLoadout)=>void,onCancel:()=>void){
  const screen=frame(afterstoryConfig.title);screen.root.style.backgroundImage=`linear-gradient(#07111bc9,#07111bf5),url('${import.meta.env.BASE_URL}${afterstoryBackground}')`;
  const cancel=()=>{screen.close();onCancel();};
  const setup=()=>{
    screen.panel.replaceChildren();const heading=document.createElement('h1'),note=document.createElement('p'),members=document.createElement('div'),error=document.createElement('p');heading.textContent='討伐メンバーを決めよう';note.textContent='全員Lv.15・全装備を選択可能。主人公と異なる仲間2人、EXTRAを1種類だけ持ち込めます。';members.className='afterstory-members';error.setAttribute('role','status');error.className='afterstory-error';screen.panel.append(heading,note,members);
    const jobs:AllyJob[]=['warrior','support-mage','knight'],weapons:WeaponId[]=['legend-sword','legend-healing-staff','legend-sword'];const jobSelects:HTMLSelectElement[]=[],weaponSelects:HTMLSelectElement[]=[],portraits:HTMLImageElement[]=[];
    const refresh=()=>{for(let i=0;i<3;i++){for(const option of Array.from(jobSelects[i].options))option.disabled=jobs.some((job,j)=>j!==i&&job===option.value);const select=weaponSelects[i];select.replaceChildren();for(const weapon of lootWeapons.filter(w=>weaponCompatible(w.id,jobs[i]))){const option=document.createElement('option');option.value=weapon.id;option.textContent=weapon.name+'／'+(weaponHealingBonus(weapon.id,defaultBalance)?'回復＋'+weaponHealingBonus(weapon.id,defaultBalance):'攻撃＋'+weaponBonus(weapon.id,defaultBalance));select.append(option);}if(!weaponCompatible(weapons[i],jobs[i]))weapons[i]=select.options[0].value as WeaponId;select.value=weapons[i];portraits[i].src=imagePath(import.meta.env.BASE_URL+'素材/キャラクター/'+jobs[i]+'/walk-v1/顔アイコン.png');}};
    // 人物の顔を添え、どのメンバーの職業・装備を選んでいるか分かるようにします。
    for(let i=0;i<3;i++){const card=document.createElement('div'),title=document.createElement('h3'),portrait=document.createElement('img'),job=document.createElement('select'),weapon=document.createElement('select');title.textContent=['主人公（操作）','仲間1','仲間2'][i];portrait.alt=title.textContent+'の顔';job.setAttribute('aria-label',title.textContent+'の職業');weapon.setAttribute('aria-label',title.textContent+'の装備');for(const kind of allyJobs){const option=document.createElement('option');option.value=kind;option.textContent=allyDisplayName(kind,1,defaultBalance);job.append(option);}job.value=jobs[i];job.onchange=()=>{jobs[i]=job.value as AllyJob;refresh();};weapon.onchange=()=>weapons[i]=weapon.value as WeaponId;jobSelects.push(job);weaponSelects.push(weapon);portraits.push(portrait);card.append(title,portrait,job,weapon);members.append(card);}refresh();
    const skillTitle=document.createElement('h2'),skillGrid=document.createElement('div'),detail=document.createElement('p');skillTitle.textContent='持ち込むEXTRAを1つ選ぶ';skillGrid.className='afterstory-skills';let chosen='heal';const buttons=new Map<string,HTMLButtonElement>();
    const selectSkill=(id:string)=>{chosen=id;for(const [key,button]of buttons)button.setAttribute('aria-pressed',String(key===id));detail.textContent=stolenDetails(stolenSkills.find(s=>s.id===id)!,4,defaultBalance);};
    for(const skill of stolenSkills){const button=document.createElement('button'),icon=document.createElement('span'),name=document.createElement('span');button.type='button';paintStolenIcon(icon,skill,true);name.textContent=skill.extra.name;button.append(icon,name);button.onclick=()=>selectSkill(skill.id);skillGrid.append(button);buttons.set(skill.id,button);}selectSkill(chosen);
    const arenaLabel=document.createElement('label'),arena=document.createElement('select'),arenaInfo=document.createElement('p');arenaLabel.textContent='戦場を選ぶ';arena.setAttribute('aria-label','裏ボスの戦場');afterstoryConfig.arenas.forEach((a,i)=>{const option=document.createElement('option');option.value=String(i);option.textContent=a.name;arena.append(option);});arena.onchange=()=>arenaInfo.textContent=afterstoryConfig.arenas[Number(arena.value)].description;arena.onchange(new Event('change'));arenaLabel.append(arena);
    const start=document.createElement('button'),back=document.createElement('button');start.type='button';start.textContent='この編成でバトルスタート';back.type='button';back.textContent='タイトルへ戻る';back.onclick=cancel;
    // 保存や検証に失敗した場合は準備画面に残し、選び直せるようにします。
    start.onclick=()=>{try{const value:AfterstoryLoadout={party:{player:jobs[0],companions:[jobs[1],jobs[2]]},weapons:[...weapons] as [WeaponId,WeaponId,WeaponId],skill:chosen,arena:Number(arena.value)};validateAfterstoryLoadout(value);onStart(value);screen.close();}catch(e){error.textContent=e instanceof Error?e.message:'準備を確認してください。';}};
    screen.panel.append(skillTitle,skillGrid,detail,arenaLabel,arenaInfo,error,start,back);heading.tabIndex=-1;heading.focus();
  };
  // 勝利後の周回では敗北前提のセリフを避け、8回目以降と同じ再戦会話を使います。
  dialogue(screen.panel,afterstoryLines(record.victories?8:record.attempts+1),setup);
  // 再挑戦を繰り返すときは、会話を飛ばしてすぐに編成し直せます。
  const skip=document.createElement('button');skip.type='button';skip.textContent='会話を飛ばして編成へ';skip.onclick=setup;screen.panel.append(skip);
}
