// ファイルの役割：HPやレベルなど画面表示用の情報を組み立てします。詳しい場所の案内は 編集したい目的から探す案内.md。
// HPバーの状態名を、緑・黄・赤・灰の4種類に限定します。
export type HealthState = 'healthy' | 'caution' | 'danger' | 'dead';
// HPの割合から表示色を決めます。境界値は強さ時間出現率の調整.jsonで変更できます。
export function healthState(hp: number, maxHp: number, yellowPercent: number, redPercent: number): HealthState {
  // 死亡は残量に関係なく灰色です。最大HPが不正な場合も安全側にします。
  if (hp <= 0 || maxHp <= 0) return 'dead';
  // 現在HPを、最大HPに対する百分率へ直します。
  const percent = hp / maxHp * 100;
  // 少ない順に判定し、25%以下は赤、50%以下は黄にします。
  return percent <= redPercent ? 'danger' : percent <= yellowPercent ? 'caution' : 'healthy';
}
