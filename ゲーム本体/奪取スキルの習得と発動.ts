// ファイルの役割：奪取スキルの習得・成長・効果を管理します。詳しい場所の案内は 編集したい目的から探す案内.md。
// 奪取する技の名前・取得元・仮の強さを、編集用JSONからまとめて読みます。
import data from '../public/config/奪取スキルの効果と成長設定.json' with {type:'json'};
import type {Point} from './Tiledマップの読み込みと検証.ts';
import type {AilmentKind} from './毒炎などの状態異常.ts';
import type {Balance} from './ゲーム設定の読み込み確認.ts';
// 画面と戦闘で同じ技を参照し、説明だけ別の数値にならないようにします。
export type StolenDefinition=typeof data.skills[number]&{extraApplied?:boolean};
export const stolenSkills=data.skills;
export function stolenDefinition(id:string|undefined){return stolenSkills.find(s=>s.id===id);}
// EXTRAは通常のLv.3を超えた進化段階です。討伐数から判定するため旧セーブでも復元できます。
export const stolenExtraKills=data.extra.kills;
export function stolenExtraUnlocked(kills:number):boolean{return kills>=stolenExtraKills;}
// 進化後の名前・方式・数値を共通化し、説明と戦闘の食い違いを防ぎます。
export function evolvedStolen(s:StolenDefinition,level:number):StolenDefinition {
  // 命中時にも同じ定義を参照するため、印を付けて進化倍率の二重適用を防ぎます。
  if(level<4||s.extraApplied)return s;
  return {...s,extraApplied:true,name:s.extra.name,description:s.extra.description,damage:s.damage*s.extra.damageMultiplier,range:s.range*s.extra.rangeMultiplier,count:s.extra.count,pierce:s.extra.pierce,boost:s.boost*data.extra.boostMultiplier,reduction:Math.min(80,s.reduction*data.extra.boostMultiplier),duration:s.duration*data.extra.durationMultiplier,slowPercent:Math.min(80,s.slowPercent*data.extra.slowMultiplier),lifesteal:Math.min(100,s.lifesteal*data.extra.lifestealMultiplier)};
}
// 不正な設定は起動時に止め、途中まで書き換わったカタログを使用しません。
export function validateStolenCatalog(input:typeof data):void {
  // 解放数はLv.3の必要数より大きくし、進化値の不正・極端な連射を起動時に拒否します。
  if(!input.extra||!Number.isInteger(input.extra.kills)||input.extra.kills<=Math.max(...input.thresholds)||input.extra.kills>10000000||['boostMultiplier','durationMultiplier','slowMultiplier','lifestealMultiplier'].some(k=>!Number.isFinite(input.extra[k as 'boostMultiplier'])||input.extra[k as 'boostMultiplier']<1||input.extra[k as 'boostMultiplier']>5))throw Error('EXTRAの解放条件・強化率を確認してください。');
  for(const skill of input.skills){const x=skill.extra;if(!x||!x.name?.trim()||!x.description?.trim()||!Number.isFinite(x.damageMultiplier)||x.damageMultiplier<1||x.damageMultiplier>5||!Number.isFinite(x.rangeMultiplier)||x.rangeMultiplier<1||x.rangeMultiplier>3||!Number.isInteger(x.count)||x.count<1||x.count>10||typeof x.party!=='boolean'||typeof x.pierce!=='boolean')throw Error('EXTRA「'+skill.id+'」の設定を確認してください。');}
  // 成長表は三段階で増加し、各技の名前・取得元・画像番号は重複させません。
  if(['durationGrowthPerLevel','projectileSpeed','dashSpeed','projectileRadius','targetRangeTiles'].some(k=>!Number.isFinite(input[k as 'projectileSpeed'])||input[k as 'projectileSpeed']<=0||input[k as 'projectileSpeed']>10000))throw Error('奪取技の移動速度・成長率を確認してください。');
  if(input.thresholds.length!==3||input.growth.length!==3||input.thresholds.some((n,i)=>!Number.isInteger(n)||n<1||i>0&&n<=input.thresholds[i-1])||input.growth.some(n=>!Number.isFinite(n)||n<1)||new Set(input.skills.map(s=>s.id)).size!==input.skills.length||new Set(input.skills.flatMap(s=>s.sources)).size!==input.skills.flatMap(s=>s.sources).length)throw Error('奪取スキルの成長表・重複を確認してください。');
  // 数値の範囲と方式を制限し、無限連射や無限移動を防ぎます。
  for(const s of input.skills){if(!s.name||!s.sources.length||s.sourceNames.length!==s.sources.length||!/^#[0-9a-f]{6}$/i.test(s.color)||!['projectile','fan','area','target-area','heal','defense','attack','party-attack','speed','dash','teleport','combo'].includes(s.mode)||!Number.isInteger(s.icon)||s.icon<0||s.icon>=30||['cooldown','range','damage','count','interval','duration','slowPercent','boost','reduction','lifesteal'].some(k=>!Number.isFinite(s[k as 'damage'])||s[k as 'damage']<0)||s.cooldown<=0||s.range<=0||!Number.isInteger(s.count)||s.count<1||s.count>10||s.interval<50||s.slowPercent>80||s.reduction>80||s.lifesteal>100||s.ailment!==null&&!['burn','poison'].includes(s.ailment))throw Error('奪取スキル「'+s.id+'」の設定を確認してください。');}
}
validateStolenCatalog(data);
// ヒールの既存Lv2基準は強さ時間出現率の調整.jsonを尊重し、全技の成長数を表示にも渡します。
export function stolenThresholds(id:string,b:Balance):number[]{return id==='heal'?[1,b.stolenHealLevel2Kills,Math.max(b.stolenHealLevel2Kills+1,data.thresholds[2])]:data.thresholds;}
export function stolenLevel(id:string,kills:number,b:Balance):number{return stolenExtraUnlocked(kills)&&kills>=stolenThresholds(id,b)[2]?4:stolenThresholds(id,b).filter(n=>kills>=n).length;}
export function stolenPower(s:StolenDefinition,level:number,b:Balance){const actual=evolvedStolen(s,level),normalLevel=Math.max(1,Math.min(3,level)),growth=data.growth[normalLevel-1];return {...actual,range:actual.mode==='teleport'?actual.range*growth:actual.range,damage:actual.damage*growth,boost:actual.boost*growth,reduction:Math.min(80,actual.reduction*growth),duration:actual.duration*(1+(normalLevel-1)*data.durationGrowthPerLevel),slowPercent:Math.min(80,actual.slowPercent*growth),healPercent:b.stolenHealBasePercent+(normalLevel-1)*b.stolenHealLevel2BonusPercent,cooldown:actual.id==='heal'?b.stolenHealCooldownSeconds:actual.cooldown};}
// 効果の文章は実際の計算値から作り、各Lvを見比べられるようにします。
export function stolenDetails(s:StolenDefinition,level:number,b:Balance):string {const p=stolenPower(s,level,b),parts:string[]=[];if(level>=4)parts.push(s.extra.description);if(p.mode==='heal')parts.push('最大HPの'+p.healPercent+'％回復');else if(p.damage)parts.push('攻撃力×'+Number(p.damage.toFixed(2))+(p.count>1?' ×'+p.count+'回':''));if(p.boost)parts.push((p.mode==='speed'?'移動速度':p.id==='harden'?'防御力':'攻撃力')+'＋'+p.boost+'％');if(p.reduction)parts.push('被ダメージ'+p.reduction+'％軽減');if(p.slowPercent)parts.push('鈍足'+p.slowPercent+'％');if(p.duration)parts.push(Number(p.duration.toFixed(2))+'秒持続');if(p.lifesteal)parts.push('敵への実ダメージの'+p.lifesteal+'％回復');if(p.ailment)parts.push(p.ailment==='burn'?'炎付与':'毒付与');if(p.pierce)parts.push('貫通');if(p.mode!=='heal'&&!['speed','attack','party-attack','defense'].includes(p.mode))parts.push('射程／半径'+p.range+'マス');return parts.join('／')+'／CD '+p.cooldown+'秒';}
// 生存者の座標を参照し、死亡後に古い体へ効果を付け続けないようにします。
export type StolenBody=Point&{hp:number;slowUntil?:number;slowPercent?:number};
export type StolenTarget={key:string;body:StolenBody;maxHp:number;radius:number};
export type StolenPort={balance:Balance;now:()=>number;self:()=>StolenTarget;members:()=>StolenTarget[];enemies:()=>StolenTarget[];attack:()=>number;clear:(a:Point,b:Point)=>boolean;move:(body:StolenBody,dx:number,dy:number)=>void;hit:(target:StolenTarget,power:number)=>number;heal:(target:StolenTarget,amount:number)=>void;ailment:(target:StolenTarget,kind:AilmentKind)=>void;slow:(target:StolenTarget,percent:number,duration:number)=>void;warn:(origin:Point,target:Point,skill:StolenDefinition,execute:()=>void)=>void;notice:(text:string)=>void};
// 飛び道具は命中済みの対象を覚え、貫通弾でも同じ人へ毎フレーム命中させません。
export type StolenShot=Point&{angle:number;remaining:number;power:number;skill:StolenDefinition;level:number;hits:Set<string>};
export class StolenSystem {
  // 習得数・CDは冒険中保持し、装備変更でCDをリセットしません。
  kills:Record<string,number>={};equipped?:string;ready:Record<string,number>={};swapReady=0;shots:StolenShot[]=[];
  // 解放の大きな通知を順番に保持します。再開時に既存の解放を再通知しません。
  acquisitions:{name:string;until:number}[]=[];
  // 攻撃予約・突進・短い見た目は戦闘時計で管理します。
  pending:{at:number;run:()=>void}[]=[];dash?:{angle:number;remaining:number;skill:StolenDefinition;level:number;hits:Set<string>;power:number};visuals:(Point&{radius:number;color:string;until:number})[]=[];
  buffs:{body:StolenBody;kind:string;value:number;until:number}[]=[];
  port:StolenPort;
  constructor(port:StolenPort){this.port=port;}
  // 現在の討伐数に応じたLvだけを返します。未習得は0です。
  level(id:string){return stolenLevel(id,this.kills[id]??0,this.port.balance);}
  get readyAt(){return Math.max(this.swapReady,this.ready[this.equipped??'']??0);}
  // 敵同士・召喚・ボスを呼び出し側で除外した後、同じ技へ討伐数を合算します。
  record(kind:string){const s=stolenSkills.find(s=>s.sources.includes(kind));if(!s)return;const before=this.level(s.id);this.kills[s.id]=(this.kills[s.id]??0)+1;const after=this.level(s.id);if(after===4&&before!==4)this.acquisitions.push({name:s.extra.name,until:Math.max(this.port.now(),this.acquisitions.at(-1)?.until??0)+5000});if(after!==before)this.port.notice(after===4?'EXTRA解放！ '+s.name+' → '+s.extra.name:s.name+(before?'がLv.'+after+'になりました！':'を奪取しました！ Esc→スキル変更で4キーに装備できます。'));}
  // 装備可能かを先に調べ、失敗した操作では現在の装備を変更しません。
  equip(id:string|undefined){if(id===this.equipped||id!==undefined&&(!stolenDefinition(id)||!this.level(id)))return false;this.equipped=id;this.swapReady=this.port.now()+this.port.balance.stolenSwapLockMs;return true;}
  // 生存中の強化だけを参照します。同じ効果は最大値を採用し、際限なく重ねません。
  multiplier(body:StolenBody,kind:string){return 1+Math.max(0,...this.buffs.filter(b=>b.body===body&&body.hp>0&&b.kind===kind&&b.until>this.port.now()).map(b=>b.value))/100;}
  reduction(body:StolenBody){return Math.max(0,...this.buffs.filter(b=>b.body===body&&body.hp>0&&b.kind==='defense'&&b.until>this.port.now()).map(b=>b.value))/100;}
  // 奪取の強化もプロフィールへ表示し、効果終了と死亡で消します。
  profileEffects(body:StolenBody){return this.buffs.filter(b=>b.body===body&&body.hp>0&&b.until>this.port.now()).map(b=>({icon:b.kind==='attack'?'attack':b.kind==='speed'?'speed':'defense',label:'奪取：'+(b.kind==='attack'?'攻撃力＋':b.kind==='speed'?'移動速度＋':b.kind==='armor'?'防御力＋':'被ダメージ軽減')+Number(b.value.toFixed(1))+'％',until:b.until}));}
  // 階層を移ったら飛ぶ弾や攻撃予約だけ消し、成長と残りCDは維持します。
  enterRoom(){this.shots=[];this.pending=[];this.dash=undefined;this.visuals=[];}
  // 命中は共通入口を通し、FF・反射・討伐・実ダメージ吸収を既存ルールへ渡します。
  contact(t:StolenTarget,s:StolenDefinition,level:number,power:number){if(t.body.hp<=0)return;const p=stolenPower(s,level,this.port.balance),dealt=this.port.hit(t,power);if(s.ailment)this.port.ailment(t,s.ailment as AilmentKind);if(s.slowPercent)this.port.slow(t,p.slowPercent,p.duration);if(t.key.startsWith('enemy:')&&s.lifesteal)this.port.heal(this.port.self(),dealt*s.lifesteal/100);}
  // 自分は巻き込まず、救出済みの仲間は敵と同じく攻撃判定の対象にします。
  targets(){return [...this.port.enemies(),...this.port.members().filter(t=>t.key!=='player')];}
  // 攻撃開始時に向きと威力を確定します。連射中に武器を変えても予約済み威力は変わりません。
  use(aim:Point):boolean {
    const port=this.port,definition=stolenDefinition(this.equipped),self=port.self();if(!definition||!this.level(definition.id)||self.body.hp<=0||port.now()<this.readyAt)return false;
    // 解放した技だけを進化版へ置き換えます。同じ装備IDなので既存のCDを引き継ぎます。
    const level=this.level(definition.id),s=evolvedStolen(definition,level),p=stolenPower(definition,level,port.balance),angle=Math.atan2(aim.y-self.body.y,aim.x-self.body.x),origin={x:self.body.x,y:self.body.y},power=port.attack()*p.damage;
    // 全快ならヒールを消費しません。80％の優先順位は既存の仕様を維持します。
    if(s.mode==='heal'){const party=port.members().filter(t=>t.body.hp>0),threshold=port.balance.stolenHealPriorityPercent/100;if(party.every(t=>t.body.hp>=t.maxHp))return false;
      // EXTRAヒールは生存者全員を回復し、戦闘不能者の蘇生は行いません。
      if(level>=4){for(const target of party)port.heal(target,target.maxHp*p.healPercent/100);}else{const others=party.filter(t=>t.key!=='player'&&t.body.hp/t.maxHp<threshold).sort((a,b)=>a.body.hp/a.maxHp-b.body.hp/b.maxHp),target=self.body.hp/self.maxHp<threshold?self:others[0]??party[Math.min(party.length-1,Math.floor(this.random()*party.length))];port.heal(target,target.maxHp*p.healPercent/100);}}
    // 攻撃・速度・防御の強化は現在いる生存者だけに付けます。
    else if(['attack','party-attack','defense','speed'].includes(s.mode)){for(const target of s.mode==='party-attack'||level>=4&&s.extra.party?port.members().filter(t=>t.body.hp>0):[self]){this.buffs.push({body:target.body,kind:s.id==='harden'?'armor':s.mode==='party-attack'?'attack':s.mode,value:s.mode==='defense'&&s.id!=='harden'?p.reduction:p.boost,until:port.now()+p.duration*1000});}this.visuals.push({...origin,radius:24,color:s.color,until:port.now()+350});}
    // 瞬間移動も4pxずつ床を確認し、壁の向こう側へ抜けません。
    else if(s.mode==='teleport'){for(let distance=0;distance<p.range*32;distance+=4){const before={x:self.body.x,y:self.body.y};port.move(self.body,Math.cos(angle)*4,Math.sin(angle)*4);if(Math.hypot(self.body.x-before.x,self.body.y-before.y)<.1)break;}this.visuals.push({...self.body,radius:24,color:s.color,until:port.now()+350});}
    // 突進は複数フレームで進め、通り道の各対象へ一度だけ命中させます。
    else if(s.mode==='dash'){this.dash={angle,remaining:s.range*32,skill:s,level,hits:new Set(),power};}
    // その他の技は単発・連射・三段攻撃を同じ予約規則で動かします。
    else for(let i=0;i<s.count;i++){const run=()=>{if(self.body.hp<=0)return;const projectile=s.mode==='projectile'||s.mode==='combo'&&i===2;if(projectile)this.shots.push({...origin,angle,remaining:(s.mode==='combo'?8:s.range)*32,power,skill:s,level,hits:new Set()});else this.area(s,level,origin,aim,angle,power);};if(i===0)run();else this.pending.push({at:port.now()+i*s.interval+(s.mode==='combo'&&i===2?port.balance.areaAttackWarningMs:0),run});}
    // 発動できた場合だけCDと通知を付けます。
    this.ready[s.id]=port.now()+p.cooldown*1000;port.notice(s.name+(level>=4?' EXTRA':' Lv.'+level)+'を使いました');return true;
  }
  // 抽選関数を差し替えられるようにし、回復先の境界をテスト可能にします。
  random=()=>Math.random();
  // 範囲の中心と向きを固定して予兆を出し、仲間へ逃げる時間を与えます。
  area(s:StolenDefinition,level:number,origin:Point,aim:Point,angle:number,power:number){const ranged=s.mode==='target-area',distance=Math.hypot(aim.x-origin.x,aim.y-origin.y),scale=Math.min(1,data.targetRangeTiles*32/Math.max(1,distance)),candidate={x:origin.x+(aim.x-origin.x)*scale,y:origin.y+(aim.y-origin.y)*scale},center=ranged&&this.port.clear(origin,candidate)?candidate:origin,radius=s.range*32,fan=s.mode==='fan'||s.mode==='combo',target=fan?{x:origin.x+Math.cos(angle)*radius,y:origin.y+Math.sin(angle)*radius}:center;
    // 予兆の終了時だけ命中を判定し、同じ予約を二度実行しません。
    this.port.warn(origin,target,s,()=>{this.visuals.push({...center,radius,color:s.color,until:this.port.now()+350});for(const target of this.targets()){const dx=target.body.x-center.x,dy=target.body.y-center.y,diff=Math.atan2(Math.sin(Math.atan2(dy,dx)-angle),Math.cos(Math.atan2(dy,dx)-angle));if(Math.hypot(dx,dy)<=radius+target.radius&&(!fan||Math.abs(diff)<=s.arc*Math.PI/360)&&this.port.clear(center,target.body))this.contact(target,s,level,power);}});
  }
  // 予約の消化後に弾を細かく動かし、高速弾が敵や壁をすり抜けるのを防ぎます。
  advance(dt:number){const now=this.port.now(),alive=this.port.self().body.hp>0;if(!alive){this.pending=[];this.dash=undefined;}const due=this.pending.filter(p=>p.at<=now);this.pending=this.pending.filter(p=>p.at>now);for(const p of due)p.run();this.buffs=this.buffs.filter(b=>b.until>now&&b.body.hp>0);this.visuals=this.visuals.filter(v=>v.until>now);
    // 既に発射した弾は術者が倒れても飛びますが、範囲外や壁で消えます。
    this.shots=this.shots.filter(shot=>{const travel=Math.min(shot.remaining,data.projectileSpeed*dt/1000);for(let d=0;d<travel;d+=4){const step=Math.min(4,travel-d),next={x:shot.x+Math.cos(shot.angle)*step,y:shot.y+Math.sin(shot.angle)*step};if(!this.port.clear(shot,next))return false;shot.x=next.x;shot.y=next.y;shot.remaining-=step;for(const target of this.targets()){if(target.body.hp<=0||shot.hits.has(target.key)||Math.hypot(target.body.x-shot.x,target.body.y-shot.y)>target.radius+data.projectileRadius||!this.port.clear(shot,target.body))continue;shot.hits.add(target.key);this.contact(target,shot.skill,shot.level,shot.power);if(!shot.skill.pierce)return false;}}return shot.remaining>0;});
    // 突進先が壁なら終了し、同じ対象への連続接触で多重ダメージを出しません。
    if(this.dash){const d=this.dash,travel=Math.min(d.remaining,data.dashSpeed*dt/1000),body=this.port.self().body;for(let n=0;n<travel;n+=4){const step=Math.min(4,travel-n),before={...body};this.port.move(body,Math.cos(d.angle)*step,Math.sin(d.angle)*step);d.remaining-=step;if(Math.hypot(body.x-before.x,body.y-before.y)<.1){d.remaining=0;break;}for(const target of this.targets())if(!d.hits.has(target.key)&&target.body.hp>0&&Math.hypot(target.body.x-body.x,target.body.y-body.y)<=target.radius+20&&this.port.clear(body,target.body)){d.hits.add(target.key);this.contact(target,d.skill,d.level,d.power);}}if(d.remaining<=0)this.dash=undefined;}
  }
}
