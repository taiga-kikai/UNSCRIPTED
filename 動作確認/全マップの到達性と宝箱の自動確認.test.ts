// ゲームと同じ読み込み・当たり判定で、全12枚の配置と到達性を確認します。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {parseRoom,canStand} from '../ゲーム本体/Tiledマップの読み込みと検証.ts';
import {createEchoDuel,duelRules} from '../ゲーム本体/裏ボスの攻撃パターンと回避判定.ts';
// 制作結果の一覧は、各マップの目的と必要な宝箱数を確認するために使います。
import designs from '../制作補助/マップ制作の一覧.json' with {type:'json'};
for(const design of designs)test('完成マップの通行と宝箱：'+design.file,()=>{
 const data=JSON.parse(fs.readFileSync('public/マップ/'+design.file,'utf8')),room=parseRoom(data),key=(x:number,y:number)=>x+','+y,start=[Math.floor(room.player.x/32),Math.floor(room.player.y/32)],queue=[start],seen=new Set([key(...start as [number,number])]);
 // 半径16のキャラが通れるマスだけを、入口から上下左右へ探索します。
 for(let i=0;i<queue.length;i++)for(const [dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]]){const x=queue[i][0]+dx,y=queue[i][1]+dy,k=key(x,y);if(!seen.has(k)&&canStand(room,x*32+16,y*32+16,16)){seen.add(k);queue.push([x,y]);}}
 // 階段・宝箱・敵・仲間・石像・ボスが、到達不能な床に置かれていないか調べます。
 for(const p of [...room.stairs??[],...room.chests??[],...room.slimes,...room.knights??[],...room.gargoyles??[],...room.boss?[room.boss]:[]])assert.ok(seen.has(key(Math.floor(p.x/32),Math.floor(p.y/32))),'到達不能：'+JSON.stringify(p));
 assert.equal(room.chests?.length,design.chests);assert.equal(new Set(room.chests?.map(p=>key(p.x,p.y))).size,design.chests);
 // 宝箱を通路中央に置いても、壁として扱われず、歩行を妨げないことを確認します。
 for(const chest of room.chests??[])assert.ok(canStand(room,chest.x,chest.y,16));
 for(const point of [...room.slimes,...room.gargoyles??[]])assert.ok(Math.hypot(point.x-room.player.x,point.y-room.player.y)>=34);
 // 裏ボスの回避円には壁を置かず、設定されている最大半径を使える状態にします。
 if(room.echoBoss)assert.equal(createEchoDuel(room,room.boss!,0).radius,duelRules.arenaRadius);
 // 本編の階段や追加ステージの出口を残し、神殿や配置見本へ勝手に階段を増やしません。
 assert.equal(room.stairs?.length??0,design.exit?1:0);
});
// 宝箱数と対象数を検証し、一部のマップだけ作り忘れるのを防ぎます。
test('全12枚に宝箱234個、探索5枚に28個以上を配置する',()=>{assert.equal(designs.length,12);assert.equal(designs.reduce((n,d)=>n+d.chests,0),234);for(const d of designs.filter(d=>d.exit))assert.ok(d.chests>=28);});
