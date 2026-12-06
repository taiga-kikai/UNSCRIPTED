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

