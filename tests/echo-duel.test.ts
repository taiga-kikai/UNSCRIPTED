// 回避可能な通路・痛い命中・仲間の結界・反撃時間・保存を、実戦と同じ入口で検証します。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {parseRoom,canStand} from '../src/map.ts';
import {Battle} from '../src/combat.ts';
import {defaultBalance as balance} from '../src/balance.ts';
import {afterstoryBalance,applyAfterstoryLoadout} from '../src/afterstory.ts';
import {beginEchoCycle,createEchoDuel,echoDuelDanger,echoDuelFrame,duelRules,type EchoDuel} from '../src/echo-duel.ts';
import {createLiveSave,decodeSave,parseSaveGame} from '../src/save-game.ts';
const room=(name='town')=>parseRoom(JSON.parse(fs.readFileSync(new URL('../public/maps/afterstory-'+name+'.tmj',import.meta.url),'utf8')));
function game(){const g=new Battle(room(),afterstoryBalance(balance),()=>.5);applyAfterstoryLoadout(g,{party:{player:'warrior',companions:['support-mage','knight']},weapons:['legend-sword','legend-healing-staff','legend-sword'],skill:'heal',arena:0});g.player.x=g.slimes[0].x;g.player.y=g.slimes[0].y+200;(g as any).advanceEchoDuel(g.slimes[0]);return g;}
function active(cycle:number):EchoDuel{const r=room(),d=createEchoDuel(r,r.boss!,0);beginEchoCycle(d,{x:d.center.x,y:d.center.y+180},0);d.cycle=cycle;d.phase='attack';d.started=0;d.until=duelRules.attackMs;return d;}
test('3戦場とも壁のない十分な円を確保し、安全地帯の移動先も全て床になる',()=>{
  for(const name of ['town','lake','garden']){const r=room(name),d=createEchoDuel(r,r.boss!,0);assert.ok(d.radius>=300);for(const angle of [0,1,2,3,4,5]){beginEchoCycle(d,{x:d.center.x+Math.cos(angle)*(d.radius-32),y:d.center.y+Math.sin(angle)*(d.radius-32)},0);d.cycle=2;d.phase='attack';for(let t=0;t<=9000;t+=100){const safe=echoDuelFrame(d,t).safe!;assert.ok(canStand(r,safe.x,safe.y,duelRules.safeRadius));assert.equal(echoDuelDanger(d,t,safe,14),false);}}}
});
test('輪と光線を重ねても、回転する隙間を歩いて追える速度と幅がある',()=>{
  for(const mode of [0,3]){const d=active(mode);for(let t=0;t<=9000;t+=50){const f=echoDuelFrame(d,t),angle=f.angle+Math.PI/2,p={x:d.center.x+Math.cos(angle)*180,y:d.center.y+Math.sin(angle)*180};
    // 衝撃波は別途Spaceで回避するので、ここでは輪と光線の通路だけを確認します。
    assert.ok(f.bullets.every(b=>Math.hypot(b.x-p.x,b.y-p.y)>14+duelRules.bulletRadius));
    assert.ok(180*duelRules.rotationSpeed<balance.playerSpeed);
  }}
  const d=active(0);assert.equal(echoDuelDanger(d,0,{x:d.center.x,y:d.center.y+180},14),false);
});
test('衝撃波はゆっくり広がり、次の波までにSpaceを再使用できる',()=>{
  const d=active(1),f=echoDuelFrame(d,1800);assert.equal(f.shocks[0],duelRules.shockSpeed);assert.ok(duelRules.shockIntervalMs>balance.dodgeCooldownMs);
  assert.equal(echoDuelFrame(d,500).shockWarning,true);assert.ok(duelRules.ringSpeed<balance.playerSpeed);
});
test('予兆→9秒回避→4秒反撃で進み、停止中は図形も時計も変わらない',()=>{
  const g=game(),d=g.echoDuel!;assert.equal(d.phase,'warning');assert.equal(g.echoCompanionsSheltered,true);
  g.elapsed=d.until;(g as any).advanceEchoDuel(g.slimes[0]);assert.equal(d.phase,'attack');
  const before=structuredClone(echoDuelFrame(d,g.elapsed));g.paused=true;g.step(1000,{x:0,y:0,aim:g.player,attack:false,dodge:false});assert.deepEqual(echoDuelFrame(d,g.elapsed),before);g.paused=false;
  g.elapsed=d.until;(g as any).advanceEchoDuel(g.slimes[0]);assert.equal(d.phase,'opening');assert.equal(g.echoCompanionsSheltered,false);
  g.elapsed=d.until;(g as any).advanceEchoDuel(g.slimes[0]);assert.equal(d.phase,'warning');assert.equal(d.cycle,1);
});
test('反撃時は通常ダメージ、攻撃中の守りは通常攻撃・固定ダメージの双方に効く',()=>{
  const g=game(),boss=g.slimes[0],d=g.echoDuel!;const before=boss.hp;(g as any).hit(boss,1000,0,false,'player',true);assert.equal(before-boss.hp,1000*duelRules.closedDamageMultiplier);
  d.phase='opening';const open=boss.hp;(g as any).hit(boss,1000,0,false,'player',true);assert.equal(open-boss.hp,1000);
});
test('結界の仲間は敵・FF・反射から保護され、攻撃と回復を自動発動しない',()=>{
  const g=game(),k=g.knights[0],hp=k.hp;g.player.hp/=2;const hero=g.player.hp;
  (g as any).hurtKnight(k,10000,true,{kind:'player'});assert.equal(k.hp,hp);
  (g as any).reflectDamage({kind:'ally',id:k.id},10000);assert.equal(k.hp,hp);
  (g as any).advanceKnights(50);assert.equal(g.player.hp,hero);assert.equal(k.attackReady,0);
});
test('見える攻撃は最大HP16％の威力。重なり即死はなく、Spaceとカウンターで防げる',()=>{
  const g=game(),boss=g.slimes[0],max=g.stats.maxHp;g.elapsed=2000;
  (g as any).enemyContact({kind:'player'},1,boss.id,undefined,false,true);assert.ok(Math.abs(max-g.player.hp-max*.16)<1e-8);
  const hp=g.player.hp;(g as any).enemyContact({kind:'player'},1,boss.id,undefined,false,true);assert.equal(g.player.hp,hp);
  g.elapsed+=1000;g.player.dodgeUntil=g.elapsed+180;(g as any).enemyContact({kind:'player'},1,boss.id,undefined,false,true);assert.equal(g.player.hp,hp);
  // 騎士を手動操作した場合も共通のカウンター処理を使います。
  g.player.job='knight';g.player.dodgeUntil=0;g.player.counterUntil=g.elapsed+1000;(g as any).enemyContact({kind:'player'},1,boss.id,undefined,false,true);assert.equal(g.player.hp,hp);
});
test('主人公が倒れても攻撃は止まらず、仲間は帰還して蘇生を試みる。仲間だけの撃破は防ぐ',()=>{
  const g=game(),boss=g.slimes[0],d=g.echoDuel!;g.player.hp=0;(g as any).advanceEchoDuel(boss);assert.equal(d.phase,'warning');assert.equal(g.echoCompanionsSheltered,false);
  const hp=boss.hp;(g as any).hit(boss,1e9,0,false,'knight',true);assert.equal(boss.hp,hp);
  (g as any).advanceKnights(50);assert.ok(g.player.hp>0||g.knights.some(k=>k.reviveTarget==='player'));
});
test('回避戦の途中保存は弾・光線・安全円を同じ時刻へ復元し、不正な段階を拒否する',()=>{
  const g=game(),d=g.echoDuel!;d.phase='attack';d.cycle=3;d.started=0;d.until=9000;g.elapsed=2000;
  const save=createLiveSave(4,g.checkpointProgress(),g.liveState(),g.balance,{attempts:1,victories:0,inBattle:true});const decoded=decodeSave(JSON.stringify(save),balance);
  assert.deepEqual(echoDuelFrame(decoded.live!.slimes[0].finalBoss!.duel!,decoded.live!.elapsed),echoDuelFrame(d,g.elapsed));
  const bad=structuredClone(save);(bad.live!.slimes[0].finalBoss!.duel as any).phase='unknown';assert.throws(()=>parseSaveGame(bad,balance));
});

test('衝撃波を実際のSpace移動で通り抜けると無傷、立ったままなら被弾する',()=>{
 for(const dodge of [false,true]){const g=game(),d=g.echoDuel!,boss=g.slimes[0];d.phase='attack';d.cycle=1;d.started=0;d.until=9000;d.angle=0;g.elapsed=1950;g.player.x=boss.x;g.player.y=boss.y+180;const hp=g.player.hp;
 for(let i=0;i<6;i++)g.step(50,{x:0,y:dodge?-1:0,aim:boss,attack:false,dodge:dodge&&i===0});
 if(dodge)assert.equal(g.player.hp,hp);else assert.ok(g.player.hp<hp);
 }
});
test('敵に認知されないステルス中も、円全体の攻撃の時計は止まらない',()=>{
 const g=game(),d=g.echoDuel!;for(const member of [g.player,...g.knights])member.stealthUntil=100000;
 for(let i=0;i<30;i++)g.step(50,{x:0,y:0,aim:g.player,attack:false,dodge:false});assert.equal(d.phase,'attack');
});

// 蘇生による粘り勝ちも許容する方針。主人公の死亡を即敗北へ変えないことを守ります。
test('主人公が倒れても僧侶が蘇生でき、仲間も全員倒れた場合だけ敗北する',()=>{
 const g=game(),boss=g.slimes[0];g.player.hp=0;
 g.step(50,{x:0,y:0,aim:boss,attack:false,dodge:false});
 assert.equal(g.result,'playing');assert.equal(g.player.hp,g.stats.maxHp);
 g.player.hp=0;for(const member of g.knights)member.hp=0;
 (g as any).checkTeamDefeat();assert.equal(g.result,'lost');
});
