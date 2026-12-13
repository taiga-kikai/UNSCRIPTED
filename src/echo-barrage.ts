// 裏ボスの弾幕は扇→輪→交差の順で巡回し、見て覚えられる難しさにします。
import config from '../public/config/afterstory.json' with {type:'json'};
export type EchoVolley=0|1|2;
export const echoVolleyNames=['影の扇弾','輪状の影弾','十字の交差弾'] as const;
// 予兆と発射が同じ角度一覧を使い、表示と当たり判定を一致させます。
export function echoVolleyAngles(kind:EchoVolley,angle:number,count:number):number[]{
  if(kind===1)return Array.from({length:config.ringCount},(_,i)=>angle+i*Math.PI*2/config.ringCount);
  if(kind===2)return Array.from({length:4},(_,i)=>[-config.crossSpacing,0,config.crossSpacing].map(offset=>angle+i*Math.PI/2+offset)).flat();
  return Array.from({length:count},(_,i)=>angle+(i-(count-1)/2)*config.fanSpacing);
}
// 古い途中セーブに高い攻撃力が残っていても、一撃で大幅に削られないよう上限を設けます。
export function echoHitPower(power:number,maxHp:number):number{return Math.min(power,maxHp*config.hitPowerCapPercent/100);}
