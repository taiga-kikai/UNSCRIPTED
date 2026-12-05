// 座標は、マップ左上から右・下へ数えるピクセル位置です。
export type Point = { x: number; y: number };
// ゲームが使う部屋の情報を、Tiled固有の細部から切り離します。
export type Room = { width: number; height: number; tileSize: number; walls: Set<string>; player: Point; slimes: Point[] };
// 外部データが辞書型かどうかを確かめます。
function record(value: unknown): value is Record<string, unknown> { return typeof value === 'object' && value !== null && !Array.isArray(value); }
// 有限の数だけを座標として受け入れます。
function number(value: unknown): value is number { return typeof value === 'number' && Number.isFinite(value); }
// Tiledで保存したマップを検証し、壁・開始位置を読み取ります。
export function parseRoom(data: unknown): Room {
  // この試作は、固定サイズの直交マップだけに対応します。
  if (!record(data) || data.type !== 'map' || data.orientation !== 'orthogonal' || data.infinite !== false) throw Error('固定サイズ・直交のTiledマップを使ってください。');
  // 巨大な部屋や不正な寸法による処理停止を防ぎます。
  const { width, height, tilewidth, tileheight, layers, tilesets } = data;
  // タイルは床や壁を描く小さな正方形で、今回は32ピクセルです。
  if (!number(width) || !Number.isInteger(width) || width < 10 || width > 80 || !number(height) || !Number.isInteger(height) || height < 8 || height > 60 || tilewidth !== 32 || tileheight !== 32 || !Array.isArray(layers)) throw Error('マップは幅10〜80、高さ8〜60、タイル32×32で作ってください。');
  // 付属タイルセットと同じ名前・番号であることを確認します。
  if (!Array.isArray(tilesets) || tilesets.length !== 1 || !record(tilesets[0]) || tilesets[0].name !== 'training-tiles' || tilesets[0].firstgid !== 1 || tilesets[0].source) throw Error('埋め込みのtraining-tilesタイルセットを維持してください。');
  // 名前付きレイヤーを探し、重複や欠落は明示して止めます。
  const named = (name: string) => { const found = layers.filter(layer => record(layer) && layer.name === name); if (found.length !== 1 || !record(found[0])) throw Error(`レイヤー「${name}」を1つ置いてください。`); return found[0]; };
  // 歩ける場所には床を敷き、壁の下の床は空欄でも受け入れます。
  const ground = named('Ground'), wallLayer = named('Walls'), objects = named('Spawns');
  // 圧縮や無限マップを避け、JSONの数値配列だけを受け入れます。
  for (const [layer, name] of [[wallLayer, 'Walls'], [ground, 'Ground']] as const) {
    // レイヤー設定とマスの置き間違いを分けて案内します。
    if (layer.type !== 'tilelayer' || layer.width !== width || layer.height !== height || !Array.isArray(layer.data) || layer.data.length !== width * height || layer.offsetx || layer.offsety || layer.x || layer.y || layer.visible === false || (layer.opacity !== undefined && layer.opacity !== 1)) throw Error(`「${name}」のサイズ・表示ON・不透明度100%・位置ずれなしを確認してください。`);
    // 壁を先に検証し、正しい壁があるマスに限って床の空欄を許可します。
    const index = layer.data.findIndex((tile: unknown, cell: number) => !number(tile) || !Number.isInteger(tile) || !(name === 'Walls' ? tile === 0 || tile === 2 || tile >= 13 && tile <= 24 : tile === 1 || tile === 3 || tile === 4 || tile >= 5 && tile <= 12 || tile === 0 && (wallLayer.data as number[])[cell] !== 0));
    // 左上を横1・縦1とした位置と、具体的な直し方を表示します。
    if (index !== -1) throw Error(`「${name}」横${index % width + 1}・縦${Math.floor(index / width) + 1}：${name === 'Ground' ? (layer.data[index] === 0 ? '床が空欄です。床で埋めてください。' : '床以外の絵か反転タイルです。床（1段目の1・3・4枚目、または2・3段目）で塗り直してください。') : '壁以外の絵か反転タイルです。消すか、壁・障害物（1段目の2枚目、または4〜6段目）にしてください。'} Tiledの「マップ→床・壁の問題をチェック」で問題のマスを選択表示できます。`);
  }
  // 壁の座標を、素早く探せる文字列の集合へ変えます。
  const walls = new Set<string>(); (wallLayer.data as number[]).forEach((gid, index) => { if (gid !== 0) walls.add(`${index % width},${Math.floor(index / width)}`); });
  // 出現位置は点オブジェクトで置きます。
  if (objects.type !== 'objectgroup' || !Array.isArray(objects.objects) || objects.offsetx || objects.offsety || objects.x || objects.y || objects.visible === false) throw Error('「Spawns」は表示中・オフセットなしのオブジェクトレイヤーにしてください。');
  // 開始地点と敵を別々に集めます。
  const players: Point[] = [], slimes: Point[] = [];
  // 名前を確認し、意図しない敵や位置を黙って無視しないようにします。
  for (const object of objects.objects) {
    // pointはTiledの「点を挿入」で作られる目印です。
    if (!record(object) || object.point !== true || !number(object.x) || !number(object.y) || !['player', 'slime'].includes(String(object.name))) throw Error('Spawnsには名前がplayerかslimeの点を置いてください。');
    // 端から1マス以上離すと、キャラが画面外へはみ出しません。
    const point = { x: object.x, y: object.y };
    // 壁の中や直近に出現しないよう、半径16の範囲を確認します。
    if (point.x < 32 || point.y < 32 || point.x > (width - 1) * 32 || point.y > (height - 1) * 32 || !canStand({ width, height, tileSize: 32, walls } as Room, point.x, point.y, 16)) throw Error('出現位置は壁・マップ端から離れた床へ置いてください。');
    // 名前ごとの配列へ登録します。
    (object.name === 'player' ? players : slimes).push(point);
  }
  // 戦闘を成立させ、処理量を抑えるための制限です。
  if (players.length !== 1 || slimes.length > 20) throw Error('playerを1点、slimeを0〜20点置いてください。敵は0点でも時間経過で出現します。');
  // 出現直後の重なりを防ぎます。
  const all = [...players, ...slimes]; for (let a = 0; a < all.length; a++) for (let b = a + 1; b < all.length; b++) if (Math.hypot(all[a].x - all[b].x, all[a].y - all[b].y) < 34) throw Error('出現位置同士を34ピクセル以上離してください。');
  // 表示側と戦闘側で同じ部屋を共有します。
  return { width, height, tileSize: 32, walls, player: players[0], slimes };
}
// 足元の四角い当たり判定が床の上に収まるかを調べます。
export function canStand(room: Room, x: number, y: number, radius: number): boolean {
  // マップの外は壁として扱います。
  if (x - radius < 0 || y - radius < 0 || x + radius >= room.width * room.tileSize || y + radius >= room.height * room.tileSize) return false;
  // 足元がまたがる全タイルを確認します。
  for (let row = Math.floor((y - radius) / room.tileSize); row <= Math.floor((y + radius) / room.tileSize); row++) for (let col = Math.floor((x - radius) / room.tileSize); col <= Math.floor((x + radius) / room.tileSize); col++) if (room.walls.has(`${col},${row}`)) return false;
  // 壁がなければ移動できます。
  return true;
}
// 剣が壁の向こうの敵へ届かないよう、線分に壁がないか調べます。
export function lineClear(room: Room, from: Point, to: Point): boolean {
  // 4ピクセル刻みで調べ、細い壁も飛び越えません。
  const steps = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / 4));
  // 始点から終点の床を順番に確認します。
  for (let index = 0; index <= steps; index++) if (!canStand(room, from.x + (to.x - from.x) * index / steps, from.y + (to.y - from.y) * index / steps, 0)) return false;
  // 途中に壁がなければ攻撃が通ります。
  return true;
}
