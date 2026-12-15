// 自動で組み立てた画像名も共通の対応表で日本語名へ統一します。
import {imagePath} from '../ゲーム本体/画像の日本語パスを解決する.ts';
// 階層ごとの出会いを、実際の戦闘データで検査します。
import {test} from 'node:test';
// 職業・人数・距離の誤りを検出します。
import assert from 'node:assert/strict';
// 画面と共通の戦闘・設定・マップ読込を使います。
import {Battle} from '../ゲーム本体/戦闘移動回復の中心処理.ts';
import {defaultBalance} from '../ゲーム本体/ゲーム設定の読み込み確認.ts';
import {parseRoom,type Room} from '../ゲーム本体/Tiledマップの読み込みと検証.ts';
import {readFileSync} from 'node:fs';
// 敵がいない部屋を使い、出会いの抽選だけを確認します。
const room=(id:string):Room=>({roomId:id,randomAlly:true,width:40,height:30,tileSize:32,walls:new Set(),player:{x:112,y:112},slimes:[],stairs:[{x:1104,y:784}],randomSpawns:false});
// 一人開始、救出、次階層、再訪を同じ冒険で再現します。
test('一人で開始し各層の未加入職を救出して合計3人、再訪しても増えない',()=>{
  // 主人公を弓使いとして選んでも、候補と職業が重複しません。
  const first=room('first'),g=new Battle(first,defaultBalance,()=>.5);g.configureParty({player:'archer',companions:[]});
  assert.equal(g.knights.length,1);const a=g.knights[0];assert.equal(a.rescued,false);assert.notEqual(a.job,'archer');assert.ok(Math.hypot(a.x-1104,a.y-784)>256);
  // 2マス以内で従来どおり救出でき、次階層へ連れていけます。
  g.player.x=a.x;g.player.y=a.y;g.step(16,{x:0,y:0,aim:a,attack:false,dodge:false});assert.equal(a.rescued,true);g.enterRoom(room('second'));
  assert.equal(g.knights.length,2);assert.equal(g.knights[1].rescued,false);assert.equal(new Set([g.player.job,...g.knights.map(k=>k.job)]).size,3);
  // 二人目を救出し、ボス会場と元の階層へ戻っても二人だけです。
  g.knights[1].rescued=true;g.enterRoom({...room('boss'),randomAlly:false});g.enterRoom(first);assert.equal(g.knights.length,2);
});
// 壁で隔てられた床へ配置せず、狭すぎる地形では原因を伝えます。
test('孤立部屋を避け、配置できない時は明確なエラーにする',()=>{
  const r=room('split');for(let y=0;y<30;y++)r.walls.add('20,'+y);const g=new Battle(r,defaultBalance,()=>.9);g.configureParty({player:'warrior',companions:[]});assert.ok(g.knights[0].x<640);
  const bad={...room('bad'),width:10,height:8,stairs:[{x:160,y:128}]};assert.throws(()=>new Battle(bad,defaultBalance).configureParty({player:'warrior',companions:[]}),/仲間の配置場所/);
});
// ユーザーの実マップでも設定を読み、地形上に置けることを確認します。
test('洞窟と草原はTiledのランダム救出が有効で固定仲間なし',()=>{
  const g=new Battle(room('init'),defaultBalance,()=>.5);g.configureParty({player:'warrior',companions:[]});
  for(const file of ['第1層洞窟のマップ.tmj','第2層草原のマップ.tmj']){const r=parseRoom(JSON.parse(readFileSync(imagePath('public/マップ/'+file),'utf8')));r.roomId=file;assert.equal(r.randomAlly,true);assert.equal(r.knights?.length,0);const b=new Battle(r,defaultBalance,()=>.5);b.configureParty({player:'warrior',companions:[]});assert.equal(b.knights.length,1);assert.ok(r.stairs?.every(s=>Math.hypot(s.x-b.knights[0].x,s.y-b.knights[0].y)>256));}
});
