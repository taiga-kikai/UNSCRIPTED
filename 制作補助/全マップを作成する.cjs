// 既存のTiledパレットとイベント設定を保ち、12枚の地形・宝箱・初期配置を作ります。
const fs=require('node:fs'),path=require('node:path');
// --書き出すを明示したときだけ保存し、普段の実行で手編集のマップを上書きしません。
if(!process.argv.includes('--書き出す')){console.log('マップを書き出す場合だけ --書き出す を指定してください。手編集した内容はGitの履歴へ保存してから実行してください。');process.exit(0);}
const root=path.resolve(__dirname,'..'),folder=path.join(root,'public/マップ'),files=fs.readdirSync(folder).filter(f=>f.endsWith('.tmj'));
// 同じ座標なら同じ模様になる小さな計算で、再生成時にも配置を固定します。
const hash=(x,y,s=0)=>((Math.imul(x+17,73856093)^Math.imul(y+41,19349663)^Math.imul(s+3,83492791))>>>0);
const definitions={
 '第1層洞窟のマップ.tmj':{kind:'cave',title:'灯りの届かぬ鉱脈',start:[10,51],exit:[68,8],chests:28,enemies:['slime','slime','goblin','skeleton','poison-slime','goblin-archer','goblin-shaman','metal-slime']},
 '第2層草原のマップ.tmj':{kind:'grass',title:'風渡る古城の森',start:[10,51],exit:[68,8],chests:30,enemies:['wolf','goblin','orc','treant','goblin-archer','poison-slime','heal-slime','lizardman','hobgoblin','saber-tiger']},
 '第3層異界のマップ.tmj':{kind:'void',title:'星の欠片をつなぐ回廊',start:[10,51],exit:[65,11],chests:32,enemies:['voidwalker','skeleton','golem','dark-elf','demon','cerberus','necromancer','killer-machine']},
 '火山ステージの基盤マップ.tmj':{kind:'volcano',title:'熔岩環状神殿',start:[10,49],exit:[68,12],chests:30,enemies:['fire-slime','fire-slime','fire-skeleton','lava-lizard','golem','dragon','lava-lizard','demon','fire-skeleton','goblin','heal-slime','golem']},
 '海中ステージの基盤マップ.tmj':{kind:'sea',title:'珊瑚に沈む王宮',start:[11,49],exit:[68,12],chests:30,enemies:['kraken','lizardman','slime','poison-slime','kraken','skeleton','heal-slime','golem','lizardman','goblin-archer','spider','metal-slime']}
};
const summary=[];
for(const file of files){
 // 元のタイルセットは番号も画像参照もそのまま使います。
 const old=JSON.parse(fs.readFileSync(path.join(folder,file),'utf8')),def=definitions[file],w=old.width,h=old.height,size=w*h,walk=Array(size).fill(false),roads=new Set(),used=new Set();let ground=Array(size).fill(0),walls=Array(size).fill(24),nextId=1;
 const inside=(x,y)=>x>1&&y>1&&x<w-2&&y<h-2,index=(x,y)=>y*w+x;
 // 床を広げる部品です。通路も部屋も同じ歩行範囲へ記録します。
 function rect(cx,cy,rx,ry){for(let y=cy-ry;y<=cy+ry;y++)for(let x=cx-rx;x<=cx+rx;x++)if(inside(x,y))walk[index(x,y)]=true;}
 function ellipse(cx,cy,rx,ry,diamond=false){for(let y=Math.floor(cy-ry);y<=cy+ry;y++)for(let x=Math.floor(cx-rx);x<=cx+rx;x++)if(inside(x,y)&&(diamond?Math.abs((x-cx)/rx)+Math.abs((y-cy)/ry)<=1:((x-cx)/rx)**2+((y-cy)/ry)**2<=1))walk[index(x,y)]=true;}
 function segment(a,b,r=2,road=true){const steps=Math.max(Math.abs(b[0]-a[0]),Math.abs(b[1]-a[1]));for(let i=0;i<=steps;i++){const x=Math.round(a[0]+(b[0]-a[0])*i/Math.max(1,steps)),y=Math.round(a[1]+(b[1]-a[1])*i/Math.max(1,steps));rect(x,y,r,r);if(road)for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(inside(x+dx,y+dy))roads.add(index(x+dx,y+dy));}}
 function bend(a,b,r=2){const middle=[a[0],b[1]];segment(a,middle,r);segment(middle,b,r);}
 let theme=def?.kind??'cave',start=def?.start,exit=def?.exit,boss,spawns=[],gargoyles=[];
 // 探索5テーマは、それぞれ異なる形の部屋・道・迂回路を持たせます。
 if(def){
  if(theme==='cave'){
   const rooms=[[10,51,9,6],[12,35,9,7],[28,45,10,6],[42,51,8,5],[40,30,11,8],[23,19,9,7],[14,8,10,5],[40,10,10,5],[60,12,11,8],[68,30,8,8],[61,49,11,7]];rooms.forEach(([x,y,rx,ry])=>ellipse(x,y,rx,ry));
   const links=[[0,1],[1,2],[2,4],[4,5],[5,6],[6,7],[7,8],[2,3],[3,10],[10,9],[9,8],[4,9],[1,5]];links.forEach(([a,b],i)=>i%2?bend(rooms[a],rooms[b]):segment(rooms[a],rooms[b]));rect(...exit,5,4);segment([60,12],exit);
  }else if(theme==='grass'){
   // 森は広い草地を基本とし、樹木の塊で見通しを変え、街道と古城跡を結びます。
   rect(40,30,37,27);for(const [x,y,rx,ry]of [[21,22,6,5],[48,20,7,5],[61,40,5,7],[24,43,5,4],[12,11,4,4],[42,48,6,4],[70,23,4,6]])for(let yy=y-ry;yy<=y+ry;yy++)for(let xx=x-rx;xx<=x+rx;xx++)if(inside(xx,yy)&&((xx-x)/rx)**2+((yy-y)/ry)**2<1)walk[index(xx,yy)]=false;
   [[start,[10,31]],[[10,31],[33,31]],[[33,31],[39,10]],[[39,10],exit],[[33,31],[50,48]],[[50,48],[70,48]],[[70,48],exit],[start,[50,48]],[[10,31],[14,10]],[[14,10],[39,10]]].forEach(([a,b])=>segment(a,b));rect(...exit,9,7);
  }else if(theme==='void'){
   const islands=[[10,51,10,7],[28,51,10,6],[48,49,12,7],[68,48,8,7],[69,30,9,8],[65,11,11,8],[43,10,10,7],[24,12,11,8],[11,28,9,8],[40,30,12,9]];islands.forEach(([x,y,rx,ry])=>ellipse(x,y,rx,ry,true));[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,8],[8,0],[8,9],[9,4],[9,2]].forEach(([a,b])=>segment(islands[a],islands[b],2));rect(...exit,5,4);
  }else if(theme==='volcano'){
   const platforms=[[10,49,9,7],[30,49,10,7],[49,48,11,7],[67,46,9,7],[68,29,9,8],[68,12,9,8],[49,12,10,7],[29,13,11,7],[11,13,9,7],[12,30,9,8],[39,30,11,9]];platforms.forEach(([x,y,rx,ry])=>ellipse(x,y,rx,ry));for(let i=0;i<10;i++)segment(platforms[i],platforms[(i+1)%10],2);[[7,10],[10,2],[9,10],[10,4]].forEach(([a,b])=>segment(platforms[a],platforms[b],2));rect(68,12,7,5);
  }else{
   const rooms=[[11,49,9,6],[34,49,10,6],[62,49,12,6],[68,30,8,7],[68,12,8,7],[41,12,12,7],[13,12,10,7],[12,30,9,7],[40,30,11,7]];rooms.forEach(([x,y,rx,ry])=>rect(x,y,rx,ry));for(let i=0;i<8;i++)bend(rooms[i],rooms[(i+1)%8],2);[[7,8],[8,3],[8,1],[8,5]].forEach(([a,b])=>segment(rooms[a],rooms[b],2));rect(68,12,6,5);
  }
 }else if(file==='本編ラスボスの神殿マップ.tmj'){
  // 本編の神殿は従来どおり障害物のないフラットな会場を守ります。
  theme='sanctuary';for(let y=4;y<=25;y++)for(let x=4;x<=35;x++)walk[index(x,y)]=true;start=[20,23];boss=[20,10];
 }else if(file.startsWith('裏ボス')){
  // 弾幕の中心から18マスは必ず開け、周辺だけに街・湖・庭園を描きます。
  theme=file.includes('湖畔')?'sea':file.includes('花園')?'grass':'town';rect(48,36,43,31);
  for(let y=4;y<h-4;y++)for(let x=4;x<w-4;x++){const d=Math.hypot(x-48,y-34);if(d>19&&x>7&&x<w-8&&y>7&&y<h-8){const block=theme==='town'?x%23<10&&y%20<7:theme==='sea'?((x-15)**2/70+(y-19)**2/90<1)||((x-80)**2/70+(y-52)**2/90<1):(x%19<5&&y%18<8);if(block)walk[index(x,y)]=false;}}
  ellipse(48,34,19,19);segment([48,61],[48,34],4);segment([10,34],[85,34],3);segment([12,10],[84,10],2);segment([12,60],[84,60],2);segment([12,10],[12,60],2);segment([84,10],[84,60],2);start=[48,59];boss=[48,34];
 }else{
  // 配置見本3枚は見通しのよい展示場にし、敵の種類と置き方の見本を保ちます。
  rect(Math.floor(w/2),Math.floor(h/2),Math.floor(w/2)-2,Math.floor(h/2)-2);theme=file.includes('石像')?'void':'town';
  const original=old.layers.find(l=>l.name==='Spawns').objects;start=[Math.floor(original.find(o=>o.name==='player').x/32),Math.floor(original.find(o=>o.name==='player').y/32)];
  for(const object of original.filter(o=>o.name!=='player')){const entry={name:object.name,x:Math.floor((object.x+(object.gid?object.width/2:0))/32),y:Math.floor(object.y/32),renderScale:object.width?object.width/64:1,original:{...object}};(entry.name==='gargoyle-statue'?gargoyles:spawns).push(entry);}
 }
 // 配置には壁から1マス以上離れた床だけを使い、NPCや主人公が角へ引っ掛からないようにします。
 const safe=(x,y)=>x>=2&&y>=2&&x<w-2&&y<h-2&&[-1,0,1].every(dy=>[-1,0,1].every(dx=>walk[index(x+dx,y+dy)]));
 if(theme!=='sanctuary')rect(...start,3,3);if(exit)rect(...exit,4,4);
 // 独立した小さな床ができた場合は、最寄りの通路につなぎ、宝箱だけの孤島を作りません。
 function distances(){const q=[start],seen=new Map([[index(...start),0]]);for(let n=0;n<q.length;n++){const [x,y]=q[n];for(const [dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy,k=index(nx,ny);if(safe(nx,ny)&&!seen.has(k)){seen.set(k,seen.get(index(x,y))+1);q.push([nx,ny]);}}}return seen;}
 let reached=distances();for(let y=3;y<h-3;y++)for(let x=3;x<w-3;x++)if(safe(x,y)&&!reached.has(index(x,y))){const nearest=[...reached.keys()].sort((a,b)=>Math.abs(a%w-x)+Math.abs(Math.floor(a/w)-y)-Math.abs(b%w-x)-Math.abs(Math.floor(b/w)-y))[0];segment([x,y],[nearest%w,Math.floor(nearest/w)],2,false);reached=distances();}
 const floorBase={cave:5,grass:57,void:73,volcano:25,sea:41,sanctuary:1,town:5}[theme],wallBase={cave:13,grass:68,void:24,volcano:37,sea:49,sanctuary:13,town:13}[theme];
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const k=index(x,y),noise=hash(x,y,file.length),rim=walk[k]&&[-1,0,1].some(dy=>[-1,0,1].some(dx=>!walk[index(x+dx,y+dy)]));ground[k]=walk[k]?floorBase:0;walls[k]=walk[k]?0:wallBase;
  // 少数の模様と主要街道で方向を示し、全体を市松模様にしないようにします。
  if(walk[k]){if(theme==='sanctuary')ground[k]=x===20||y===10?7:(x%7===0&&y%7===0?9:1);else if(roads.has(k)&&theme!=='cave')ground[k]=theme==='grass'?59:theme==='void'?77:theme==='sea'?43:theme==='volcano'?29:8;else if(noise%19===0)ground[k]=floorBase+1;else if(noise%47===0)ground[k]=floorBase+2;
   if(rim&&theme==='void')ground[k]=74;
  }else if(theme==='cave'){const edge=[-1,0,1].some(dy=>[-1,0,1].some(dx=>walk[index(x+dx,y+dy)]));walls[k]=edge?(noise%13===0?16:13):24;}else if(theme==='grass'&&noise%5===0)walls[k]=69;else if(theme==='sea'&&noise%17===0)walls[k]=53+noise%2;else if(theme==='volcano'&&noise%29===0)walls[k]=38+noise%2;
 }
 // 神殿の外周は既存の検証と同じ位置で閉じ、外側は背景として暗くします。
 if(theme==='sanctuary')for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(!walk[index(x,y)])walls[index(x,y)]=x>=3&&x<=36&&y>=3&&y<=26?13:24;
 const reserve=(x,y,r=2)=>{for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++)used.add(index(x+dx,y+dy));};reserve(...start,3);if(exit)reserve(...exit,3);if(boss)reserve(...boss,2);
 // 初期敵は入口と階段から十分離して選び、敵と宝箱が同じ場所に重ならないようにします。
 function pick(candidates,seed){const sorted=candidates.filter(([x,y])=>!used.has(index(x,y))).sort((a,b)=>hash(...a,seed)-hash(...b,seed));if(!sorted.length)throw Error(file+'：配置する床が足りません');return sorted[0];}
 const cells=[...reached.keys()].map(k=>[k%w,Math.floor(k/w)]);
 if(def){for(let i=0;i<def.enemies.length;i++){const point=pick(cells.filter(([x,y])=>Math.hypot(x-start[0],y-start[1])>17&&(!exit||Math.hypot(x-exit[0],y-exit[1])>13)),i+97);spawns.push({name:def.enemies[i],x:point[0],y:point[1]});reserve(...point,2);}}
 // 見本の画像オブジェクトは安全な床の中央へ保ち、半径16で立てない場合だけ少し移します。
 for(const entry of [...spawns,...gargoyles]){if(!safe(entry.x,entry.y)||used.has(index(entry.x,entry.y))&&!def){const p=pick(cells,entry.x+entry.y);entry.x=p[0];entry.y=p[1];}reserve(entry.x,entry.y,1);}
 const chestCount=def?.chests??(theme==='sanctuary'?6:file.startsWith('裏ボス')?12:file.includes('追加')?18:12),chests=[];
 for(let i=0;i<chestCount;i++){
  // 宝箱は戦闘円の外側や脇道へ散らし、最短ルートを歩くだけで全回収できないようにします。
  let options=cells.filter(([x,y])=>!used.has(index(x,y))&&(!boss||theme==='sanctuary'?(!boss||y>=21):Math.hypot(x-boss[0],y-boss[1])>20));
  if(def&&i<2)options=options.filter(([x,y])=>reached.get(index(x,y))<=13);
  if(def&&i>=2){const side=options.filter(([x,y])=>!roads.has(index(x,y)));if(side.length)options=side;}
  const point=pick(options,1000+i*17);chests.push(point);reserve(...point,theme==='sanctuary'?1:2);
  // 全テーマ共通の宝箱をGroundへ描くと、Tiled内でも配置を絵で確認できます。
  if(theme!=='sanctuary')ground[index(...point)]=theme==='grass'?72:theme==='sea'?56:theme==='void'?88:20;
 }
 if(exit)ground[index(...exit)]=89;
 // 一意のオブジェクトIDを割り当て、蘇生・石像・宝箱の記録が衝突しないようにします。
 const point=(name,x,y,extra={})=>({id:nextId++,name,point:true,x:x*32+16,y:y*32+16,width:0,height:0,rotation:0,visible:true,...extra});
 const objects=[point('player',...start),...spawns.map(e=>e.original?{...e.original,id:nextId++}:point(e.name,e.x,e.y)),...gargoyles.map(e=>e.original?{...e.original,id:nextId++}:point(e.name,e.x,e.y))];
 const tileLayer=(name,data,id)=>({id,name,type:'tilelayer',width:w,height:h,x:0,y:0,visible:true,opacity:1,data});
 const objectLayer=(name,objects,id)=>({id,name,type:'objectgroup',x:0,y:0,visible:true,opacity:1,objects,draworder:'topdown'});
 const items=chests.map(p=>point('chest',...p));
 const layers=[tileLayer('Ground',ground,1),tileLayer('Walls',walls,2),objectLayer('Spawns',objects,3),objectLayer('Items',items,4)];
 if(exit)layers.push(objectLayer('Transitions',[point('stairs-down',...exit)],5));if(boss)layers.push(objectLayer('BossMarkers',[point('god',...boss)],6));
 const props=(old.properties??[]).filter(p=>!['テーマ','状態','探索案内','宝箱数'].includes(p.name));props.push({name:'テーマ',type:'string',value:def?.title??(file.startsWith('裏ボス')?'回避戦用の開けた戦場':theme==='sanctuary'?'神の決戦場':'素材と配置の見本会場')},{name:'状態',type:'string',value:'2026-12-18：地形・分岐・宝箱・初期配置を作成済み。Tiledで手編集可能。'},{name:'宝箱数',type:'int',value:chestCount});
 const map={...old,nextobjectid:nextId,nextlayerid:7,properties:props,layers};fs.writeFileSync(path.join(folder,file),JSON.stringify(map,null,2)+'\n');summary.push({file,title:def?.title??file.replace('.tmj',''),width:w,height:h,chests:chestCount,enemies:spawns.length,statues:gargoyles.length,routeTiles:exit?reached.get(index(...exit)):undefined,start,exit});
}
// 作成結果は説明書と見本画像の材料にします。ゲームの読み込みには使いません。
fs.writeFileSync(path.join(__dirname,'マップ制作の一覧.json'),JSON.stringify(summary,null,2)+'\n');console.log(summary.map(m=>m.file+'：'+m.width+'×'+m.height+'、宝箱'+m.chests+'、敵'+m.enemies+'、階段まで'+(m.routeTiles??'戦場')).join('\n'));
