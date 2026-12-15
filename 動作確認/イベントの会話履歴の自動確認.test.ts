// 一瞬で続けて起きた入手も消さず、同じ文章の別イベントも残します。
import test from 'node:test';
import assert from 'node:assert/strict';
import {CommentFeed} from '../ゲーム本体/イベントの会話履歴.ts';
import {Battle} from '../ゲーム本体/戦闘移動回復の中心処理.ts';
import {defaultBalance} from '../ゲーム本体/ゲーム設定の読み込み確認.ts';
import type {Room} from '../ゲーム本体/Tiledマップの読み込みと検証.ts';
// 描画やユーザーの地形に依存しない、小さな部屋です。
const room:Room={width:20,height:15,tileSize:32,walls:new Set(),player:{x:240,y:240},slimes:[],randomSpawns:false,chests:[{x:272,y:240}]};
const idle={x:0,y:0,aim:{x:300,y:240},attack:false,dodge:false};
// 同文でも別番号を振り、天使の発言者・本文も同じ形式で保持できます。
test('コメントは同文を別イベントとして残し、案内役のセリフを受け取れる',()=>{const feed=new CommentFeed();feed.add('鉄の剣を入手',1,'loot');feed.add('鉄の剣を入手',1,'loot');feed.add('この先に気をつけて',2,'dialogue','天使');feed.add(' ',3);assert.equal(feed.items.length,3);assert.deepEqual(feed.items.map(item=>item.id),[1,2,3]);assert.equal(feed.items[2].speaker,'天使');assert.equal(feed.items[2].kind,'dialogue');});
// 長時間のプレイでも上限内に収め、最新の出来事を残します。
test('履歴は直近40件、番号は削除後も重複しない',()=>{const feed=new CommentFeed();for(let i=0;i<45;i++)feed.add('イベント'+i,i);assert.equal(feed.items.length,40);assert.equal(feed.items[0].id,6);assert.equal(feed.items.at(-1)!.id,45);});
// 宝箱を開けた瞬間と自動取得が同じフレームでも、両方を読めます。
test('宝箱の中身・取得した武器名と本数・自動装備を別行に記録し、再取得しない',()=>{const game=new Battle(room,{...defaultBalance,mimicChestPercent:0,potionPickupRange:40},()=>0);game.step(16,{...idle,interact:true});assert.equal(game.comments.items.length,2);assert.match(game.comments.items[0].text,/宝箱から鉄の剣/);assert.match(game.comments.items[1].text,/鉄の剣 ×1.*自動装備/);assert.equal(game.comments.items[1].kind,'loot');game.step(16,{...idle,interact:true});assert.equal(game.comments.items.length,2);game.enterRoom({...room,chests:[]});assert.equal(game.comments.items.length,2);assert.equal(new Battle(room,defaultBalance).comments.items.length,0);});
// ポーションは拾えた分だけ記録し、満杯で残った分は取得扱いにしません。
test('ポーションの実取得数だけ履歴へ記録し、満杯では重複しない',()=>{const game=new Battle({...room,chests:[]},{...defaultBalance,mimicChestPercent:0,potionStartCount:2,potionMaxCount:3});game.drops.push({x:240,y:240,id:1,kind:'potion',count:3});game.step(16,idle);assert.equal(game.comments.items.length,1);assert.match(game.comments.items[0].text,/×1/);game.step(16,idle);assert.equal(game.comments.items.length,1);assert.equal(game.drops[0].count,2);});
