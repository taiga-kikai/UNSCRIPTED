// 自動で組み立てた画像名も共通の対応表で日本語名へ統一します。
import {imagePath} from './画像の日本語パスを解決する.ts';
// ファイルの役割：最初の洞窟で、天使が3枚の図解を使って基本操作とFFを案内します。
import { renderControls } from './操作方法の図解画面.ts';
import type { AllyJob } from './職業ごとの仲間の基本設定.ts';
import type { Balance } from './ゲーム設定の読み込み確認.ts';
import './cave-tutorial.css';
// 文章は短い案内としてまとめます。まだ実際に操作させる課題はなく、説明画面のたたき台です。
const pages = [
  { title:'まずは、動いて戦ってみよう。', text:'WASDで移動、クリックかUで攻撃。赤い予兆が見えたら、Spaceで外へ！', cards:[0,1,2] },
  { title:'その攻撃、仲間にも当たります。', text:'この世界では、味方も攻撃に巻き込まれます。範囲攻撃を使う前に、仲間の位置を見てあげてくださいね。', cards:[3] },
  { title:'準備ができたら、探索へ。', text:'傷ついたらQ、宝箱の近くではE。仲間が倒れても、緑の円に入れば助けられますよ。', cards:[4,5] },
];
// 閉じるまでの戦闘停止は呼び出し側で管理し、この画面は説明とページ操作だけを担当します。
export function showCaveTutorial(job: AllyJob, balance: Balance, onDone: () => void): () => void {
  const root=document.createElement('section');root.className='cave-tutorial';root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label','はじめての洞窟・冒険ガイド');
  const background=Array.from(document.querySelectorAll<HTMLElement>('body > header,body > main')),previous=background.map(e=>e.inert);
  background.forEach(e=>{e.inert=true;});document.body.append(root);let page=0,closed=false;
  // 終了を一度だけ処理し、連打やシーン破棄で探索を二重に再開しません。
  const cleanup=()=>{if(closed)return;closed=true;root.remove();background.forEach((e,i)=>{e.inert=previous[i];});};
  const finish=()=>{if(closed)return;cleanup();onDone();};
  const draw=()=>{
    const data=pages[page];
    root.innerHTML=imagePath(`<div class="cave-tutorial-shell"><header class="cave-tutorial-top"><span>UNSCRIPTED <small>／ FIRST EXPEDITION</small></span><button type="button" data-skip>説明をスキップ</button></header><div class="cave-tutorial-content"><div class="cave-tutorial-intro"><img src="${import.meta.env.BASE_URL}素材/会話シーン/案内役の天使.png" alt="案内役の天使"><div><p class="cave-step">冒険の準備 <span>${page+1} / ${pages.length}</span></p><h1 tabindex="-1"></h1><p data-introduction></p></div></div><div class="cave-tutorial-visuals controls-guide"></div></div><footer class="cave-tutorial-footer"><button type="button" data-back>前へ</button><div class="cave-progress" aria-label="説明の進み具合"></div><button type="button" data-next></button><small>あとから Esc → 操作方法で見直せます</small></footer></div>`);
    // 文章と職業名は文字として置き、画像へ焼き込まずに直せるようにします。
    root.querySelector('h1')!.textContent=data.title;root.querySelector<HTMLElement>('[data-introduction]')!.textContent=data.text;
    const visuals=root.querySelector<HTMLElement>('.cave-tutorial-visuals')!,guide=document.createElement('div');renderControls(guide,job,balance);
    const cards=Array.from(guide.querySelectorAll<HTMLElement>('.guide-card')),grid=document.createElement('div');grid.className='guide-grid';for(const i of data.cards)grid.append(cards[i]);visuals.append(grid);
    // 2枚目は自分と仲間を同じ攻撃範囲に置き、FFの危険を図でも伝えます。
    if(page===1){
      const friendly=document.createElement('article');friendly.className='cave-friendly-example';
      const ally=job==='knight'?'warrior':'knight',body=(kind:string)=>imagePath(`background-image:url('${import.meta.env.BASE_URL}素材/キャラクター/${kind}/walk-v1/歩行キャラ本体.png')`);
      friendly.innerHTML=`<h2>敵だけでなく、味方も巻き込む！</h2><div class="cave-friendly-scene" aria-hidden="true"><span class="cave-attack-zone"></span><div><span class="guide-character" style="${body(job)}"></span><b>自分</b></div><span class="cave-friendly-arrow">➜</span><div><span class="guide-character" style="${body(ally)}"></span><b>味方</b><small>− HP</small></div></div><p>仲間が範囲の中にいたら、<b>少し位置を変えてから攻撃</b>。味方の魔法の予兆からも離れよう。</p>`;
      visuals.prepend(friendly);visuals.classList.add('cave-tutorial-two');
    }
    // 最後に、操作を覚えた後の目的と自動保存を短く案内します。
    if(page===2){const note=document.createElement('p');note.className='cave-explore-note';note.textContent='まずは仲間を探して、階段を目指そう。近づくと仲間を救出でき、階段では降りるか選べます。冒険は自動保存されます。';visuals.append(note);}
    const back=root.querySelector<HTMLButtonElement>('[data-back]')!,next=root.querySelector<HTMLButtonElement>('[data-next]')!;back.disabled=page===0;back.onclick=()=>{page--;draw();};next.textContent=page===pages.length-1?'探索を始める →':'次へ →';next.onclick=()=>{if(page===pages.length-1)finish();else{page++;draw();}};
    root.querySelector<HTMLButtonElement>('[data-skip]')!.onclick=finish;
    // ページの表示とフォーカスを先頭へ戻し、小さい画面でも説明の途中から開かないようにします。
    for(let i=0;i<pages.length;i++){const dot=document.createElement('span');dot.className=i===page?'current':'';dot.textContent=String(i+1);if(i===page)dot.setAttribute('aria-current','step');root.querySelector('.cave-progress')!.append(dot);}
    root.querySelector<HTMLElement>('.cave-tutorial-content')!.scrollTop=0;root.querySelector<HTMLElement>('h1')!.focus({preventScroll:true});
  };
  // Tabの移動先を説明画面の中へ限定し、背後へ移動や攻撃の入力を漏らしません。
  root.onkeydown=event=>{event.stopPropagation();if(event.key!=='Tab')return;const buttons=Array.from(root.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')),first=buttons[0],last=buttons.at(-1)!;if(event.shiftKey&&(document.activeElement===first||document.activeElement?.tagName==='H1')){event.preventDefault();last.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}};
  draw();return cleanup;
}
