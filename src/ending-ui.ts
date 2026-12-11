// ファイルの役割：エンディングの会話画面を表示します。詳しい場所の案内は FILE_GUIDE.md。
// 右側の話者イラストを、すべての会話シーンで共通に切り替えます。
import {createSpeakerPortrait,portraitForSpeaker} from './story-portrait.ts';
// 勝利した戦闘を止めたまま、短い仮エンディングを読んでから結果画面へ戻ります。
import {parseEnding} from './ending-story.ts';
export async function playEnding(onComplete:()=>void):Promise<void>{
  // 既存のゲーム画面へクリックやキーが漏れないようにします。
  const root=document.createElement('section'),background=Array.from(document.querySelectorAll<HTMLElement>('body > main,body > header'));root.className='ending-screen';root.style.backgroundImage='linear-gradient(#080b17dd,#111e2bef),url("'+import.meta.env.BASE_URL+'assets/story/oracle.png")';root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label','エンディング');for(const e of background)e.inert=true;document.body.append(root);let done=false;
  // 二重クリックでも終了処理は一度だけ実行します。
  const finish=()=>{if(done)return;done=true;root.remove();for(const e of background)e.inert=false;onComplete();};
  try{
    const response=await fetch(import.meta.env.BASE_URL+'story/ending.json',{cache:'no-store'});if(!response.ok)throw Error('文章を読み込めませんでした。');const story=parseEnding(await response.json());let index=0;
    // 文字は画像に焼き込まず、話者・文章・次へボタンを分けて表示します。
    const title=document.createElement('h1'),panel=document.createElement('div'),speaker=document.createElement('strong'),words=document.createElement('p'),next=document.createElement('button');title.textContent='UNSCRIPTED';const portrait=createSpeakerPortrait();panel.className='ending-dialog';words.setAttribute('aria-live','polite');next.type='button';panel.append(speaker,words,next);root.append(title,portrait.element,panel);
    const draw=()=>{root.classList.toggle('has-speaker-portrait',portrait.show(portraitForSpeaker(story.lines[index].speaker)));speaker.textContent=story.lines[index].speaker;words.textContent=story.lines[index].text;next.textContent=index===story.lines.length-1?'冒険の記録を見る':'次へ';};
    // クリック・Enter・Spaceのボタン操作で一文ずつ進めます。
    next.onclick=()=>{if(index===story.lines.length-1)finish();else{index++;draw();}};draw();next.focus({preventScroll:true});
  }catch(error){
    // 文章の読み込み失敗でも、勝利データを失わず結果画面へ進めます。
    const message=document.createElement('p'),button=document.createElement('button');message.textContent='勝利しました。エンディングの文章を確認してください。\n'+(error instanceof Error?error.message:'');button.textContent='冒険の記録を見る';button.onclick=finish;root.append(message,button);button.focus();
  }
}
