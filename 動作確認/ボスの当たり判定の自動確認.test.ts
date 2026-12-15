// ボスへ当てる範囲と、普通の敵や壁の判定を分けて検証します。
import test from 'node:test';
import assert from 'node:assert/strict';
import {Battle} from '../ゲーム本体/戦闘移動回復の中心処理.ts';
import {defaultBalance as b} from '../ゲーム本体/ゲーム設定の読み込み確認.ts';
import {guardianPower} from '../ゲーム本体/中ボスの出現と討伐イベント.ts';
const room={width:40,height:30,tileSize:32,walls:new Set<string>(),player:{x:400,y:400},slimes:[],randomSpawns:false};
function setup(kind:'normal'|'guardian'|'boss',x:number,y:number,job:'warrior'|'archer'|'offensive-mage'='warrior'){const g=new Battle(room,{...b,potionDropPercent:0,slimeExperience:0},()=>.9);g.configureParty({player:job,companions:[]});const e=(g as any).makeSlime({x,y,kind:'slime'});e.hp=10000;if(kind==='guardian')e.guardian=guardianPower(1,b);if(kind==='boss')e.boss=true;g.slimes.push(e);return {g,e};}
// 剣は中心点まで届かなくても外側に触れれば命中し、通常敵の射程は増やしません。
test('剣の射程外30pxでも中ボス・ラスボスの体には命中する',()=>{for(const kind of ['normal','guardian','boss'] as const){const {g,e}=setup(kind,400+b.attackRange+30,400);(g as any).hitFan(b.attackRange,b.attackArc,100,1,false,g.player,0);assert.equal(e.hp<10000,kind!=='normal');}});
// 大きい命中範囲にしても、背後と壁越しへの攻撃は届きません。
test('ボスの当たり判定を拡大しても背後・壁越しには命中しない',()=>{for(const kind of ['guardian','boss'] as const){const back=setup(kind,400-b.attackRange-30,400);(back.g as any).hitFan(b.attackRange,b.attackArc,100,1,false,back.g.player,0);assert.equal(back.e.hp,10000);const wall=setup(kind,500,400);wall.g.room={...wall.g.room,walls:new Set(['14,12'])};(wall.g as any).hitFan(200,100,100,1,false,wall.g.player,0);assert.equal(wall.e.hp,10000);}});
// 弓の矢・魔力弾は、ボス中心からずれた軌道でも大きい体へ命中します。
test('矢と魔力弾はボス中心から50pxずれた射線でも命中する',()=>{for(const job of ['archer','offensive-mage'] as const)for(const kind of ['normal','guardian','boss'] as const){const {g,e}=setup(kind,550,450,job);(g as any).fireAllyShot(g.player,0);for(let i=0;i<25;i++)(g as any).advanceAllyShots(50);assert.equal(e.hp<10000,kind!=='normal');}});
// 円形魔法とレーザーにも同じ大きさを使い、移動用の半径は設定を変えません。
test('範囲魔法と貫通レーザーにもボスの受ける判定を使う',()=>{for(const kind of ['normal','guardian','boss'] as const){const area=setup(kind,500+b.mageAreaRadiusTiles*32+30,400,'offensive-mage');(area.g as any).castMagicArea(area.g.player,{x:500,y:400});assert.equal(area.e.hp<10000,kind!=='normal');const laser=setup(kind,550,450,'offensive-mage');(laser.g as any).castLaser(laser.g.player,{x:700,y:400});assert.equal(laser.e.hp<10000,kind!=='normal');assert.equal(laser.g.balance.slimeRadius,12);}});
