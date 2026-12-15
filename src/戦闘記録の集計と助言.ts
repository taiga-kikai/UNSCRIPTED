// ファイルの役割：戦闘記録を重複なく集計し助言を判定します。詳しい場所の案内は 編集したい目的から探す案内.md。
// 画面やPhaserに依存しない、戦闘の記録形式です。
export type BattleEvent = { id: number; kind: 'attack' | 'hit' | 'hurt' | 'dodge' | 'heal' | 'dodge-success' | 'friendly-fire'; source?: 'enemy'|'friendly'|'status'|'reflection'; attackId?: number; amount?: number; critical?: boolean };
// 同じ記録を重複受信しても、回数が増えない集計にします。
export function analyze(events: BattleEvent[], elapsedMs: number): { attacks: number; hitRate: number | null; damage: number; hurt: number; dodges: number; advice: string } {
  // イベント番号で重複を除きます。
  const unique = [...new Map(events.map(event => [event.id, event])).values()];
  // 攻撃番号で数え、一度の斬撃が複数の敵へ当たっても命中率は100%以下にします。
  const attacks = new Set(unique.filter(event => event.kind === 'attack').map(event => event.attackId));
  // 開始記録のある命中だけを有効とします。
  const hits = new Set(unique.filter(event => event.kind === 'hit' && attacks.has(event.attackId)).map(event => event.attackId));
  // 攻撃0回は0%ではなく、まだ計測できない値です。
  const hitRate = attacks.size ? hits.size / attacks.size : null;
  // 実際に減ったHPだけを加算します。
  const damage = unique.filter(event => event.kind === 'hit').reduce((sum, event) => sum + (event.amount ?? 0), 0), hurt = unique.filter(event => event.kind === 'hurt').length, dodges = unique.filter(event => event.kind === 'dodge').length;
  // 短時間や攻撃不足では強い評価をせず、確認できた事実を返します。
  const advice = elapsedMs < 3000 || attacks.size < 3 ? 'まだデータが少ないため評価は保留。赤い予兆の外へ動いてみよう。' : hurt === 0 ? '被弾なし。敵の予兆との距離を保てています。' : hitRate !== null && hitRate < 0.5 ? '空振りが多め。敵へ近づいてから、カーソルを敵へ向けよう。' : '赤い円の中で攻撃が発生します。斬ったら距離を取り、次の予兆を見よう。';
  // 生成AIを使わず、数値と定型文だけを返します。
  return { attacks: attacks.size, hitRate, damage, hurt, dodges, advice };
}
