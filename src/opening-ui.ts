// ファイルの役割：導入会話と職業選択の画面操作を表示します。詳しい場所の案内は FILE_GUIDE.md。
// 右側の話者イラストを、すべての会話シーンで共通に切り替えます。
import {createSpeakerPortrait,portraitForSpeaker} from './story-portrait.ts';
// 導入の文章と進行はJSON・状態モデルに任せ、ここでは画像とボタンを表示します。
import {OpeningStory,parseOpening,type OpeningData} from './opening-story.ts';
// スキップ時と神託で、探索と同じ職業一覧を使います。
import {allyJobs,allyProfile} from './allies.ts';
import {defaultBalance} from './balance.ts';
import {chooseParty} from './party-ui.ts';
import type {PartySelection} from './party.ts';
// クリックが選択肢を二重処理しないよう、各ボタンは背景クリックから切り離します。
function button(label:string,action:()=>void):HTMLButtonElement {
  const element=document.createElement('button');element.type='button';element.textContent=label;element.onclick=event=>{event.stopPropagation();action();};return element;
}
// 職業が確定し、最後の会話を読み終わってからだけゲームを起動します。
export function startOpening(onComplete:(party:PartySelection)=>void):void {
  // 既存画面は読み上げとキーボード操作からも外し、背後へ入力が漏れないようにします。
  const root=document.getElementById('opening-story')!,background=Array.from(document.querySelectorAll<HTMLElement>('body > header,body > main'));let completed=false,model:OpeningStory|undefined;
  for(const element of background)element.inert=true;document.body.classList.add('reading-story');root.hidden=false;
  // 完了は一度だけ処理し、連打で戦闘画面が複数起動することを防ぎます。
  const finish=(party:PartySelection)=>{if(completed)return;completed=true;root.hidden=true;root.replaceChildren();for(const element of background)element.inert=false;document.body.classList.remove('reading-story');onComplete(party);};
  // スキップは明示的に押した場合だけ行い、通常の8職選択へ進みます。
  const skip=()=>{root.hidden=true;chooseParty(party=>finish(party),model?.selectedJob?{player:model.selectedJob,companions:[]}:undefined);};
  // JSONは毎回ローカルファイルから読み直すため、文章の編集に再ビルドは要りません。
  const load=async()=>{
    root.replaceChildren();root.className='opening-story loading';const loading=document.createElement('p');loading.className='story-loading';loading.textContent='物語を読み込み中…';root.append(loading);
    try{
      // 不正な文章データは、背景や職業選択へ使う前に検証します。
      const response=await fetch(import.meta.env.BASE_URL+'story/opening.json',{cache:'no-store'});if(!response.ok)throw Error('opening.jsonを読み込めませんでした。');const data=parseOpening(await response.json());model=new OpeningStory(data);
      // 4場面を先に用意し、会話を進めたときに白い画面を出さないようにします。
      await Promise.all([...Object.values(data.scenes),...Object.values(data.speakers).filter(speaker=>speaker.portrait).map(speaker=>({image:speaker.portrait!}))].map(scene=>new Promise<void>((resolve,reject)=>{const image=new Image();image.onload=()=>resolve();image.onerror=()=>reject(Error('背景画像を読み込めません：'+scene.image));image.src=import.meta.env.BASE_URL+scene.image;})));
      if(completed)return;render(data);
    }catch(error){
      // 読み込みに失敗しても、説明・再読込・通常の職業選択を操作できます。
      root.replaceChildren();const panel=document.createElement('div'),message=document.createElement('p');panel.className='story-error';message.textContent='物語を読み込めませんでした。\n'+(error instanceof Error?error.message:'設定を確認してください。');panel.append(message,button('読み込み直す',()=>void load()),button('導入を飛ばして職業を選ぶ',skip));root.append(panel);
    }
  };
  // 背景と会話枠は一度作り、セリフが変わるたびに必要な部分だけ更新します。
  const render=(data:OpeningData)=>{
    if(!model)return;const story=model;root.replaceChildren();root.className='opening-story';
    // 背景は画像、セリフは実際の文字として描き、後から自由に編集できるようにします。
    const portrait=createSpeakerPortrait(),character=portrait.element;
    const art=document.createElement('img'),shade=document.createElement('div'),top=document.createElement('div'),title=document.createElement('span'),dialog=document.createElement('div'),speaker=document.createElement('strong'),words=document.createElement('p'),choices=document.createElement('div'),footer=document.createElement('div'),hint=document.createElement('small');
    art.className='story-background';shade.className='story-shade';top.className='story-top';title.textContent='UNSCRIPTED / '+data.title;top.append(title,button(data.controls.skip,skip));dialog.className='story-dialog';speaker.className='story-speaker';words.className='story-words';words.id='story-line';words.setAttribute('aria-live','polite');words.setAttribute('aria-atomic','true');choices.className='story-choices';choices.setAttribute('role','group');choices.setAttribute('aria-label','物語の選択肢');footer.className='story-footer';hint.textContent=data.controls.hint??'クリック・Enter・Spaceで次へ';dialog.append(speaker,words,choices,footer);root.append(art,shade,character,top,dialog);
    // 暗闇の上下のまぶたを開き、最初の街並みが見えるようにします。
    const eyes=document.createElement('div');eyes.className='story-eyes';eyes.setAttribute('aria-hidden','true');eyes.innerHTML='<i></i><i></i>';root.append(eyes);root.classList.add('eyes-opening');
    // 場面の画像は切り替わる時だけ更新し、同じ場面の会話でちらつかせません。
    let scene='';const draw=()=>{
      const node=story.node;if(node.scene!==scene){scene=node.scene;art.src=import.meta.env.BASE_URL+data.scenes[scene].image;art.alt=data.scenes[scene].alt;}// 顔の指定がある話者だけを会話枠のそばへ表示します。
      const person=data.speakers[node.speaker];root.classList.toggle('has-speaker-portrait',portrait.show(portraitForSpeaker(person.name,data.speakers)));speaker.textContent=person.name;root.dataset.speaker=node.speaker;root.dataset.scene=scene;choices.replaceChildren();footer.replaceChildren();
      // 選択待ちの間は文章クリックで先へ進めず、選んだ答えだけを確定します。
      let message=node.text,canNext=node.type==='line'||node.type==='launch';hint.textContent=canNext?(data.controls.hint??''):data.controls.choiceHint??'';
      if(node.type==='question')for(const choice of node.choices!)choices.append(button(choice.text,()=>{story.answer(choice.id);draw();}));
      // 神の提案を受け入れた人はその職業で、拒否した人だけ特別な選択へ進みます。
      if(node.type==='vocation'){
        if(story.stage==='offer')choices.append(button(node.accept!,()=>{story.acceptOffer(true);draw();}),button(node.reject!,()=>{story.acceptOffer(false);draw();}));
        if(story.stage==='reject'){message=node.rejectionText!;canNext=true;}
        if(story.stage==='choose'){message=node.choiceText!;for(const job of allyJobs){const option=button(allyProfile(job,defaultBalance).name,()=>{story.choose(job);draw();}),portrait=document.createElement('span');portrait.className='story-job-face';portrait.style.backgroundImage='url("'+import.meta.env.BASE_URL+'assets/characters/'+job+'/walk-v1/face-icon.png")';portrait.setAttribute('aria-hidden','true');option.prepend(portrait);choices.append(option);}}
        if(story.stage==='confirm'){message=node.confirmText!;choices.append(button(node.confirmYes!,()=>{story.confirm(true);draw();}),button(node.confirmNo!,()=>{story.confirm(false);draw();}));}
      }
      // 職業名を含むセリフも画像に焼かず、確定した日本語名を文字へ差し込みます。
      words.textContent=story.format(message);root.dataset.node=node.id;hint.textContent=canNext?(data.controls.hint??''):data.controls.choiceHint??'';footer.append(hint);
      // 最後だけ探索開始のボタンを出し、選択済みの職業で戦闘を起動します。
      const advance=()=>{if(!canNext)return;story.next();if(story.finished)finish({player:story.selectedJob!,companions:[]});else draw();};
      if(canNext)footer.append(button(node.type==='launch'?data.controls.start:data.controls.next,advance));
      // マウスでもキーボードでも同じ1ステップを進め、ボタン押下は二重処理しません。
      root.onclick=event=>{if(event.target instanceof Element&&event.target.closest('button'))return;advance();};root.onkeydown=event=>{if(event.target instanceof HTMLButtonElement)return;if(event.key==='Enter'||event.key===' '){event.preventDefault();advance();}};
      // 更新後の最初の選択肢か次へボタンへフォーカスを移し、Tabだけでも遊べます。
      const focus=choices.querySelector('button')??footer.querySelector('button');focus?.focus({preventScroll:true});
    };draw();
  };
  // 起動時は暗い画面のまま読み込み、画像が揃ってから目覚めの演出を始めます。
  void load();
}
