// 裏ボスの回避戦。描画と命中判定は同じ図形を使い、予兆と実際の攻撃を合わせます。
import config from '../public/config/afterstory.json' with {type:'json'};
import {canStand,type Point,type Room} from './Tiledマップの読み込みと検証.ts';
export const duelRules=config.duel;
// 円形の戦場・現在の段階・開始時刻だけを保存し、再開後も同じ弾と隙間を再現します。
export type EchoMark=Point&{kind:'circle'|'cross';at:number;until:number};
export type EchoDuel={phase:'approach'|'warning'|'attack'|'opening';cycle:number;started:number;until:number;center:Point;radius:number;angle:number;safeFrom:Point;safeTo:Point;marks?:EchoMark[];nextMarkAt?:number};
export type DuelFrame={bullets:Point[];beams:{angle:number;length:number}[];shocks:number[];areas:(Point&{active:boolean;progress:number})[];stripes:{from:Point;to:Point;active:boolean;progress:number}[];safe?:Point;angle:number;shockWarning:boolean};
export const duelNames=['弾の輪＋足元爆破','回転光線＋衝撃波＋足元爆破','交差砲撃＋足元爆破','弾の輪＋光線＋衝撃波','移動安全地帯＋交差砲撃'];
// 壁のない円を調べます。編集済みのマップを変更せず、その内側だけを専用戦場にします。
export function createEchoDuel(room:Room,center:Point,now:number):EchoDuel{
  let radius=48;
  for(let r=64;r<=duelRules.arenaRadius;r+=16){let clear=true;
    for(let x=-r;x<=r&&clear;x+=16)for(let y=-r;y<=r;y+=16)if(Math.hypot(x,y)<=r&&!canStand(room,center.x+x,center.y+y,16)){clear=false;break;}
    if(!clear)break;radius=r;
  }
  // 敵のオブジェクト全体をコピーせず、座標だけを保存して循環参照を防ぎます。
  const origin={x:center.x,y:center.y};
  return {phase:'approach',cycle:0,started:now,until:now,center:origin,radius,angle:0,safeFrom:{...origin},safeTo:{...origin}};
}
// 円内のどこから始めても安全地帯へ届くよう、最初の円を本人の近くへ置きます。
export function beginEchoCycle(state:EchoDuel,player:Point,now:number):void{
  const angle=Math.atan2(player.y-state.center.y,player.x-state.center.x),reach=Math.max(0,state.radius-duelRules.safeRadius-20),distance=Math.min(reach,Math.hypot(player.x-state.center.x,player.y-state.center.y));
  state.angle=angle-Math.PI/2;state.safeFrom={x:state.center.x+Math.cos(angle)*distance,y:state.center.y+Math.sin(angle)*distance};
  state.safeTo={x:state.center.x+Math.cos(angle+Math.PI*.8)*reach,y:state.center.y+Math.sin(angle+Math.PI*.8)*reach};
  state.phase='warning';state.started=now;state.until=now+duelRules.warningMs;
  // 前の攻撃を持ち越さず、新しい足元予告は攻撃開始後に一度だけ位置を記録します。
  state.marks=[];state.nextMarkAt=state.until+300;
}
// 主人公と仲間の「今いる場所」を固定。発動直前に位置を追い直しません。
export function recordEchoMarks(state:EchoDuel,now:number,targets:Point[]):void{
  state.marks=(state.marks??[]).filter(mark=>mark.until>now);
  if(state.phase!=='attack'||now<(state.nextMarkAt??0))return;
  state.nextMarkAt=now+duelRules.markIntervalMs;
  const mode=state.cycle%duelNames.length,at=now+duelRules.markWarningMs,until=at+duelRules.markActiveMs;
  if(at>=state.until)return;
  const inside=targets.filter(p=>Math.hypot(p.x-state.center.x,p.y-state.center.y)<=state.radius).slice(0,3);
  if(mode<=2)for(const p of inside)state.marks.push({x:p.x,y:p.y,kind:'circle',at,until});
  if((mode===2||mode===4)&&inside.length){const p=inside[Math.floor((now-state.started)/duelRules.markIntervalMs)%inside.length];state.marks.push({x:p.x,y:p.y,kind:'cross',at,until});}
}
// 描画用の図形を時間から計算します。数は有限で、放置しても弾が増え続けません。
export function echoDuelFrame(state:EchoDuel,now:number):DuelFrame{
  const mode=state.cycle%duelNames.length,t=state.phase==='attack'?Math.max(0,Math.min(duelRules.attackMs,now-state.started)):0,angle=state.angle+t/1000*duelRules.rotationSpeed;
  const frame:DuelFrame={bullets:[],beams:[],shocks:[],areas:[],stripes:[],angle,shockWarning:false};
  if(state.phase!=='attack'&&state.phase!=='warning')return frame;
  // 全ての輪の隙間を光線の直角方向へそろえ、重ねても通れる道を残します。
  if(mode===0||mode===3){for(let emitted=0;emitted<=t;emitted+=duelRules.ringIntervalMs){const radius=48+(t-emitted)/1000*duelRules.ringSpeed;if(radius>state.radius+24)continue;
    for(let i=duelRules.ringGapCount/2;i<duelRules.ringCount-duelRules.ringGapCount/2;i++){const a=angle+Math.PI/2+(i+.5)*Math.PI*2/duelRules.ringCount;frame.bullets.push({x:state.center.x+Math.cos(a)*radius,y:state.center.y+Math.sin(a)*radius});}
  }}
  // 光線は向かい合う2本。間の広い扇形がゆっくり回る安全な通路です。
  if(mode===1||mode===3)frame.beams=[{angle,length:state.radius},{angle:angle+Math.PI,length:state.radius}];
  // 衝撃波は設定した間隔で発生。Spaceの再使用間隔より長くし、次の波にも回避を間に合わせます。
  if(mode===1||mode===3){for(let emitted=800;emitted<=t;emitted+=duelRules.shockIntervalMs){const radius=(t-emitted)/1000*duelRules.shockSpeed;if(radius<=state.radius+24)frame.shocks.push(radius);}frame.shockWarning=t<800||(t-800)%duelRules.shockIntervalMs>duelRules.shockIntervalMs-700;}
  // 安全円は壁のない円内を直線で移動します。円内では他の攻撃にも当たりません。
  if(mode===4){const progress=t/duelRules.attackMs;frame.safe={x:state.safeFrom.x+(state.safeTo.x-state.safeFrom.x)*progress,y:state.safeFrom.y+(state.safeTo.y-state.safeFrom.y)*progress};}
  // 円と十字は赤い予告から発動色へ変化。十字の端は戦場の円周で止めます。
  for(const mark of state.marks??[]){if(now<mark.at-duelRules.markWarningMs||now>=mark.until)continue;
    const active=now>=mark.at&&state.phase==='attack',progress=Math.max(0,Math.min(1,1-(mark.at-now)/duelRules.markWarningMs));
    if(mark.kind==='circle')frame.areas.push({...mark,active,progress});
    else for(const a of [0,Math.PI/2]){const vx=Math.cos(a),vy=Math.sin(a),dx=mark.x-state.center.x,dy=mark.y-state.center.y,dot=dx*vx+dy*vy,root=Math.sqrt(Math.max(0,state.radius**2-dx**2-dy**2+dot**2));frame.stripes.push({from:{x:mark.x+vx*(-dot-root),y:mark.y+vy*(-dot-root)},to:{x:mark.x+vx*(-dot+root),y:mark.y+vy*(-dot+root)},active,progress});}
  }
  return frame;
}
// 点から線分までの距離を使い、見える光線の幅と命中する幅を一致させます。
function beamDistance(point:Point,center:Point,angle:number,length:number):number{
  const x=point.x-center.x,y=point.y-center.y,along=Math.max(0,Math.min(length,x*Math.cos(angle)+y*Math.sin(angle)));
  return Math.hypot(x-Math.cos(angle)*along,y-Math.sin(angle)*along);
}
export function echoDuelDanger(state:EchoDuel,now:number,point:Point,radius:number):boolean{
  if(state.phase!=='attack')return false;
  return echoFrameDanger(state,echoDuelFrame(state,now),point,radius);
}
// 同じ予測図形を複数の移動候補へ使い回し、仲間の回避探索を軽くします。
export function echoFrameDanger(state:EchoDuel,f:DuelFrame,point:Point,radius:number,anticipate=false):boolean{
  const distance=Math.hypot(point.x-state.center.x,point.y-state.center.y);
  if(f.safe)return Math.hypot(point.x-f.safe.x,point.y-f.safe.y)>duelRules.safeRadius-radius;
  return f.areas.some(p=>(p.active||anticipate)&&Math.hypot(point.x-p.x,point.y-p.y)<=radius+duelRules.markRadius)||f.stripes.some(s=>(s.active||anticipate)&&beamDistance(point,s.from,Math.atan2(s.to.y-s.from.y,s.to.x-s.from.x),Math.hypot(s.to.x-s.from.x,s.to.y-s.from.y))<=radius+duelRules.crossWidth/2)||f.bullets.some(p=>Math.hypot(point.x-p.x,point.y-p.y)<=radius+duelRules.bulletRadius)||f.beams.some(b=>beamDistance(point,state.center,b.angle,b.length)<=radius+duelRules.beamWidth/2)||f.shocks.some(r=>Math.abs(distance-r)<=radius+duelRules.shockWidth/2);
}
// 仲間も見える攻撃を少し先まで調べます。瞬間移動せず歩いて到達できる候補を選びます。
export function echoEscapeGoal(state:EchoDuel,room:Room,now:number,point:Point,radius:number,speed:number):Point|undefined{
  if(state.phase!=='attack'&&state.phase!=='warning')return undefined;
  // 予兆中も、これから発動する図形を見て早めに歩き始めます。
  const projected:EchoDuel=state.phase==='warning'?{...state,phase:'attack',started:state.until,until:state.until+duelRules.attackMs}:state,at=Math.max(now,projected.started);
  const times=[0,duelRules.npcLookAheadMs/2,duelRules.npcLookAheadMs],frames=times.map(t=>echoDuelFrame(projected,Math.min(projected.until-1,at+t)));
  if(!frames.some(f=>echoFrameDanger(state,f,point,radius,true)))return undefined;
  const candidates:Point[]=[],safe=frames[2].safe;
  if(safe)candidates.push(safe);
  for(const distance of [32,64,100])for(let i=0;i<16;i++){const a=i*Math.PI/8;candidates.push({x:point.x+Math.cos(a)*distance,y:point.y+Math.sin(a)*distance});}
  // 現在の危険だけでなく、歩く途中の光線や次の波も点数に含めます。
  let best:Point|undefined,bestScore=Infinity;
  for(const goal of candidates){if(Math.hypot(goal.x-state.center.x,goal.y-state.center.y)>state.radius-radius||!canStand(room,goal.x,goal.y,radius))continue;
    const dx=goal.x-point.x,dy=goal.y-point.y,distance=Math.hypot(dx,dy);if(distance<1)continue;
    let score=distance*.01;
    for(let i=1;i<times.length;i++){const travel=Math.min(distance,speed*times[i]/1000),p={x:point.x+dx/distance*travel,y:point.y+dy/distance*travel};if(!canStand(room,p.x,p.y,radius))score+=1000;if(echoFrameDanger(state,frames[i],p,radius,true))score+=100;}
    if(echoFrameDanger(state,frames[2],goal,radius,true))score+=20;
    if(safe)score+=Math.hypot(goal.x-safe.x,goal.y-safe.y)*.02;
    if(score<bestScore){bestScore=score;best=goal;}
  }
  return best;
}
