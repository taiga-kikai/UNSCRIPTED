// 初回の訓練室と仮タイルを作ります。保存済みマップは上書きしません。
const fs=require('node:fs'),path=require('node:path');
// 画像を書き出す描画機能は、この端末にあるものだけを使います。
const {createCanvas}=require('@napi-rs/canvas');
// 出力先をプロジェクト内へ限定します。
const root=path.resolve(__dirname,'..'),world=path.join(root,'public/assets/world'),maps=path.join(root,'public/maps');fs.mkdirSync(world,{recursive:true});fs.mkdirSync(maps,{recursive:true});
// 4つの32ピクセルタイルを、横に並べた画像を作ります。
const tiles=createCanvas(128,32),ctx=tiles.getContext('2d');ctx.imageSmoothingEnabled=false;
// 床・壁・苔の床・割れた床の順です。決まった色と模様を使います。
for(let id=0;id<4;id++){const ox=id*32;ctx.fillStyle=id===1?'#4f5b52':'#3c4940';ctx.fillRect(ox,0,32,32);ctx.fillStyle=id===1?'#73816d':'#53614f';ctx.fillRect(ox+1,1,30,2);ctx.fillRect(ox+1,2,2,28);ctx.fillStyle='#26342c';ctx.fillRect(ox,30,32,2);ctx.fillRect(ox+30,0,2,32);if(id===1){ctx.fillStyle='#87907a';ctx.fillRect(ox+4,6,23,3);ctx.fillStyle='#36443c';ctx.fillRect(ox+2,16,28,2);ctx.fillRect(ox+13,2,2,14);ctx.fillRect(ox+22,18,2,12);}else{ctx.fillStyle='#465548';for(let n=0;n<9;n++)ctx.fillRect(ox+3+(n*7)%25,5+(n*11)%23,2,1);if(id===2){ctx.fillStyle='#526a40';ctx.fillRect(ox+3,23,12,5);ctx.fillRect(ox+5,19,5,4);ctx.fillStyle='#6c804b';ctx.fillRect(ox+4,24,6,2);}if(id===3){ctx.fillStyle='#26342c';ctx.fillRect(ox+18,3,2,9);ctx.fillRect(ox+14,11,5,2);ctx.fillRect(ox+13,12,2,8);}}}
// タイル絵はゲーム本体でもTiledでも同じPNGを使います。
fs.writeFileSync(path.join(world,'training-tiles.png'),tiles.toBuffer('image/png'));
// スライムは32四方の4コマ。仮素材をコードで描き、画像生成クレジットを使いません。
const slime=createCanvas(128,32),sc=slime.getContext('2d');sc.imageSmoothingEnabled=false;
// 上下動とつぶれだけで、待機中の動きが分かるようにします。
for(let frame=0;frame<4;frame++){const ox=frame*32,top=[9,7,9,11][frame];sc.fillStyle='#162e33';sc.beginPath();sc.moveTo(ox+3,27);sc.lineTo(ox+3,21);sc.lineTo(ox+6,21);sc.lineTo(ox+6,top+7);sc.lineTo(ox+10,top+7);sc.lineTo(ox+10,top+2);sc.lineTo(ox+14,top+2);sc.lineTo(ox+14,top);sc.lineTo(ox+21,top);sc.lineTo(ox+21,top+3);sc.lineTo(ox+25,top+3);sc.lineTo(ox+25,top+10);sc.lineTo(ox+28,top+10);sc.lineTo(ox+28,27);sc.closePath();sc.fill();sc.fillStyle='#4aada3';sc.fillRect(ox+6,top+10,19,14-top+9);sc.fillRect(ox+10,top+4,12,19-top+4);sc.fillRect(ox+14,top+2,6,6);sc.fillStyle='#83d7bb';sc.fillRect(ox+11,top+5,5,3);sc.fillStyle='#215d61';sc.fillRect(ox+7,25,18,2);sc.fillStyle='#182c31';sc.fillRect(ox+12,top+11,2,4);sc.fillRect(ox+21,top+11,2,4);}
// 4コマの画像を保存します。
fs.writeFileSync(path.join(world,'slime.png'),slime.toBuffer('image/png'));
// 既にTiledで編集した部屋がある場合は、初期化しません。
const target=path.join(maps,'training-room.tmj');if(fs.existsSync(target)){console.log('仮タイル更新。既存マップは保持しました。');process.exit(0);}
// 30×18の1部屋に、床と外周の壁を配置します。
const width=30,height=18,ground=[],walls=[];for(let y=0;y<height;y++)for(let x=0;x<width;x++){ground.push((x*7+y*11)%17===0?3:(x*13+y*7)%29===0?4:1);walls.push(x===0||y===0||x===width-1||y===height-1?2:0);}
// 部屋の中に、回り込める小さな柱を置きます。
for(const [x,y]of[[8,5],[8,6],[21,5],[21,6],[8,12],[21,12]])walls[y*width+x]=2;
// Tiledの点オブジェクトで、プレイヤーと敵の出現位置を定義します。
const objects=[{id:1,name:'player',x:240,y:352},{id:2,name:'slime',x:464,y:352},{id:3,name:'slime',x:688,y:240},{id:4,name:'slime',x:720,y:432}].map(object=>({...object,type:'',width:0,height:0,rotation:0,visible:true,point:true}));
// 外部タイルセットを不要にし、JSONを保存するだけでゲームへ渡せる形にします。
const map={type:'map',version:'1.10',tiledversion:'1.11.2',orientation:'orthogonal',renderorder:'right-down',infinite:false,width,height,tilewidth:32,tileheight:32,nextlayerid:4,nextobjectid:5,layers:[{id:1,name:'Ground',type:'tilelayer',x:0,y:0,width,height,opacity:1,visible:true,data:ground},{id:2,name:'Walls',type:'tilelayer',x:0,y:0,width,height,opacity:1,visible:true,data:walls},{id:3,name:'Spawns',type:'objectgroup',draworder:'topdown',opacity:1,visible:true,x:0,y:0,objects}],tilesets:[{firstgid:1,name:'training-tiles',tilewidth:32,tileheight:32,tilecount:4,columns:4,spacing:0,margin:0,image:'../assets/world/training-tiles.png',imagewidth:128,imageheight:32}]};
// Tiledが直接開いて保存できる.tmj形式で出力します。
fs.writeFileSync(target,JSON.stringify(map,null,2));console.log('訓練室と仮素材を作成しました。');
