// 白と金の会場を、Tiledで編集できる32ピクセルのタイルから作ります。
const fs = require('node:fs'), sharp = require('sharp');
// 既存マップを上書きせず、専用ファイルへ保存します。
const path = require('node:path'), root = path.resolve(__dirname, '..'), out = path.join(root, 'public/assets/world');
// 現在のゲームで床として使える番号を、中央の紋章にも使います。
const floorIds = [3,4,5,6,7,8,9,10,11,12,25,26,27,28,29,30,31,32,41,42,43,44,45,46,47,48,57,58,59,60,61,62,63,64,73,74];
// 小さい画像をそのまま拡大して、輪郭をドット絵にそろえます。
const svg = (body, w = 32, h = 32) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" shape-rendering="crispEdges">${body}</svg>`);
// 床の目地と控えめな石目を描き、攻撃予告より目立たない色にします。
const marble = '<rect width="32" height="32" fill="#dedfdc"/><path d="M0 0H32M0 0V32" stroke="#b8c4cb"/><path d="M5 8h9l4 3h9M9 25h8l3-2h7" stroke="#d1d8d9" fill="none"/><path d="M1 31h30" stroke="#eef0e8"/>';
// 紋章は床へ直接描くため、中央にも障害物はできません。
const seal = svg(`<rect width="192" height="192" fill="#dedfdc"/><path d="M0 32H192M0 64H192M0 96H192M0 128H192M0 160H192M32 0V192M64 0V192M96 0V192M128 0V192M160 0V192" stroke="#c9d1d1"/><g stroke="#af8d43" fill="none" stroke-width="2"><circle cx="96" cy="96" r="86"/><circle cx="96" cy="96" r="77"/><circle cx="96" cy="96" r="47"/><path d="M96 17L113 79L175 96L113 113L96 175L79 113L17 96L79 79Z"/><path d="M42 42L150 150M150 42L42 150"/></g><path d="M96 77L115 96L96 115L77 96Z" fill="#c6aa63"/>`, 192, 192);
// 作成処理を順に待ち、完成前の画像をマップへ登録しません。
async function build() {
  // 手編集済みのマップがあれば、画像を作り直す前に止めます。
  if (fs.existsSync(path.join(root, 'public/maps/boss-sanctuary.tmj'))) throw Error('既存の会場を守るため、再生成を停止しました。');
  // 既存の共通セットと同じ88枠を確保します。空いた枠も白床で編集できます。
  const tiles = Array.from({ length: 88 }, () => svg(marble));
  // 外周の雲は通れないマスに置き、落下や見えない穴を作りません。
  const cloud = '<rect width="32" height="32" fill="#8eaabb"/><path d="M0 13h7V9h12v4h13v19H0Z" fill="#b4c8d2"/><path d="M0 25h13v-5h13v4h6v8H0Z" fill="#d3dfe1"/>';
  // 壁番号2と13は雲、14は外周の金縁、15は遠景の柱です。
  tiles[1] = svg(cloud); tiles[12] = svg(cloud); tiles[13] = svg('<rect width="32" height="32" fill="#afbfc7"/><rect x="2" y="2" width="28" height="28" fill="#e2dfd1"/><rect x="5" y="5" width="22" height="22" fill="none" stroke="#b39758" stroke-width="2"/>');
  // 柱は必ず会場の外へ配置します。
  tiles[14] = svg(cloud + '<path d="M8 1h16v5H8ZM10 6h12v21H10ZM7 27h18v5H7Z" fill="#eee9da"/><path d="M13 7v19M19 7v19" stroke="#c0bda9"/><path d="M8 3h16M8 29h17" stroke="#b39758"/>');
  // 紋章を36枚へ分け、Tiledで並べ直せるようにします。
  for (let i = 0; i < 36; i++) tiles[floorIds[i] - 1] = await sharp(seal).extract({ left: i % 6 * 32, top: Math.floor(i / 6) * 32, width: 32, height: 32 }).png().toBuffer();
  // 会場を囲む歩ける金のラインは、中央紋章と別の床番号にします。
  tiles[74] = svg(marble + '<path d="M3 0V32M28 0V32" stroke="#baa368"/>'); tiles[75] = svg(marble + '<path d="M0 3H32M0 28H32" stroke="#baa368"/>');
  // 8列のタイル画像を保存します。
  await sharp({ create: { width: 256, height: 352, channels: 4, background: '#dedfdc' } }).composite(tiles.map((input, i) => ({ input, left: i % 8 * 32, top: Math.floor(i / 8) * 32 }))).png().toFile(path.join(out, 'sanctuary-tiles.png'));
  // マップ寸法は仮に40×30、歩ける会場は32×22マスにします。
  const width = 40, height = 30, ground = Array(width * height).fill(0), walls = Array(width * height).fill(2);
  // 会場内は床だけにして、すべてのマスをつなげます。
  for (let y = 4; y <= 25; y++) for (let x = 4; x <= 35; x++) { ground[y * width + x] = x === 4 || x === 35 ? 75 : y === 4 || y === 25 ? 76 : 1; walls[y * width + x] = 0; }
  // 紋章を会場の中心へ敷きます。
  for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) ground[(12 + y) * width + 17 + x] = floorIds[y * 6 + x];
  // 縁石は会場の外側に限り、通行できる範囲が見て分かるようにします。
  for (let x = 3; x <= 36; x++) { walls[3 * width + x] = 14; walls[26 * width + x] = 14; }
  // 左右の縁と、さらに外にある遠景の柱を配置します。
  for (let y = 3; y <= 26; y++) { walls[y * width + 3] = 14; walls[y * width + 36] = 14; if (y % 5 === 0) { walls[y * width + 1] = 15; walls[y * width + 38] = 15; } }
  // 階段登録やTiledの基本設定は既存ファイルから受け継ぎ、地形はコピーしません。
  const template = JSON.parse(fs.readFileSync(path.join(root, 'public/maps/void-realm-base.tmj'), 'utf8'));
  // この会場専用のタイル画像と、用途が分かる名前を埋め込みます。
  const tileset = { ...template.tilesets[0], image: '../assets/world/sanctuary-tiles.png', imagewidth: 256, imageheight: 352, columns: 8, tilecount: 88, tiles: tiles.map((_, i) => ({ id: i, properties: [{ name: '名前', type: 'string', value: i === 0 ? '白い大理石' : i === 1 || i === 12 ? '雲海（通行不可）' : i === 13 ? '外周の縁石' : i === 14 ? '会場外の柱' : floorIds.includes(i + 1) ? `中央紋章${floorIds.indexOf(i + 1) + 1}` : '天空神殿の床' }] })) };
  // playerは南側、BossMarkers/godは将来のボス位置の目安です。敵はまだ出しません。
  const map = { ...template, width, height, nextlayerid: 5, nextobjectid: 3, properties: [{ name: 'randomSpawns', type: 'bool', value: false }], layers: [{ id: 1, name: 'Ground', type: 'tilelayer', width, height, x: 0, y: 0, visible: true, opacity: 1, data: ground }, { id: 2, name: 'Walls', type: 'tilelayer', width, height, x: 0, y: 0, visible: true, opacity: 1, data: walls }, { id: 3, name: 'Spawns', type: 'objectgroup', visible: true, opacity: 1, x: 0, y: 0, objects: [{ id: 1, name: 'player', point: true, x: 640, y: 720 }] }, { id: 4, name: 'BossMarkers', type: 'objectgroup', visible: true, opacity: 1, x: 0, y: 0, objects: [{ id: 2, name: 'god', point: true, x: 640, y: 336 }] }], tilesets: [tileset, template.tilesets[1]] };
  // 編集した後のマップを誤って上書きしないよう、既存ファイルがあれば停止します。
  const destination = path.join(root, 'public/maps/boss-sanctuary.tmj'); if (fs.existsSync(destination)) throw Error('boss-sanctuary.tmjは既にあります。手編集を守るため上書きしません。');
  // Tiledでそのまま開けるJSON形式で保存します。
  fs.writeFileSync(destination, JSON.stringify(map, null, 2) + '\n');
  // ゲームと同じタイルを並べた全景画像も保存します。
  const rendered = await Promise.all(tiles.map(input => sharp(input).png().toBuffer()));
  // 確認画像は壁を優先し、実際の見え方と一致させます。
  await sharp({ create: { width: width * 32, height: height * 32, channels: 4, background: '#8eaabb' } }).composite(ground.map((gid, i) => ({ input: rendered[(walls[i] || gid) - 1], left: i % width * 32, top: Math.floor(i / width) * 32 }))).png().toFile(path.join(out, 'boss-sanctuary-overview.png'));
}
// 失敗した場合は理由を表示し、成功扱いで終了しません。
build().catch(error => { console.error(error); process.exitCode = 1; });
