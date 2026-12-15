// 自動で組み立てた画像名も共通の対応表で日本語名へ統一します。
import {imagePath} from '../ゲーム本体/画像の日本語パスを解決する.ts';
// 3層分の集計と二形態ボスを、描画に依存せず本番モデルで検証します。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {Battle} from '../ゲーム本体/戦闘移動回復の中心処理.ts';
import {defaultBalance,parseBalance} from '../ゲーム本体/ゲーム設定の読み込み確認.ts';
import {summarizeCombat,emptyTotals,combineTotals,bossTendency,floorAdvice,chooseBossPattern} from '../ゲーム本体/階層ごとの戦闘の振り返り.ts';
import {finalBossStats,finalBossPower} from '../ゲーム本体/本編ラスボスの能力と形態.ts';
import {enemyMaxHp} from '../ゲーム本体/モンスターの種類と画像名.ts';
import {parseEnding} from '../ゲーム本体/エンディング文章の読み込み確認.ts';
import type {Room} from '../ゲーム本体/Tiledマップの読み込みと検証.ts';
const idle={x:0,y:0,aim:{x:500,y:400},attack:false,dodge:false};
const room=(floor?:number):Room=>({roomId:'room-'+floor,analysisFloor:floor,width:40,height:30,tileSize:32,walls:new Set(),player:{x:400,y:400},slimes:[],randomSpawns:false});
// 多数の敵に当たる一撃を、複数回の命中として数えません。
test('集計は重複・範囲の多重命中・FF・状態異常を分離し、分母0を断定しない',()=>{const attack={id:1,kind:'attack' as const,attackId:1},t=summarizeCombat([attack,attack,{id:2,kind:'hit',attackId:1,amount:10},{id:3,kind:'hit',attackId:1,amount:20},{id:4,kind:'hurt',source:'friendly',amount:10},{id:5,kind:'hurt',source:'status',amount:5},{id:6,kind:'hurt',source:'enemy',amount:7},{id:7,kind:'friendly-fire'},{id:8,kind:'heal',amount:Infinity}],3000);assert.equal(t.attacks,1);assert.equal(t.hitAttacks,1);assert.equal(t.damageDealt,30);assert.equal(t.enemyHits,1);assert.equal(t.enemyDamage,7);assert.equal(t.friendlyFire,1);assert.equal(t.healing,0);assert.equal(bossTendency(emptyTotals(),defaultBalance).name,'balanced');assert.match(floorAdvice(emptyTotals(),defaultBalance),/短い探索/);});
// 成功は空回避で増やさず、同じ回避で複数の弾を防いでも1回です。
test('敵攻撃を回避したときだけ成功し、FFの被弾は敵被弾へ入らない',()=>{const g=new Battle(room(1),defaultBalance);g.step(16,{...idle,dodge:true});assert.equal(g.floorTotals.dodges,1);assert.equal(g.floorTotals.dodgeSuccess,0);(g as any).enemyContact({kind:'player'},10,1);(g as any).enemyContact({kind:'player'},10,1);assert.equal(g.floorTotals.dodgeSuccess,1);g.player.dodgeUntil=0;(g as any).hurtPlayer(10,true);assert.equal(g.floorTotals.friendlyFire,1);assert.equal(g.floorTotals.enemyHits,0);});
// 確定は降りるときだけ1回。次の階層で前の記録を消しません。
test('3階層を個別に確定して合算し、同じ階層終了を二重計上しない',()=>{const g=new Battle(room(1),defaultBalance);for(let floor=1;floor<=3;floor++){if(floor>1)g.enterRoom(room(floor));g.step(16,{...idle,attack:true,dodge:floor===2});g.completeFloor();g.completeFloor();}assert.equal(g.floorReports.length,3);assert.deepEqual(g.floorReports.map(r=>r.floor),[1,2,3]);assert.deepEqual(g.explorationTotals,combineTotals(g.floorReports));assert.equal(g.comments.items.filter(c=>c.text.includes('振り返る')).length,3);assert.equal(g.explorationTotals.dodges,1);});
// 弱点によって比率だけを変え、全パターンは残します。
test('被弾・低命中・FFのデータに応じて攻撃比率が変わる',()=>{const t={...emptyTotals(),elapsedMs:10000,enemyHits:5};assert.equal(bossTendency(t,defaultBalance).name,'dodge');assert.match(floorAdvice(t,defaultBalance),/回避をイメージ/);assert.equal(bossTendency({...emptyTotals(),attacks:10,hitAttacks:2},defaultBalance).name,'aim');assert.equal(bossTendency({...emptyTotals(),friendlyFire:3},defaultBalance).name,'spacing');assert.deepEqual([0,.2,.99].map(r=>chooseBossPattern([1,1,4],()=>r)),[0,1,2]);});
// HPは入場時に固定し、半分で画像用の形態だけが変わります。
function boss(){const r={...room(),adaptiveBoss:true,boss:{x:460,y:400}},g=new Battle(r,defaultBalance,()=>.5);g.configureParty({player:'warrior',companions:['knight','support-mage']});g.completeFinalIntro();return g;}
test('合計Lvで強化し、HP半分で第二形態へ移るが現在HP・最大HPを増やさない',()=>{const g=boss(),enemy=g.slimes[0],max=enemy.hp;assert.deepEqual(enemy.finalBoss!.power,finalBossPower(3,defaultBalance));const before=finalBossStats(enemy.finalBoss!,defaultBalance);(g as any).hit(enemy,max*.5,1,false,'player',true);assert.equal(enemy.finalBoss!.form,2);assert.equal(enemy.hp,max/2);assert.equal(enemyMaxHp(enemy,defaultBalance),max);const after=finalBossStats(enemy.finalBoss!,defaultBalance);assert.ok(after.damage>before.damage&&after.defense>before.defense&&after.speed>before.speed);(g as any).hit(enemy,1,1,false,'player',true);assert.equal(g.comments.items.filter(c=>c.text.includes('本当の姿')).length,1);});
// 第一形態から3種類を使用し、第二形態で弾数も増やします。
test('近接・遠隔・範囲を予兆後に使い、第二形態の弾数増加と勝利判定が機能',()=>{const g=boss(),e=g.slimes[0];for(const pattern of [0,1,2]){e.phase='chase';e.finalBoss!.pattern=pattern;(g as any).advanceFinalBoss(e,g.player,16);assert.equal(e.phase,'warning');g.elapsed=e.until;(g as any).advanceFinalBoss(e,g.player,16);assert.equal(e.phase,'recover');}assert.equal(g.arrows.length,defaultBalance.finalBossProjectileCount);e.finalBoss!.form=2;e.phase='chase';e.finalBoss!.pattern=1;(g as any).advanceFinalBoss(e,g.player,16);g.elapsed=e.until;(g as any).advanceFinalBoss(e,g.player,16);assert.equal(g.arrows.length,2*defaultBalance.finalBossProjectileCount+defaultBalance.finalBossPhase2ExtraShots);(g as any).hit(e,999999,1,false);assert.equal(g.result,'won');});
// 編集用エンディング・画像・設定が実在し、壊れた文章や設定は拒否します。
test('2形態画像と仮エンディングが存在し、不正な値を拒否する',()=>{for(const file of ['ラスボス第一形態.png','ラスボス第二形態.png'])assert.ok(fs.existsSync(imagePath('public/素材/地形とモンスター/'+file)));assert.ok(parseEnding(JSON.parse(fs.readFileSync(imagePath('public/会話データ/エンディングの会話と分岐.json'),'utf8'))).lines.length>=3);assert.throws(()=>parseEnding({title:'x',lines:[{speaker:'a',text:''}]}));assert.throws(()=>parseBalance({...defaultBalance,insightHitRate:2}));assert.throws(()=>parseBalance({...defaultBalance,finalBossProjectileCount:2.5}));});
// 実際の階層移動で3層を集計してから、ボスに傾向と合計Lvを取り込むことを確認します。
test('第3層からの入場で合計を確定し、ラスボスの能力と不得意パターンへ反映',()=>{const g=new Battle(room(1),defaultBalance,()=>.5);g.configureParty({player:'warrior',companions:['knight','support-mage']});for(let floor=1;floor<=3;floor++){if(floor>1)g.enterRoom(room(floor));for(let i=0;i<3;i++)(g as any).log({kind:'hurt',source:'enemy',amount:10});g.elapsed+=5000;}g.player.level=8;for(const member of g.knights)member.level=8;g.enterRoom({...room(),adaptiveBoss:true,boss:{x:460,y:400}});assert.equal(g.floorReports.length,3);assert.equal(g.explorationTotals.enemyHits,9);assert.equal(g.slimes[0].finalBoss!.tendency.name,'dodge');assert.equal(g.slimes[0].finalBoss!.power.totalLevel,24);assert.equal(g.slimes[0].hp,finalBossPower(24,defaultBalance).maxHp);});
