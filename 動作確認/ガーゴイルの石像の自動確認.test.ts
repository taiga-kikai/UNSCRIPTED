// 自動で組み立てた画像名も共通の対応表で日本語名へ統一します。
import {imagePath} from '../ゲーム本体/画像の日本語パスを解決する.ts';
// 二段階の距離と、一度だけの起動を描画なしで検証します。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {Battle} from '../ゲーム本体/戦闘移動回復の中心処理.ts';
import {defaultBalance,parseBalance} from '../ゲーム本体/ゲーム設定の読み込み確認.ts';
import {parseRoom,type Room,type Point} from '../ゲーム本体/Tiledマップの読み込みと検証.ts';
const b={...defaultBalance,gargoyleSpeed:0,potionDropPercent:0,mimicChestPercent:0};
const idle={x:0,y:0,aim:{x:800,y:400},attack:false,dodge:false};
const room=(distance=400):Room=>({roomId:'test-a',width:40,height:30,tileSize:32,walls:new Set(),player:{x:400,y:400},slimes:[],randomSpawns:false,gargoyles:[{x:400+distance,y:400,statueId:'11'}]});
// 境界を含めて10マスは発光、5マスは起動。近づく前に時間だけで湧かせません。
test('10マスで目が光り、5マスで1体だけ起動。出入りや撃破でも再生成しない',()=>{const g=new Battle(room(),b);g.step(50,idle);assert.equal(g.statues[0].phase,'dormant');g.player.x=480;g.step(50,idle);assert.equal(g.statues[0].phase,'glowing');assert.equal(g.slimes.length,0);g.player.x=479;g.step(50,idle);assert.equal(g.statues[0].phase,'dormant');g.player.x=640;g.step(50,idle);assert.equal(g.statues[0].phase,'awakened');assert.equal(g.slimes.length,1);assert.equal(g.slimes[0].species,'gargoyle');for(let i=0;i<10;i++){g.player.x=i%2?400:650;g.step(50,idle);}assert.equal(g.slimes.length,1);g.slimes[0].hp=0;g.step(50,idle);assert.equal(g.slimes.filter(e=>e.hp>0).length,0);assert.equal(g.awakenedStatues.size,1);});
// 部屋IDと像IDを組み合わせ、別の像と別の冒険は独立させます。
test('再入場でも同じ像は戻らず、別の像・新しい冒険は起動できる',()=>{const r=room(160),g=new Battle(r,b);g.step(50,idle);assert.equal(g.slimes.length,1);g.enterRoom({...room(),roomId:'test-b',gargoyles:[]});g.enterRoom(structuredClone(r));g.step(50,idle);assert.equal(g.slimes.length,0);assert.equal(g.statues[0].phase,'awakened');const other={...structuredClone(r),roomId:'test-b'};g.enterRoom(other);g.step(50,idle);assert.equal(g.slimes.length,1);const fresh=new Battle(r,b);fresh.step(50,idle);assert.equal(fresh.slimes.length,1);});
// 上限が満杯の間は保留し、1枠だけ空いたときに一度だけ出します。
test('敵上限・一時停止・壁越し・操作キャラ死亡時には起動しない',()=>{const full=new Battle({...room(160),slimes:[{x:900,y:600}]},{...b,maxMonsters:1});full.step(50,idle);assert.equal(full.statues[0].phase,'glowing');assert.equal(full.awakenedStatues.size,0);full.slimes[0].hp=0;full.step(50,idle);assert.equal(full.slimes.filter(e=>e.hp>0).length,1);assert.equal(full.awakenedStatues.size,1);const paused=new Battle(room(160),b);paused.paused=true;paused.step(50,idle);assert.equal(paused.slimes.length,0);const blocked=new Battle(room(160),b);blocked.room.walls.add('15,12');blocked.step(50,idle);assert.equal(blocked.slimes.length,0);const dead=new Battle(room(160),b);dead.player.hp=0;dead.step(50,idle);assert.equal(dead.slimes.length,0);});
// 床を変更せず、像だけを移動の障害物から外します。
test('石像は障害物、起動後は元の床が通れる。床・壁データを変更しない',()=>{const r=room(),g=new Battle(r,b),walls=[...r.walls],body={x:760,y:400};(g as unknown as {move:(p:Point,x:number,y:number,r:number)=>void}).move(body,40,0,10);assert.ok(body.x<800);g.player.x=640;g.step(50,idle);(g as unknown as {move:(p:Point,x:number,y:number,r:number)=>void}).move(body,40,0,10);assert.ok(body.x>=800);assert.deepEqual([...r.walls],walls);});
// 起動対象は操作キャラだけで、未救出者や仲間の接近では湧かせません。
test('仲間だけが像へ近づいても起動せず、複数像はそれぞれ1回',()=>{const r={...room(),knights:[{x:760,y:400,job:'knight' as const}]},g=new Battle(r,b);g.knights[0].rescued=true;g.step(50,idle);assert.equal(g.slimes.length,0);const multi=new Battle({...room(160),gargoyles:[{x:560,y:400,statueId:'1'},{x:400,y:560,statueId:'2'}]},b);multi.step(50,idle);assert.equal(multi.slimes.length,2);for(let i=0;i<20;i++)multi.step(50,idle);assert.equal(multi.slimes.length,2);});
// Tiled上では石像画像を出現点として読み、普通の敵とは別の一覧にします。
test('Tiledの石像画像を登録し、同じIDの重複と距離設定の逆転を拒否する',()=>{const m=JSON.parse(fs.readFileSync(imagePath(new URL('../public/マップ/モンスター配置の見本マップ.tmj',import.meta.url)),'utf8'));m.layers.find((l:any)=>l.name==='Spawns').objects=[{name:'player',point:true,x:80,y:80},{id:8,name:'gargoyle-statue',gid:117,x:256,y:256,width:64,height:64,rotation:0}];const parsed=parseRoom(m);assert.equal(parsed.slimes.length,0);assert.equal(parsed.gargoyles![0].x,288);const copy=structuredClone(m);copy.layers.find((l:any)=>l.name==='Spawns').objects.push({id:8,name:'gargoyle-statue',point:true,x:500,y:500});assert.throws(()=>parseRoom(copy),/重複/);assert.throws(()=>parseBalance({...defaultBalance,gargoyleGlowRangeTiles:4,gargoyleWakeRangeTiles:5}));});
