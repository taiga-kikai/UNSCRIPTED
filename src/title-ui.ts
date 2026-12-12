// ファイルの役割：ドット調タイトル、3枠の選択、操作方法、JSONの持ち運びを表示します。
import { SaveRepository, decodeSave, MAX_SAVE_BYTES, type SaveGame, type SaveSlot } from './save-game.ts';
import { defaultBalance } from './balance.ts';
import { allyDisplayName } from './allies.ts';
import { floors } from './floors.ts';
// 画像生成や外部フォントを使わず、5×7の四角い文字で作品名を描きます。
const letters: Record<string, string[]> = {
  U: ['10001','10001','10001','10001','10001','10001','01110'], N: ['10001','11001','11001','10101','10011','10011','10001'], S: ['01111','10000','10000','01110','00001','00001','11110'], C: ['01111','10000','10000','10000','10000','10000','01111'], R: ['11110','10001','10001','11110','10100','10010','10001'], I: ['11111','00100','00100','00100','00100','00100','11111'], P: ['11110','10001','10001','11110','10000','10000','10000'], T: ['11111','00100','00100','00100','00100','00100','00100'], E: ['11111','10000','10000','11110','10000','10000','11111'], D: ['11110','10001','10001','10001','10001','10001','11110'],
};
function logo(): HTMLElement {
  const heading = document.createElement('h1'), svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); heading.className = 'title-logo'; heading.setAttribute('aria-label', 'UNSCRIPTED'); svg.setAttribute('viewBox', '0 0 59 7'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('shape-rendering', 'crispEdges');
  for (const [index, letter] of [...'UNSCRIPTED'].entries()) letters[letter].forEach((row, y) => [...row].forEach((pixel, x) => { if (pixel !== '1') return; const square = document.createElementNS(svg.namespaceURI, 'rect'); square.setAttribute('x', String(index * 6 + x)); square.setAttribute('y', String(y)); square.setAttribute('width', '1'); square.setAttribute('height', '1'); svg.append(square); }));
  heading.append(svg); return heading;
}
// セーブの書き出しは、検証済みの1枠だけをファイルにします。外部へ送信しません。
export function downloadSave(data: SaveGame, slot: number): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }), url = URL.createObjectURL(blob), link = document.createElement('a');
  link.href = url; link.download = 'UNSCRIPTED-save-' + slot + '.json'; document.body.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
// タイトル表示中は背後のゲーム画面を操作できないようにし、閉じる際に元へ戻します。
export function showTitle(repository: SaveRepository, onNew: (slot: SaveSlot) => void, onContinue: (slot: SaveSlot) => void): void {
  document.getElementById('boot-screen')?.remove();
  const root = document.createElement('section'), content = document.createElement('div'), message = document.createElement('p'), background = Array.from(document.querySelectorAll<HTMLElement>('body > header, body > main')), inert = background.map(element => element.inert);
  root.className = 'title-screen'; root.setAttribute('aria-label', 'UNSCRIPTED タイトル'); message.className = 'title-status'; message.setAttribute('role', 'status'); content.className = 'title-content';
  for (const element of background) element.inert = true;
  root.append(logo(), content, message); document.body.append(root); let closed = false;
  const close = () => { if (closed) return; closed = true; root.remove(); background.forEach((element, index) => { element.inert = inert[index]; }); };
  const button = (label: string, action: () => void, parent: HTMLElement = content) => { const element = document.createElement('button'); element.type = 'button'; element.textContent = label; element.onclick = () => { try { message.textContent = ''; action(); } catch (error) { message.textContent = error instanceof Error ? error.message : '読み込めませんでした。'; } }; parent.append(element); return element; };
  const page = (title: string) => { content.replaceChildren(); content.className = 'title-content title-subpage'; message.textContent = ''; const heading = document.createElement('h2'); heading.textContent = title; content.append(heading); };
  const focus = () => content.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus({ preventScroll: true });
  const description = (slot: SaveSlot) => slot.state === 'ready' ? floors[slot.data!.floorIndex].label + ' ／ ' + allyDisplayName(slot.data!.progress.player.job, slot.data!.progress.player.level, defaultBalance) + ' Lv.' + slot.data!.progress.player.level + ' ／ ' + new Date(slot.data!.savedAt).toLocaleString('ja-JP') : slot.state === 'empty' ? '空き' : slot.state === 'broken' ? '読み込めないデータ（保持中）' : '保存領域を利用できません';
  const confirm = (text: string, accept: () => void, back: () => void) => { page('確認'); const words = document.createElement('p'); words.textContent = text; content.append(words); button('この内容で進む', accept); button('やめる', back); focus(); };
  const controls = () => {
    page('操作方法');
    const list = document.createElement('dl'); list.className = 'title-controls';
    for (const [key, text] of [['W A S D','移動'],['左クリック / U','基本攻撃。Uは最後の移動方向へ'],['Space','回避'],['1・2・3','職業スキル。弓の2は長押し→離して発射'],['4','装備した奪取スキル'],['Q / E','回復ポーション / 近くの宝箱'],['Esc','一時停止・メニュー'],['照準','U使用後は移動方向。マウスを動かすとマウス照準へ戻る']]) { const term = document.createElement('dt'), detail = document.createElement('dd'); term.textContent = key; detail.textContent = text; list.append(term, detail); }
    const note = document.createElement('p'); note.textContent = '階層の入口で自動保存。続きからは保存した階層の入口へ戻ります。保存先はこのブラウザーです。'; content.append(list, note); button('タイトルへ戻る', home); focus();
  };
  const slots = (mode: 'new' | 'continue', imported?: SaveGame) => {
    page(imported ? 'JSONの保存先を選ぶ' : mode === 'new' ? '保存する枠を選ぶ' : '続きから');
    const note = document.createElement('p'); note.textContent = imported ? '読み込むデータ：' + floors[imported.floorIndex].label + ' ／ Lv.' + imported.progress.player.level : mode === 'new' ? '階層入口で選んだ枠へ自動保存します。既存のデータは確認してから上書きします。' : '3枠は独立しています。階層の途中で得た進行は、次の階層に入るまで保存されません。'; content.append(note);
    for (let index = 1; index <= 3; index++) {
      const slot = repository.inspect(index), card = document.createElement('div'); card.className = 'title-save-card'; content.append(card);
      const choose = button('データ' + index + '：' + description(slot), () => {
        const fresh = repository.inspect(index);
        if (fresh.state === 'unavailable' && mode === 'continue') throw Error(fresh.message);
        if (imported) {
          confirm('データ' + index + 'へJSONを読み込みます。' + (fresh.state === 'empty' ? '' : 'この枠の既存データを上書きします。'), () => { repository.write(index, imported, fresh.raw); slots('continue'); message.textContent = '読み込みました。「データ' + index + '」から再開できます。'; }, () => slots(mode, imported));
        } else if (mode === 'new') {
          const start = () => { close(); onNew(fresh); };
          if (fresh.state === 'ready' || fresh.state === 'broken') confirm('データ' + index + 'の既存データは、新しい冒険の第1層へ到着した時に上書きされます。よろしいですか？', start, () => slots('new')); else start();
        } else {
          if (fresh.state !== 'ready') throw Error(fresh.message ?? 'この枠にはセーブがありません。');
          close(); onContinue(fresh);
        }
      }, card);
      if (!imported && mode === 'continue' && slot.state !== 'ready') choose.disabled = true;
      if (slot.state === 'ready') button('データ' + index + 'をJSONで書き出す', () => downloadSave(slot.data!, index), card).className = 'title-small-button';
    }
    if (mode === 'continue' && !imported) {
      const file = document.createElement('input'); file.type = 'file'; file.accept = '.json,application/json'; file.hidden = true; file.setAttribute('aria-label', 'セーブJSONを選ぶ'); content.append(file);
      // 入力の検証が終わるまでは既存の3枠を変更せず、保存先の確認も別に行います。
      file.onchange = async () => { const selected = file.files?.[0]; if (!selected) return; try { if (selected.size > MAX_SAVE_BYTES) throw Error('128KB以内のJSONを選んでください。'); const parsed = decodeSave(await selected.text(), defaultBalance); if (!closed) slots('continue', parsed); } catch (error) { if (!closed) message.textContent = error instanceof Error ? error.message : 'JSONを読み込めませんでした。'; } finally { file.value = ''; } };
      button('JSONを読み込む', () => file.click());
    }
    button('タイトルへ戻る', home); focus();
  };
  function home() { content.replaceChildren(); content.className = 'title-content title-home'; message.textContent = ''; button('はじめから', () => slots('new')); button('続きから', () => slots('continue')); button('操作方法', controls); focus(); }
  // メインの3項目は上下キーでも選べます。サブ画面は標準のTab・Enter操作に任せます。
  root.addEventListener('keydown', event => { if (event.key === 'Escape' && !content.classList.contains('title-home')) { event.preventDefault(); home(); } if (content.classList.contains('title-home') && ['ArrowUp','ArrowDown'].includes(event.key)) { event.preventDefault(); const buttons = Array.from(content.querySelectorAll('button')), current = buttons.indexOf(document.activeElement as HTMLButtonElement); buttons[(current + (event.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length].focus(); } event.stopPropagation(); });
  home();
}
// 一時停止から戻る際は、入口以降の進行が巻き戻ることを明示して確認します。
export function confirmReturnToTitle(saved: boolean, onAccept: () => void): void {
  const root = document.createElement('section'), panel = document.createElement('div'), text = document.createElement('p'), yes = document.createElement('button'), no = document.createElement('button');
  root.className = 'title-confirm'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'タイトルへ戻る確認'); panel.className = 'title-content title-subpage'; text.textContent = saved ? '続きからは、この階層に入った時点へ戻ります。途中の戦闘や入手品は保存されません。タイトルへ戻りますか？' : '保存に失敗しています。戻る前にメニューの「入口セーブをJSONで書き出す」でデータを保存してください。それでもタイトルへ戻りますか？'; yes.textContent = 'タイトルへ戻る'; no.textContent = 'やめる'; panel.append(text, yes, no); root.append(panel); document.body.append(root);
  let closed = false; const finish = (accept: boolean) => { if (closed) return; closed = true; root.remove(); if (accept) onAccept(); else document.getElementById('back-to-title')?.focus(); };
  yes.onclick = () => finish(true); no.onclick = () => finish(false); root.addEventListener('keydown', event => { if (event.key === 'Escape') { event.preventDefault(); finish(false); } event.stopPropagation(); }); no.focus();
}
