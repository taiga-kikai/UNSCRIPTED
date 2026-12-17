// ファイルの役割：Tiledのタイル番号と通行判定を対応づけします。詳しい場所の案内は 編集したい目的から探す案内.md。
// 共通タイルの番号を、Tiledのマップと同じ1始まりで判定します。
export function isFloorTile(gid: number): boolean {
  // 従来の床を維持し、新しい4テーマは各16枚の先頭8枚を床にします。
  return isChestTile(gid) || gid === 89 || gid === 20 || gid === 1 || gid >= 3 && gid <= 12 || gid >= 25 && gid <= 88 && (gid - 25) % 16 < 8;
}
// 既存の海中・草原・異界の宝箱を、床の上に置ける調べ物として認識します。
export function isChestTile(gid: number): boolean { return gid === 20 || gid === 56 || gid === 72 || gid === 88; }
// 壁・障害物・黒タイルを、床とは別のレイヤーへ案内します。
export function isWallTile(gid: number): boolean {
  // 新しい4テーマは各16枚の後半8枚が通れない絵です。
  return gid === 2 || gid >= 13 && gid <= 24 || gid >= 25 && gid <= 88 && (gid - 25) % 16 >= 8;
}

// 宝箱の絵を取り除くときは、周囲の床を使って背景の四角い継ぎ目を防ぎます。
export function chestFloorTile(chestGid:number,read:(dx:number,dy:number)=>number|undefined):number{
  // 近い範囲から調べ、床のないマップ端や宝箱が並ぶ場所でも安全に選びます。
  for(let distance=1;distance<=3;distance++){
    const counts=new Map<number,number>();
    for(let dy=-distance;dy<=distance;dy++)for(let dx=-distance;dx<=distance;dx++){
      if(Math.abs(dx)+Math.abs(dy)!==distance)continue;
      const gid=read(dx,dy);
      // 宝箱・階段・壁を床の代わりに複製しないよう除外します。
      if(gid!==undefined&&isFloorTile(gid)&&!isChestTile(gid)&&gid!==89)counts.set(gid,(counts.get(gid)??0)+1);
    }
    // 同じ距離では最も多い床を選び、少数の飾りより通路の地面を優先します。
    if(counts.size)return [...counts].sort((a,b)=>b[1]-a[1])[0][0];
  }
  // 周囲が空でも、洞窟は石床に戻します。従来の緑の床1番には固定しません。
  return chestGid===56?41:chestGid===72?57:chestGid===88?73:5;
}
