// 裏ボスだけの「影の傷」。時間は戦闘内の時計を使うので一時停止中は進みません。
import config from '../public/調整設定/裏ボスの難易度調整.json' with {type:'json'};
import type { ProfileEffect } from './強化状態異常のアイコン表示.ts';
// 保存するのは重なり数・終了時刻・直近の回復合計です。古いセーブでは省略できます。
export type EchoWounds={echoWoundStacks?:number;echoWoundUntil?:number;echoHealWindowUntil?:number;echoHealUsed?:number};
const rules=config.shadowWounds;
// 回復倍率の誤入力で回復が増えたり、負の回復にならないよう確認します。
if(!Number.isFinite(rules.duelHealingMultiplier)||rules.duelHealingMultiplier<0||rules.duelHealingMultiplier>1)throw Error('裏ボスの回復倍率は0〜1にしてください。');
// 死亡時は傷と回復枠を消し、蘇生後へ持ち越しません。
export function clearEchoWounds(body:EchoWounds):void{
  delete body.echoWoundStacks;delete body.echoWoundUntil;delete body.echoHealWindowUntil;delete body.echoHealUsed;
}
// 実際にダメージを受けたときだけ呼び、期限切れの傷は1段階から数え直します。
export function addEchoWound(body:EchoWounds,now:number,duel=false):number{
  if(now>=(body.echoWoundUntil??0))clearEchoWounds(body);
  body.echoWoundStacks=duel?1:Math.min(rules.healingMultipliers.length,(body.echoWoundStacks??0)+1);
  body.echoWoundUntil=now+rules.durationMs;
  return body.echoWoundStacks;
}
// 回復元に関係なく受け手ごとに計算し、満タンを超えた分で回復枠を浪費しません。
export function echoHealing(body:EchoWounds&{hp:number},maxHp:number,power:number,now:number,duel=false):number{
  if(now>=(body.echoWoundUntil??0))clearEchoWounds(body);
  const stacks=body.echoWoundStacks??0;
  // 現在の回避戦では受け手の回復を半減するだけで、旧仕様の累積制限は掛けません。
  if(duel)return Math.max(0,Math.min(maxHp-body.hp,power*(stacks?rules.duelHealingMultiplier:1)));
  let heal=Math.max(0,Math.min(maxHp-body.hp,power*(stacks?rules.healingMultipliers[stacks-1]:1)));
  // 最大段階だけ短時間の合計量も制限し、高回復力や連続ヒールによる耐久を防ぎます。
  if(stacks===rules.healingMultipliers.length){
    if(now>=(body.echoHealWindowUntil??0)){body.echoHealWindowUntil=now+rules.windowMs;body.echoHealUsed=0;}
    heal=Math.min(heal,Math.max(0,maxHp*rules.maxHealingPercent/100-(body.echoHealUsed??0)));
    body.echoHealUsed=(body.echoHealUsed??0)+heal;
  }
  return heal;
}
// 傷の重なりと解除条件を、本人と仲間のプロフィールで確認できます。
export function echoWoundEffects(body:EchoWounds&{hp:number},now:number,duel=false):ProfileEffect[]{
  const stacks=body.echoWoundStacks??0;
  // 半減中は、残り時間を示すデバフアイコンで回避による解除を案内します。
  if(duel)return body.hp>0&&now<(body.echoWoundUntil??0)&&stacks>0?[{icon:'wound',kind:'debuff',label:'回復量'+Math.round(rules.duelHealingMultiplier*100)+'％：'+rules.durationMs/1000+'秒間被弾せず解除',until:body.echoWoundUntil!}]:[];
  return body.hp>0&&now<(body.echoWoundUntil??0)&&stacks>0?[{icon:'wound',kind:'debuff',label:'影の傷 '+stacks+'：回復量'+Math.round(rules.healingMultipliers[stacks-1]*100)+'％'+(stacks===rules.healingMultipliers.length?'・合計回復は1秒につき最大HP'+rules.maxHealingPercent+'％まで':'')+(stacks===rules.healingMultipliers.length?'・被弾の最低基準は最大HP'+rules.minimumHitPercent+'％（割合軽減は有効）':'')+'。'+rules.durationMs/1000+'秒間被弾せず解除',until:body.echoWoundUntil!}]:[];
}

// 最大段階中だけ防御で消せない被弾の基準を返します。回避と割合軽減は従来どおり有効です。
export function echoWoundHitFloor(body:EchoWounds,maxHp:number,now:number):number{
  return now<(body.echoWoundUntil??0)&&body.echoWoundStacks===rules.healingMultipliers.length?maxHp*rules.minimumHitPercent/100:0;
}
