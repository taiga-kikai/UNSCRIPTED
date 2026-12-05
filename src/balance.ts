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
  // 防御力や成長量は0にもでき、それ以外は正の有限の数だけを受け入れます。
  for (const key of Object.keys(defaults)) if (key !== 'version' && (typeof data[key] !== 'number' || !Number.isFinite(data[key]) || (['playerDefense', 'hpPerLevel', 'attackPerLevel', 'defensePerLevel', 'criticalChancePercent', 'skeletonSpawnPercent'].includes(key) ? (data[key] as number) < 0 : (data[key] as number) <= 0) || (data[key] as number) > 10000)) throw Error(`設定「${key}」の数値を確認してください。防御力・成長量・クリティカル率は0以上、ほかは正の有限の数です。`);
  // 判定を壊す大きさや角度を拒否します。
  if ((data.attackArc as number) > 180 || (data.playerRadius as number) > 15 || (data.slimeRadius as number) > 15 || (data.dodgeDurationMs as number) > (data.dodgeCooldownMs as number)) throw Error('攻撃角度は180以下、半径は15以下、回避時間は待ち時間以下にしてください。');
  // 秒数・マス数・上限を扱いやすい範囲に制限し、処理量の急増を防ぎます。
  if (!Number.isInteger(data.maxMonsters) || (data.maxMonsters as number) > 100 || (data.spawnIntervalSeconds as number) < 0.1 || (data.spawnIntervalSeconds as number) > 3600 || (data.spawnMinDistanceTiles as number) > 100 || (data.monsterDetectionTiles as number) > 100) throw Error('敵数は整数1〜100、出現間隔は0.1〜3600秒、距離は100マス以下にしてください。');
  // 型検証を通った設定だけをコピーして使います。
  // 経験値とレベルは整数にし、HP色の境界は赤→黄の順を守ります。
  if (['slimeExperience', 'levelExperienceBase', 'levelExperienceIncrease', 'maxLevel'].some(key => !Number.isInteger(data[key])) || (data.maxLevel as number) > 999 || (data.hpRedPercent as number) >= (data.hpYellowPercent as number) || (data.hpYellowPercent as number) >= 100) throw Error('経験値・最大レベルは正の整数、最大レベル999以下、HP色は0＜赤＜黄＜100%にしてください。');
  // 検証済みの項目だけをゲームへ渡します。
  // スキルの暴発や極端な処理負荷を防ぎ、割合は100%までにします。
  if ((data.criticalDamageMultiplier as number) < 1 || (data.skill2AttackMultiplier as number) < 1 || (data.criticalChancePercent as number) > 100 || (data.skill2LifestealPercent as number) > 100 || (data.skill3ArcDegrees as number) > 180 || (data.skill1Radius as number) > 15 || ['skill1RangeTiles', 'skill3RangeTiles', 'skill1SpeedTilesPerSecond'].some(key => (data[key] as number) > 100) || ['skill1CooldownSeconds', 'skill2CooldownSeconds', 'skill3CooldownSeconds', 'skill2DurationSeconds'].some(key => (data[key] as number) < 0.1 || (data[key] as number) > 3600) || ['normalAttackMultiplier', 'criticalDamageMultiplier', 'skill1DamageMultiplier', 'skill2AttackMultiplier', 'skill3DamageMultiplier'].some(key => (data[key] as number) > 20)) throw Error('スキル設定を確認してください。確率・吸収率は100%以下、扇角度180度以下、距離・速度100マス以下、CD・効果時間0.1〜3600秒、倍率20以下です。');
  // スキルは第1→第2→第3→覚醒の順に到達し、倍率を極端な値にできないようにします。
  if (['firstSkillLevel', 'secondSkillLevel', 'thirdSkillLevel', 'awakeningLevel'].some(key => !Number.isInteger(data[key]) || (data[key] as number) < 2) || (data.firstSkillLevel as number) >= (data.secondSkillLevel as number) || (data.secondSkillLevel as number) >= (data.thirdSkillLevel as number) || (data.thirdSkillLevel as number) >= (data.awakeningLevel as number) || (data.awakeningMultiplier as number) < 1 || (data.awakeningMultiplier as number) > 10) throw Error('スキル解放は2以上の整数で第1＜第2＜第3＜覚醒、覚醒倍率は1〜10にしてください。');
  // 出現割合は0〜100%、射程は100マス以内、矢は秒速10以上、予兆と休みは100ミリ秒以上にします。
  if ((data.skeletonSpawnPercent as number) > 100 || (data.skeletonRangeTiles as number) > 100 || (data.skeletonArrowRangeTiles as number) > 100 || (data.skeletonArrowSpeed as number) < 10 || (data.skeletonWarningMs as number) < 100 || (data.skeletonRecoveryMs as number) < 100 || !Number.isInteger(data.skeletonExperience)) throw Error('スケルトンの割合・射程・矢の速度・予兆と休み・整数経験値を確認してください。');
  // 検証できた設定だけを取り出します。
  return Object.fromEntries(Object.keys(defaults).map(key => [key, data[key]])) as Balance;
}
