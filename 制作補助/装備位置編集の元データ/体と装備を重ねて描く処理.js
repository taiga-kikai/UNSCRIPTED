// 3職で同じ合成処理を使い、武器が歩行中の手に追従するようにします。
class WalkSprite {
  // 体・装備の画像と、コマ別の接続データを受け取ります。
  constructor(body, gear, metadata, secondary=null) { this.body=body; this.gear=gear; this.metadata=metadata; this.secondary=secondary; }
  // 読み込みの成功と失敗を、呼び出し元が待てる形にします。
  static image(url) { return new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>reject(new Error(`画像を読めません: ${url}`));image.src=url;}); }
  // 1コマを、背景なしで描きます。
  render(ctx,row,col,{equipped=true,guides=false,guideSlot=0}={}) {
    // 画像の範囲と手の位置は、生成時に保存した同じデータを使います。
    const frame=this.metadata.frames[row][col],direction={...this.metadata.directions[row],...frame.display};
    // 体の奥へ完全に隠れる向きは、装備中でも武器だけ描かず、不自然な突き出しを防ぎます。
    const showGear=equipped&&!direction.hideGear;
    // 二刀流の短剣や騎士の盾を、主武器とは独立した手と設定で描きます。
    const extra=frame.secondary,extraDirection=extra?{...this.metadata.secondary.directions[row],...extra.display}:null;
    // 副装備も握り位置を中心に回し、非表示設定を尊重します。
    const drawExtra=()=>{if(!equipped||!extra||!this.secondary||extraDirection.hideGear)return;ctx.save();ctx.translate(...extra.hand);ctx.rotate((extra.gearAngle??extraDirection.angle)*Math.PI/180);ctx.scale(extraDirection.flipX?-1:1,1);ctx.drawImage(this.secondary,-this.metadata.secondary.gearGrip[0],-this.metadata.secondary.gearGrip[1]);ctx.restore();};
    // 前の絵を消し、ドットをぼかさないようにします。
    ctx.clearRect(0,0,96,96);ctx.imageSmoothingEnabled=false;
    // 武器を描く小さな関数です。持ち手を回転の中心にします。
    const drawGear=()=>{
      // 装備画像は64四方の別PNGで、握る座標も別データです。
      const grip=this.metadata.gearGrip||this.metadata.swordGrip;
      // 体の向きによって、弓などの左右を切り替えます。
      // コマ別の手首の角度があれば優先し、腕が同じ位置でも杖を歩行に合わせて揺らします。
      ctx.save();ctx.translate(...frame.hand);ctx.rotate((frame.gearAngle??direction.angle)*Math.PI/180);ctx.scale(direction.flipX?-1:1,1);
      // 持ち手と手が同じ場所になるように置きます。
      ctx.drawImage(this.gear,-grip[0],-grip[1]);ctx.restore();
    };
    // 後ろ向きで体の奥にある装備を、先に描きます。
    if(showGear&&direction.behind)drawGear();
    // 体の奥にある副装備を先に置きます。
    if(extraDirection?.behind)drawExtra();
    // 均一な96四方へ整えた体の1コマを描きます。
    ctx.drawImage(this.body,...frame.source,0,0,96,96);
    // 手前に持つ装備を重ねます。
    if(showGear&&!direction.behind){
      // 体と武器は別画像のままなので、装備の差し替えが可能です。
      drawGear();
      // 拳の小さな領域を前へ重ね、握っている見た目にします。
      const [x,y]=frame.hand;ctx.drawImage(this.body,frame.source[0]+x-2,frame.source[1]+y-2,4,4,x-2,y-2,4,4);
    }
    // 手前の副装備を描き、拳を重ねて握った姿にします。
    if(extraDirection&&!extraDirection.behind){drawExtra();if(equipped&&!extraDirection.hideGear){const [x,y]=extra.hand;ctx.drawImage(this.body,frame.source[0]+x-2,frame.source[1]+y-2,4,4,x-2,y-2,4,4);}}
    // 目印は確認時だけに描き、保存素材へは含めません。
    // 副装備の編集中は、黄色の目印も盾・左の短剣の手へ合わせます。
    if(guides){const hand=guideSlot===1&&extra?extra.hand:frame.hand;ctx.fillStyle='#73dfb4';ctx.fillRect(2,78,92,1);ctx.fillStyle='#ffdc76';ctx.fillRect(hand[0]-2,hand[1],5,1);ctx.fillRect(hand[0],hand[1]-2,1,5);}
    // 実際の接続座標を確認コードへ返します。
    return {hand:frame.hand,grip:frame.hand,groundY:this.metadata.groundY};
  }
}
// 確認画面と画像の検証コードから、同じクラスを利用します。
globalThis.WalkSprite=WalkSprite;
