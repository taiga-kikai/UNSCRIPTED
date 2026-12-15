// ファイルの役割：救出する仲間の選出と配置条件を管理します。詳しい場所の案内は 編集したい目的から探す案内.md。
// 職業名・スキル名・解放レベル・CDを表示と操作で共通にします。
import { allyJobs, allyProfile, type AllyJob } from './職業ごとの仲間の基本設定.ts';
// 数値の正本は既存の強さ時間出現率の調整.jsonとし、選択画面へ重複コピーしません。
import type { Balance } from './ゲーム設定の読み込み確認.ts';
// 今回は3人固定の試験編成です。後から編成方式を変える入口として分離します。
export type PartySelection = { player: AllyJob; companions: [] | [AllyJob, AllyJob] };
// 不正な職業・人数・重複を拒否してから、戦闘データを変更します。
export function validateParty(value: PartySelection): void { if (!value || !allyJobs.includes(value.player) || !Array.isArray(value.companions) || ![0,2].includes(value.companions.length) || value.companions.some(job => !allyJobs.includes(job)) || new Set([value.player, ...value.companions]).size !== 1 + value.companions.length) throw Error('操作職を選んでください。試験編成の仲間は異なる2職にしてください。'); }
// 職業ごとの技名を選択画面・ホットバー・レベルアップ通知で共有します。
export const jobSkills: Record<AllyJob, [string,string,string]> = { dancer:['ヒール','勇気の舞','旋回の舞'],gambler:['運命の賽','宝箱召喚','大勝負'], warrior: ['飛ぶ斬撃','自己強化','必殺斬り'], knight: ['突進','防御・再生・挑発','カウンター'], thief: ['高速行動','ステルス','窃盗'], 'offensive-mage': ['範囲魔法','全体攻撃強化','マジックレーザー'], 'support-mage': ['ヒール','即時蘇生','全体持続回復'], archer: ['マルチショット','スナイプ（2長押し）','ホーミングアロー'] };
// 支援職のヒールだけLv.2、それ以外は既存の4・8・13を使います。
export function jobMilestones(job: AllyJob,b: Balance): number[] { return [job==='support-mage'?b.supportHealLevel:b.firstSkillLevel,b.secondSkillLevel,b.thirdSkillLevel]; }
// 職業に応じた待ち時間を、同じ設定から取り出します。
export function jobCooldowns(job: AllyJob,b: Balance): number[] { const key=({dancer:'dancer',gambler:'gambler',warrior:'',knight:'knight',thief:'thief','offensive-mage':'mage','support-mage':'support',archer:'archer'} as const)[job]; return [1,2,3].map(n=>b[(key ? key+'Skill'+n+'CooldownSeconds':'skill'+n+'CooldownSeconds') as 'skill1CooldownSeconds']*1000); }
// キャラごとの速度も既存の設定をそのまま使います。
export function jobSpeed(job: AllyJob,level: number,now: number,hasteUntil: number,b: Balance): number { return job==='dancer'?b.dancerSpeed:job==='gambler'?b.gamblerSpeed:job==='thief'?b.thiefSpeed*(level>=b.awakeningLevel?b.thiefAwakeningSpeedMultiplier:1)*(now<hasteUntil?b.thiefHasteSpeedMultiplier:1):job==='archer'?b.archerSpeed:job==='offensive-mage'?b.mageSpeed:job==='support-mage'?b.supportSpeed:job==='knight'?b.knightSpeed:b.playerSpeed; }
// 初期装備の呼び名は、剣を持たない職業でも自然な表記にします。
export function starterWeapon(job: AllyJob,b: Balance): string { return ({dancer:'舞いの装具',gambler:'素手',warrior:'初期の剣',knight:'初期の剣',thief:'初期の短剣','offensive-mage':'初期の杖','support-mage':'初期の杖',archer:'初期の弓'})[job] ?? allyProfile(job,b).name; }

// 通常攻撃の名前と絵を職業に結び付けます。宝箱の装備とは独立した表示です。
export const jobAttacks: Record<AllyJob, {name:string;icon:string}> = {
  dancer:{name:'円舞',icon:'skill-slash'},gambler:{name:'殴る',icon:'attack-punch'},warrior:{name:'剣で斬る',icon:'skill-attack'},knight:{name:'剣で斬る',icon:'skill-attack'},thief:{name:'短剣で二段攻撃',icon:'attack-daggers'},
  'offensive-mage':{name:'魔力弾',icon:'attack-magic'},'support-mage':{name:'魔力弾',icon:'attack-magic'},archer:{name:'弓で射る',icon:'attack-bow'}
};

// 仲間NPCの通常攻撃CDを職業ごとに読み、操作キャラのCDとは分けます。
export function allyNormalCooldown(job: AllyJob,b: Balance): number {
  // 職業名を設定名へ結び付け、値は強さ時間出現率の調整.jsonの1か所だけで管理します。
  return {dancer:b.allyDancerAttackCooldownMs,gambler:b.allyGamblerAttackCooldownMs,warrior:b.allyWarriorAttackCooldownMs,knight:b.allyKnightAttackCooldownMs,'offensive-mage':b.allyMageAttackCooldownMs,'support-mage':b.allySupportAttackCooldownMs,thief:b.allyThiefAttackCooldownMs,archer:b.allyArcherAttackCooldownMs}[job];
}
