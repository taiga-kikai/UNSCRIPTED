// ファイルの役割：神の間・帰り道・二つのハッピーエンドを全画面の背景と会話で表示します。
import { parseEnding, selectEnding } from './エンディング文章の読み込み確認.ts';
// ボス撃破後の勝利状態を維持し、読み終えたら既存の結果画面へ戻します。
export async function playEnding(onComplete: () => void, random: () => number = Math.random): Promise<void> {
  // 戦闘画面とメニューへ操作が漏れないようにし、もともとの操作禁止状態も保存します。
  const root = document.createElement('section'), background = Array.from(document.querySelectorAll<HTMLElement>('body > main,body > header'));
  const previousInert = background.map(element => element.inert), previousFocus = document.activeElement;
  root.className = 'ending-screen epilogue-screen'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'エンディング');
  for (const element of background) element.inert = true;
  document.body.append(root); let done = false;
  // クリック連打やSpaceキーでも、勝利結果への移動は一度だけです。
  const finish = () => { if (done) return; done = true; root.remove(); background.forEach((element, index) => { element.inert = previousInert[index]; }); if (previousFocus instanceof HTMLElement) previousFocus.focus({ preventScroll: true }); onComplete(); };
  try {
    const response = await fetch(import.meta.env.BASE_URL + 'story/エンディングの会話と分岐.json', { cache: 'no-store' });
    if (!response.ok) throw Error('文章を読み込めませんでした。');
    // 抽選はここだけで実行します。両ルートとも共通の会話を経て、選ばれた結末へ進みます。
    const story = parseEnding(await response.json()), ending = selectEnding(story, random); let index = 0, shownScene = '';
    root.dataset.endingBranch = ending.branchId ?? 'linear';
    // 選ばれたルートに必要な背景だけを先読みし、切替時の待ち時間を抑えます。
    const files = new Set(ending.lines.map(line => line.scene ? story.scenes?.[line.scene] : undefined).filter((file): file is string => !!file));
    for (const file of files) { const image = new Image(); image.src = import.meta.env.BASE_URL + file; }
    // 背景に天使や仲間が描かれているため、別の立ち絵を重ねて場面を隠さないようにします。
    const title = document.createElement('h1'), panel = document.createElement('div'), speaker = document.createElement('strong'), words = document.createElement('p'), footer = document.createElement('div'), hint = document.createElement('small'), next = document.createElement('button');
    title.textContent = 'UNSCRIPTED / ' + ending.title; panel.className = 'ending-dialog'; speaker.className = 'epilogue-speaker'; words.setAttribute('aria-live', 'polite'); footer.className = 'epilogue-footer'; hint.textContent = 'クリック・Enter・Spaceで次へ'; next.type = 'button';
    footer.append(hint, next); panel.append(speaker, words, footer); root.append(title, panel);
    // 同じ場面のセリフでは背景を再設定せず、会話だけを更新します。
    const draw = () => {
      const line = ending.lines[index];
      const scene = line.scene ?? shownScene, file = story.scenes?.[scene] ?? 'assets/story/oracle.png';
      if (scene !== shownScene || !root.style.backgroundImage) { root.style.backgroundImage = 'linear-gradient(180deg,#09101d08 45%,#09101d55),url("' + import.meta.env.BASE_URL + file + '")'; shownScene = scene; }
      speaker.textContent = line.speaker; speaker.hidden = !line.speaker; words.textContent = line.text;
      root.dataset.endingScene = scene; root.setAttribute('aria-label', 'エンディング：' + (index >= story.lines.length ? ending.branchTitle ?? ending.title : ending.title));
      next.textContent = index === ending.lines.length - 1 ? '冒険の記録を見る' : '次へ';
    };
    // ボタンの標準キー操作を使い、会話中にキーボードが戦闘へ漏れないようにします。
    next.onclick = () => { if (done) return; if (index === ending.lines.length - 1) finish(); else { index++; draw(); } };
    root.addEventListener('keydown', event => { if (event.key === 'Escape') event.preventDefault(); event.stopPropagation(); });
    draw(); next.focus({ preventScroll: true });
  } catch (error) {
    // JSONが壊れていてもクリア結果を失わず、結果画面へ移動できます。
    const message = document.createElement('p'), button = document.createElement('button'); message.textContent = '勝利しました。エンディングの文章を確認してください。\n' + (error instanceof Error ? error.message : ''); button.textContent = '冒険の記録を見る'; button.onclick = finish; root.append(message, button); button.focus();
  }
}
