// 共通タイルの番号を、Tiledのマップと同じ1始まりで判定します。
export function isFloorTile(gid: number): boolean {
  // 従来の床を維持し、新しい4テーマは各16枚の先頭8枚を床にします。
  return gid === 89 || gid === 1 || gid >= 3 && gid <= 12 || gid >= 25 && gid <= 88 && (gid - 25) % 16 < 8;
}
// 壁・障害物・黒タイルを、床とは別のレイヤーへ案内します。
export function isWallTile(gid: number): boolean {
  // 新しい4テーマは各16枚の後半8枚が通れない絵です。
  return gid === 2 || gid >= 13 && gid <= 24 || gid >= 25 && gid <= 88 && (gid - 25) % 16 >= 8;
}
