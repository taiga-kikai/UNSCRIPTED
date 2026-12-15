// ファイルの役割：弓のチャージ時間と威力を計算します。詳しい場所の案内は 編集したい目的から探す案内.md。
// スナイプの表示と実際の弾が、同じ上限なしの計算を使います。
import type { Balance } from './ゲーム設定の読み込み確認.ts';
// 溜め時間は戦闘の時計から計算し、一時停止中には増えません。
export function snipeCharge(started: number, now: number, attack: number, balance: Balance) {
  // 負の時間差だけを0へ戻します。最大時間・最大倍率の制限は設けません。
  const seconds = Math.max(0, now - started) / 1000;
  // 基礎倍率に、1秒あたりの増加分を足します。数値は強さ時間出現率の調整.jsonで変更できます。
  const multiplier = balance.archerSnipeBaseMultiplier + seconds * balance.archerSnipeBonusPerSecond;
  // 命中時には小数を切り捨てるため、画面にも同じ整数の威力を表示します。
  return { seconds, multiplier, damage: Math.floor(attack * multiplier) };
}
