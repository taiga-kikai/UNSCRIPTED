// ファイルの役割：最終決戦前の会話と神の接近演出を表示します。詳しい場所の案内は FILE_GUIDE.md。
// 接近する位置は編集画面と同じ計算を使います。
import {applyPortraitStage,portraitStageAt} from './portrait-staging.ts';
// 不穏な色・文字サイズ・待ち時間を、セリフごとのJSONから適用します。
import {applyDialogueCue,cueDelay} from './dialogue-cues.ts';
// 右側の話者イラストを、すべての会話シーンで共通に切り替えます。
import {createSpeakerPortrait,portraitForSpeaker} from './story-portrait.ts';
// 神の間の対話を読み終えた後だけ、操作を戦闘画面へ返します。
import {finalConfrontation,type FinalConfrontationStory} from './final-confrontation.ts';
// 編集時だけ任意の行から再生でき、通常のゲーム起動では既定の物語を使います。
export type ConfrontationPreview={story?:FinalConfrontationStory;startIndex?:number;skipDelay?:boolean;editor?:boolean;onLineChange?:(index:number)=>void};
export function playFinalConfrontation(onComplete:()=>void,options:ConfrontationPreview={}):()=>void {
  const story=options.story??finalConfrontation;
  // 背景のゲームを操作対象から外し、会話のクリックが攻撃へ漏れないようにします。
  const root=document.createElement('section'),background=options.editor?[]:Array.from(document.querySelectorAll<HTMLElement>('body > main,body > header'));root.className='ending-screen confrontation-screen';root.style.backgroundImage='linear-gradient(#080b1780,#111e2bd9),url("'+import.meta.env.BASE_URL+story.background+'")';root.setAttribute('role','dialog');root.setAttribute('aria-modal',String(!options.editor));root.setAttribute('aria-label','神の間の対話');for(const e of background)e.inert=true;document.body.append(root);let index=Math.max(0,Math.min(story.intro.length-1,options.startIndex??0)),closed=false,waiting=false,timer:ReturnType<typeof setTimeout>|undefined;
  // シーン終了時にも片付けられるよう、後始末と会話完了を分けます。
  const cleanup=()=>{if(closed)return;closed=true;if(timer!==undefined)clearTimeout(timer);root.remove();for(const e of background)e.inert=false;};
  // 通常は第二形態を共用し、JSONで指定した行だけ借り物の姿へ切り替えます。
  const title=document.createElement('h1'),panel=document.createElement('div'),speaker=document.createElement('strong'),words=document.createElement('p'),next=document.createElement('button');title.textContent=story.title;const portrait=createSpeakerPortrait();panel.className='ending-dialog';words.setAttribute('aria-live','polite');next.type='button';panel.append(speaker,words,next);root.append(title,portrait.element,panel);applyPortraitStage(portrait.element,portraitStageAt(story.intro,index-1),false);
  // 最終行でもう一度押すまでは戦闘を始めず、連打で複数回起動しません。
  const draw=()=>{
    // 間を置いている間は連打でも進まず、前の文章を残さず静かに待ちます。
    if(timer!==undefined)clearTimeout(timer);const line=story.intro[index];root.classList.toggle('has-speaker-portrait',portrait.show(line.portrait?{name:line.speaker,portrait:line.portrait}:portraitForSpeaker(line.speaker)));
    // 表示前の位置を確定してから次の位置へ動かし、初回表示でも接近を再生します。
    portrait.element.getBoundingClientRect();applyPortraitStage(portrait.element,portraitStageAt(story.intro,index));options.onLineChange?.(index);root.classList.remove('viewer-address');speaker.textContent=line.speaker;words.textContent='';words.setAttribute('aria-busy','true');next.disabled=true;next.textContent='……';waiting=true;
    // セリフが現れる瞬間にだけ赤文字と暗い縁取りを入れ、点滅はさせません。
    const reveal=()=>{if(closed)return;waiting=false;applyDialogueCue(words,line);root.classList.toggle('viewer-address',!!line.addressViewer);words.textContent=line.text;words.setAttribute('aria-busy','false');next.disabled=false;next.textContent=index===story.intro.length-1?'最終決戦へ':'次へ';if(!options.editor)next.focus({preventScroll:true});};
    if(!options.skipDelay&&cueDelay(line)>0)timer=setTimeout(reveal,cueDelay(line));else reveal();
  };
  const advance=()=>{if(closed||waiting)return;if(index===story.intro.length-1){cleanup();onComplete();}else{index++;draw();}};next.onclick=event=>{event.stopPropagation();advance();};root.onclick=event=>{if(event.target instanceof Element&&event.target.closest('button'))return;advance();};draw();if(!options.editor)next.focus({preventScroll:true});return cleanup;
}
