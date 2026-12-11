// 右側の話者イラストを、すべての会話シーンで共通に切り替えます。
import {createSpeakerPortrait,portraitForSpeaker} from './story-portrait.ts';
// 神の間の対話を読み終えた後だけ、操作を戦闘画面へ返します。
import {finalConfrontation as story} from './final-confrontation.ts';
export function playFinalConfrontation(onComplete:()=>void):()=>void {
  // 背景のゲームを操作対象から外し、会話のクリックが攻撃へ漏れないようにします。
  const root=document.createElement('section'),background=Array.from(document.querySelectorAll<HTMLElement>('body > main,body > header'));root.className='ending-screen confrontation-screen';root.style.backgroundImage='linear-gradient(#080b1780,#111e2bd9),url("'+import.meta.env.BASE_URL+story.background+'")';root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label','神の間の対話');for(const e of background)e.inert=true;document.body.append(root);let index=0,closed=false;
  // シーン終了時にも片付けられるよう、後始末と会話完了を分けます。
  const cleanup=()=>{if(closed)return;closed=true;root.remove();for(const e of background)e.inert=false;};
  // 文章は文字として表示し、会話の神の立ち絵は指定された第二形態を共用します。
  const title=document.createElement('h1'),panel=document.createElement('div'),speaker=document.createElement('strong'),words=document.createElement('p'),next=document.createElement('button');title.textContent=story.title;const portrait=createSpeakerPortrait();panel.className='ending-dialog';words.setAttribute('aria-live','polite');next.type='button';panel.append(speaker,words,next);root.append(title,portrait.element,panel);
  // 最終行でもう一度押すまでは戦闘を始めず、連打で複数回起動しません。
  const draw=()=>{root.classList.toggle('has-speaker-portrait',portrait.show(portraitForSpeaker(story.intro[index].speaker)));speaker.textContent=story.intro[index].speaker;words.textContent=story.intro[index].text;next.textContent=index===story.intro.length-1?'最終決戦へ':'次へ';};
  const advance=()=>{if(closed)return;if(index===story.intro.length-1){cleanup();onComplete();}else{index++;draw();}};next.onclick=event=>{event.stopPropagation();advance();};root.onclick=event=>{if(event.target instanceof Element&&event.target.closest('button'))return;advance();};draw();next.focus({preventScroll:true});return cleanup;
}
