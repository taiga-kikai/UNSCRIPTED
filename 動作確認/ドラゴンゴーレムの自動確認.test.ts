// バランス変更から挙動の検査を独立させるため、戦士の比較用能力はHP100・攻撃16へ固定します。
// 新種は実際の戦闘を進め、予兆・範囲・属性・回復・抽選を検証します。
import test from 'node:test';
import assert from 'node:assert/strict';
import {Battle} from '../ゲーム本体/戦闘移動回復の中心処理.ts';
import {defaultBalance,parseBalance} from '../ゲーム本体/ゲーム設定の読み込み確認.ts';
import {enemyMaxHp,rollBeast,type EnemyKind} from '../ゲーム本体/モンスターの種類と画像名.ts';
import type {Room} from '../ゲーム本体/Tiledマップの読み込みと検証.ts';
// 壁のない広場と固定位置を作り、素材ではなく実際の命中を確認します。
const b={...defaultBalance,playerHp:100,attackDamage:16,warriorCriticalBonusPercent:0,playerDefense:2,dragonSpeed:0,golemSpeed:0,dragonDamage:10,golemDamage:10,dragonWarningMs:200,golemWarningMs:200,potionDropPercent:0};
const idle={x:0,y:0,aim:{x:700,y:400},attack:false,dodge:false};
const room=(kind:EnemyKind):Room=>({width:40,height:30,tileSize:32,walls:new Set(),player:{x:500,y:400},slimes:[{x:400,y:400,kind}],randomSpawns:false});
const advance=(game:Battle,ms:number)=>{for(let i=0;i<ms;i+=50)game.step(50,idle);};
// ドラゴンは予兆開始時の向きを固定し、横へ避ければ当たりません。
test('ドラゴンの炎ブレスは予兆後に前方のみ命中し、横への退避で避けられる',()=>{const hit=new Battle(room('dragon'),b);advance(hit,200);assert.equal(hit.player.hp,100);advance(hit,50);assert.ok(hit.player.hp<100);assert.deepEqual(hit.statusKinds({kind:'player'}),['burn']);const avoid=new Battle(room('dragon'),b);advance(avoid,50);avoid.player.x=400;avoid.player.y=500;advance(avoid,200);assert.equal(avoid.player.hp,100);assert.deepEqual(avoid.statusKinds({kind:'player'}),[]);});
// 新種の最大HPを共通参照し、同属性免疫と逆属性ダメージを確認します。
test('ドラゴンの炎耐性と毒による固有最大HP基準のダメージ',()=>{const game=new Battle(room('dragon'),b),enemy=game.slimes[0];assert.equal(enemy.hp,b.dragonHp);assert.equal(game.applyStatus({kind:'enemy',id:enemy.id},'burn',{kind:'player'}),false);assert.equal(game.applyStatus({kind:'enemy',id:enemy.id},'poison',{kind:'player'}),true);game.player.x=80;game.player.y=80;advance(game,1000);assert.equal(enemy.hp,b.dragonHp*(1-b.poisonDamagePercent/100));});
// ゴーレムは一度叩いた後に休憩し、遠ざかれば範囲外になります。
test('ゴーレムの周囲攻撃は予兆・射程・休憩時間を守る',()=>{const config={...b,slimeDamage:0},hit=new Battle({...room('golem'),player:{x:450,y:400}},config);assert.equal(hit.slimes[0].hp,b.golemHp);advance(hit,200);assert.equal(hit.player.hp,100);advance(hit,50);const hp=hit.player.hp;assert.ok(hp<100);advance(hit,1000);assert.equal(hit.player.hp,hp);assert.deepEqual(hit.statusKinds({kind:'player'}),[]);const avoid=new Battle({...room('golem'),player:{x:450,y:400}},config);advance(avoid,50);avoid.player.x=550;advance(avoid,200);assert.equal(avoid.player.hp,100);});
// 地形越しには認知・命中せず、一時停止中は予兆が進みません。
test('新種の壁判定・回避・一時停止・攻撃前死亡',()=>{for(const kind of ['dragon','golem'] as const){const setup=()=>new Battle({...room(kind),player:{x:450,y:400}},b);const wall=setup();wall.room.walls.add('13,12');advance(wall,1000);assert.equal(wall.player.hp,100);const dodge=setup();dodge.player.dodgeUntil=10000;advance(dodge,250);assert.equal(dodge.player.hp,100);const paused=setup();advance(paused,50);paused.paused=true;advance(paused,1000);assert.equal(paused.elapsed,50);assert.equal(paused.player.hp,100);const dead=setup();advance(dead,50);dead.slimes[0].hp=0;advance(dead,250);assert.equal(dead.player.hp,100);}});
// 敵の回復役も新種固有の最大HPを使い、スライムのHPへ切り詰めません。
test('ヒールスライムはゴーレムの最大HPの割合を回復する',()=>{const config={...b,slimeSpeed:0},game=new Battle({...room('golem'),player:{x:80,y:80},slimes:[{x:400,y:400,kind:'heal-slime'},{x:440,y:400,kind:'golem'}]},config);game.slimes[1].hp=100;advance(game,50);assert.equal(game.slimes[1].hp,100+b.golemHp*b.healSlimeHealPercent/100);assert.equal(enemyMaxHp(game.slimes[1],b),b.golemHp);});
// 抽選の境界を固定し、自然出現でも両種と出現上限を確認します。
test('新種の自然出現と出現率の0・100％、設定の不正値',()=>{assert.equal(rollBeast(0,b),'dragon');assert.equal(rollBeast(.05,b),'golem');assert.equal(rollBeast(.1,b),undefined);for(const kind of ['dragon','golem'] as const){const game=new Battle({...room(kind),slimes:[],randomSpawns:true},{...b,dragonSpawnPercent:kind==='dragon'?100:0,golemSpawnPercent:kind==='golem'?100:0,spawnIntervalSeconds:.1,maxMonsters:1,spawnMinDistanceTiles:2},()=>.2);advance(game,500);assert.equal(game.slimes.length,1);assert.equal(game.slimes[0].beast,kind);}assert.doesNotThrow(()=>parseBalance({...defaultBalance,playerHp:100,attackDamage:16,warriorCriticalBonusPercent:0,playerDefense:2,dragonSpawnPercent:0,golemSpawnPercent:0}));for(const invalid of [{dragonSpawnPercent:90,golemSpawnPercent:20},{dragonArcDegrees:181},{golemRangeTiles:31},{dragonWarningMs:0}])assert.throws(()=>parseBalance({...defaultBalance,playerHp:100,attackDamage:16,warriorCriticalBonusPercent:0,playerDefense:2,...invalid}));});
