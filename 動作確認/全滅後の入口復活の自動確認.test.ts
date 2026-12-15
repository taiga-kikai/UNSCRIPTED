// 全滅後に成長や探索結果を巻き戻さず、入口へ戻れることを検証します。
import test from 'node:test';
import assert from 'node:assert/strict';
import {Battle} from '../ゲーム本体/戦闘移動回復の中心処理.ts';
import {defaultBalance as b,parseBalance} from '../ゲーム本体/ゲーム設定の読み込み確認.ts';
import {knightStats} from '../ゲーム本体/経験値レベル覚醒の計算.ts';
import {canStand,type Room} from '../ゲーム本体/Tiledマップの読み込みと検証.ts';
import {createLiveSave,decodeSave} from '../ゲーム本体/自動保存3枠と読み込み.ts';
const room:Room={width:40,height:30,tileSize:32,walls:new Set(),player:{x:96,y:96},slimes:[{x:600,y:600}],knights:[{x:128,y:96,job:'knight'},{x:800,y:640,job:'archer'}],randomSpawns:false};
function lost(){const g=new Battle(room,b);g.player.level=8;g.player.experience=17;g.equippedWeapon='iron-sword';g.weaponCounts={'iron-sword':2};g.potionCount=2;g.stolen.kills.heal=6;g.stolen.equipped='heal';g.knights[0].rescued=true;g.knights[0].level=6;g.knights[0].weapon='iron-sword';g.player.x=700;g.player.y=500;g.player.hp=0;g.knights[0].hp=0;g.result='lost';g.elapsed=5000;g.attackReady=7000;g.skillReady=[8000,9000,10000];return g;}
test('入口で主人公と救出済み仲間がHP20％になり、成長・装備・獲得品・CDを保つ',()=>{
 const g=lost(),waiting={...g.knights[1]};assert.equal(g.recoverAtEntrance(),true);
 assert.equal(g.result,'playing');assert.equal(g.player.x,96);assert.equal(g.player.y,96);
 for(const m of [g.player,g.knights[0]]){assert.equal(m.hp,knightStats(m.level,b,m.job).maxHp*.2);assert.ok(canStand(room,m.x,m.y,b.playerRadius));assert.equal(m.hurtUntil,7000);}
 assert.equal(g.player.level,8);assert.equal(g.player.experience,17);assert.equal(g.equippedWeapon,'iron-sword');assert.equal(g.knights[0].level,6);assert.equal(g.knights[0].weapon,'iron-sword');assert.equal(g.weaponCounts['iron-sword'],2);assert.equal(g.potionCount,2);assert.equal(g.stolen.level('heal'),3);assert.equal(g.stolen.equipped,'heal');assert.equal(g.attackReady,7000);assert.deepEqual(g.skillReady,[8000,9000,10000]);assert.deepEqual(g.knights[1],waiting);
});
test('敵と探索結果は巻き戻さず、弾・予兆・状態異常は復活時に消す',()=>{
 const g=lost();g.slimes[0].hp=7;g.slimes[0].phase='warning';g.chests.push({x:320,y:320,opened:true});g.arrows.push({x:96,y:96,angle:0,remaining:100});g.allyShots.push({x:96,y:96,ownerId:0,angle:0,damage:10,remaining:100,magic:false});g.player.slowUntil=9000;
 assert.ok(g.recoverAtEntrance());assert.equal(g.slimes[0].hp,7);assert.equal(g.slimes[0].phase,'idle');assert.equal(g.chests[0].opened,true);assert.equal(g.arrows.length,0);assert.equal(g.allyShots.length,0);assert.equal(g.player.slowUntil,0);
});
test('ボタン連打・勝利時・裏ボスでは復活を実行しない',()=>{
 const g=lost();assert.ok(g.recoverAtEntrance());g.player.hp=1;assert.equal(g.recoverAtEntrance(),false);assert.equal(g.player.hp,1);
 g.result='won';assert.equal(g.recoverAtEntrance(),false);g.result='lost';g.room={...room,echoBoss:true};assert.equal(g.recoverAtEntrance(),false);
});
test('復活直後の途中保存からも入口・HP20％・獲得品を復元できる',()=>{
 const g=lost();g.recoverAtEntrance();const save=createLiveSave(0,g.checkpointProgress(),g.liveState(),b),copy=decodeSave(JSON.stringify(save),b),restored=new Battle(room,b);restored.restoreCheckpoint(copy.progress);restored.restoreLiveState(copy.live!);
 assert.equal(restored.player.x,96);assert.equal(restored.player.hp,g.player.hp);assert.equal(restored.equippedWeapon,'iron-sword');assert.equal(restored.knights[0].hp,g.knights[0].hp);assert.equal(restored.slimes[0].hp,g.slimes[0].hp);
});
test('復活HPの割合が100％超や0の場合は設定を拒否する',()=>{
 assert.throws(()=>parseBalance({...b,defeatReviveHpPercent:101}));assert.throws(()=>parseBalance({...b,defeatReviveHpPercent:0}));
});
