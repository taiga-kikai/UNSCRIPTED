// 画像原案をゲームの表示枠へ配置し、魔法使いと弓使いの歩行素材を作ります。
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
// 端末に同梱された描画機能だけを使い、ゲームへ依存を増やしません。
const {createCanvas,loadImage}=require('@napi-rs/canvas'),sharp=require('sharp');
// 素材の保存先を、このプロジェクト内へ固定します。
const root=path.resolve(__dirname,'../public/assets/characters');
// 余白の測定には、戦士で検証した処理を再利用します。
const sandbox={document:{createElement:()=>createCanvas(96,96)},console};vm.createContext(sandbox);vm.runInContext(fs.readFileSync(path.join(root,'warrior/walk-v1/animation.js'),'utf8'),sandbox);
// 確認画面と同じレイヤー合成を読み込みます。
vm.runInContext(fs.readFileSync(path.join(root,'walk-preview/renderer.js'),'utf8'),sandbox);
// 元の装備一覧からの範囲と、握る場所を一箇所で管理します。
const jobs=[
 // 魔法使いも右手持ちです。左向きだけは奥に見える右手を探します。
 {id:'offensive-mage',name:'攻撃魔法使い',gear:[910,15,250,560],grip:[1025,438],height:42,hands:[[.28,.60],[.25,.60],[.45,.65],[.80,.64]],angles:[-45,-65,65,25]},
 {id:'archer',name:'弓使い',gear:[795,630,260,605],grip:[930,930],height:44,hands:[[.83,.60],[.43,.59],[.32,.60],[.12,.62]],angles:[25,-75,75,0]},
 // 新しい3職は既存装備を使い、右手の主武器と左手の副装備を分けます。
 {id:'thief',name:'盗賊',gear:[360,770,150,340],grip:[430,1025],height:25,hands:[[.26,.60],[.27,.57],[.50,.60],[.82,.61]],angles:[-35,-75,75,25],second:{gear:[525,770,150,340],grip:[590,1025],height:25,hands:[[.82,.60],[.48,.61],[.80,.57],[.23,.61]],angles:[35,-55,55,-25]}},
 {id:'support-mage',name:'支援魔法使い（女の子）',gear:[40,630,230,620],grip:[155,1110],height:42,hands:[[.27,.61],[.25,.61],[.48,.61],[.80,.61]],angles:[-40,-65,65,25]},
 {id:'knight',name:'騎士',gear:[360,80,185,490],grip:[455,475],height:34,hands:[[.25,.62],[.24,.60],[.45,.62],[.80,.61]],angles:[-28,-75,75,25],second:{gear:[545,200,275,350],grip:[680,370],height:28,hands:[[.80,.62],[.58,.62],[.77,.60],[.20,.61]],angles:[0,0,0,0]}}
];
// 肌色の拳を、指定した目安の近くから探して、コマの腕の動きへ追従させます。
function findHand(image,rect,estimate){
 // 調べるのはキャラ1体の範囲だけです。
 const [x,y,w,h]=rect,canvas=createCanvas(w,h),ctx=canvas.getContext('2d');ctx.drawImage(image,x,y,w,h,0,0,w,h);
 // 目安の座標を、画像内の画素位置に変換します。
 const pixels=ctx.getImageData(0,0,w,h).data,tx=w*estimate[0],ty=h*estimate[1];let best=null;
 // 顔や髪を拾わないよう、胴の下半分付近だけを探します。
 for(let py=Math.max(0,Math.floor(ty-h*.12));py<Math.min(h,ty+h*.12);py++)for(let px=Math.max(0,Math.floor(tx-w*.15));px<Math.min(w,tx+w*.15);px++){
  // 肌色の候補を判定し、金色の服や透明部分は除きます。
  const i=(py*w+px)*4,[r,g,b,a]=pixels.slice(i,i+4);if(a<180||r<125||g<75||b<45||r<g*1.08||g<b*1.05||g>b*1.85)continue;
  // 目安に最も近い肌色の画素を、拳の中心候補にします。
  const distance=(px-tx)**2+(py-ty)**2;if(!best||distance<best.distance)best={x:px,y:py,distance};
 }
 // 肌色を検出できなかった場合も、目安を使ったことを記録します。
 return {point:[x+(best?best.x:tx),y+(best?best.y:ty)],detected:!!best};
}
// 隣の行から少しはみ出した帽子などを除き、最も大きくつながった体だけの範囲を求めます。
function bodyBounds(image,area){
 // 調べる区画を透明な画面へ写します。
 const [ox,oy,w,h]=area,c=createCanvas(w,h),ctx=c.getContext('2d');ctx.drawImage(image,ox,oy,w,h,0,0,w,h);
 // 画素を重複して数えないため、訪問済みの印を用意します。
 const data=ctx.getImageData(0,0,w,h).data,seen=new Uint8Array(w*h);let best=null;
 // 隣接する不透明な画素をひとまとまりとして数えます。
 for(let start=0;start<w*h;start++){if(seen[start]||data[start*4+3]<180)continue;const queue=[start];seen[start]=1;let minX=w,minY=h,maxX=0,maxY=0;for(let i=0;i<queue.length;i++){const n=queue[i],x=n%w,y=Math.floor(n/w);minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);for(const next of [x>0?n-1:-1,x<w-1?n+1:-1,y>0?n-w:-1,y<h-1?n+w:-1])if(next>=0&&!seen[next]&&data[next*4+3]>=180){seen[next]=1;queue.push(next);}}if(!best||queue.length>best.size)best={size:queue.length,rect:[ox+minX,oy+minY,maxX-minX+1,maxY-minY+1]};}
 // 体が見つからなければ、空の素材として処理を止めます。
 if(!best)throw Error('体の画素がありません');return best.rect;
}
// 1職分を、原画像を残したまま書き出します。
async function build(job,equipment){
 // 画像と、書き出し先を用意します。
 const folder=path.join(root,job.id,'walk-v1'),originalSource=await loadImage(path.join(folder,'body-walk-source.png')),sheet=createCanvas(384,384),ctx=sheet.getContext('2d');ctx.imageSmoothingEnabled=false;
 // 盗賊の描き直しがある場合も、左右の原案は元画像のまま残します。
 const revisedPath=path.join(folder,'body-walk-source-v2.png'),revised=job.id==='thief'&&fs.existsSync(revisedPath)?await loadImage(revisedPath):null;
 // 行の順番は、戦士と共通の前・左・右・後ろです。
 // 弓は後ろ姿の左手を基準に、右向きでは奥の手へ持たせます。弦は体側へ向けます。
 const directions=['down','left','right','up'].map((id,row)=>({id,row,angle:job.angles[row],behind:id==='up'||(job.id==='archer'&&id==='right')||(job.id!=='archer'&&id==='left'),flipX:job.id==='archer'&&(id==='right'||id==='down')})),frames=[],measurements=[];
 // ユーザー指定により、弓使いの右向きでは奥の左手と弓が体に隠れます。
 if(job.id==='archer')directions[2].hideGear=true;
 // 各方向の4コマを揃えます。
 for(let row=0;row<4;row++){
  // 正面と背面だけを修正版から取り込み、左右や他職へ変更を広げません。
  const source=revised&&(row===0||row===3)?revised:originalSource;
  // 同じ方向のコマを一行へまとめます。
  const line=[];
  // 割り切れない画像寸法でも、境界を整数で計算します。
  for(let col=0;col<4;col++){
   // 原画像の範囲と、キャラが存在する範囲を求めます。
   // 支援の原案は行間が不均等なので、頭が切れない実測の区切りを使います。
   const rowEdges=job.id==='support-mage'?[0,.24,.48,.72,1]:job.id==='knight'?[0,.25,.5,.73,1]:[0,.25,.5,.75,1];
   // 盗賊の前後は同じ体の基準から逆足を作り、コマごとの腰のずれを混ぜません。
   const sourceCol=job.id==='thief'&&!revised&&(row===0||row===3)?col%2:col;
   const x=Math.round(sourceCol*source.width/4),y=Math.round(rowEdges[row]*source.height),right=Math.round((sourceCol+1)*source.width/4),bottom=Math.round(rowEdges[row+1]*source.height),rect=(['thief','support-mage','knight'].includes(job.id)?bodyBounds:sandbox.WarriorWalk.bounds)(source,[x,y,right-x,bottom-y]);
   // 体の表示高さと靴底の位置を、戦士と同じ値へ揃えます。
   const scale=60/rect[3],dx=Math.round((96-rect[2]*scale)/2),dy=18,tile=createCanvas(96,96),tc=tile.getContext('2d');tc.imageSmoothingEnabled=false;
   // キャラ1体だけを、透明な96四方へ配置します。
   tc.drawImage(source,...rect,dx,dy,Math.round(rect[2]*scale),60);
   // 支援魔法使いの生成原案は左の行も右向きだったため、この行だけ体を反転します。
   if(job.id==='support-mage'&&row===1){const mirrored=createCanvas(96,96),mc=mirrored.getContext('2d');mc.translate(96,0);mc.scale(-1,1);mc.drawImage(tile,0,0);tc.clearRect(0,0,96,96);tc.drawImage(mirrored,0,0);}
   // 弓使いの前後は同じ足が続く生成結果なので、後半の膝下だけ補正します。
   // 盗賊は膝だけでなく腰より下を一体で入れ替え、太腿と靴のねじれを防ぎます。
   if((job.id==='archer'||(job.id==='thief'&&!revised))&&(row===0||row===3)&&col>=2){const legs=createCanvas(96,96),lc=legs.getContext('2d'),start=job.id==='thief'?56:61;lc.imageSmoothingEnabled=false;lc.translate(96,0);lc.scale(-1,1);lc.drawImage(tile,0,0);if(job.id==='thief'){tc.clearRect(39,56,18,5);tc.drawImage(legs,39,56,18,5,39,56,18,5);}tc.clearRect(0,61,96,35);tc.drawImage(legs,0,61,96,35,0,61,96,35);}
   // 各コマの拳を探し、表示後の手の座標へ変換します。
   const found=findHand(source,rect,job.hands[row]),hand=[Math.round(dx+(found.point[0]-rect[0])*scale),Math.round(dy+(found.point[1]-rect[1])*scale)];
   // 騎士の拳は金属なので、肌色の代わりに確認用の持ち手目安を使います。
   if(job.id==='knight'){hand[0]=Math.round(dx+rect[2]*job.hands[row][0]*scale);hand[1]=Math.round(dy+60*job.hands[row][1]);found.detected=false;}
   // 反転した行では、拳の座標も体と同じ方向へ反転します。
   if(job.id==='support-mage'&&row===1)hand[0]=96-hand[0];
   // 体と、武器の接続データを同じ行・列で保存します。
   ctx.drawImage(tile,col*96,row*96);line.push({source:[col*96,row*96,96,96],hand});measurements.push({row,col,sourceRect:rect,handDetected:found.detected});
   // 杖の柄を拳へ接続したまま、踏み出し・中間・逆足・中間の順に手首を揺らします。
   if(job.id==='offensive-mage')line[col].gearAngle=job.angles[row]+[-7,0,7,0][col];
   // 支援の杖も、握る位置を変えず歩行に合わせて揺らします。
   if(job.id==='support-mage')line[col].gearAngle=job.angles[row]+[-6,0,6,0][col];
   // 副装備は反対側の手を探し、主武器とは独立した接続点を持たせます。
   if(job.second){const other=findHand(source,rect,job.second.hands[row]);line[col].secondary={hand:job.id==='knight'?[Math.round(dx+rect[2]*job.second.hands[row][0]*scale),Math.round(dy+60*job.second.hands[row][1])]:[Math.round(dx+(other.point[0]-rect[0])*scale),Math.round(dy+(other.point[1]-rect[1])*scale)]};}
  }
  // 方向ごとの4コマを記録します。
  frames.push(line);
  // 同じ位置の手でも、杖の全方向に3段階の動きがあることを確かめます。
  if(job.id==='offensive-mage')assert.equal(new Set(line.map(frame=>frame.gearAngle)).size,3);
 }
 // 体のPNGは、装備が含まれない独立素材です。
 fs.writeFileSync(path.join(folder,'body-walk.png'),sheet.toBuffer('image/png'));
 // 既存の装備一覧から杖または弓を取り出し、新たな画像生成はしません。
 const gear=createCanvas(64,64),gc=gear.getContext('2d'),[gx,gy,gw,gh]=job.gear,scale=job.height/gh,gearX=32-gw*scale/2,gearY=8;gc.imageSmoothingEnabled=false;gc.drawImage(equipment,gx,gy,gw,gh,gearX,gearY,gw*scale,job.height);
 // 元の握る点を、別画像内の座標へ変換します。
 const gearGrip=[gearX+(job.grip[0]-gx)*scale,gearY+(job.grip[1]-gy)*scale];fs.writeFileSync(path.join(folder,'equipment-layer.png'),gear.toBuffer('image/png'));
 // 表示側が原画像の座標を再計算せず使えるようにします。
 const metadata={status:'prototype',id:job.id,name:job.name,bodyFile:'body-walk.png',gearFile:'equipment-layer.png',frameSize:96,groundY:78,frameMs:150,gearGrip,directions,frames,measurements};fs.writeFileSync(path.join(folder,'frame-metadata.json'),JSON.stringify(metadata,null,2));
 // 副装備も64四方の透明PNGへ切り出し、盾や短剣を後で差し替え可能にします。
 let secondImage=null;if(job.second){const item=job.second,[x,y,w,h]=item.gear,k=item.height/h,left=32-w*k/2;secondImage=createCanvas(64,64);const sc=secondImage.getContext('2d');sc.imageSmoothingEnabled=false;sc.drawImage(equipment,x,y,w,h,left,8,w*k,item.height);fs.writeFileSync(path.join(folder,'secondary-layer.png'),secondImage.toBuffer('image/png'));metadata.secondary={gearFile:'secondary-layer.png',gearGrip:[left+(item.grip[0]-x)*k,8+(item.grip[1]-y)*k],directions:directions.map((direction,row)=>({id:direction.id,row,angle:item.angles[row],behind:row===2||row===3,flipX:false}))};fs.writeFileSync(path.join(folder,'frame-metadata.json'),JSON.stringify(metadata,null,2));}
 // 書き出した素材を実際の表示処理へ渡します。
 // 検証済みのユーザー調整は再作成時も優先し、手作業で合わせた位置を消しません。
 const adjustments=path.join(root,'walk-preview/user-adjustments.json');if(fs.existsSync(adjustments)){const saved=JSON.parse(fs.readFileSync(adjustments,'utf8')).jobs.find(item=>item.id===job.id);if(saved)saved.frames.forEach((line,row)=>line.forEach((value,col)=>Object.assign(metadata.frames[row][col],value)));fs.writeFileSync(path.join(folder,'frame-metadata.json'),JSON.stringify(metadata,null,2));}
 const model=new sandbox.WalkSprite(sheet,gear,metadata,secondImage),contact=createCanvas(768,768),cc=contact.getContext('2d');cc.imageSmoothingEnabled=false;cc.fillStyle='#334157';cc.fillRect(0,0,768,768);
 // 全16コマを描き、装備の欠け・足の差異・接続を確認します。
 for(let row=0;row<4;row++){
  // 下半身の画素を集め、同一の静止画が並んでいないか調べます。
  const signatures=[];
  // 同じ手順で全コマを検証します。
  for(let col=0;col<4;col++){
   // 体と装備を合成し、接続点が同じ座標か確認します。
   const tile=createCanvas(96,96),tc=tile.getContext('2d'),result=model.render(tc,row,col);assert.equal(result.hand[0],result.grip[0]);assert.equal(result.hand[1],result.grip[1]);
   // 枠の外へ装備や靴が切れていないか調べます。
   const pixels=tc.getImageData(0,0,96,96).data;for(let n=0;n<96;n++)for(const[x,y]of[[n,0],[n,95],[0,n],[95,n]])assert.equal(pixels[(y*96+x)*4+3],0,`${job.id}: clipping ${row}/${col}`);
   // 足のコマを比較するときは、武器の変化を混ぜません。
   const bare=createCanvas(96,96);model.render(bare.getContext('2d'),row,col,{equipped:false});signatures.push(Buffer.from(bare.getContext('2d').getImageData(0,60,96,20).data).toString('base64'));
   // 目視用の一覧にも、同じコマを並べます。
   cc.drawImage(tile,col*192,row*192,192,192);
  }
  // 左右の接地コマを含め、歩行で下半身が変わることを確認します。
  assert.ok(new Set(signatures).size>=3);assert.notEqual(signatures[0],signatures[2]);
 }
 // 目視できる一覧画像を保存します。
 fs.writeFileSync(path.join(folder,'walk-contact-sheet.png'),contact.toBuffer('image/png'));
 // GIFの各時刻へ、4方向を2行2列で描きます。
 const pages=[];for(let col=0;col<4;col++){const page=createCanvas(384,384),pc=page.getContext('2d');pc.imageSmoothingEnabled=false;pc.fillStyle='#334157';pc.fillRect(0,0,384,384);for(let row=0;row<4;row++){const tile=createCanvas(96,96);model.render(tile.getContext('2d'),row,col);pc.drawImage(tile,(row%2)*192,Math.floor(row/2)*192,192,192);}pages.push(Buffer.from(pc.getImageData(0,0,384,384).data));}
 // 同じ速さで繰り返す動く確認画像へ書き出します。
 await sharp(Buffer.concat(pages),{raw:{width:384,height:1536,channels:4,pageHeight:384}}).gif({delay:[150,150,150,150],loop:0}).toFile(path.join(folder,'walk-preview.gif'));
 // 実行した確認と、未検証のブラウザー操作を区別して記録します。
 const report={id:job.id,framesChecked:16,handDetections:measurements.filter(m=>m.handDetected).length,browserUI:'not yet verified'};fs.writeFileSync(path.join(folder,'verification.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));return metadata;
}
// 既存の装備だけを読み込み、2職を作成します。
async function main(){const equipment=await loadImage(path.join(root,'layer-prototype-v1/equipment.png'));for(const job of jobs)if(!process.argv[2]||process.argv.slice(2).includes(job.id))await build(job,equipment);}
// 失敗を隠さず、コマや画像の問題を報告します。
main().catch(error=>{console.error(error);process.exitCode=1;});
