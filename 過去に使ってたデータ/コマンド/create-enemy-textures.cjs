// 敵専用の素材だけを描き直します。マップや戦闘の数値には触れません。
const fs = require('node:fs');
// PNGを作る圧縮機能はNode.js標準のものを使い、追加インストールを不要にします。
const zlib = require('node:zlib');
// PNGの検査用の番号を計算し、通常の画像ソフトでも読める形にします。
function crc(data) { let c=0xffffffff; for(const b of data){c^=b; for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);} return (c^0xffffffff)>>>0; }
// PNGの各部品に、長さと検査用番号を付けます。
function chunk(type,data){const tag=Buffer.from(type),out=Buffer.alloc(data.length+12);out.writeUInt32BE(data.length);tag.copy(out,4);data.copy(out,8);out.writeUInt32BE(crc(Buffer.concat([tag,data])),data.length+8);return out;}
// 透明なキャンバスに、整数位置の四角だけでドットを置きます。
function canvas(w,h){const pixels=Buffer.alloc(w*h*4);return {w,h,pixels,rect(x,y,rw,rh,color){const rgb=color.match(/\w\w/g).map(v=>parseInt(v,16));for(let j=Math.max(0,y);j<Math.min(h,y+rh);j++)for(let i=Math.max(0,x);i<Math.min(w,x+rw);i++)pixels.set([...rgb,255],(j*w+i)*4);}};}
// 透明度付きのPNGを、指定したファイルへ保存します。
function save(c,file){const head=Buffer.alloc(13);head.writeUInt32BE(c.w);head.writeUInt32BE(c.h,4);head[8]=8;head[9]=6;const rows=Buffer.alloc((c.w*4+1)*c.h);for(let y=0;y<c.h;y++)c.pixels.copy(rows,y*(c.w*4+1)+1,y*c.w*4,(y+1)*c.w*4);fs.writeFileSync(file,Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',head),chunk('IDAT',zlib.deflateSync(rows)),chunk('IEND',Buffer.alloc(0))]));}
// スライムは従来と同じ32×32を4コマ。足元を固定し、伸び縮みさせます。
const slime=canvas(128,32);
for(let f=0;f<4;f++){
 // 輪郭の横幅を行ごとに変えて、丸みのある段差を作ります。
 const top=[8,6,8,10][f],height=27-top;
 for(let y=0;y<height;y++){const t=y/height,half=Math.round(Math.sqrt(Math.max(0,1-(1-t)*(1-t)))*12),left=16-half;slime.rect(f*32+left,top+y,half*2+1,1,'172a3c');if(y>0&&y<height-2)slime.rect(f*32+left+1,top+y,half*2-1,1,t>.76?'237d83':t>.45?'32a8a3':'62cfc0');}
 // 明るい反射と下側の影で、ゼリーらしい厚みを見せます。
 const r=(x,y,w,h,c)=>slime.rect(f*32+x,top+y,w,h,c);
 r(11,3,7,2,'b3f3dc');r(9,5,4,2,'91e8d0');r(8,8,2,3,'6ddbc5');r(8,height-4,17,1,'19616d');
 // 小さな目にも白い反射を入れて、顔を読み取りやすくします。
 r(12,9,3,5,'142c42');r(21,9,3,5,'142c42');r(12,9,1,2,'effff0');r(21,9,1,2,'effff0');r(17,15,3,1,'20576a');
}
save(slime,'public/assets/world/slime-v2.png');
// スケルトンは24×32の設計を2倍にし、従来どおり48×64で表示します。
const skeleton=canvas(48,64),p=(x,y,w,h,c)=>skeleton.rect(x*2,y*2,w*2,h*2,c);
// 暗い外周・古い骨・明るい骨の順に重ねて、輪郭と立体感を付けます。
for(const [x,y,w,h] of [[7,1,9,1],[5,2,13,8],[7,10,9,3],[9,13,5,10],[5,14,13,3],[4,16,3,7],[16,16,3,6],[7,22,4,7],[13,22,4,7],[5,29,6,2],[13,29,6,2]])p(x,y,w,h,'242936');
for(const [x,y,w,h] of [[7,2,9,1],[6,3,11,6],[8,9,7,3],[10,13,3,10],[5,15,13,1],[5,17,1,5],[17,17,1,4],[8,23,2,6],[14,23,2,6],[6,29,4,1],[14,29,4,1]])p(x,y,w,h,'b5ad95');
for(const [x,y,w,h] of [[8,2,6,1],[7,3,8,2],[6,5,2,3],[15,5,2,3],[8,9,2,2],[11,9,2,2],[14,9,1,2],[10,13,1,9],[7,17,8,1],[8,19,7,1],[8,21,7,1],[8,23,1,5],[14,23,1,5],[6,29,3,1],[14,29,3,1]])p(x,y,w,h,'f1ead4');
// 眼窩・鼻・歯の隙間を分け、怖すぎない骸骨の表情にします。
p(8,5,3,3,'242936');p(13,5,3,3,'242936');p(9,6,1,1,'d9a75d');p(14,6,1,1,'d9a75d');p(11,8,2,2,'665c60');p(10,11,1,1,'665c60');p(13,11,1,1,'665c60');
// 腰の革帯と、矢筒を加えて遠距離攻撃の敵だと分かるようにします。
p(8,22,8,2,'655043');p(10,22,2,1,'c39b55');p(3,11,2,9,'4b3b37');p(3,11,1,7,'946e49');p(3,8,1,4,'ddd3b4');
// 茶色い弓は体の右に置き、弦と握った手を別の色で示します。
p(19,9,2,3,'493730');p(21,12,1,3,'493730');p(22,15,1,7,'493730');p(21,22,1,3,'493730');p(19,25,2,2,'493730');p(20,11,1,3,'c18a4f');p(21,14,1,9,'a36e41');p(20,23,1,3,'c18a4f');p(19,11,1,15,'d6c6a1');p(15,17,5,2,'eee5ce');p(18,18,2,1,'b5ad95');
save(skeleton,'public/assets/world/skeleton-v2.png');
// 確認用画像は整数倍で拡大し、ドットの縁をぼかさずに並べます。
const preview=canvas(640,224);preview.rect(0,0,640,224,'30394a');
for(const [source,ox,oy,scale] of [[slime,24,42,3],[skeleton,462,12,3]])for(let y=0;y<source.h;y++)for(let x=0;x<source.w;x++){const i=(y*source.w+x)*4;if(source.pixels[i+3])preview.rect(ox+x*scale,oy+y*scale,scale,scale,source.pixels.subarray(i,i+3).toString('hex'));}
save(preview,'public/assets/world/enemy-textures-preview.png');

// 属性種は元ドットの輪郭と陰影を保ち、色だけを変えて見分けやすくします。
function variantImage(source,palette){const result=canvas(source.w,source.h);for(let y=0;y<source.h;y++)for(let x=0;x<source.w;x++){const i=(y*source.w+x)*4;if(!source.pixels[i+3])continue;const [r,g,b]=source.pixels.subarray(i,i+3),light=(r+g+b)/3;
  // 暗い輪郭・白い目・スケルトンの茶色い弓は残します。
  const preserve=light<48||light>232||source===skeleton&&r>g*1.15&&g>b*1.1;
  const color=preserve?[r,g,b]:palette.map(value=>Math.min(255,Math.round(value*(.45+light/200*.65)+Math.max(0,light-190)*.8)));result.rect(x,y,1,1,color.map(value=>value.toString(16).padStart(2,'0')).join(''));}return result;}
// 炎は濃い赤、毒は紫、ヒールはピンク。マップには触れずPNGだけを書き出します。
const enemyVariants=[['slime-poison',slime,[137,62,183]],['slime-fire',slime,[160,31,40]],['slime-heal',slime,[224,91,157]],['skeleton-poison',skeleton,[137,62,183]],['skeleton-fire',skeleton,[160,31,40]]].map(([name,source,palette])=>{const result=variantImage(source,palette);save(result,'public/assets/world/'+name+'.png');return result;});
// 色と足元を同時に確認できるよう、各種を整数倍で並べます。
const variantPreview=canvas(640,224);variantPreview.rect(0,0,640,224,'30394a');for(const [index,source]of enemyVariants.entries())for(let y=0;y<source.h;y++)for(let x=0;x<(index<3?32:source.w);x++){const i=(y*source.w+x)*4;if(source.pixels[i+3])variantPreview.rect(20+index*125+x*2,150-source.h*2+y*2,2,2,source.pixels.subarray(i,i+3).toString('hex'));}save(variantPreview,'public/assets/world/enemy-variants-preview.png');
// 新しい敵も整数のドットで描き、既存素材と同じ透明PNGにします。
function polygon(c,points,color){for(let y=0;y<c.h;y++)for(let x=0;x<c.w;x++){let inside=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const a=points[i],b=points[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])inside=!inside;}if(inside)c.rect(x,y,1,1,color);}}
// 4コマとも足元を固定し、胴体と翼の小さな上下動で息遣いを見せます。
function makeBeast(dragon){const sheet=canvas(256,64);for(let f=0;f<4;f++){const c=canvas(64,64),bob=[0,-1,0,1][f],r=(x,y,w,h,col)=>c.rect(x,y+bob,w,h,col),poly=(points,col)=>polygon(c,points.map(([x,y])=>[x,y+bob]),col);
 if(dragon){
  // 四足で低く構え、長い尾・首・顎・翼の輪郭でドラゴンらしさを出します。
  poly([[27,39],[14,42],[4,38],[1,31],[8,35],[18,33],[30,31]],'18292b');poly([[23,39],[12,39],[5,36],[4,34],[12,36],[25,34]],'648038');
  // 奥側の翼は暗くし、角ばった骨組みと薄い膜を分けます。
  poly([[25,33],[13,7],[27,15],[32,5],[39,23],[43,32]],'18292b');poly([[25,29],[17,12],[27,20],[32,10],[35,25],[39,29]],'788147');poly([[26,27],[20,15],[28,23],[32,14],[34,25]],'b6a967');
  poly([[23,31],[23,17],[10,3],[32,12],[43,28],[39,39]],'17282b');poly([[25,29],[25,18],[15,7],[30,15],[39,29],[36,35]],'64783d');poly([[27,25],[27,19],[21,12],[30,17],[36,27]],'c3ad6c');poly([[23,17],[10,3],[15,4],[27,16],[40,28],[38,30]],'8f9e55');
  // 奥の脚は影色にして、手前の脚と区別します。
  poly([[32,39],[40,40],[42,51],[48,54],[47,58],[36,58],[34,48]],'17282b');poly([[34,41],[38,43],[39,53],[44,55],[37,55]],'425e2f');
  // 胴体の上を明るく、腹側を金色にして鱗の厚みを見せます。
  poly([[14,34],[22,27],[36,28],[43,35],[43,47],[33,52],[20,48],[14,41]],'17282b');poly([[16,35],[23,29],[35,30],[40,36],[39,46],[32,49],[22,46],[17,41]],'547b32');poly([[18,34],[24,30],[33,31],[36,35],[24,35],[19,39]],'85a541');poly([[29,40],[39,36],[41,43],[34,49],[28,47]],'b6a05c');poly([[31,41],[39,39],[39,43],[34,46],[31,46]],'dec47b');
  // 後脚と前脚は爪の先まで描き、足元を全コマで揃えます。
  poly([[19,40],[27,42],[27,49],[23,54],[25,57],[24,61],[12,61],[11,58],[17,52],[17,46]],'17282b');poly([[20,42],[25,44],[24,49],[20,55],[22,58],[15,58],[20,51]],'71913a');r(17,44,3,7,'8ba84b');
  poly([[38,39],[45,40],[44,49],[49,53],[51,58],[48,61],[36,61],[34,58],[38,52]],'17282b');poly([[40,41],[43,43],[42,51],[47,55],[48,58],[38,58],[40,51]],'739039');r(39,43,2,8,'9eb254');
  // 太い首から突き出す顎を作り、白い角と鋭い目を読める位置に置きます。
  poly([[32,32],[33,24],[39,20],[48,23],[53,31],[62,34],[63,43],[56,49],[45,47],[39,40]],'17282b');poly([[35,31],[36,25],[41,23],[47,25],[51,33],[60,36],[60,42],[55,46],[47,44],[41,38]],'648c35');poly([[37,28],[40,25],[46,27],[49,32],[43,31]],'a3b94b');poly([[47,34],[54,33],[60,36],[60,39],[51,39]],'8baa42');
  poly([[36,26],[31,12],[36,16],[41,25]],'17282b');poly([[36,23],[33,15],[36,18],[39,25]],'eee9c9');poly([[46,26],[47,13],[50,17],[51,30]],'17282b');poly([[48,25],[48,17],[49,19],[50,27]],'d7d9b8');
  // 口は赤い奥行きと上下の牙を分け、目には青い反射を1ドットだけ置きます。
  poly([[46,39],[60,40],[59,45],[54,48],[46,44]],'1b222a');poly([[48,41],[59,42],[56,46],[52,45]],'a64437');r(49,41,2,3,'eee4bd');r(55,41,2,2,'eee4bd');r(53,45,2,2,'e6d9b4');r(58,36,2,2,'263a29');
  poly([[40,31],[46,32],[47,36],[42,36]],'e8e7b8');r(44,33,2,3,'20313a');r(44,33,1,1,'5e9ab3');r(39,30,7,2,'293e29');
  // 背中の棘・鱗の点・爪で、小さい画面でも質感を残します。
  poly([[18,32],[17,26],[22,29],[23,30]],'d1d2a2');poly([[25,29],[26,23],[30,29]],'e0dcaf');r(20,37,3,2,'45632d');r(26,37,3,2,'9aaf4e');r(24,41,2,2,'3c5c2d');r(33,33,2,2,'b0bd5c');
  for(const x of [13,18,22,37,42,47])r(x,59-bob,2,2,'eee5c2');
 }else{
  // ゴーレムは岩の塊を段差で組み、光る亀裂で普通の壁と区別します。
  for(const [x,y,w,h]of [[10,23,13,26],[42,23,13,26],[18,20,29,29],[21,6,22,18],[18,46,12,15],[36,46,12,15]]){r(x-1,y-1,w+2,h+2,'242d36');r(x,y,w,h,'677581');r(x+1,y+1,w-3,3,'9da6a7');r(x+w-4,y+4,4,h-4,'424e5c');}
  r(25,10,14,5,'9aa6a4');r(25,16,5,3,'67e0d5');r(35,16,5,3,'67e0d5');r(29,21,7,2,'303c47');r(30,27,3,12,'68d5cf');r(33,35,6,3,'68d5cf');r(27,29,3,3,'313e4c');r(19,38,8,2,'354451');r(42,31,8,2,'354451');r(12,40,5,3,'a2afab');r(45,41,6,3,'a2afab');r(17,58-bob,14,4,'303e4a');r(35,58-bob,14,4,'303e4a');
 }
 // 同じ大きさの枠へコピーし、切替時の位置ずれを防ぎます。
 for(let y=0;y<64;y++)for(let x=0;x<64;x++){const i=(y*64+x)*4;if(c.pixels[i+3])sheet.rect(f*64+x,y,1,1,c.pixels.subarray(i,i+3).toString('hex'));}}
 return sheet;}
const dragon=makeBeast(true),golem=makeBeast(false);save(dragon,'public/assets/world/dragon.png');save(golem,'public/assets/world/golem.png');
// 先頭コマを整数倍で並べて、素材の確認用画像を保存します。
const beastPreview=canvas(448,224);beastPreview.rect(0,0,448,224,'30394a');for(const [index,source]of [dragon,golem].entries())for(let y=0;y<64;y++)for(let x=0;x<64;x++){const i=(y*256+x)*4;if(source.pixels[i+3])beastPreview.rect(24+index*216+x*3,12+y*3,3,3,source.pixels.subarray(i,i+3).toString('hex'));}save(beastPreview,'public/assets/world/beasts-preview.png');
