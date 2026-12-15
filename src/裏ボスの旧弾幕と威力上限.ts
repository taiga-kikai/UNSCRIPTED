// 裏ボスの弾幕は扇→輪→交差の順で巡回し、見て覚えられる難しさにします。
import config from '../public/config/afterstory.json' with {type:'json'};
export type EchoVolley=0|1|2;
export const echoVolleyNames=['全方位・扇の追撃','回転する輪の連弾','全方位・十字交差'] as const;
// 予兆と発射が同じ角度一覧を使い、表示と当たり判定を一致させます。
export function echoVolleyAngles(kind:EchoVolley,angle:number,count:number,wave=0):number[]{
  // 時間差で発射するたびに少し回し、同じ場所に立ち続けるだけでは避けきれなくします。
  const direction=angle+wave*config.burstRotationRadians;
  if(kind===1)return Array.from({length:config.ringCount-config.ringGapCount},(_,i)=>direction+(i+config.ringGapCount)*Math.PI*2/config.ringCount);
  // 扇や十字の背後にも弾を配置します。輪の隙間は残し、密度だけを高めます。
  const ring=Array.from({length:config.backgroundRingCount},(_,i)=>direction+(i+.5)*Math.PI*2/config.backgroundRingCount);
  if(kind===2)return [...ring,...Array.from({length:4},(_,i)=>Array.from({length:config.crossLanes},(_,lane)=>direction+i*Math.PI/2+(lane-(config.crossLanes-1)/2)*config.crossSpacing)).flat()];
  return [...ring,...Array.from({length:count},(_,i)=>direction+(i-(count-1)/2)*config.fanSpacing)];
}
// 古い途中セーブに高い攻撃力が残っていても、一撃で大幅に削られないよう上限を設けます。
export function echoHitPower(power:number,maxHp:number):number{return Math.min(power,maxHp*config.hitPowerCapPercent/100);}
