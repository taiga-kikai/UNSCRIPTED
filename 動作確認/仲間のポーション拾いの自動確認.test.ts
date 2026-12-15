// 仲間の薬使用は回復量を使い切れる不足HPがある場合だけに限定します。
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Battle} from '../ゲーム本体/戦闘移動回復の中心処理.ts';
import {defaultBalance} from '../ゲーム本体/ゲーム設定の読み込み確認.ts';
// 150HPの20％＝30回復で、ユーザーの例の境界を再現します。
const b={...defaultBalance,knightHp:150,potionHealPercent:20,knightSpeed:155,slimeSpeed:0,slimeTriggerRange:0,potionStartCount:0};
const idle={x:0,y:0,aim:{x:500,y:400},attack:false,dodge:false};
// 主人公を薬から離し、仲間だけが拾える状況にします。
function game(hp=120){const g=new Battle({width:40,height:30,tileSize:32,walls:new Set(),player:{x:200,y:400},slimes:[],knights:[{x:400,y:400}],randomSpawns:false},b,()=>.5);const ally=g.knights[0];ally.rescued=true;ally.hp=hp;ally.skillReady=[Infinity,Infinity,Infinity];g.drops.push({x:400,y:400,id:1,count:1,kind:'potion'});return g;}
// 30を使い切れない130/150では拾わず、ちょうど不足30で初めて使います。
test('130/150は薬を残し、120/150は拾って即150/150になる',()=>{const healthy=game(130);healthy.step(50,idle);assert.equal(healthy.knights[0].hp,130);assert.equal(healthy.drops[0].count,1);const hurt=game(120);hurt.step(50,idle);assert.equal(hurt.knights[0].hp,150);assert.equal(hurt.drops.length,0);assert.equal(hurt.potionCount,0);assert.ok(hurt.combatTexts.some(t=>t.text==='+30 HP'));});
// 使用条件を満たしても、近づくまでは薬を消費しません。
test('薬へ歩いて近づき、壁越し・範囲外・余分な本数は使わない',()=>{const g=game(90);g.drops[0].x=500;g.drops[0].count=3;g.step(50,idle);assert.ok(g.knights[0].x>400);assert.equal(g.knights[0].hp,90);assert.equal(g.drops[0].count,3);for(let i=0;i<30;i++)g.step(50,idle);assert.equal(g.knights[0].hp,150);assert.equal(g.drops[0].count,1);const wall=game();wall.drops[0].x=500;wall.room.walls.add('14,12');wall.step(50,idle);assert.equal(wall.knights[0].hp,120);assert.equal(wall.drops[0].count,1);const far=game();far.drops[0].x=900;far.step(50,idle);assert.equal(far.knights[0].hp,120);});
// 死亡者を薬で起こさず、未救出や停止中の自動消費も防ぎます。
test('死亡・未救出・一時停止では使用せず、再開後だけ使う',()=>{const dead=game(0);dead.step(50,idle);assert.equal(dead.knights[0].hp,0);assert.equal(dead.drops[0].count,1);const waiting=game();waiting.knights[0].rescued=false;waiting.step(50,idle);assert.equal(waiting.knights[0].hp,120);assert.equal(waiting.drops[0].count,1);const paused=game();paused.paused=true;paused.step(50,idle);assert.equal(paused.knights[0].hp,120);paused.paused=false;paused.step(50,idle);assert.equal(paused.knights[0].hp,150);});
// 同じ地面の1本を二人で使わず、武器は回復の対象にしません。
test('仲間同士で一本を二重消費せず、装備ドロップを飲まない',()=>{const g=game();g.knights.push({...g.knights[0],id:2});g.step(50,idle);assert.deepEqual(g.knights.map(k=>k.hp),[150,120]);assert.equal(g.drops.length,0);const weapon=game();weapon.drops[0].kind='legend-sword';weapon.step(50,idle);assert.equal(weapon.knights[0].hp,120);assert.equal(weapon.drops[0].count,1);});
// ドロップ率の仮値15％が、10％では落ちなかった乱数12％でも薬を出すことを確認します。
test('ドロップ率15％を使い、主人公の拾って所持・Q回復も維持',()=>{assert.equal(defaultBalance.potionDropPercent,15);const g=new Battle({width:30,height:20,tileSize:32,walls:new Set(),player:{x:400,y:400},slimes:[{x:440,y:400}],randomSpawns:false},{...b,potionDropPercent:15,slimeHp:1,attackDamage:100,criticalChancePercent:0},()=>.12);g.step(50,{...idle,attack:true});assert.ok(g.drops.some(d=>d.kind==='potion'));g.drops=[{...g.player,id:99,count:1,kind:'potion'}];g.step(50,idle);assert.equal(g.potionCount,1);g.player.hp=50;g.step(50,{...idle,potion:true});assert.equal(g.potionCount,0);assert.equal(g.player.hp,50+g.stats.maxHp*b.potionHealPercent/100);});
