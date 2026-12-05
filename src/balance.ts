// 初期設定から型だけを作り、実際の数値は起動時に読み込めるようにします。
import defaults from '../public/config/balance.json' with { type: 'json' };
// BalanceはHP・移動・攻撃の数値をまとめた設定の型です。
export type Balance = typeof defaults;
// 検証や初期化で使う標準の試作設定です。
export const defaultBalance: Balance = defaults;
// 手で編集したJSONも、異常値をゲームへ渡す前に検証します。
export function parseBalance(input: unknown): Balance {
  // 配列・nullなどを拒否します。
  if (typeof input !== 'object' || input === null || Array.isArray(input)) throw Error('balance.jsonは設定項目のあるJSONにしてください。');
  // 許可した項目だけを調べます。
  const data = input as Record<string, unknown>;
  // バランス版は変更理由と一緒に記録する文字列です。
  if (typeof data.version !== 'string' || data.version.length < 1 || data.version.length > 60) throw Error('バランスのversionを短い文字列で指定してください。');
  // 必要な数値は0より大きく、有限である必要があります。
  for (const key of Object.keys(defaults)) if (key !== 'version' && (typeof data[key] !== 'number' || !Number.isFinite(data[key]) || (data[key] as number) <= 0 || (data[key] as number) > 10000)) throw Error(`設定「${key}」は0より大きい有限の数にしてください。`);
  // 判定を壊す大きさや角度を拒否します。
  if ((data.attackArc as number) > 180 || (data.playerRadius as number) > 15 || (data.slimeRadius as number) > 15 || (data.dodgeDurationMs as number) > (data.dodgeCooldownMs as number)) throw Error('攻撃角度は180以下、半径は15以下、回避時間は待ち時間以下にしてください。');
  // 秒数・マス数・上限を扱いやすい範囲に制限し、処理量の急増を防ぎます。
  if (!Number.isInteger(data.maxMonsters) || (data.maxMonsters as number) > 100 || (data.spawnIntervalSeconds as number) < 0.1 || (data.spawnIntervalSeconds as number) > 3600 || (data.spawnMinDistanceTiles as number) > 100 || (data.monsterDetectionTiles as number) > 100) throw Error('敵数は整数1〜100、出現間隔は0.1〜3600秒、距離は100マス以下にしてください。');
  // 型検証を通った設定だけをコピーして使います。
  return Object.fromEntries(Object.keys(defaults).map(key => [key, data[key]])) as Balance;
}
