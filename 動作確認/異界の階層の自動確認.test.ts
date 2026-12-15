// 自動で組み立てた画像名も共通の対応表で日本語名へ統一します。
import {imagePath} from '../ゲーム本体/画像の日本語パスを解決する.ts';
// 第3層の実マップで、道・宝箱・敵・階層移動をゲームと同じ判定で検査します。
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseRoom,canStand,type Room} from '../ゲーム本体/Tiledマップの読み込みと検証.ts';
import {floors} from '../ゲーム本体/階層の順番と階段判定.ts';
import {Battle} from '../ゲーム本体/戦闘移動回復の中心処理.ts';
import {defaultBalance,parseBalance} from '../ゲーム本体/ゲーム設定の読み込み確認.ts';
// 半径16のキャラで、斜め抜けに頼らず歩ける最短距離を求めます。
function distances(room:Room){const start={x:Math.floor(room.player.x/32),y:Math.floor(room.player.y/32),d:0},queue=[start],seen=new Map([[start.x+','+start.y,0]]);for(let i=0;i<queue.length;i++){const p=queue[i];for(const [dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]]){const x=p.x+dx,y=p.y+dy,key=x+','+y;if(seen.has(key)||!canStand(room,(x+.5)*32,(y+.5)*32,16))continue;seen.set(key,p.d+1);queue.push({x,y,d:p.d+1});}}return seen;}
// 正本のTiledファイルをそのまま読み、作成ツールとの食い違いを検出します。
const room=()=>parseRoom(JSON.parse(readFileSync(imagePath('public/マップ/第3層異界のマップ.tmj'),'utf8')));
test('洞窟→草原→異界→天空神殿の順になり、異界の階段・全宝箱・敵に歩いて到達できる',()=>{assert.deepEqual(floors.slice(0,4).map(f=>f.file),['第1層洞窟のマップ.tmj','第2層草原のマップ.tmj','第3層異界のマップ.tmj','本編ラスボスの神殿マップ.tmj']);const r=room(),seen=distances(r);assert.equal(r.width,80);assert.equal(r.height,60);assert.equal(r.randomAlly,false);assert.equal(r.slimes.length,8);assert.equal(r.chests!.length,5);assert.equal(r.stairs!.length,1);for(const p of [...r.stairs!,...r.chests!,...r.slimes])assert.ok(seen.has(Math.floor(p.x/32)+','+Math.floor(p.y/32)),'到達できない配置：'+JSON.stringify(p));const stair=r.stairs![0];assert.ok(seen.get(Math.floor(stair.x/32)+','+Math.floor(stair.y/32))!>70);});
// 地形を変えず、初期仲間の位置だけを入口付近へ制限できることを確認します。
test('洞窟と草原の仲間は入口から徒歩6マス以内、異界では追加されず同行者を維持',()=>{let game:Battle|undefined;for(const file of ['第1層洞窟のマップ.tmj','第2層草原のマップ.tmj']){const r=parseRoom(JSON.parse(readFileSync(imagePath('public/マップ/'+file),'utf8')));r.roomId=file;if(game)game.enterRoom(r);else {game=new Battle(r,defaultBalance,()=>.5);game.configureParty({player:'warrior',companions:[]});}const member=game.knights.find(k=>!k.rescued)!;assert.ok(member);const seen=distances(r),distance=seen.get(Math.floor(member.x/32)+','+Math.floor(member.y/32));assert.ok(distance!==undefined&&distance<=defaultBalance.recruitEntranceMaxTiles);assert.ok(Math.hypot(member.x-r.player.x,member.y-r.player.y)>=32*defaultBalance.recruitEntranceMinTiles);member.rescued=true;}const third={...room(),roomId:'第3層異界のマップ.tmj'};game!.enterRoom(third);assert.equal(game!.knights.length,2);assert.ok(game!.knights.every(k=>k.rescued));assert.equal(game!.player.x,third.player.x);});
// 最小距離と最大距離の逆転で、配置不能になる設定を拒否します。
test('入口の仲間配置距離を強さ時間出現率の調整.jsonで変更でき、不正な範囲は拒否する',()=>{assert.throws(()=>parseBalance({...defaultBalance,recruitEntranceMinTiles:7,recruitEntranceMaxTiles:6}));assert.throws(()=>parseBalance({...defaultBalance,recruitEntranceMaxTiles:13}));assert.equal(parseBalance({...defaultBalance,recruitEntranceMaxTiles:8}).recruitEntranceMaxTiles,8);});
