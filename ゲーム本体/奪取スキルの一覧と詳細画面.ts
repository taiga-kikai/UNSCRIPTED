// 自動で組み立てた画像名も共通の対応表で日本語名へ統一します。
import {imagePath} from './画像の日本語パスを解決する.ts';
// ファイルの役割：奪取スキルの選択と詳細を表示します。未解放の進化内容は隠します。
import {stolenSkills,stolenDefinition,stolenDetails,stolenThresholds,evolvedStolen,type StolenDefinition} from './奪取スキルの習得と発動.ts';
import type {Battle} from './戦闘移動回復の中心処理.ts';
// EXTRA解放の大型通知は、ゲームと制作確認で同じ部品を使います。
export function renderStolenAcquisition(root:HTMLElement,notice:{name:string}|undefined){root.hidden=!notice;if(!notice)return;const skill=stolenSkills.find(s=>s.extra.name===notice.name);root.querySelector<HTMLElement>('#extra-notice-text')!.textContent='EXTRA SKILL UNLOCKED!\n'+notice.name+'を解放！';paintStolenIcon(root.querySelector<HTMLElement>('#extra-notice-icon')!,skill,true);}
// 通常技は既存の画像シート、EXTRAは進化した専用絵を使います。
export function paintStolenIcon(element:HTMLElement,skill:StolenDefinition|undefined,extra=false){
  const key=(skill?.id??'locked')+(extra?':extra':'');if(element.dataset.skillIcon===key)return;
  element.dataset.skillIcon=key;element.classList.add('stolen-atlas-icon');element.classList.toggle('stolen-extra-icon',extra);element.setAttribute('role','img');element.setAttribute('aria-label',skill?(extra?skill.extra.name:skill.name):'未装備');
  element.style.backgroundImage=skill?imagePath(`url('${import.meta.env.BASE_URL}素材/画面とスキルアイコン/${extra?'stolen-extra/'+skill.id+'.svg':'奪取スキルのアイコン一覧.png'}')`):imagePath(`url('${import.meta.env.BASE_URL}素材/画面とスキルアイコン/未習得スキル.svg')`);
  element.style.backgroundSize=skill&&!extra?'600% 500%':'contain';element.style.backgroundPosition=skill&&!extra?`${skill.icon%6*20}% ${Math.floor(skill.icon/6)*25}%`:'center';
}
// Lv.1～3は従来どおり比較できます。進化タブは解放した技にだけ作ります。
export function renderStolenList(root:HTMLElement,battle:Battle,initial?:string){
  root.replaceChildren();const list=document.createElement('div'),panel=document.createElement('section');list.className='stolen-catalog';panel.className='stolen-detail';panel.setAttribute('aria-label','選択した奪取スキルの詳細');root.className='stolen-browser';root.append(list,panel);
  let selected=stolenDefinition(initial)??stolenDefinition(battle.stolenEquipped)??stolenSkills[0];const buttons=new Map<string,HTMLButtonElement>();
  // 閲覧する段階と装備段階は別です。解放後は同じ技が自動でEXTRAになります。
  const show=(skill:StolenDefinition,viewLevel=Math.max(1,battle.stolen.level(skill.id)))=>{
    selected=skill;const level=battle.stolen.level(skill.id),extra=level>=4,viewExtra=extra&&viewLevel>=4,actual=evolvedStolen(skill,viewExtra?4:1),kills=battle.stolen.kills[skill.id]??0;
    for(const [id,button]of buttons)button.setAttribute('aria-pressed',String(id===skill.id));panel.replaceChildren();
    const heading=document.createElement('h4'),icon=document.createElement('span'),text=document.createElement('p'),progress=document.createElement('p'),tabs=document.createElement('div'),effect=document.createElement('p'),equip=document.createElement('button'),remove=document.createElement('button');
    paintStolenIcon(icon,skill,viewExtra);heading.textContent=actual.name+(viewExtra?'【EXTRA】':'')+(battle.stolenEquipped===skill.id?'【装備中：4】':'');text.textContent=actual.description;
    progress.textContent=(extra?'EXTRA解放済み':level?'現在Lv.'+level:'未習得')+'／対象討伐 '+kills+'体／取得元：'+skill.sourceNames.join('・');
    // 未解放のEXTRA名・絵・効果・必要数を、隠し要素にも出力しません。
    stolenThresholds(skill.id,battle.balance).forEach((count,i)=>{const button=document.createElement('button');button.type='button';button.textContent='Lv.'+(i+1)+'（'+count+'体）';button.setAttribute('aria-pressed',String(viewLevel===i+1));button.onclick=()=>show(skill,i+1);tabs.append(button);});
    if(extra){const button=document.createElement('button');button.type='button';button.textContent='EXTRA';button.setAttribute('aria-pressed',String(viewExtra));button.onclick=()=>show(skill,4);tabs.append(button);}
    effect.textContent=(viewExtra?'EXTRA':'Lv.'+viewLevel)+'：'+stolenDetails(skill,viewExtra?4:Math.min(3,viewLevel),battle.balance);
    equip.type='button';equip.textContent=level?'4キーに装備（'+(extra?'EXTRA':'現在Lv.'+level)+'）':'未習得のため装備できません';equip.disabled=!level||battle.stolenEquipped===skill.id;
    equip.onclick=()=>{if(battle.equipStolenSkill(skill.id)){document.getElementById('stolen-menu-status')!.textContent=evolvedStolen(skill,level).name+'を装備しました。再開後5秒間は使用できません。';renderStolenList(root,battle,skill.id);}};
    remove.type='button';remove.textContent='装備を外す';remove.disabled=!battle.stolenEquipped;remove.onclick=()=>{if(battle.equipStolenSkill(undefined))renderStolenList(root,battle,selected.id);};panel.append(icon,heading,text,progress,tabs,effect,equip,remove);
  };
  // 解放前は通常名と通常絵だけを表示し、解放後だけ一覧を進化させます。
  for(const skill of stolenSkills){const level=battle.stolen.level(skill.id),extra=level>=4,button=document.createElement('button'),icon=document.createElement('span'),label=document.createElement('span');button.type='button';paintStolenIcon(icon,skill,extra);label.textContent=evolvedStolen(skill,level).name+' '+(extra?'EXTRA':level?'Lv.'+level:'未習得');button.append(icon,label);button.onclick=()=>show(skill);buttons.set(skill.id,button);list.append(button);}show(selected);
}
