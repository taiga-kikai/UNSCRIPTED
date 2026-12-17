// 裏ボスの調整・準備・会話を、通常の冒険とは別にまとめます。
import config from '../public/調整設定/裏ボスの難易度調整.json' with {type:'json'};
import story from '../public/会話データ/裏ボスの挑戦と再戦の会話.json' with {type:'json'};
import type {Balance} from './ゲーム設定の読み込み確認.ts';
import {Battle} from './戦闘移動回復の中心処理.ts';
import {knightStats} from './経験値レベル覚醒の計算.ts';
import {lootWeapons,weaponCompatible,type WeaponId} from './武器の種類装備条件抽選.ts';
import {stolenDefinition,stolenExtraKills} from './奪取スキルの習得と発動.ts';
import {validateParty,type PartySelection} from './出会う仲間の選出と配置.ts';
// 一度でも本編をクリアした記録にだけ、この項目を保存します。
export type AfterstoryRecord={attempts:number;victories:number;inBattle:boolean};
export type AfterstoryLoadout={party:PartySelection;weapons:[WeaponId,WeaponId,WeaponId];skill:string;arena:number};
export const afterstoryConfig=config;
export const afterstoryBackground=story.background;
// 外部データを検証し、壊れた設定でセーブや編成を書き換えません。
export function validateAfterstory():void{
  if(config.arenas.length!==3||!Number.isInteger(config.level)||config.level<1||config.level>15||['hpMultiplier','damageMultiplier','defenseMultiplier','speedMultiplier'].some(k=>!Number.isFinite(config[k as 'hpMultiplier'])||config[k as 'hpMultiplier']<=0||config[k as 'hpMultiplier']>5)||config.recoveryMultiplier<.2||config.recoveryMultiplier>1||!Number.isInteger(config.extraProjectiles)||config.extraProjectiles<0||config.extraProjectiles>10)throw Error('裏ボスの強さ設定を確認してください。');
  if(config.hitPowerCapPercent<=0||config.hitPowerCapPercent>20||config.projectileSpeed<100||config.projectileSpeed>600||config.minimumWarningMs<600||config.warningMs<config.minimumWarningMs||!Number.isInteger(config.ringCount)||config.ringCount<8||config.ringCount>40||config.fanSpacing<.1||config.fanSpacing>.4||config.crossSpacing<.08||config.crossSpacing>.3)throw Error('裏ボスの低威力・弾幕設定を確認してください。');
  // 波数と発射数に上限を置き、設定ミスで無限の弾を作らないようにします。
  if(!Number.isInteger(config.ringGapCount)||config.ringGapCount<2||config.ringGapCount>=config.ringCount/2||!Number.isInteger(config.backgroundRingCount)||config.backgroundRingCount<8||config.backgroundRingCount>24||!Number.isInteger(config.crossLanes)||config.crossLanes<3||config.crossLanes>7||config.crossLanes%2!==1||!Number.isInteger(config.burstWaves)||config.burstWaves<1||config.burstWaves>6||config.burstIntervalMs<150||config.burstIntervalMs>1000||config.burstRotationRadians<.02||config.burstRotationRadians>.2||!Number.isInteger(config.maxActiveProjectiles)||config.maxActiveProjectiles<50||config.maxActiveProjectiles>240)throw Error('裏ボスの連続弾幕設定を確認してください。');
  if(story.attempts.length!==7||!story.repeat.length||[...story.attempts,...story.repeat,story.victory].some(lines=>!lines.length||lines.some(line=>!line.speaker||!line.text)))throw Error('裏ボスの会話を確認してください。');
  if(!Number.isFinite(config.phase2HpPercent)||!Number.isFinite(config.phase3HpPercent)||config.phase2HpPercent>=100||config.phase2HpPercent<=config.phase3HpPercent||config.phase3HpPercent<=0||!Number.isFinite(config.phase2Tempo)||!Number.isFinite(config.phase3Tempo)||config.phase2Tempo<1||config.phase3Tempo<config.phase2Tempo||config.phase3Tempo>3)throw Error('裏ボスの終盤設定を確認してください。');
}
validateAfterstory();
// 1～7回目は専用の会話、以降は抽選です。戦闘の強さは回数で際限なく増やしません。
export function afterstoryLines(attempt:number,random:()=>number=Math.random){return attempt<=7?story.attempts[Math.max(0,attempt-1)]:story.repeat[Math.min(story.repeat.length-1,Math.floor(Math.max(0,Math.min(.999999,random()))*story.repeat.length))];}
export const afterstoryVictory=story.victory;
// 勝敗を一度だけ成績へ反映します。途中再開では挑戦回数を増やしません。
export function completeAfterstoryRecord(record:AfterstoryRecord,won:boolean):AfterstoryRecord{return record.inBattle?{...record,inBattle:false,victories:record.victories+(won?1:0)}:{...record};}
// HP・速度・手数を高め、一撃の威力は低くします。HPはレベル合計から計算します。
// 裏ボスは専用の基準値を使い、本編ラスボスの強化が波及するのを防ぎます。
export function afterstoryBalance(input:Balance):Balance{const b={...input,...config.baseBoss};return {...b,finalBossWarningMs:config.warningMs,finalBossCloseWarningMs:config.warningMs,finalBossProjectileSpeed:config.projectileSpeed,finalBossHpBase:b.finalBossHpBase*config.hpMultiplier,finalBossHpPerLevel:b.finalBossHpPerLevel*config.hpMultiplier,finalBossDamageBase:b.finalBossDamageBase*b.finalBossPhase2DamageMultiplier*config.damageMultiplier,finalBossDamagePerLevel:b.finalBossDamagePerLevel*b.finalBossPhase2DamageMultiplier*config.damageMultiplier,finalBossDefenseBase:b.finalBossDefenseBase*b.finalBossPhase2DefenseMultiplier*config.defenseMultiplier,finalBossDefensePerLevel:b.finalBossDefensePerLevel*b.finalBossPhase2DefenseMultiplier*config.defenseMultiplier,finalBossSpeed:b.finalBossSpeed*b.finalBossPhase2SpeedMultiplier*config.speedMultiplier,finalBossRecoveryMs:b.finalBossRecoveryMs*config.recoveryMultiplier/b.finalBossPhase2TempoMultiplier,finalBossProjectileCount:b.finalBossProjectileCount+config.extraProjectiles};}
// 選択の正しさをすべて確認してから、戦闘へ適用します。
export function validateAfterstoryLoadout(value:AfterstoryLoadout){validateParty(value.party);const jobs=[value.party.player,...value.party.companions];if(jobs.length!==3||!Array.isArray(value.weapons)||value.weapons.length!==3||!Number.isInteger(value.arena)||value.arena<0||value.arena>=config.arenas.length||!stolenDefinition(value.skill)||value.weapons.some((weapon,i)=>!weaponCompatible(weapon,jobs[i])||weapon!=='starter'&&!lootWeapons.some(w=>w.id===weapon)))throw Error('討伐メンバー・装備・EXTRA・戦場を確認してください。');}
// 準備時はすべて選べますが、持ち込める奪取技は選んだ1種だけです。
export function applyAfterstoryLoadout(battle:Battle,value:AfterstoryLoadout){validateAfterstoryLoadout(value);battle.configureParty(value.party);battle.weaponCounts=Object.fromEntries(lootWeapons.map(w=>[w.id,3]));const members=[battle.player,...battle.knights];members.forEach((member,i)=>{member.level=config.level;member.experience=0;member.hp=knightStats(member.level,battle.balance,member.job).maxHp;member.rescued=true;member.weapon=value.weapons[i];});battle.equippedWeapon=value.weapons[0];battle.stolen.kills={[value.skill]:stolenExtraKills};battle.stolen.equipped=value.skill;battle.potionCount=battle.balance.potionMaxCount;battle.tutorialSeen=true;
  // 編成Lv.15の合計でボスを作り直し、通常の神の導入は再生しません。
  const boss=battle.slimes.find(e=>e.boss);if(boss)boss.finalBoss=undefined;battle.step(0,{x:0,y:0,aim:battle.player,attack:false,dodge:false});battle.completeFinalIntro();
}
