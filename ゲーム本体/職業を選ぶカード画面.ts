// 自動で組み立てた画像名も共通の対応表で日本語名へ統一します。
import {imagePath} from './画像の日本語パスを解決する.ts';
// ファイルの役割：8職の選択カードと、選んだ職業の見た目・能力・技を表示します。
import { allyJobs, allyDisplayName, type AllyJob } from './職業ごとの仲間の基本設定.ts';
// 戦闘で使う名前と数値をそのまま読み、選択画面専用の能力値を作りません。
import { validateParty, jobSkills, jobMilestones, type PartySelection } from './出会う仲間の選出と配置.ts';
import { knightStats } from './経験値レベル覚醒の計算.ts';
import { jobSkillDetails, passiveDetails } from './職業スキルの説明文.ts';
import { defaultBalance } from './ゲーム設定の読み込み確認.ts';
import './party.css';
// 職業を選ぶ段階から、実際に使う技の絵を確認できるようにします。
import { jobSkillArt } from './職業スキル画像の選択.ts';
// 紹介文は戦い方の案内です。数値調整は従来どおり強さ時間出現率の調整.jsonで行います。
const introductions: Record<AllyJob, { role: string; text: string; color: string }> = {
  warrior: { role: '近接・攻撃', text: '剣を振るい、正面から道を切り開く。攻守のバランスと強力な斬撃が持ち味。', color: '#d8ae76' },
  knight: { role: '近接・守護', text: '堅い守りで仲間を支える盾役。敵を引きつけ、カウンターで反撃する。', color: '#9bb9df' },
  'offensive-mage': { role: '遠距離・魔法', text: '広い範囲を魔法で一掃する攻撃役。強力な魔法ほど、味方の位置にも気を配ろう。', color: '#c6a0e5' },
  'support-mage': { role: '遠距離・回復', text: '癒やしと蘇生で冒険をつなぐ。仲間の命を守りながら、魔力弾で援護する。', color: '#96c9d2' },
  thief: { role: '近接・高速', text: '素早い動きと二段攻撃で敵を翻弄。姿を隠し、窃盗で回復と武器の入手機会を狙う。', color: '#dd929e' },
  archer: { role: '遠距離・狙撃', text: '距離を保って矢を放つ。スナイプを溜めれば、大きな一撃を狙える。', color: '#aabd80' },
  dancer: { role: '範囲・支援', text: '舞いで仲間の移動を支え、回復もこなす。軽やかに動いて、みんなを後押しする。', color: '#dda2ce' },
  gambler: { role: '運・自由装備', text: 'あらゆる職業の武器を扱う運の使い手。宝箱も大技も、幸運と危険は隣り合わせ。', color: '#dec780' },
};
// 確定前の選択は画面内だけに保持し、開始ボタンで初めて戦闘へ渡します。
export function chooseParty(onStart: (party: PartySelection) => void, previous?: PartySelection, options: { purpose?: 'adventure' | 'vocation' } = {}): void {
  const panel = document.getElementById('party-selection')!;
  let selected: AllyJob = previous?.player ?? 'warrior', started = false;
  // 枠だけを固定HTMLで作り、職業名や説明文はtextContentで安全に差し替えます。
  panel.hidden = false;
  panel.innerHTML = `<div class="party-picker">
    <header class="party-heading"><div><p class="party-kicker">UNSCRIPTED <span>／ CHARACTER SELECT</span></p><h1>主人公の職業を選ぶ</h1><p class="party-lead">その一歩が、筋書きを変える。</p></div><span class="party-count">8 CLASSES<span>あなたの物語の始まり</span></span></header>
    <div class="party-picker-body"><section class="party-choices" aria-label="職業一覧"><div class="party-section-label"><span>CHOOSE YOUR CLASS</span><small>顔を選んで詳細を見る</small></div><div id="hero-jobs" class="job-grid" role="group" aria-label="操作する職業"></div><p class="party-journey"><span>01</span>最初は主人公1人。<br>第1層・第2層で仲間と出会います。</p></section>
    <section class="party-detail" aria-label="選んだ職業の詳細"><div class="party-hero"><div class="party-stage"><div class="chosen-portrait" id="hero-portrait" aria-hidden="true"></div></div><div class="party-hero-copy"><span id="chosen-role" class="party-role"></span><h2 id="chosen-hero"></h2><p id="chosen-description"></p><small id="chosen-awakening"></small></div></div>
    <div class="party-stat-heading">Lv.1 の基礎ステータス</div><dl id="chosen-stats" class="party-stat-grid"></dl><p id="chosen-passive" class="party-passive"></p>
    <div class="party-section-label"><span>CLASS SKILLS</span><small>クリックで効果を確認</small></div><div id="chosen-skills" class="party-skill-list"></div></section></div>
    <footer class="party-picker-footer"><p>職業を選んだら、冒険を始めよう。<small>↑↓←→でも選択できます</small></p><button id="start-party" type="button">この職業で冒険する <span aria-hidden="true">→</span></button></footer></div>`;
  // この画面の部品だけを参照し、他のメニューへ選択を反映しません。
  const el = (id: string) => panel.querySelector<HTMLElement>('#' + id)!;
  // 神託の選び直しでは開始ボタンにせず、選択結果を会話の確認へ返すことを案内します。
  if (options.purpose === 'vocation') {
    panel.querySelector('h1')!.textContent = '望む職業を選ぶ';
    panel.querySelector('.party-lead')!.textContent = '授かる職業を、自分の意志で。';
    panel.querySelector('.party-count span')!.textContent = '神託の選び直し';
    panel.querySelector('.party-picker-footer p')!.firstChild!.textContent = '選んだ職業を、神に伝えます。';
    el('start-party').firstChild!.textContent = 'この職業を選ぶ ';
  }
  const characterAsset = (job: AllyJob, file: string) => imagePath(import.meta.env.BASE_URL + '素材/キャラクター/' + job + '/walk-v1/' + file);
  const name = (job: AllyJob) => allyDisplayName(job, 1, defaultBalance);
  // 8職とも同じ寸法の顔と体を使い、選択してもレイアウトが飛び跳ねないようにします。
  const draw = () => {
    const info = introductions[selected], stats = knightStats(1, defaultBalance, selected);
    panel.style.setProperty('--job-accent', info.color);
    el('chosen-hero').textContent = name(selected); el('chosen-role').textContent = info.role;
    el('chosen-description').textContent = info.text;
    el('chosen-awakening').textContent = '覚醒職  ／  ' + allyDisplayName(selected, defaultBalance.awakeningLevel, defaultBalance);
    el('hero-portrait').style.backgroundImage = 'url("' + characterAsset(selected, '歩行キャラ本体.png') + '")';
    // ステータスは実際の初期値です。未経験者にも読みやすい4項目だけを表示します。
    el('chosen-stats').replaceChildren();
    for (const [label, value] of [['HP', stats.maxHp], ['攻撃力', stats.attack], ['防御力', stats.defense], ['回復力', stats.healing]] as const) { const cell = document.createElement('div'), term = document.createElement('dt'), number = document.createElement('dd'); term.textContent = label; number.textContent = String(value); cell.append(term, number); el('chosen-stats').append(cell); }
    el('chosen-passive').textContent = '固有効果：' + passiveDetails(selected, defaultBalance);
    // 効果文と解放レベルも既存のスキル定義を使い、古い紹介文を残しません。
    const levels = jobMilestones(selected, defaultBalance), descriptions = jobSkillDetails(selected, defaultBalance);
    el('chosen-skills').replaceChildren();
    jobSkills[selected].forEach((skill, i) => { const details = document.createElement('details'), summary = document.createElement('summary'), key = document.createElement('span'), label = document.createElement('b'), level = document.createElement('small'), body = document.createElement('p'); key.className = 'party-skill-key'; key.textContent = String(i + 1); label.textContent = skill; level.textContent = 'Lv.' + levels[i];
      // 技名の横に専用の絵を添えます。名前を読み上げるため画像自体は装飾扱いです。
      const icon=document.createElement('img');icon.src=jobSkillArt(selected,i);icon.alt='';icon.width=32;icon.height=32;summary.append(key,icon,label,level);body.textContent=descriptions[i];details.append(summary,body);el('chosen-skills').append(details); });
    for (const button of Array.from(el('hero-jobs').querySelectorAll('button'))) button.setAttribute('aria-pressed', String(button.dataset.job === selected));
  };
  // カードに顔・名前・役割をまとめ、名前だけを見比べる必要をなくします。
  for (const job of allyJobs) {
    const button = document.createElement('button'), portrait = document.createElement('img'), copy = document.createElement('span'), label = document.createElement('b'), role = document.createElement('small'), marker = document.createElement('span');
    button.type = 'button'; button.dataset.job = job; button.setAttribute('aria-label', name(job));
    portrait.src = characterAsset(job, '顔アイコン.png'); portrait.alt = ''; portrait.width = 56; portrait.height = 56;
    label.textContent = name(job); role.textContent = introductions[job].role; copy.className = 'job-card-copy'; copy.append(label, role);
    marker.className = 'job-selected-mark'; marker.textContent = '✓'; marker.setAttribute('aria-hidden', 'true');
    button.append(portrait, copy, marker); button.onclick = () => { selected = job; draw(); }; el('hero-jobs').append(button);
  }
  // 矢印キーは2列のカードを移動し、フォーカスと選択表示を必ず揃えます。
  panel.onkeydown = event => { const target = event.target as HTMLElement; if (panel.hidden || !target.closest('#hero-jobs') || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return; event.preventDefault(); const step = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : event.key === 'ArrowUp' ? -2 : 2; selected = allyJobs[(allyJobs.indexOf(selected) + step + allyJobs.length) % allyJobs.length]; draw(); el('hero-jobs').querySelector<HTMLButtonElement>('[data-job="' + selected + '"]')?.focus(); };
  // 連打でゲームを二重起動せず、従来どおり仲間なしの編成を渡します。
  el('start-party').onclick = () => { if (started) return; const party: PartySelection = { player: selected, companions: [] }; validateParty(party); started = true; panel.hidden = true; panel.onkeydown = null; onStart(party); };
  draw(); el('hero-jobs').querySelector<HTMLButtonElement>('[data-job="' + selected + '"]')?.focus();
}
