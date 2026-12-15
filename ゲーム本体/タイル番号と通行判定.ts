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
