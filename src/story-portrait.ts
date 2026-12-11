// 導入・決戦前・エンディングで、同じ人物のイラスト設定を共有します。
import opening from '../public/story/opening.json' with {type:'json'};
// portraitFrameは横3人のまとめ画像の位置です。指定がなければ画像全体を使います。
export type SpeakerPortrait={name:string;portrait?:string;portraitFrame?:number};
// 主人公の外見や性別を固定しないため、主人公・心の声・地の文には絵を出しません。
export function portraitForSpeaker(name:string,people:Record<string,SpeakerPortrait>=opening.speakers):SpeakerPortrait|undefined {
  if(!name||['hero','thought','narrator'].some(key=>people[key]?.name===name))return undefined;
  return Object.entries(people).find(([key,person])=>!['hero','thought','narrator'].includes(key)&&person.name===name&&person.portrait)?.[1];
}
// 話している人の絵と名札を1つ作り、人物が替わるたびに中身だけを更新します。
export function createSpeakerPortrait(){
  const element=document.createElement('figure'),art=document.createElement('div'),label=document.createElement('figcaption');element.className='dialogue-speaker-portrait';element.hidden=true;art.className='dialogue-portrait-art';art.setAttribute('role','img');element.append(art,label);
  // 名前が不明な場面や主人公の場面へ移ったら、前の人物を残さず非表示にします。
  const show=(person?:SpeakerPortrait):boolean=>{const visible=!!person?.portrait;element.hidden=!visible;if(!visible){art.style.backgroundImage='none';art.removeAttribute('aria-label');label.textContent='';return false;}
    // 画像だけを切り替え、名前とセリフは読みやすい文字のまま残します。
    art.style.backgroundImage='url("'+import.meta.env.BASE_URL+person!.portrait+'")';art.style.backgroundSize=person!.portraitFrame===undefined?'contain':'300% 100%';art.style.backgroundPosition=person!.portraitFrame===undefined?'center':(person!.portraitFrame*50)+'% center';art.setAttribute('aria-label',person!.name+'の会話イラスト');label.textContent=person!.name;return true;
  };
  return {element,show};
}
