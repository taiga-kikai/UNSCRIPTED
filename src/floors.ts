// 洞窟・草原・天空神殿の固定順にし、ボス本体とランダム抽選は後の工程にします。
export const floors = [{ key: 'room-cave', file: 'training-room.tmj', label: '第1層・洞窟', tiles: 'tiles' }, { key: 'room-grassland', file: 'grassland-base.tmj', label: '第2層・草原', tiles: 'tiles' }, { key: 'room-sanctuary', file: 'boss-sanctuary.tmj', label: 'ボス会場・天空神殿', tiles: 'sanctuary-tiles' }] as const;
// 同じ階段に立ち続けている間、確認を繰り返さないための判定です。
export function stairCell(room: { tileSize: number; stairs?: { x: number; y: number }[] }, point: { x: number; y: number }): string | undefined {
  // 足元と階段が同じマスに入ったか比較します。
  const col = Math.floor(point.x / room.tileSize), row = Math.floor(point.y / room.tileSize);
  // 階段のないマップでは何も起こしません。
  return room.stairs?.some(stair => Math.floor(stair.x / room.tileSize) === col && Math.floor(stair.y / room.tileSize) === row) ? `${col},${row}` : undefined;
}
