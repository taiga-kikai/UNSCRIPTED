// ファイルの役割：調整用JSONを読み込み数値の形式を検証します。詳しい場所の案内は 編集したい目的から探す案内.md。
// 初期設定から型だけを作り、実際の数値は起動時に読み込めるようにします。
import defaults from '../public/調整設定/強さ時間出現率の調整.json' with { type: 'json' };
// Balanceはゲームで使う設定の型です。_comment_で始まる説明用の見出しは除外します。
export type Balance = { [Key in keyof typeof defaults as Key extends `_comment_${string}` ? never : Key]: (typeof defaults)[Key] };
// 説明用の文字列を除き、ゲームで使う値だけを標準設定へ取り出します。
export const defaultBalance: Balance = Object.fromEntries(Object.entries(defaults).filter(([key]) => !key.startsWith('_comment_'))) as Balance;
// 手で編集したJSONも、異常値をゲームへ渡す前に検証します。
export function parseBalance(input: unknown): Balance {
  // 配列・nullなどを拒否します。
  if (typeof input !== 'object' || input === null || Array.isArray(input)) throw Error('強さ時間出現率の調整.jsonは設定項目のあるJSONにしてください。');
  // 許可した項目だけを調べます。
  const data = input as Record<string, unknown>;
  // バランス版は変更理由と一緒に記録する文字列です。
  if (typeof data.version !== 'string' || data.version.length < 1 || data.version.length > 60) throw Error('バランスのversionを短い文字列で指定してください。');
  // 防御力や成長量は0にもでき、それ以外は正の有限の数だけを受け入れます。
  for (const key of Object.keys(defaultBalance)) if (key !== 'version' && (typeof data[key] !== 'number' || !Number.isFinite(data[key]) || (['enemyHpGrowthPercentPerLevel', 'enemyAttackGrowthPercentPerLevel', 'enemyDefensePerLevel', 'enemyHpGrowthPercentPerFloor', 'enemyAttackGrowthPercentPerFloor', 'playerDefense', 'hpPerLevel', 'attackPerLevel', 'defensePerLevel', 'criticalChancePercent', 'skeletonSpawnPercent', 'potionStartCount', 'potionDropPercent', 'ironSwordAttackBonus', 'knightDefense', 'thiefDefense', 'allyFFAllowedTargets','weaponStatusChancePercent','daggerAttackBonus','staffAttackBonus','bowAttackBonus','poisonSlimeSpawnPercent','fireSlimeSpawnPercent','healSlimeSpawnPercent','poisonSkeletonSpawnPercent','fireSkeletonSpawnPercent','dragonSpawnPercent','golemSpawnPercent','goblinDefense','lizardmanDefense','orcDefense','wolfDefense','demonDefense','minotaurDefense','krakenDefense','lavaLizardDefense','metalSlimeDefense','treantDefense','saberTigerDefense','cerberusDefense','spiderDefense','goblinArcherDefense','goblinShamanDefense','hobgoblinDefense','goblinKingDefense','darkElfDefense','necromancerDefense','mimicDefense','killerMachineDefense','voidwalkerDefense','gargoyleDefense','hobgoblinSpawnPercent','mimicChestPercent','goblinKingHobPercent','chestRarePercent','chestEpicPercent','chestLegendPercent','gamblerLegendPercent','gamblerAwakeningLegendPercent','gamblerHealPercent','gamblerAwakeningHealPercent','gamblerExecutePercent','gamblerAwakeningExecutePercent','gamblerMimicPercent','gamblerSummonMimicPercent','gamblerBossDamagePercent','gamblerRegenHpPercent','warriorCriticalBonusPercent','thiefStealWeaponDropPercent','thiefStealHealPercent'].includes(key) ? (data[key] as number) < 0 : (data[key] as number) <= 0) || (data[key] as number) > 10000)) throw Error(`設定「${key}」の数値を確認してください。防御力・成長量・クリティカル率は0以上、ほかは正の有限の数です。`);
  if(['gamblerLegendPercent','gamblerAwakeningLegendPercent','gamblerHealPercent','gamblerAwakeningHealPercent','gamblerExecutePercent','gamblerAwakeningExecutePercent','gamblerMimicPercent','gamblerSummonMimicPercent','gamblerBossDamagePercent','gamblerRegenHpPercent'].some(key=>(data[key] as number)>100)||['dancerAuraMultiplier','dancerAwakeningAuraMultiplier','dancerBuffMultiplier','gamblerAwakeningLuckMultiplier'].some(key=>(data[key] as number)<1)||(data.dancerSpinIntervalMs as number)<50)throw Error('踊り子・ギャンブラーの確率、倍率、攻撃間隔を確認してください。');
  // 職業固有の確率・吸収は100％以下、矢の当たり判定は広げすぎないようにします。
  if(['warriorCriticalBonusPercent','thiefStealHealPercent','thiefStealWeaponDropPercent'].some(key=>(data[key] as number)>100)||(data.archerArrowRadius as number)>32)throw Error('戦士・窃盗の割合と弓の当たり判定を確認してください。');
  // 宝箱の確率は0〜100％で合計100にし、レア度が意図せず偏る誤設定を防ぎます。
  if(['chestRarePercent','chestEpicPercent','chestLegendPercent'].some(key=>(data[key] as number)>100)||Math.abs((data.chestRarePercent as number)+(data.chestEpicPercent as number)+(data.chestLegendPercent as number)-100)>1e-8)throw Error('宝箱のレア度確率は合計100％にしてください。');
  // 全滅後の復活も最大HPを超えない割合に制限します。
  if((data.defeatReviveHpPercent as number)>100)throw Error('全滅後の復活HPは100％以下にしてください。');
  // 回復割合の誤入力で、1回の回復が最大HPを超える設定を防ぎます。
  if ((data.supportHealPercent as number) > 100) throw Error('supportHealPercentは100以下にしてください。');
  // 突進の軽減率や回復割合は100％以下、倍率は1以上に制限します。
  if (['knightChargeReductionPercent', 'knightRegenPercent'].some(key => (data[key] as number) > 100) || ['knightGuardDefenseMultiplier', 'knightAwakeningMultiplier', 'thiefAwakeningMultiplier', 'thiefAwakeningSpeedMultiplier', 'thiefHasteSpeedMultiplier'].some(key => (data[key] as number) < 1)) throw Error('仲間スキルの割合・倍率を確認してください。');
  // 新3職の広さ・本数・時間を、表示や弾処理が破綻しない範囲で検証します。
  if (!Number.isInteger(data.archerMultiCount) || (data.archerMultiCount as number) > 32 || (data.archerMultiArcDegrees as number) > 180 || (data.mageBoltRadius as number) > 32 || (data.mageLaserRadius as number) > 32 || (data.supportHealLevel as number) >= (data.secondSkillLevel as number) || !Number.isInteger(data.supportHealLevel) || ['mageAwakeningMultiplier','mageAwakeningAttackMultiplier','supportAwakeningMultiplier','supportAwakeningHealMultiplier','archerAwakeningMultiplier','mageAttackBuffMultiplier'].some(key => (data[key] as number) < 1) || ['supportRegenIntervalMs','mageLaserVisualMs'].some(key => (data[key] as number) < 50)) throw Error('魔法・支援・弓の本数・範囲・習得レベル・倍率・時間を確認してください。');
  // 安全確認の余白や位置変更を広げすぎず、調整後も軽い処理に保ちます。
  if ((data.allyFFSafetyMargin as number) > 32 || (data.allyFFRepositionTiles as number) > 6 || (data.allyFFRepositionTiles as number) < 1 || (data.allyFFRepositionDurationMs as number) < 100) throw Error('FF回避は余白32px以下、移動1〜6マス、待機100ms以上にしてください。');
  // FF許容人数は整数、予兆は短い時間、退避探索は有限の範囲に限定します。
  if (!Number.isInteger(data.allyFFAllowedTargets) || (data.allyFFAllowedTargets as number) > 20 || (data.areaAttackWarningMs as number) < 100 || (data.areaAttackWarningMs as number) > 5000 || (data.allyWarningEscapeTiles as number) < 1 || (data.allyWarningEscapeTiles as number) > 10) throw Error('FF許容人数0〜20、予兆100〜5000ms、退避探索1〜10マスで設定してください。');
  // 入口の仲間を配置する距離が逆転したり、広すぎたりする設定を拒否します。
  if((data.recruitEntranceMinTiles as number)>(data.recruitEntranceMaxTiles as number)||(data.recruitEntranceMaxTiles as number)>12)throw Error('仲間の入口距離は最小≦最大、最大12マス以内にしてください。');
  // 判定を壊す大きさや角度を拒否します。
  // 踊り子の通常攻撃を全周へ戻す誤設定を防ぎ、前方180度までに制限します。
  if((data.dancerNormalArcDegrees as number)>180)throw Error('踊り子の通常攻撃角度は180度以下にしてください。');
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
  // ポーションの個数は整数、回復割合は100%以下、調べる距離は10マス以内にします。
  if (['potionMaxCount', 'potionStartCount', 'potionDropCount'].some(key => !Number.isInteger(data[key])) || (data.potionStartCount as number) > (data.potionMaxCount as number) || (data.potionHealPercent as number) > 100 || (data.potionSelfPriorityPercent as number) > 100 || (data.chestInteractRange as number) > 320 || (data.potionPickupRange as number) > 320 || (data.potionDropCount as number) > 100 || (data.potionDropPercent as number) > 100) throw Error('ポーションの個数・回復割合・取得距離を確認してください。開始個数は所持上限以下です。');
  // 騎士の救出・行動範囲は100マス以下、攻撃は180度・10マス以下にします。
  if ((data.knightRescueTiles as number) > 100 || (data.knightRoamTiles as number) > 100 || (data.knightRescueTiles as number) > (data.knightRoamTiles as number) || (data.knightDetectionTiles as number) > 100 || (data.knightAttackRange as number) > 320 || (data.knightAttackArc as number) > 180 || (data.knightAttackCooldownMs as number) < 100) throw Error('騎士の救出範囲・行動範囲・攻撃設定を確認してください。');
  // 蘇生の範囲・時間・回復率を、誤った数値から守ります。
  if ((data.reviveRangeTiles as number) > 100 || (data.reviveDurationMs as number) < 100 || (data.reviveHpPercent as number) > 100) throw Error('蘇生は100マス以内、100ミリ秒以上、回復率100%以下にしてください。');
  // 継続ダメージは最大HPの100％以下、間隔は50ms以上で持続時間以内にします。
  for (const prefix of ['burn','poison']) if ((data[prefix+'DamagePercent'] as number)>100 || (data[prefix+'TickIntervalMs'] as number)<50 || (data[prefix+'TickIntervalMs'] as number)>(data[prefix+'DurationSeconds'] as number)*1000) throw Error('毒・炎はダメージ100％以下、間隔50ms以上かつ持続時間以内にしてください。');
  // 属性武器の付与率は0～100％、武器補正は0も認めます。
  if ((data.weaponStatusChancePercent as number)>100) throw Error('武器の状態異常付与率は0～100％にしてください。');
  // 属性割合の合計はファミリーごとに100％以下、回復量は最大HPの100％以下にします。
  if ((data.poisonSlimeSpawnPercent as number)+(data.fireSlimeSpawnPercent as number)+(data.healSlimeSpawnPercent as number)>100 || (data.poisonSkeletonSpawnPercent as number)+(data.fireSkeletonSpawnPercent as number)>100 || (data.healSlimeHealPercent as number)>100 || (data.healSlimeRangeTiles as number)>100) throw Error('属性敵の出現割合は合計100％以下、回復量100％以下、回復射程100マス以下にしてください。');
  // 出現率の合計とブレス角度を制限し、100％超えの抽選や表示崩れを防ぎます。
  if ((data.dragonSpawnPercent as number)+(data.golemSpawnPercent as number)>100 || (data.dragonArcDegrees as number)>180 || ['dragonRangeTiles','golemRangeTiles'].some(key=>(data[key] as number)>30)) throw Error('ドラゴン・ゴーレムは出現合計100％以下、角度180度以下、射程30マス以下にしてください。');
  // 特性の割合は100％以下、減速は完全停止させず、召喚数とCDの誤入力を防ぎます。
  if(['hobgoblinSpawnPercent','goblinKingHobPercent','mimicChestPercent','goblinShamanHealPercent','darkElfHealPercent','darkElfHealThresholdPercent','necromancerWardReductionPercent'].some(key=>(data[key] as number)>100)||(data.spiderSlowPercent as number)>=100||['goblinKingSummonCount','goblinKingSummonLimit','necromancerSummonCount','necromancerSummonLimit'].some(key=>!Number.isInteger(data[key])||(data[key] as number)>50))throw Error('特性の割合・召喚数を確認してください。割合100％以下、減速100％未満、召喚数は整数50以下です。');
  // 目が光る距離より外で起動しないよう、二段階の距離を検証します。
  if((data.gargoyleWakeRangeTiles as number)>(data.gargoyleGlowRangeTiles as number)||(data.gargoyleGlowRangeTiles as number)>100||(data.gargoyleStatueRadius as number)>32)throw Error('ガーゴイルは起動距離≦発光距離≦100マス、像の半径32px以下にしてください。');
  // 中ボスの割合と表示サイズを制限し、予兆を極端に短くしないようにします。
  if((data.guardianEnragePercent as number)>100||(data.guardianRenderScale as number)>4||(data.guardianWarningMs as number)<300||(data.guardianEnrageMultiplier as number)<1||(data.guardianEnrageMultiplier as number)>3||(data.guardianTriggerTiles as number)>30)throw Error('中ボスは割合100％以下、表示4倍以下、予兆300ms以上、瀕死倍率1〜3、出現距離30マス以下です。');
  // 分析の率は0〜1、弾数は整数、第二形態の倍率は1以上に限定します。
  if(['insightDodgeSuccessRate','insightHitRate'].some(key=>(data[key] as number)>1)||['finalBossProjectileCount','finalBossPhase2ExtraShots'].some(key=>!Number.isInteger(data[key])||(data[key] as number)>12)||['finalBossPhase2DamageMultiplier','finalBossPhase2DefenseMultiplier','finalBossPhase2SpeedMultiplier','finalBossPhase2TempoMultiplier'].some(key=>(data[key] as number)<1||(data[key] as number)>3)||(data.finalBossRenderScale as number)>3||(data.finalBossWeaknessWeight as number)>10)throw Error('分析の率は1以下、弾数は整数12以下、形態倍率は1〜3、傾向重みは10以下です。');
  // 奪取ヒールの成長・割合が不正な値にならないようにします。
  if(!Number.isInteger(data.stolenHealLevel2Kills)||(data.stolenHealLevel2Kills as number)<2||(data.stolenHealPriorityPercent as number)>100||(data.stolenHealBasePercent as number)+(data.stolenHealLevel2BonusPercent as number)>100)throw Error('奪取ヒールはLv2討伐数を整数2以上、HP基準と回復割合を100％以下にしてください。');
  // 距離閾値・安全地帯・回避時間の不整合を拒否します。
  if((data.finalBossNearTiles as number)>=(data.finalBossFarTiles as number)||(data.finalBossFarTiles as number)>(data.finalBossObserveTiles as number)||['finalBossStyleRatio','finalBossStillRatio'].some(k=>(data[k] as number)>1)||(data.finalBossSafeRadiusTiles as number)<2||(data.finalBossCloseRadiusTiles as number)<2||(data.finalBossSafeMaxWarningMs as number)<(data.finalBossWarningMs as number)+(data.finalBossSafeReactionMs as number)||!Number.isInteger(data.finalBossMaxRepeat)||(data.finalBossMaxRepeat as number)>5)throw Error('ラスボスの対策技：距離・安全円・予兆・連続回数を確認してください。');
  // スナイプの見た目だけを変更する倍率は、最大8倍までに制限します。
  if((data.archerSnipeArrowVisualScale as number)>8)throw Error('スナイプ矢の表示倍率は8以下にしてください。');
  // 敵のレベル範囲・目標は1～最大レベルの整数で、下限が上限を超えないようにします。
  for (const floor of [1, 2, 3]) { const min = data['floor'+floor+'EnemyMinLevel'] as number, max = data['floor'+floor+'EnemyMaxLevel'] as number, target = data['floor'+floor+'TargetLevel'] as number; if (![min,max,target].every(value => Number.isInteger(value) && value >= 1 && value <= (data.maxLevel as number)) || min > max || target < min || target > max) throw Error('階層別の敵レベル範囲と目標レベルを確認してください。'); }
  // 報酬倍率は1以下、能力の増加率は100％以下にし、入力ミスによる極端な成長を防ぎます。
  if (['enemyExperienceMultiplier','enemyOverTargetExperienceMultiplier'].some(key => (data[key] as number) > 1) || ['enemyHpGrowthPercentPerLevel','enemyAttackGrowthPercentPerLevel','enemyHpGrowthPercentPerFloor','enemyAttackGrowthPercentPerFloor'].some(key => (data[key] as number) > 100) || (data.enemyDefensePerLevel as number) > 10) throw Error('敵の成長率・経験値倍率を確認してください。');
  // 検証できた設定だけを取り出します。
  return Object.fromEntries(Object.keys(defaultBalance).map(key => [key, data[key]])) as Balance;
}
