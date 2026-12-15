// ファイルの役割：話者に対応する会話用イラストを選択します。詳しい場所の案内は 編集したい目的から探す案内.md。
// 導入・決戦前・エンディングで、同じ人物のイラスト設定を共有します。
import opening from '../public/story/導入と神託のセリフ.json' with {type:'json'};
// portraitFrameは横3人のまとめ画像の位置です。指定がなければ画像全体を使います。
export type SpeakerPortrait={name:string;portrait?:string;portraitFrame?:number};
// 主人公の外見や性別を固定しないため、主人公・心の声・地の文には絵を出しません。
export function portraitForSpeaker(name:string,people:Record<string,SpeakerPortrait>=opening.speakers):SpeakerPortrait|undefined {
  if(!name||['hero','thought','narrator'].some(key=>people[key]?.name===name))return undefined;
  return Object.entries(people).find(([key,person])=>!['hero','thought','narrator'].includes(key)&&person.name===name&&person.portrait)?.[1];
}
// 話している人の絵だけを作り、人物が替わるたびに中身だけを更新します。
export function createSpeakerPortrait(){
  const element=document.createElement('figure'),art=document.createElement('div');element.className='dialogue-speaker-portrait';element.hidden=true;art.className='dialogue-portrait-art';art.setAttribute('role','img');element.append(art);
  // 名前が不明な場面や主人公の場面へ移ったら、前の人物を残さず非表示にします。
  const show=(person?:SpeakerPortrait):boolean=>{const visible=!!person?.portrait;element.classList.toggle('is-divine',!!person?.portrait?.includes('god-divine'));element.classList.toggle('is-borrowed',!!person?.portrait?.includes('final-shadow'));element.hidden=!visible;if(!visible){art.style.backgroundImage='none';art.removeAttribute('aria-label');return false;}
    // 画像だけを切り替えます。人物名はセリフ枠と読み上げ用の説明に残し、絵の下には出しません。
    art.style.backgroundImage='url("'+import.meta.env.BASE_URL+person!.portrait+'")';art.style.backgroundSize=person!.portraitFrame===undefined?'contain':'300% 100%';art.style.backgroundPosition=person!.portraitFrame===undefined?'center':(person!.portraitFrame*50)+'% center';art.setAttribute('aria-label',person!.name+'の会話イラスト');return true;
  };
  return {element,show};
}
