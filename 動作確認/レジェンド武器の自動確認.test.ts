// レア度抽選・装備・二連攻撃を本物の戦闘処理で確認します。
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Battle} from '../ゲーム本体/戦闘移動回復の中心処理.ts';
import {defaultBalance,parseBalance} from '../ゲーム本体/ゲーム設定の読み込み確認.ts';
import {allyJobs,type AllyJob} from '../ゲーム本体/職業ごとの仲間の基本設定.ts';
import {rollChestWeapon,weaponDefinition,weaponFamily,weaponBonus,type LootWeaponId} from '../ゲーム本体/武器の種類装備条件抽選.ts';
// 敵の反撃と味方のスキルを止め、通常攻撃の回数だけを測ります。
const b={...defaultBalance,slimeHp:10000,slimeSpeed:0,slimeTriggerRange:0,criticalChancePercent:0,warriorCriticalBonusPercent:0,mageSpeed:0,knightSpeed:0,thiefSpeed:0,supportSpeed:0,archerSpeed:0,playerDefense:0};
const idle={x:0,y:0,aim:{x:440,y:400},attack:false,dodge:false};
// 一人の攻撃役と、すぐ右の高HPの敵を用意します。
function game(job:AllyJob,npc=false){const g=new Battle({width:40,height:30,tileSize:32,walls:new Set(),player:npc?{x:112,y:400}:{x:400,y:400},slimes:[{x:440,y:400}],knights:npc?[{x:400,y:400,job}]:[],randomSpawns:false},b,()=>.5);if(!npc)g.configureParty({player:job,companions:[]});else {g.knights[0].rescued=true;g.knights[0].skillReady=[Infinity,Infinity,Infinity];}const id=((job==='support-mage'||job==='dancer')?'legend-healing-staff':'legend-'+weaponFamily(job)) as LootWeaponId;g.weaponCounts[id]=1;g.paused=true;assert.equal(g.equipWeapon(id,npc?'ally:0':'player'),true);g.paused=false;return g;}
// 1000個の等間隔の乱数で、丸め誤差によらず指定の比率になるか確かめます。
test('レア50％・エピック43％・レジェンド7％で対応武器だけを抽選',()=>{const counts={rare:0,epic:0,legend:0};for(let i=0;i<1000;i++){const id=rollChestWeapon(['thief'],()=> (i+.5)/1000,b),w=weaponDefinition(id)!;assert.equal(w.family,'dagger');counts[w.rarity]++;}assert.deepEqual(counts,{rare:500,epic:430,legend:70});assert.throws(()=>parseBalance({...defaultBalance,chestLegendPercent:8}));assert.doesNotThrow(()=>parseBalance({...defaultBalance,chestLegendPercent:0,chestEpicPercent:50}));});
// 主人公も仲間も同じ効果を受け、盗賊だけ元の2連撃が2セットになります。
test('支援は魔力弾1発、他職は2回、盗賊は4回。仲間にも適用',()=>{for(const npc of [false,true])for(const job of allyJobs){const g=game(job,npc);g.step(50,{...idle,attack:!npc});if(npc)g.knights[0].attackReady=Infinity;for(let i=0;i<9;i++)g.step(50,idle);const hits=g.combatTexts.filter(t=>t.color==='#ffffff'&&t.x===440);assert.equal(hits.length,job==='thief'?4:(job==='support-mage'||job==='dancer')?1:2,job+' npc='+npc);}});
// メニュー停止・死亡・階層移動で、予約分が勝手に発動しないことを確かめます。
test('追加攻撃は停止中に進まず、死亡と階層移動で取り消す',()=>{const g=game('warrior');g.step(50,{...idle,attack:true});const hp=g.slimes[0].hp;g.paused=true;for(let i=0;i<5;i++)g.step(50,idle);assert.equal(g.slimes[0].hp,hp);g.paused=false;for(let i=0;i<4;i++)g.step(50,idle);assert.ok(g.slimes[0].hp<hp);
for(const change of ['death','floor']){const a=game('warrior');a.step(50,{...idle,attack:true});if(change==='death')a.player.hp=0;else a.enterRoom({...a.room,slimes:[{x:440,y:400}]});const before=a.slimes[0].hp;for(let i=0;i<6;i++)a.step(50,idle);assert.equal(a.slimes[0].hp,before,change);}});
// 追加分もFFと位置・壁を再判定し、離れた敵へ自動命中させません。
test('二撃目は距離を再判定し、スキルには二連効果を付けない',()=>{const g=game('warrior');g.step(50,{...idle,attack:true});const hp=g.slimes[0].hp;g.slimes[0].x=800;for(let i=0;i<5;i++)g.step(50,idle);assert.equal(g.slimes[0].hp,hp);const skill=game('warrior');skill.player.level=4;skill.step(50,{...idle,skill:1});assert.equal((skill as unknown as {normalFollowups:unknown[]}).normalFollowups.length,0);});
// 攻撃補正はレジェンド専用値で、重複所持しても一本分だけ加算します。
test('レジェンドの高い攻撃補正と本数制限・重複所持を保持',()=>{const g=game('warrior');assert.equal(weaponBonus('legend-sword',b),b.legendSwordAttackBonus);const attack=g.stats.attack;g.weaponCounts['legend-sword']=3;assert.equal(g.stats.attack,attack);assert.equal(g.equipment.filter(x=>x.id==='legend-sword').length,1);assert.equal(g.equipment.find(x=>x.id==='legend-sword')?.count,3);});
