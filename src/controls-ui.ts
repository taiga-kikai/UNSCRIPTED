// ファイルの役割：キャラ・キー・攻撃範囲を使って、基本操作を図解します。
import { allyProfile, type AllyJob } from './allies.ts';
import { jobSkills, jobMilestones, jobAttacks } from './party.ts';
import type { Balance } from './balance.ts';
import './controls.css';
// 既存のアイコンを使い、説明のためだけの大きな画像を追加しません。
const icons: Record<AllyJob, string[]> = { warrior:['skill-slash','skill-buff','skill-finisher'], knight:['skill-slash','effect-defense','effect-counter'], thief:['effect-speed','effect-stealth','attack-daggers'], archer:['attack-bow','effect-snipe','effect-homing'], 'offensive-mage':['attack-magic','effect-attack','attack-magic'], 'support-mage':['effect-heal','coffin','effect-heal'], dancer:['effect-heal','effect-attack','skill-slash'], gambler:['effect-heal','skill-chest','skill-finisher'] };
// 図中の画像には文章で同じ内容を添えるため、装飾として読み上げの重複を防ぎます。
export function renderControls(root: HTMLElement, job: AllyJob, balance: Balance): void {
  const base = import.meta.env.BASE_URL, image = (name: string) => '<img src="' + base + 'assets/ui/' + name + '.svg" alt="">';
  const character = '<span class="guide-character" style="background-image:url(&quot;' + base + 'assets/characters/' + job + '/walk-v1/body-walk.png&quot;)"></span>';
  const key = (name: string) => '<kbd>' + name + '</kbd>';
  // 固定の図と見出しを組み、職業によって変わるスキル名は後でtextContentで入れます。
  root.className = 'controls-guide';
  root.innerHTML = `<div class="guide-heading"><div><span>HOW TO PLAY</span><h3 tabindex="-1">操作方法</h3><p>まずは「移動・攻撃・回避」から覚えよう。</p></div><div class="guide-esc">${key('Esc')}<span>閉じて再開</span></div></div>
  <div class="guide-grid">
  <article class="guide-card"><h4><span>01</span>移動する</h4><div class="guide-scene guide-move" aria-hidden="true"><div class="guide-wasd"><i></i>${key('W')}<i></i>${key('A')}${key('S')}${key('D')}</div><span class="guide-arrow">→</span>${character}<span class="guide-path">···</span></div><p><b>W・A・S・D</b>で上下左右へ。<br>行きたい方向のキーを押し続けます。</p></article>
  <article class="guide-card"><h4><span>02</span>攻撃する</h4><div class="guide-scene guide-attack" aria-hidden="true"><span class="guide-mouse"><i></i></span><small>または</small>${key('U')}<span class="guide-arrow">→</span>${image(jobAttacks[job].icon)}<span class="guide-target">＋</span></div><p><b>左クリック</b>：マウスの方向へ攻撃。<br><b>U</b>：最後に移動した方向へ攻撃。</p></article>
  <article class="guide-card"><h4><span>03</span>回避する</h4><div class="guide-scene guide-dodge" aria-hidden="true"><span class="guide-danger"></span><span class="guide-ghost">${character}</span><span class="guide-dodge-arrow">➜</span>${character}</div><div class="guide-key-line">${key('Space')}<span>赤い攻撃範囲から外へ！</span></div><p>赤い予兆が出たら、移動しながら回避。<br>攻撃が来る前に範囲の外へ出よう。</p></article>
  <article class="guide-card"><h4><span>04</span>スキルを使う</h4><div class="guide-skills" data-guide-skills></div><p><b>1・2・3</b>は職業の技、<b>4</b>は奪取した技。<br>使用後の灰色は待ち時間。徐々に明るくなります。</p><small class="guide-job-note" data-guide-job></small></article>
  <article class="guide-card"><h4><span>05</span>回復・宝箱</h4><div class="guide-scene guide-items" aria-hidden="true"><div>${image('potion')}${key('Q')}</div><span class="guide-item-divider"></span><div>${image('skill-chest')}${key('E')}</div></div><p><b>Q</b>：自分が${balance.potionSelfPriorityPercent}％以下なら自分を回復。<br>それより多ければHP割合が最低の仲間へ。<br><b>E</b>：近くの宝箱を開けます。</p></article>
  <article class="guide-card"><h4><span>06</span>仲間を蘇生する</h4><div class="guide-scene guide-revive" aria-hidden="true"><span class="guide-revive-ring"></span>${image('coffin')}${character}<span class="guide-revive-time">5秒</span></div><p>倒れた仲間の<b>緑の円内</b>に5秒いると蘇生。<br>円の中なら移動・攻撃していても進みます。</p></article>
  </div><p class="guide-bottom-note"><b>照準の切り替え</b> Uを使った後は移動方向を狙います。マウスを動かすと、マウス照準へ戻ります。<br><b>味方への攻撃（FF）</b> 攻撃は味方にも当たります。仲間が範囲の中にいたら位置を変えましょう。</p>`;
  const skills = root.querySelector<HTMLElement>('[data-guide-skills]')!, levels = jobMilestones(job, balance);
  // 選んだ職業の技・解放レベルを戦闘と同じ一覧から表示します。弓だけは長押し操作も案内します。
  for (let i = 0; i < 4; i++) { const cell = document.createElement('div'), icon = document.createElement('img'), badge = document.createElement('kbd'), label = document.createElement('span'); icon.src = base + 'assets/ui/' + (i < 3 ? icons[job][i] : 'stolen-heal') + '.svg'; icon.alt = ''; badge.textContent = String(i + 1); label.textContent = i < 3 ? jobSkills[job][i] : '奪取スキル'; if (i === 0) cell.className = 'guide-cooling'; cell.append(icon, badge, label); skills.append(cell); }
  root.querySelector<HTMLElement>('[data-guide-job]')!.textContent = allyProfile(job, balance).name + '：Lv.' + levels.join('・Lv.') + 'で1～3を習得。' + (job === 'archer' ? ' 弓の2は長押し→離して発射。' : '');
}
