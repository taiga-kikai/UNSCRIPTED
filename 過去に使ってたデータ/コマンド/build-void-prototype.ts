// 異界の試作地形を作る手動ツールです。実行するとvoid-realm-base.tmjの地形だけを作り直すため、手編集後は再実行しないでください。
import fs from 'node:fs';
// 既存のTiled設定・全テーマの素材パレットはそのまま引き継ぎます。
const file='public/maps/void-realm-base.tmj',map=JSON.parse(fs.readFileSync(file,'utf8')),width=80,height=60,floor=new Set<string>(),runes=new Set<string>();
// 島は楕円で作り、直線だけの部屋に見えないようにします。
function island(cx:number,cy:number,rx:number,ry:number){for(let y=1;y<height-1;y++)for(let x=1;x<width-1;x++)if(((x-cx)/rx)**2+((y-cy)/ry)**2<=1)floor.add(x+','+y);}
// 橋は5マス幅にし、仲間が並んだり範囲攻撃から避けたりできる余白を残します。
function bridge(points:number[][]){for(let i=1;i<points.length;i++){const [ax,ay]=points[i-1],[bx,by]=points[i],steps=Math.max(Math.abs(bx-ax),Math.abs(by-ay));for(let n=0;n<=steps;n++){const cx=Math.round(ax+(bx-ax)*n/steps),cy=Math.round(ay+(by-ay)*n/steps);for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)floor.add((cx+dx)+','+(cy+dy));runes.add(cx+','+cy);}}}
// 南西の入口から、東の外周・北の遺跡・中央の出口へ回り込みます。
for(const [x,y,rx,ry]of [[10,51,7,5],[27,46,8,6],[47,49,7,6],[67,40,8,7],[68,23,7,7],[54,11,9,6],[32,11,8,6],[15,21,8,7],[26,31,7,5],[44,28,9,7]])island(x,y,rx,ry);
bridge([[10,51],[18,47],[27,46],[36,49],[47,49],[58,46],[67,40],[70,31],[68,23],[65,15],[54,11],[43,9],[32,11],[21,15],[15,21],[18,28],[26,31],[35,33],[44,28]]);
// 外周の二股と小さな周回路で、探索と戦闘の経路を選べるようにします。
bridge([[47,49],[51,40],[61,36],[67,40]]);bridge([[32,11],[34,20],[26,31]]);bridge([[68,23],[56,22],[53,29],[44,28]]);
// 宝箱を置く脇道には帰り道があり、壁を抜けずに本線へ戻れます。
for(const [points,cx,cy] of [[[[15,21],[8,15],[8,8]],8,8],[[[27,46],[18,37],[9,34]],9,34],[[[47,49],[59,55],[70,53]],70,53],[[[68,23],[73,17]],73,17],[[[44,28],[39,21]],39,21]] as [number[][],number,number][]){bridge(points);island(cx,cy,4,3);}
// 奈落は黒い通行不可タイル、島の縁は異界の壁、歩ける場所は月石の床にします。
const ground=Array(width*height).fill(0),walls=Array(width*height).fill(24);
for(let y=0;y<height;y++)for(let x=0;x<width;x++){const key=x+','+y,index=y*width+x;if(floor.has(key)){ground[index]=runes.has(key)?78:((x*7+y*11)%29===0?77:((x+y)%9===0?74:73));walls[index]=0;}else if([[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>floor.has((x+dx)+','+(y+dy))))walls[index]=y%5===0?82:81;}
// 中央の遺跡は白い幾何学床にし、階段のある終着点を見分けやすくします。
for(let y=25;y<=31;y++)for(let x=40;x<=48;x++)ground[y*width+x]=(x===44||y===28)?80:76;
// 宝箱と出口をすべて通行可能な床へ置きます。
for(const [x,y]of [[8,8],[9,34],[70,53],[73,17],[39,21]])ground[y*width+x]=88;ground[28*width+44]=89;
// 少数の結晶と柱を島の端へ置き、広い戦闘場所の中央は空けます。
for(const [x,y,tile]of [[6,50,85],[14,53,86],[24,43,85],[30,49,86],[64,37,85],[71,42,86],[51,8,86],[57,14,85],[12,21,86],[18,19,85],[40,25,86],[48,31,86]]){ground[y*width+x]=0;walls[y*width+x]=tile;}
// レイヤーの編集設定や素材定義を残し、データと寸法だけを更新します。
for(const layer of map.layers)if(layer.type==='tilelayer'){layer.width=width;layer.height=height;if(layer.name==='Ground')layer.data=ground;if(layer.name==='Walls')layer.data=walls;}
// TiledのSpawnsに点を置く方式で、初期敵も後から移動・削除できます。
let id=1;const point=(name:string,x:number,y:number)=>({id:id++,name,point:true,x:(x+.5)*32,y:(y+.5)*32,width:0,height:0,rotation:0,visible:true});
map.layers.find((l:any)=>l.name==='Spawns').objects=[point('player',10,51),point('voidwalker',27,46),point('skeleton',47,49),point('golem',67,40),point('voidwalker',68,23),point('demon',54,11),point('dark-elf',32,11),point('voidwalker',15,21),point('skeleton',26,31)];
map.layers.find((l:any)=>l.name==='Transitions').objects=[point('stairs-down',44,28)];map.width=width;map.height=height;map.nextobjectid=id;
// 第3層では3人目以降の仲間を生成せず、2層までの同行者で進みます。
map.properties=[{name:'テーマ',type:'string',value:'異界'},{name:'状態',type:'string',value:'第3層（仮採用）：浮遊島・外周路・分岐・中央遺跡。階段から天空神殿へ。'},{name:'randomAlly',type:'bool',value:false}];
fs.writeFileSync(file,JSON.stringify(map,null,2)+'\n');console.log('異界の試作を作成：80×60／初期敵8体／宝箱5個／中央階段1個');
