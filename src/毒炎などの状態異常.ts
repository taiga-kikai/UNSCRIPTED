// ファイルの役割：毒・炎など状態異常の持続とダメージを計算します。詳しい場所の案内は 編集したい目的から探す案内.md。
// 状態異常は描画から独立して管理し、敵・操作キャラ・仲間に同じ規則を使います。
import type { Balance } from './ゲーム設定の読み込み確認.ts';
// 炎と毒だけを許可し、不正な種類を付与させません。
export type AilmentKind = 'burn' | 'poison';
// 付与元と対象を、陣営と番号で区別します。
export type StatusTarget = { kind: 'player' } | { kind: 'ally' | 'enemy'; id: number };
// 終了時刻と次のダメージ時刻は、停止可能な戦闘時計で管理します。
export type Ailment = { target: StatusTarget; kind: AilmentKind; source?: StatusTarget; until: number; nextTick: number };
// 操作キャラを表す内部番号-1も、playerと同じ対象として扱います。
export function statusKey(target: StatusTarget): string { return target.kind === 'player' || target.kind === 'ally' && target.id === -1 ? 'player' : target.kind + ':' + target.id; }
// 毎秒の割合・持続時間・間隔を、JSONの共通設定から取得します。
export function ailmentConfig(kind: AilmentKind,b: Balance) { return kind === 'burn' ? { percent:b.burnDamagePercent,duration:b.burnDurationSeconds*1000,interval:b.burnTickIntervalMs } : {percent:b.poisonDamagePercent,duration:b.poisonDurationSeconds*1000,interval:b.poisonTickIntervalMs}; }
// 同種は終了時刻を更新し、別種は同時に保持します。
export function refreshAilment(effects: Ailment[],target: StatusTarget,kind: AilmentKind,source: StatusTarget|undefined,now: number,b: Balance): void {
  // 既存の次回ダメージは遅らせず、連続付与でダメージを回避できないようにします。
  const config=ailmentConfig(kind,b),existing=effects.find(effect=>statusKey(effect.target)===statusKey(target)&&effect.kind===kind);
  // 期限切れを受け直した場合だけ、新しい1回目を間隔後に予約します。
  if(existing){if(existing.until<=now)existing.nextTick=now+config.interval;existing.until=now+config.duration;existing.source=source;return;}
  // 新規付与の瞬間にはダメージを与えず、1秒後から始めます。
  effects.push({target,kind,source,until:now+config.duration,nextTick:now+config.interval});
}
// UIには種類だけを渡し、残り秒数をプロフィールへ表示しません。
export function activeAilments(effects: Ailment[],target: StatusTarget,now: number): AilmentKind[] {return effects.filter(effect=>statusKey(effect.target)===statusKey(target)&&effect.until>now).map(effect=>effect.kind);}
