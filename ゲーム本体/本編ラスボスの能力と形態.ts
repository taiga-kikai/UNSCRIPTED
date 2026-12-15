// 専用回避戦の進行もボスと一緒に途中保存します。
import type { EchoDuel } from './裏ボスの攻撃パターンと回避判定.ts';
// ファイルの役割：ラスボスの能力と二段階の戦闘を管理します。詳しい場所の案内は 編集したい目的から探す案内.md。
// 二形態の能力と攻撃傾向を、描画や会話から独立させます。
import type {Balance} from './ゲーム設定の読み込み確認.ts';
import type {GuardianPower} from './中ボスの出現と討伐イベント.ts';
import type {adaptiveBossTendency} from './戦い方に合わせるラスボス.ts';
export type FinalBossState={introComplete:boolean;power:GuardianPower;form:1|2;pattern:number;tendency:ReturnType<typeof adaptiveBossTendency>;waypoint?:{x:number;y:number};navigateAt:number;recordStart:number;previousPattern?:number;repeatCount:number;duel?:EchoDuel;echoVolley?:0|1|2;echoBurst?:{kind:0|1|2;x:number;y:number;angle:number;wave:number;nextAt:number;interval:number}};
// HPは形態が変わっても共通のまま使い、合計レベルは入場時に固定します。
export function finalBossPower(totalLevel:number,b:Balance):GuardianPower{return {totalLevel,maxHp:Math.round(b.finalBossHpBase+totalLevel*b.finalBossHpPerLevel),damage:b.finalBossDamageBase+totalLevel*b.finalBossDamagePerLevel,defense:b.finalBossDefenseBase+totalLevel*b.finalBossDefensePerLevel,speed:b.finalBossSpeed};}
// 第二形態では攻撃・防御・速度・行動頻度だけを強化します。
export function finalBossStats(state:FinalBossState,b:Balance){const divine=state.form===2;return {...state.power,damage:state.power.damage*(divine?b.finalBossPhase2DamageMultiplier:1),defense:state.power.defense*(divine?b.finalBossPhase2DefenseMultiplier:1),speed:state.power.speed*(divine?b.finalBossPhase2SpeedMultiplier:1),tempo:divine?b.finalBossPhase2TempoMultiplier:1};}
