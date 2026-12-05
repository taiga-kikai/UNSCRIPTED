// この設定は素材確認用の仮値です。ゲームの能力や戦闘ルールには影響しません。
const WALK_CONFIG = {
  frameSize: 96, bodyHeight: 60, groundY: 78, frameMs: 150,
  // 手は元画像の各コマ内の座標です。剣の持ち手をここへ合わせます。
  directions: [
    { id: 'down', label: '前', row: 0, angle: -28, behind: false, hands: [[123,180],[123,180],[120,180],[115,190]] },
    // 左向きでは右手が体の奥になるので、手前の左手へ剣を重ねません。
    { id: 'left', label: '左', row: 1, angle: -75, behind: true, hands: [[192,194],[195,195],[191,192],[193,192]], rightHands: [[39,55],[41,54],[40,55],[40,54]] },
    { id: 'right', label: '右', row: 2, angle: 75, behind: false, hands: [[130,202],[126,202],[126,202],[125,202]] },
    { id: 'up', label: '後ろ', row: 3, angle: 25, behind: true, hands: [[214,173],[214,175],[212,175],[214,177]] }
  ]
};

// 絵と接続位置をまとめるため、画面と自動確認で同じ処理を使います。
class WarriorWalk {
  // 読み込んだ元画像と、加工せず保存したままの素材を受け取ります。
  constructor(body, sword) {
    // 体と剣は別々の画像として保持します。
    this.body = body; this.sword = sword;
    // コマごとの透明でない範囲と、足元を合わせる倍率を調べます。
    this.frames = WALK_CONFIG.directions.map(direction => [0,1,2,3].map(column => this.measure(direction, column)));
    // 剣の余白を除いた範囲だけを表示に使います。
    this.swordBounds = WarriorWalk.bounds(sword, [0,0,sword.width,sword.height]);
    // 握る位置は柄の中央です。回転してもこの位置を動かしません。
    this.swordGrip = [0.5, 0.875];
  }
  // 画像読込の成功と失敗を待ち、空画像で先へ進まないようにします。
  static loadImage(path) {
    return new Promise((resolve,reject) => {
      // 新しい画像を用意し、読み込み完了時に呼び出し元へ渡します。
      const image = new Image(); image.onload = () => resolve(image);
      // 読み込み失敗は、確認画面に表示できるエラーへ変えます。
      image.onerror = () => reject(new Error(`画像を読み込めません: ${path}`)); image.src = path;
    });
  }
  // 透明でない画素を調べ、余白でコマの位置が揺れないようにします。
  static bounds(image, rect) {
    // 元画像の指定領域を、読み取り専用の小さな描画面へ写します。
    const [x,y,w,h] = rect, canvas = document.createElement('canvas'); canvas.width=w; canvas.height=h;
    // 画素の透明度だけを使うので、透明部分に残った色は無視します。
    const ctx=canvas.getContext('2d',{willReadFrequently:true}); ctx.drawImage(image,x,y,w,h,0,0,w,h);
    // 半透明の端や小さな生成ノイズを位置合わせの基準から除外します。
    const pixels=ctx.getImageData(0,0,w,h).data; let minX=w,minY=h,maxX=-1,maxY=-1;
    // 透明度が十分ある画素の最小・最大位置を探します。
    for(let py=0;py<h;py++) for(let px=0;px<w;px++) if(pixels[(py*w+px)*4+3]>=180){minX=Math.min(minX,px);minY=Math.min(minY,py);maxX=Math.max(maxX,px);maxY=Math.max(maxY,py);}
    // 空のコマを検出したら、壊れたまま表示しません。
    if(maxX<0) throw new Error('透明なコマが見つかりました');
    // 範囲を元画像上の座標で返します。
    return [x+minX,y+minY,maxX-minX+1,maxY-minY+1];
  }
  // 元画像を4行4列に分け、コマごとの表示位置を決めます。
  measure(direction,column) {
    // 割り切れない幅でも、境界を整数で揃えて隣のコマを混ぜません。
    const x=Math.round(column*this.body.width/4),y=Math.round(direction.row*this.body.height/4);
    // 右端と下端も同じ方法で求めます。
    const right=Math.round((column+1)*this.body.width/4),bottom=Math.round((direction.row+1)*this.body.height/4);
    // キャラ本体の範囲を調べ、共通の高さで表示します。
    const rect=WarriorWalk.bounds(this.body,[x,y,right-x,bottom-y]),scale=WALK_CONFIG.bodyHeight/rect[3];
    // 画面中央へ置き、最も下の靴底を共通の地面へ合わせます。
    const drawX=Math.round((WALK_CONFIG.frameSize-rect[2]*scale)/2),drawY=WALK_CONFIG.groundY-WALK_CONFIG.bodyHeight;
    // 手を元画像の座標から、96四方の表示座標へ変換します。
    const sourceHand=[x+direction.hands[column][0],y+direction.hands[column][1]];
    // 体と同じ倍率を使うので、体格を変えても持ち手が追従します。
    // 奥の右手を確認済みのコマはその座標を使い、それ以外は従来の変換で求めます。
    const hand=direction.rightHands?.[column]||[Math.round(drawX+(sourceHand[0]-rect[0])*scale),Math.round(drawY+(sourceHand[1]-rect[1])*scale)];
    // コマの情報をまとめて、描画時に毎回計算し直さないようにします。
    return {rect,scale,drawX,drawY,hand,sourceHand,column,direction:direction.id};
  }
  // 体だけを描く処理です。剣はここへ焼き込みません。
  drawBody(ctx,frame) {
    // 元画像の1コマを、足元を揃えた位置へ描きます。
    const [sx,sy,sw,sh]=frame.rect,dw=Math.round(sw*frame.scale); ctx.drawImage(this.body,sx,sy,sw,sh,frame.drawX,frame.drawY,dw,WALK_CONFIG.bodyHeight);
    // 前後コマの後半は下半身だけ左右を入れ替え、同じ足ばかり出る生成結果を補正します。
    if((frame.direction==='down'||frame.direction==='up')&&frame.column>=2){
      // 髪・顔・肩当てはそのままに、膝より下だけ別の描画面で処理します。
      const legStart=frame.drawY+42,local=document.createElement('canvas');local.width=96;local.height=96;
      // 左右反転は靴と膝下の範囲だけに限定します。
      const lctx=local.getContext('2d');lctx.imageSmoothingEnabled=false;lctx.translate(96,0);lctx.scale(-1,1);lctx.drawImage(this.body,sx,sy,sw,sh,frame.drawX,frame.drawY,dw,60);
      // 元の膝下を消し、反対の足が前へ出た描画へ置き換えます。
      ctx.clearRect(0,legStart,96,96-legStart);ctx.drawImage(local,0,legStart,96,96-legStart,0,legStart,96,96-legStart);
    }
  }
  // 接続位置の計算を独立させ、剣が手から離れないことを確認できるようにします。
  attachment(directionIndex,frameIndex,adjust={}) {
    // 指定されたコマと、方向ごとの前後関係を取り出します。
    const frame=this.frames[directionIndex][frameIndex],direction=WALK_CONFIG.directions[directionIndex];
    // 微調整は元データを書き換えず、この表示へだけ足します。
    return {hand:[frame.hand[0]+(adjust.x||0),frame.hand[1]+(adjust.y||0)],angle:(direction.angle+(adjust.angle||0))*Math.PI/180,behind:direction.behind};
  }
  // 柄の中央を手へ置いてから回すので、歩行中も剣が浮きません。
  drawSword(ctx,attach) {
    // 剣は縦42ピクセルを基準とし、元画像の縦横比は保ちます。
    const [sx,sy,sw,sh]=this.swordBounds,height=42,width=height*sw/sh;
    // 回転と移動を、この剣の描画の中だけに閉じ込めます。
    ctx.save();ctx.translate(...attach.hand);ctx.rotate(attach.angle);
    // 柄の中心を原点に合わせ、独立した剣の画像を描きます。
    ctx.drawImage(this.sword,sx,sy,sw,sh,-width*this.swordGrip[0],-height*this.swordGrip[1],width,height);ctx.restore();
  }
  // 1コマを描き、手・武器・足元の情報も確認用に返します。
  render(ctx,directionIndex,frameIndex,{equipped=true,guides=false,adjust={}}={}) {
    // 1コマ用の透明画面を使い、下半身補正が背景へ影響しないようにします。
    const tile=document.createElement('canvas');tile.width=96;tile.height=96;const tctx=tile.getContext('2d');tctx.imageSmoothingEnabled=false;
    // コマと剣の接続情報を取り出します。
    const frame=this.frames[directionIndex][frameIndex],attach=this.attachment(directionIndex,frameIndex,adjust);
    // まず体を描きます。上向きの剣は後で体の後ろへ合成します。
    this.drawBody(tctx,frame);
    // 上向きでは剣を体より奥へ、それ以外では体より手前へ置きます。
    if(equipped){tctx.globalCompositeOperation=attach.behind?'destination-over':'source-over';this.drawSword(tctx,attach);tctx.globalCompositeOperation='source-over';
      // 前向きと横向きでは拳を剣より前へ重ね、握った見た目にします。
      if(!attach.behind){const [hx,hy]=frame.sourceHand;tctx.drawImage(this.body,hx-9,hy-9,18,18,frame.hand[0]-2,frame.hand[1]-2,4,4);}
    }
    // 呼び出し元の描画面へ、透明な1コマを置きます。
    ctx.clearRect(0,0,96,96);ctx.imageSmoothingEnabled=false;ctx.drawImage(tile,0,0);
    // ガイドは素材には含めず、確認するときだけ表示します。
    if(guides){ctx.fillStyle='#73dfb4';ctx.fillRect(3,78,90,1);ctx.fillStyle='#ffd96c';ctx.fillRect(frame.hand[0]-2,frame.hand[1],5,1);ctx.fillRect(frame.hand[0],frame.hand[1]-2,1,5);}
    // 接続点と足元の数値を、自動確認にも使えるように返します。
    return {hand:frame.hand,grip:attach.hand,groundY:78,frame:frameIndex,direction:frame.direction};
  }
}
// 確認画面とスモークチェックから使えるよう、明示的に公開します。
globalThis.WarriorWalk=WarriorWalk;globalThis.WALK_CONFIG=WALK_CONFIG;
