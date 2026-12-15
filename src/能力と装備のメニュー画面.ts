// ファイルの役割：ステータスと装備メニューを表示します。詳しい場所の案内は 編集したい目的から探す案内.md。
// 毒・炎はプロフィール全体の色と状態名だけで伝え、時間を表示しません。
import type { AilmentKind } from './毒炎などの状態異常.ts';
// 本人・仲間に同じ配色を適用し、既存の強化アイコンやHP表示を保持します。
export function renderStatusProfile(card: HTMLElement,kinds: AilmentKind[],slowed=false): void {
  // 両方のときも順序を固定し、毎フレーム同じDOMを作り直さないようにします。
  const active=(['burn','poison'] as const).filter(kind=>kinds.includes(kind)),signature=active.join(' ')+(slowed?' slow':'');
  // 状態が変わった時だけ色とラベルを更新します。
  if(card.dataset.ailments===signature)return;card.dataset.ailments=signature;
  // 状態名の専用欄だけを追加・削除し、他の効果表示には触れません。
  card.querySelector('.ailment-labels')?.remove();if(!active.length&&!slowed)return;
  // 色だけで判断しなくても「炎」「毒」を読み取れるようにします。
  const label=document.createElement('small');label.className='ailment-labels';label.textContent=[...active.map(kind=>kind==='burn'?'炎':'毒'),...(slowed?['糸・減速']:[])].join('・');card.querySelector('.member-status')?.append(label);
}
