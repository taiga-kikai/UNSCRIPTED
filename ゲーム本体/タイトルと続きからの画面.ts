// ファイルの役割：作品のタイトル、3枠の選択、操作方法を表示します。保存は自動で行います。
import { SaveRepository, type SaveSlot } from './自動保存3枠と読み込み.ts';
import { defaultBalance } from './ゲーム設定の読み込み確認.ts';
import { allyDisplayName } from './職業ごとの仲間の基本設定.ts';
import { floors,resolveFloor } from './階層の順番と階段判定.ts';
// クリア後の入口名は専用設定と揃えます。
import afterstorySettings from '../public/調整設定/裏ボスの難易度調整.json' with {type:'json'};
// 画像生成や外部フォントを使わず、5×7の四角い文字で作品名を描きます。
const letters: Record<string, string[]> = {
  U: ['10001','10001','10001','10001','10001','10001','01110'], N: ['10001','11001','11001','10101','10011','10011','10001'], S: ['01111','10000','10000','01110','00001','00001','11110'], C: ['01111','10000','10000','10000','10000','10000','01111'], R: ['11110','10001','10001','11110','10100','10010','10001'], I: ['11111','00100','00100','00100','00100','00100','11111'], P: ['11110','10001','10001','11110','10000','10000','10000'], T: ['11111','00100','00100','00100','00100','00100','00100'], E: ['11111','10000','10000','11110','10000','10000','11111'], D: ['11110','10001','10001','10001','10001','10001','11110'],
};
function logo(): HTMLElement {
  const heading = document.createElement('h1'), svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); heading.className = 'title-logo'; heading.setAttribute('aria-label', 'UNSCRIPTED'); svg.setAttribute('viewBox', '0 0 59 7'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('shape-rendering', 'crispEdges');
  for (const [index, letter] of [...'UNSCRIPTED'].entries()) letters[letter].forEach((row, y) => [...row].forEach((pixel, x) => { if (pixel !== '1') return; const square = document.createElementNS(svg.namespaceURI, 'rect'); square.setAttribute('x', String(index * 6 + x)); square.setAttribute('y', String(y)); square.setAttribute('width', '1'); square.setAttribute('height', '1'); svg.append(square); }));
  heading.append(svg); return heading;
}
// 背景はコードで描く暗い遺跡です。画像生成や重い動画を読み込まず、作品の雰囲気を作ります。
function scenery(): HTMLElement {
  const scene = document.createElement('div'); scene.className = 'title-scenery'; scene.setAttribute('aria-hidden', 'true');
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('viewBox', '0 0 1440 500'); svg.setAttribute('preserveAspectRatio', 'xMidYMax slice');
  const paths = [
    ['#11151f', 'M0 360L90 360 90 330 170 330 170 350 265 350 265 290 330 290 330 320 420 320 420 370 520 370 520 340 600 340 600 380 760 380 760 350 870 350 870 310 950 310 950 345 1050 345 1050 290 1120 290 1120 340 1220 340 1220 320 1320 320 1320 360 1440 360 1440 500 0 500Z'],
    ['#191d29', 'M90 500V245H105V220H135V245H150V500ZM1290 500V245H1305V220H1335V245H1350V500ZM210 500V170H225V150H255V170H270V500ZM1170 500V170H1185V150H1215V170H1230V500Z'],
    ['#222333', 'M340 500V90H355V65H400V90H415V500ZM1025 500V90H1040V65H1085V90H1100V500Z'],
    ['#0b0d16', 'M325 110H430V130H325ZM1010 110H1115V130H1010ZM325 420H430V438H325ZM1010 420H1115V438H1010Z'],
    ['#272735', 'M540 500V475H900V500ZM570 475V455H870V475ZM600 455V440H840V455ZM635 440V426H805V440Z'],
    ['#40404b', 'M714 426V415H726V426ZM701 418V411H739V418Z'],
  ];
  for (const [fill, d] of paths) { const path = document.createElementNS(svg.namespaceURI, 'path'); path.setAttribute('fill', fill); path.setAttribute('d', d); svg.append(path); }
  scene.append(svg);
  // 粒の位置は固定式にして、毎フレームの乱数計算や描き直しを不要にします。
  for (let i = 0; i < 28; i++) { const particle = document.createElement('i'); particle.style.left = (i * 37 % 100) + '%'; particle.style.top = (i * 23 % 84) + '%'; particle.style.animationDelay = -(i % 7) + 's'; particle.style.animationDuration = (5 + i % 6) + 's'; scene.append(particle); }
  return scene;
}
// タイトル表示中は背後のゲーム画面を操作できないようにし、閉じる際に元へ戻します。
export function showTitle(repository: SaveRepository, onNew: (slot: SaveSlot) => void, onContinue: (slot: SaveSlot) => void): void {
  document.getElementById('boot-screen')?.remove();
  const root = document.createElement('section'), content = document.createElement('div'), message = document.createElement('p'), background = Array.from(document.querySelectorAll<HTMLElement>('body > header, body > main')), inert = background.map(element => element.inert);
  root.className = 'title-screen'; root.setAttribute('aria-label', 'UNSCRIPTED タイトル'); message.className = 'title-status'; message.setAttribute('role', 'status'); content.className = 'title-content';
  for (const element of background) element.inert = true;
  const eyebrow = document.createElement('p'), subtitle = document.createElement('p'), footer = document.createElement('p');
  eyebrow.className = 'title-eyebrow'; eyebrow.textContent = 'A FATE THAT WAS NEVER WRITTEN';
  subtitle.className = 'title-subtitle'; subtitle.textContent = '筋書きのない者たち';
  footer.className = 'title-footer'; footer.textContent = 'あなたの選択で、物語は動き出す。';
  root.append(scenery(), eyebrow, logo(), subtitle, content, message, footer); document.body.append(root); let closed = false;
  const close = () => { if (closed) return; closed = true; root.remove(); background.forEach((element, index) => { element.inert = inert[index]; }); };
  const button = (label: string, action: () => void, parent: HTMLElement = content) => { const element = document.createElement('button'); element.type = 'button'; element.textContent = label; element.onclick = () => { try { message.textContent = ''; action(); } catch (error) { message.textContent = error instanceof Error ? error.message : '読み込めませんでした。'; } }; parent.append(element); return element; };
  const page = (title: string) => { root.classList.add('is-subpage'); content.replaceChildren(); content.className = 'title-content title-subpage'; message.textContent = ''; const heading = document.createElement('h2'); heading.textContent = title; content.append(heading); };
  const focus = () => content.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus({ preventScroll: true });
  const description = (slot: SaveSlot) => slot.state === 'ready' ? (slot.data!.afterstory?(slot.data!.afterstory.inBattle?'街に落ちた影 — 討伐を再開':afterstorySettings.title)+' ／ 挑戦'+slot.data!.afterstory.attempts+'回・討伐'+slot.data!.afterstory.victories+'回':resolveFloor(slot.data!.floorIndex,slot.data!.progress.dungeonRoute).label + ' ／ ' + allyDisplayName(slot.data!.progress.player.job, slot.data!.progress.player.level, defaultBalance) + ' Lv.' + slot.data!.progress.player.level) + ' ／ ' + new Date(slot.data!.savedAt).toLocaleString('ja-JP') : slot.state === 'empty' ? '空き' : slot.state === 'broken' ? '読み込めないデータ（保持中）' : '保存領域を利用できません';
  const confirm = (text: string, accept: () => void, back: () => void) => { page('確認'); const words = document.createElement('p'); words.textContent = text; content.append(words); button('この内容で進む', accept); button('やめる', back); focus(); };
  const controls = () => {
    page('操作方法');
    const list = document.createElement('dl'); list.className = 'title-controls';
    for (const [key, text] of [['W A S D','移動'],['左クリック / U','基本攻撃。Uは最後の移動方向へ'],['Space','回避'],['1・2・3','職業スキル。弓の2は長押し→離して発射'],['4','装備した奪取スキル'],['Q / E','回復ポーション / 近くの宝箱'],['Esc','一時停止・メニュー'],['照準','U使用後は移動方向。マウスを動かすとマウス照準へ戻る']]) { const term = document.createElement('dt'), detail = document.createElement('dd'); term.textContent = key; detail.textContent = text; list.append(term, detail); }
    const note = document.createElement('p'); note.textContent = '冒険中は自動保存。続きからは最後に保存した場所から再開します。保存先はこのブラウザーです。'; content.append(list, note); button('タイトルへ戻る', home); focus();
  };
  const slots = (mode: 'new' | 'continue') => {
    page(mode === 'new' ? '冒険の記録を選ぶ' : '続きから');
    const note = document.createElement('p'); note.textContent = mode === 'new' ? '3つの記録から保存先を選んでください。冒険中は自動で保存されます。' : '最後に自動保存した場所・レベル・装備から再開します。'; content.append(note);
    for (let index = 1; index <= 3; index++) {
      const slot = repository.inspect(index), card = document.createElement('div'); card.className = 'title-save-card'; content.append(card);
      const choose = button('データ' + index + '：' + description(slot), () => {
        const fresh = repository.inspect(index);
        if (fresh.state === 'unavailable' && mode === 'continue') throw Error(fresh.message);
        if (mode === 'new') {
          const start = () => { close(); onNew(fresh); };
          if (fresh.state === 'ready' || fresh.state === 'broken') confirm('データ' + index + 'の既存データは、新しい冒険を始めると上書きされます。よろしいですか？', start, () => slots('new')); else start();
        } else {
          if (fresh.state !== 'ready') throw Error(fresh.message ?? 'この枠にはセーブがありません。');
          close(); onContinue(fresh);
        }
      }, card);
      if (mode === 'continue' && slot.state !== 'ready') choose.disabled = true;
    }
    button('タイトルへ戻る', home); focus();
  };
  function home() { root.classList.remove('is-subpage'); content.replaceChildren(); content.className = 'title-content title-home'; message.textContent = ''; for (const [label, english, action] of [['はじめから', 'NEW STORY', () => slots('new')], ['続きから', 'CONTINUE', () => slots('continue')], ['操作方法', 'HOW TO PLAY', controls]] as const) { const entry = button(label, action); entry.dataset.english = english; } focus(); }
  // メインの3項目は上下キーでも選べます。サブ画面は標準のTab・Enter操作に任せます。
  root.addEventListener('keydown', event => { if (event.key === 'Escape' && !content.classList.contains('title-home')) { event.preventDefault(); home(); } if (content.classList.contains('title-home') && ['ArrowUp','ArrowDown'].includes(event.key)) { event.preventDefault(); const buttons = Array.from(content.querySelectorAll('button')), current = buttons.indexOf(document.activeElement as HTMLButtonElement); buttons[(current + (event.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length].focus(); } event.stopPropagation(); });
  home();
}
// タイトルへ戻る直前の自動保存の成否を確認し、失敗を成功扱いしません。
export function confirmReturnToTitle(saved: boolean, onAccept: () => void): void {
  const root = document.createElement('section'), panel = document.createElement('div'), text = document.createElement('p'), yes = document.createElement('button'), no = document.createElement('button');
  root.className = 'title-confirm'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'タイトルへ戻る確認'); panel.className = 'title-content title-subpage'; text.textContent = saved ? '現在の冒険を自動保存しました。タイトルへ戻りますか？' : '保存できませんでした。ブラウザーの保存許可や空き容量を確認してください。このまま戻ると最新の進行を失います。戻りますか？'; yes.textContent = 'タイトルへ戻る'; no.textContent = 'やめる'; panel.append(text, yes, no); root.append(panel); document.body.append(root);
  // 確認中にTabで背後の「再開する」を押さないよう、背景を操作対象から外します。
  const background = Array.from(document.querySelectorAll<HTMLElement>('body > header, body > main')), previous = background.map(element => element.inert); background.forEach(element => { element.inert = true; });
  let closed = false; const finish = (accept: boolean) => { if (closed) return; closed = true; root.remove(); background.forEach((element, index) => { element.inert = previous[index]; }); if (accept) onAccept(); else document.getElementById('back-to-title')?.focus(); };
  yes.onclick = () => finish(true); no.onclick = () => finish(false); root.addEventListener('keydown', event => { if (event.key === 'Escape') { event.preventDefault(); finish(false); } if (event.key === 'Tab') { event.preventDefault(); (document.activeElement === yes ? no : yes).focus(); } event.stopPropagation(); }); no.focus();
}
