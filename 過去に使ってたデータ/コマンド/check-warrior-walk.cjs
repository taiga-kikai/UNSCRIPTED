// ブラウザーと同じ描画処理を使い、実画像の接続と歩行コマを確認します。
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
// 描画ライブラリーは端末に用意されたランタイムから読み込みます。
const {createCanvas,loadImage}=require('@napi-rs/canvas');
// 動く確認画像の書き出しに、端末内の画像エンコーダーを使います。
const sharp=require('sharp');
// 確認対象を、今回作成した歩行素材のフォルダーに限定します。
const root=path.resolve(__dirname,'../public/assets/characters/warrior/walk-v1');
// ブラウザーの小さな描画面を、画像出力可能な描画面で置き換えます。
const sandbox={document:{createElement:()=>createCanvas(96,96)},console};
// コードを隔離した実行環境へ読み込み、実際の画像処理だけを動かします。
vm.createContext(sandbox);vm.runInContext(fs.readFileSync(path.join(root,'animation.js'),'utf8'),sandbox);
// 失敗した確認を、成功と表示しないための入口です。
async function main(){
 // 加工前の体と剣を別画像として読み込みます。
 const body=await loadImage(path.join(root,'body-walk-source.png')),sword=await loadImage(path.join(root,'sword-source.png'));
 // 本番の確認画面と同じモデルを用意します。
 const model=new sandbox.WarriorWalk(body,sword),sheet=createCanvas(768,768),ctx=sheet.getContext('2d');ctx.imageSmoothingEnabled=false;
 // 見比べやすい背景だけを、確認用の画像へ敷きます。
 ctx.fillStyle='#334157';ctx.fillRect(0,0,768,768);
 // コマ数・接続点・透明度・描画の欠けを調べた結果をまとめます。
 const results=[];let framesChecked=0;
 // 全方向・全コマを一つずつ調べます。
 for(let direction=0;direction<4;direction++){
  // 異なる歩行コマになっているか、下半身の画素も比較します。
  const legSignatures=[];
  // 各方向に必要な4コマを検証します。
  for(let frame=0;frame<4;frame++){
   // 透明なコマへ、体と剣を実際に描きます。
   const tile=createCanvas(96,96),tc=tile.getContext('2d'),result=model.render(tc,direction,frame);
   // 剣の持ち手は、数値上も手の中心と一致している必要があります。
   assert.equal(result.hand[0],result.grip[0]);assert.equal(result.hand[1],result.grip[1]);assert.equal(result.groundY,78);
   // 別装備の表示を切ったときにも、体だけで正常に描けるか確認します。
   const bare=createCanvas(96,96);model.render(bare.getContext('2d'),direction,frame,{equipped:false});
   // 全方向で下半身が変化していることを、画素の内容から調べます。
   legSignatures.push(Buffer.from(bare.getContext('2d').getImageData(0,60,96,20).data).toString('base64'));
   // キャラが表示枠の端へはみ出していないか透明度を調べます。
   const data=tc.getImageData(0,0,96,96).data;
   // 上下左右の端が透明なら、剣先や靴が枠で切れていません。
   for(let n=0;n<96;n++){for(const [x,y]of [[n,0],[n,95],[0,n],[95,n]])assert.equal(data[(y*96+x)*4+3],0,`Clipped: ${direction}/${frame}`);}
   // 合成と装備なしが違うことを調べ、剣が描かれていると確認します。
   assert.notEqual(Buffer.from(data).toString('base64'),Buffer.from(bare.getContext('2d').getImageData(0,0,96,96).data).toString('base64'));
   // 生成したコマを2倍表示で一覧へ並べます。
   ctx.drawImage(tile,frame*192,direction*192,192,192);framesChecked++;
  }
  // 4枚が同一の静止画でないことと、左右の接地コマが違うことを確認します。
  assert.ok(new Set(legSignatures).size>=3);assert.notEqual(legSignatures[0],legSignatures[2]);
  // 方向名と確認済みのコマ数を残します。
  results.push({direction:sandbox.WALK_CONFIG.directions[direction].id,frames:4,attachmentError:0,distinctLegFrames:new Set(legSignatures).size});
 }
 // 人が目視できる合成一覧を保存します。元画像は変更しません。
 fs.writeFileSync(path.join(root,'walk-contact-sheet.png'),sheet.toBuffer('image/png'));
 // 体だけの16コマも、ゲームがそのまま読める均一な枠へ書き出します。
 const bodySheet=createCanvas(384,384),bc=bodySheet.getContext('2d');
 // 各コマの顔や肩は反転せず、描画処理と同じ補正済みの体を使います。
 for(let row=0;row<4;row++)for(let col=0;col<4;col++){const tile=createCanvas(96,96);model.render(tile.getContext('2d'),row,col,{equipped:false});bc.drawImage(tile,col*96,row*96);}
 // 背景と武器を含まない、透明PNGとして保存します。
 fs.writeFileSync(path.join(root,'body-walk.png'),bodySheet.toBuffer('image/png'));
 // 剣も別画像へ書き出し、装備を差し替えられる構成を保ちます。
 const swordTile=createCanvas(64,64),sc=swordTile.getContext('2d'),[sx,sy,sw,sh]=model.swordBounds,swordWidth=42*sw/sh;sc.imageSmoothingEnabled=false;
 // 縦42ピクセルの剣を、64四方の中央に配置します。
 sc.drawImage(sword,sx,sy,sw,sh,32-swordWidth/2,10,swordWidth,42);
 // 武器レイヤーを体とは独立した透明PNGへ保存します。
 fs.writeFileSync(path.join(root,'sword-layer.png'),swordTile.toBuffer('image/png'));
 // 4方向を同時に見られる、4コマの動く確認画像も作ります。
 const pages=[];
 // 1周分だけを書き出し、GIF側で繰り返すようにします。
 for(let frame=0;frame<4;frame++){
  // 2行2列の比較画面を、96ピクセルの絵を2倍にして描きます。
  const page=createCanvas(384,384),pc=page.getContext('2d');pc.imageSmoothingEnabled=false;pc.fillStyle='#334157';pc.fillRect(0,0,384,384);
  // 前・左・右・後ろの順で、足元を同じ位置に揃えます。
  for(let direction=0;direction<4;direction++){const tile=createCanvas(96,96);model.render(tile.getContext('2d'),direction,frame);pc.drawImage(tile,(direction%2)*192,Math.floor(direction/2)*192,192,192);}
  // 各時刻の画像を、動画の1コマとして残します。
  pages.push(Buffer.from(pc.getImageData(0,0,384,384).data));
 }
 // 生の画素をコマ単位で渡し、歩行と同じ速さのGIFへ保存します。
 await sharp(Buffer.concat(pages),{raw:{width:384,height:384*4,channels:4,pageHeight:384}}).gif({delay:[150,150,150,150],loop:0}).toFile(path.join(root,'walk-preview.gif'));
 // 接続座標の一覧を、将来のPhaser移植用のJSONとして残します。
 fs.writeFileSync(path.join(root,'frame-metadata.json'),JSON.stringify({status:'prototype',bodyFile:'body-walk.png',swordFile:'sword-layer.png',frameSize:96,bodyHeight:60,groundY:78,frameMs:150,swordGrip:[32,10+42*model.swordGrip[1]],directions:sandbox.WALK_CONFIG.directions.map(({id,row,angle,behind})=>({id,row,angle,behind})),frames:model.frames.map((row,rowIndex)=>row.map((frame,column)=>({source:[column*96,rowIndex*96,96,96],hand:frame.hand}))),sourceFrames:model.frames},null,2));
 // 実行した確認だけを結果ファイルと画面に出します。
 const report={framesChecked,checks:results,browserUI:'not yet verified',generatedAt:new Date().toISOString()};fs.writeFileSync(path.join(root,'verification.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
}
// 例外があれば失敗として終了し、見落としを防ぎます。
main().catch(error=>{console.error(error);process.exitCode=1;});
