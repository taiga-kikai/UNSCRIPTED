// ファイルの役割：職業と戦闘傾向からラスボスの攻撃傾向を選択します。詳しい場所の案内は 編集したい目的から探す案内.md。
// 職業の先入観だけで決めず、観測した距離と移動時間を別に保持します。
import type {AllyJob} from './職業ごとの仲間の基本設定.ts';
import type {Balance} from './ゲーム設定の読み込み確認.ts';
import {bossTendency,type CombatTotals} from './階層ごとの戦闘の振り返り.ts';
import type {Point} from './Tiledマップの読み込みと検証.ts';
// 戦闘中だけの合計です。メニュー・会話・死亡・敵のいない探索は含めません。
export type CombatStyle={observedMs:number;nearMs:number;farMs:number;stillMs:number};
export function emptyStyle():CombatStyle{return {observedMs:0,nearMs:0,farMs:0,stillMs:0};}
// 新しい合計を作り、前の階層やボスの記録を書き換えません。
export function combineStyles(styles:CombatStyle[]):CombatStyle{const sum=emptyStyle();for(const style of styles)for(const key of Object.keys(sum) as (keyof CombatStyle)[])sum[key]+=style[key];return sum;}
// 0近接・1弾幕・2狙った円・3足元の強攻撃・4ボス周囲以外への全域攻撃です。
export const bossPatternNames=['近接攻撃','扇状弾幕','追跡の印','足元の断罪','世界の消去'] as const;
export function adaptiveBossTendency(totals:CombatTotals,b:Balance,job:AllyJob,style:CombatStyle){
  // 既存の回避・命中・FFの評価も残し、全5技を常に抽選候補にします。
  const base=bossTendency(totals,b),weights=[...base.weights,1,1],reasons:string[]=[];
  const close=['warrior','knight','thief','dancer','gambler'].includes(job);
  weights[close?3:4]+=b.finalBossJobWeight;reasons.push(close?'近接職への足元攻撃':'遠距離職への接近要求');
  // 計測が短い場合はプレイスタイルを断定しません。
  if(style.observedMs>=b.finalBossStyleMinSeconds*1000){
    if(style.nearMs/style.observedMs>=b.finalBossStyleRatio){weights[3]+=b.finalBossStyleWeight;reasons.push('敵の近くで戦う時間が多い');}
    if(style.farMs/style.observedMs>=b.finalBossStyleRatio){weights[4]+=b.finalBossStyleWeight;reasons.push('距離を取って戦う時間が多い');}
    if(style.stillMs/style.observedMs>=b.finalBossStillRatio){weights[2]+=b.finalBossStyleWeight;reasons.push('戦闘中に立ち止まる時間が多い');}
  }
  // 回避が苦手な場合も即死にはせず、移動で避けられる技の比率を増やします。
  if(base.name==='dodge'){weights[3]+=b.finalBossStyleWeight;reasons.push('回避成功より敵被弾が多い');}
  return {...base,weights,reasons};
}
// 高確率の技でも連発しすぎないよう、上限回数で一旦候補から外します。
export function nextAdaptivePattern(weights:number[],random:()=>number,previous:number|undefined,repeats:number,b:Balance):number {
  const choices=weights.map((weight,index)=>index===previous&&repeats>=b.finalBossMaxRepeat?0:weight),total=choices.reduce((a,c)=>a+c,0);let roll=Math.max(0,Math.min(1-Number.EPSILON,random()))*total;
  for(let index=0;index<choices.length;index++){roll-=choices[index];if(roll<0)return index;}return choices.findIndex(weight=>weight>0);
}
// 床全体攻撃の安全地帯は予兆開始位置へ固定し、後から逃げません。
export function insideBossSanctuary(center:Point,point:Point,b:Balance):boolean{return Math.hypot(point.x-center.x,point.y-center.y)<=b.finalBossSafeRadiusTiles*32;}

// 結果画面へ実測秒数を残し、不得意判定の根拠を振り返れるようにします。
export function formatCombatStyle(style:CombatStyle):string {return style.observedMs>0?'間合いの記録：戦闘観測'+(style.observedMs/1000).toFixed(1)+'秒／近距離'+(style.nearMs/1000).toFixed(1)+'秒／遠距離'+(style.farMs/1000).toFixed(1)+'秒／停止'+(style.stillMs/1000).toFixed(1)+'秒':'間合いの記録：データ不足';}
