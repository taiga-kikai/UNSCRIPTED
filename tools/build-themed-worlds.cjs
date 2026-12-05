// 4テーマの原画から共通タイルと編集用マップを作ります。画像生成は行いません。
const fs = require('node:fs'), path = require('node:path'), sharp = require('sharp');
// 入出力をプロジェクト内に限定します。
const root = path.resolve(__dirname, '..'), world = path.join(root, 'public/assets/world'), maps = path.join(root, 'public/maps');
// 各テーマは、床8枚・通れない壁や飾り8枚の順です。
const themes = [
  // 火山は黒い岩と暖色の溶岩で、洞窟とは色を分けます。
  { id: 'volcano', name: '火山', labels: ['玄武岩の床', '溶岩の筋がある床', '灰の床', '赤い小石床', '黒曜石の床', '焼けたレンガ床', '赤い岩床', '石片の灰床', '玄武岩の壁', '溶岩の筋がある壁', '焼けたレンガ壁', '溶岩の滝', '溶岩だまり', '尖った黒岩', '赤い結晶', '古代の炉'], route: [[10, 48], [25, 44], [25, 28], [48, 28], [48, 12], [68, 12]], chambers: [[10, 48, 8, 7], [25, 28, 11, 8], [48, 12, 10, 7], [68, 12, 8, 7]], passage: 3 },
  // 海中は広めの遺跡の部屋と、水色の通路をつなぎます。
  { id: 'undersea', name: '海中', labels: ['青い石床', '海底の砂', '青緑のモザイク床', '海藻の石床', '貝殻の砂床', 'ひび割れた青石床', '暗い青石床', '風化したタイル床', '水没した石壁', '海藻の壁', 'サンゴの壁', '海の遺跡壁', '桃色のサンゴ', '青いサンゴ', '貝殻の大岩', '海中の宝箱'], route: [[10, 48], [10, 28], [38, 28], [38, 12], [68, 12]], chambers: [[10, 48, 8, 7], [10, 28, 8, 8], [38, 28, 14, 10], [68, 12, 9, 8]], passage: 4 },
  // 草原は壁で埋めず、広い草地に道と少数の障害物を置きます。
  { id: 'grassland', name: '草原', labels: ['濃い草地', '明るい草地', '土の道', '小石の道', '黄色い花の草地', '青い花の草地', '苔の石道', '古いレンガ床', '古い石壁', '苔の石壁', '木の柵', '生け垣', '木', '茂み', '丸い岩', '草原の宝箱'], route: [[10, 48], [28, 40], [48, 30], [68, 12]], chambers: [], passage: 3 },
  // 異界は独自の紫色の遺跡として作り、島状の部屋を細い道でつなぎます。
  { id: 'void-realm', name: '異界', labels: ['月石の床', '薄紫の石床', '紫の玄武岩床', '白い遺跡の床', 'ひび割れた月石床', '紫のルーン床', '星粒の暗い床', '古代の幾何学床', '黒曜石の壁', '白い遺跡壁', '紫の結晶壁', '黒紫のレンガ壁', '紫の結晶', '壊れた白い柱', '光る門の飾り', '異界の宝箱'], route: [[10, 48], [28, 48], [28, 30], [50, 30], [50, 12], [68, 12]], chambers: [[10, 48, 7, 6], [28, 30, 8, 7], [50, 12, 8, 7], [68, 12, 7, 6]], passage: 2 }
];
// タイルを置くレイヤーは、ゲームと同じ番号規則で判定します。
function floor(id) { return id === 0 || id >= 2 && id <= 11 || id >= 24 && (id - 24) % 16 < 8; }
// 編集用マップは、開始から出口候補まで必ず歩ける道を用意します。
function makeMap(theme, offset, tileset) {
  // 既存のゲームで扱える80×60マス・32ピクセルにそろえます。
  const width = 80, height = 60, open = Array(width * height).fill(theme.id === 'grassland');
  // 指定した中心と大きさで、楕円形の部屋を掘ります。
  const carve = (cx, cy, rx, ry) => { for (let y = 1; y < height - 1; y++) for (let x = 1; x < width - 1; x++) if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) open[y * width + x] = true; };
  // テーマごとの広場を作ります。
  theme.chambers.forEach(chamber => carve(...chamber));
  // 広場の間を道で結び、マップを手編集する出発点にします。
  for (let i = 1; i < theme.route.length; i++) {
    // 始点と終点を取り出します。
    const [ax, ay] = theme.route[i - 1], [bx, by] = theme.route[i], steps = Math.max(Math.abs(bx - ax), Math.abs(by - ay));
    // 1マスずつ補間して道を掘り、斜めでも隙間を残しません。
    for (let step = 0; step <= steps; step++) carve(ax + (bx - ax) * step / steps, ay + (by - ay) * step / steps, theme.passage, theme.passage);
  }
  // 開始と出口候補の周りは、編集しやすい広場にします。
  carve(10, 48, 6, 5); carve(68, 12, 6, 5);
  // 外周だけは必ず通れない状態に戻します。
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (x === 0 || y === 0 || x === width - 1 || y === height - 1) open[y * width + x] = false;
  // 基本床を中心に、ごく一部だけ同テーマの床で変化を付けます。
  const ground = open.map((_, i) => offset + 1 + ((i * 17 + Math.floor(i / width) * 13) % 29 === 0 ? 1 + i % 7 : 0));
  // 道の中央は別の床にし、最初の編集で進行方向を見つけやすくします。
  for (let i = 1; i < theme.route.length; i++) {
    // 各道の区間を、1マスずつたどります。
    const [ax, ay] = theme.route[i - 1], [bx, by] = theme.route[i], steps = Math.max(Math.abs(bx - ax), Math.abs(by - ay));
    // 草原は土道、海中は砂、ほかは模様の床で目安を示します。
    for (let step = 0; step <= steps; step++) { const x = Math.round(ax + (bx - ax) * step / steps), y = Math.round(ay + (by - ay) * step / steps); ground[y * width + x] = offset + (theme.id === 'grassland' ? 3 : theme.id === 'void-realm' ? 4 : 2); }
  }
  // 通路に接する壁はテーマの壁、その奥は共通の黒タイルにします。
  const walls = open.map((value, i) => { if (value) return 0; const x = i % width, y = Math.floor(i / width), edge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => x + dx >= 0 && x + dx < width && y + dy >= 0 && y + dy < height && open[(y + dy) * width + x + dx]); return edge ? offset + 9 + i % 3 : 21; });
  // 草原では外周を生け垣にし、進行を塞がない程度に岩・木を置きます。
  if (theme.id === 'grassland') for (let i = 0; i < walls.length; i++) if (!open[i]) walls[i] = offset + 12;
  // 主な道と開始地点を避け、テーマの飾りを少数だけ置きます。
  for (const [x, y, type] of [[14, 46, 12], [23, 26, 13], [42, 25, 14], [66, 10, 15]]) if (open[y * width + x]) walls[y * width + x] = offset + type + 1;
  // 敵はまだ配置せず、ユーザーがTiledで追加できるようにします。
  return { type: 'map', version: '1.10', tiledversion: '1.12.2', orientation: 'orthogonal', renderorder: 'right-down', infinite: false, width, height, tilewidth: 32, tileheight: 32, nextlayerid: 5, nextobjectid: 3, properties: [{ name: 'テーマ', type: 'string', value: theme.name }, { name: '状態', type: 'string', value: '編集用たたき台。階層・出口の動作は未実装' }], layers: [{ id: 1, name: 'Ground', type: 'tilelayer', width, height, x: 0, y: 0, visible: true, opacity: 1, data: ground }, { id: 2, name: 'Walls', type: 'tilelayer', width, height, x: 0, y: 0, visible: true, opacity: 1, data: walls }, { id: 3, name: 'Spawns', type: 'objectgroup', visible: true, opacity: 1, objects: [{ id: 1, name: 'player', point: true, x: 10.5 * 32, y: 48.5 * 32, width: 0, height: 0 }] }, { id: 4, name: 'Transitions', type: 'objectgroup', visible: true, opacity: 1, objects: [{ id: 2, name: 'stairs-down', point: true, x: 68.5 * 32, y: 12.5 * 32, width: 0, height: 0 }] }], tilesets: [tileset] };
}
// 原画の切り出し・共通化・マップ生成を順に進めます。
async function build() {
  // 既存24枚をそのまま先頭に残し、以前のタイル番号を変えません。
  const old = fs.readFileSync(path.join(world, 'dungeon-tiles-v1.png')), pieces = [{ input: old, left: 0, top: 0 }];
  // テーマ原画は各4列×4段の正方形として読みます。
  for (let themeIndex = 0; themeIndex < themes.length; themeIndex++) {
    // 原画を公開用の低解像度素材と分けて保管します。
    const source = path.join(__dirname, 'assets', themes[themeIndex].id + '-atlas-source.png'), metadata = await sharp(source).metadata();
    // サイズ違いを黙って切り出さず、取り込みを止めます。
    if (metadata.width !== metadata.height || metadata.width < 128) throw Error('テーマ原画は正方形が必要です。');
    // 16枚を1マスずつ切り出し、32×32へドットをぼかさず縮めます。
    const size = Math.floor(metadata.width / 4);
    // セルの境界の線を避けて切り出します。
    for (let id = 0; id < 16; id++) { const input = await sharp(source).extract({ left: id % 4 * size + 2, top: Math.floor(id / 4) * size + 2, width: size - 4, height: size - 4 }).resize(32, 32, { kernel: 'nearest' }).png().toBuffer(); pieces.push({ input, left: id % 4 * 32, top: 192 + themeIndex * 128 + Math.floor(id / 4) * 32 }); }
  }
  // 各16枚のタイルシートも保存し、ほかの編集ツールで単独利用できます。
  for (let i = 0; i < themes.length; i++) { const local = pieces.slice(1 + i * 16, 1 + (i + 1) * 16).map(piece => ({ ...piece, top: piece.top - 192 - i * 128 })); await sharp({ create: { width: 128, height: 128, channels: 4, background: '#000000' } }).composite(local).png().toFile(path.join(world, themes[i].id + '-tiles-v1.png')); }
  // 全88枚を4列22段の1枚にまとめ、以前のPNGは残します。
  await sharp({ create: { width: 128, height: 704, channels: 4, background: '#000000' } }).composite(pieces).png().toFile(path.join(world, 'dungeon-tiles-v2.png'));
  // 各タイルに、名前と正しい配置レイヤーを付けます。
  const tiles = Array.from({ length: 88 }, (_, id) => ({ id, type: floor(id) ? 'floor' : 'wall', properties: [{ name: '置くレイヤー', type: 'string', value: floor(id) ? 'Ground' : 'Walls' }, { name: '名前', type: 'string', value: id < 24 ? `洞窟・共通 ${id + 1}` : themes[Math.floor((id - 24) / 16)].labels[(id - 24) % 16] }] }));
  // 同じ名前を維持し、ゲームとTiledの読み込み契約を保ちます。
  const tileset = { firstgid: 1, name: 'training-tiles', tilewidth: 32, tileheight: 32, tilecount: 88, columns: 4, spacing: 0, margin: 0, image: '../assets/world/dungeon-tiles-v2.png', imagewidth: 128, imageheight: 704, tiles };
  // 新しいテーママップは、既存なら配置を上書きしません。
  for (let i = 0; i < themes.length; i++) { const file = path.join(maps, themes[i].id + '-base.tmj'); if (!fs.existsSync(file)) fs.writeFileSync(file, JSON.stringify(makeMap(themes[i], 24 + i * 16, tileset), null, 2) + '\n'); }
  // 作成後に編集されたマップも含め、タイル一覧の参照だけを更新します。
  fs.mkdirSync(path.join(root, 'backups'), { recursive: true });
  // 既存の床・壁・出現位置を一切変えず、設定変更前のコピーを残します。
  for (const name of fs.readdirSync(maps).filter(name => name.endsWith('.tmj'))) { const file = path.join(maps, name), map = JSON.parse(fs.readFileSync(file, 'utf8')); if (map.tilesets?.length >= 1 && map.tilesets[0].name === 'training-tiles') { fs.copyFileSync(file, path.join(root, 'backups', Date.now() + '-before-theme-tiles-' + name)); map.tilesets[0] = tileset; fs.writeFileSync(file, JSON.stringify(map, null, 2) + '\n'); } }
  // 名前と番号の一覧も保存し、Tiled以外から確認できるようにします。
  fs.writeFileSync(path.join(root, 'public/config/tile-themes.json'), JSON.stringify({ tileSize: 32, columns: 4, tileCount: 88, themes: themes.map((theme, i) => ({ id: theme.id, name: theme.name, map: theme.id + '-base.tmj', firstGid: 25 + i * 16, floorCount: 8, wallCount: 8, labels: theme.labels })) }, null, 2) + '\n');
  // 確認しやすいよう、成功した成果物をまとめて表示します。
  console.log('共通88タイル・4テーマの基盤マップを作成しました。既存マップの配置は維持しています。');
}
// 失敗した場合は、成功扱いにせず理由を表示します。
build().catch(error => { console.error(error); process.exitCode = 1; });
