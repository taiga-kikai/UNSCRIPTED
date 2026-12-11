// 生成済みの原画を切り出し、既存4枚を維持した24枚のタイル一覧を作ります。
const fs = require('node:fs'), path = require('node:path'), sharp = require('sharp');
// プロジェクト内の素材を使い、画像生成は繰り返しません。
const root = path.resolve(__dirname, '..'), world = path.join(root, 'public/assets/world');
// 非同期の画像処理をまとめ、失敗時はマップ設定を変更しません。
async function build() {
  // 共通88枚がある場合は旧パレットへ戻さず、最新の生成手順を案内します。
  if (fs.existsSync(path.join(world, 'dungeon-tiles-v2.png'))) { console.log('共通88枚を維持します。更新はtools/build-themed-worlds.cjsを使用してください。'); return; }
  // 原画は公開用ファイルと分けて保管します。
  const source = path.join(__dirname, 'assets/dungeon-atlas-source.png');
  // 4列4段の原画を、正確なマス単位に分割します。
  const metadata = await sharp(source).metadata(), size = Math.floor(metadata.width / 4);
  // 画像サイズの不足や縦横比の違いは、切り出す前に止めます。
  if (metadata.width !== metadata.height || size < 32) throw Error('原画は4列4段の正方形が必要です。');
  // 最初の1段は従来の画像をそのまま置き、マップのタイル番号を維持します。
  const pieces = [{ input: fs.readFileSync(path.join(world, 'training-tiles.png')), left: 0, top: 0 }];
  // 原画の16枚を、既存4枚の下に並べます。
  for (let index = 0; index < 16; index++) {
    // セルの境界線を2ピクセル除き、ドットをぼかさず32四方に縮めます。
    const input = await sharp(source).extract({ left: index % 4 * size + 2, top: Math.floor(index / 4) * size + 2, width: size - 4, height: size - 4 }).resize(32, 32, { kernel: 'nearest' }).png().toBuffer();
    // 従来の番号0〜3の後へ、番号4〜19で追加します。
    pieces.push({ input, left: index % 4 * 32, top: (1 + Math.floor(index / 4)) * 32 });
  }
  // 最下段の4マスは真っ黒にし、迷路の外側を埋める通れない壁として使います。
  await sharp({ create: { width: 128, height: 192, channels: 4, background: '#000000' } }).composite(pieces).png().toFile(path.join(world, 'dungeon-tiles-v1.png'));
  // 既存の床・壁・敵の配置は、そのまま読み込みます。
  const file = path.join(root, 'public/maps/training-room.tmj'), map = JSON.parse(fs.readFileSync(file, 'utf8'));
  // タイルセットの参照を変える前に、マップをバックアップします。
  fs.mkdirSync(path.join(root, 'backups'), { recursive: true }); fs.copyFileSync(file, path.join(root, 'backups/training-room-before-tiles-' + Date.now() + '.tmj'));
  // 画像の参照と枚数だけを更新し、Tiledとゲームの両方へ伝えます。
  Object.assign(map.tilesets[0], { image: '../assets/world/dungeon-tiles-v1.png', imagewidth: 128, imageheight: 192, tilecount: 24, columns: 4 });
  // 読み込み元のJSONを普通に保存できる形式で書き出します。
  fs.writeFileSync(file, JSON.stringify(map, null, 2) + '\n');
  // 更新された枚数を表示します。
  console.log('タイル24種類を追加しました。マップの配置は維持しています。');
}
// 失敗時は処理を止め、成功扱いにしません。
build().catch(error => { console.error(error); process.exitCode = 1; });
