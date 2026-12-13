// ファイルの役割：階層の順序と階段の位置判定を定義します。詳しい場所の案内は FILE_GUIDE.md。
// 洞窟→草原→異界（仮の第3層）→天空神殿の順で進みます。
export const floors = [{ key: 'room-cave', file: 'training-room.tmj', label: '第1層・洞窟', tiles: 'tiles' }, { key: 'room-grassland', file: 'grassland-base.tmj', label: '第2層・草原', tiles: 'tiles' }, { key: 'room-void', file: 'void-realm-base.tmj', label: '第3層・異界', tiles: 'tiles' }, { key: 'room-sanctuary', file: 'boss-sanctuary.tmj', label: 'ボス会場・天空神殿', tiles: 'sanctuary-tiles' },{key:'room-after-town',file:'afterstory-town.tmj',label:'裏ボス・薄明の外縁街',tiles:'tiles'},{key:'room-after-lake',file:'afterstory-lake.tmj',label:'裏ボス・星映しの湖畔',tiles:'tiles'},{key:'room-after-garden',file:'afterstory-garden.tmj',label:'裏ボス・忘却の花園',tiles:'tiles'}] as const;
// 同じ階段に立ち続けている間、確認を繰り返さないための判定です。
export function stairCell(room: { tileSize: number; stairs?: { x: number; y: number }[] }, point: { x: number; y: number }): string | undefined {
  // 足元と階段が同じマスに入ったか比較します。
  const col = Math.floor(point.x / room.tileSize), row = Math.floor(point.y / room.tileSize);
  // 階段のないマップでは何も起こしません。
  return room.stairs?.some(stair => Math.floor(stair.x / room.tileSize) === col && Math.floor(stair.y / room.tileSize) === row) ? `${col},${row}` : undefined;
}
