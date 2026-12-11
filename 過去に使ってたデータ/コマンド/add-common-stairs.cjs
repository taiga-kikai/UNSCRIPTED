// 生成した共通階段を32×32へそろえ、全マップで選べるよう登録します。
const fs = require('node:fs'), path = require('node:path'), sharp = require('sharp');
// 素材とマップの保存先を、プロジェクト内へ固定します。
const root = path.resolve(__dirname, '..'), world = path.join(root, 'public/assets/world'), maps = path.join(root, 'public/maps');
// 原画の取り込み後に、タイルの登録を進めます。
async function build() {
  // 元の大きな画像を残し、ゲーム用だけドットをぼかさず縮小します。
  await sharp(path.join(__dirname, 'assets/common-stairs-source.png')).resize(32, 32, { fit: 'fill', kernel: 'nearest' }).png().toFile(path.join(world, 'common-stairs.png'));
  // 通常の床と同じGroundへ置く1枚のタイルを定義します。
  const stairs = { firstgid: 89, name: 'common-stairs', tilewidth: 32, tileheight: 32, tilecount: 1, columns: 1, spacing: 0, margin: 0, image: '../assets/world/common-stairs.png', imagewidth: 32, imageheight: 32, tiles: [{ id: 0, type: 'floor', properties: [{ name: '名前', type: 'string', value: '共通の降り階段' }, { name: '置くレイヤー', type: 'string', value: 'Ground' }, { name: '用途', type: 'string', value: '階段の絵。移動機能は未実装。同じマスにTransitions/stairs-downを置く。' }] }] };
  // 各マップの床・壁・出現位置を保ったまま、タイルセットだけを追加します。
  for (const name of fs.readdirSync(maps).filter(name => name.endsWith('.tmj'))) {
    // 対象のRPG用タイルがあるマップだけを更新します。
    const file = path.join(maps, name), map = JSON.parse(fs.readFileSync(file, 'utf8')); if (!map.tilesets?.some(set => set.name === 'training-tiles')) continue;
    // 登録前の状態をコピーして、戻せるようにします。
    fs.mkdirSync(path.join(root, 'backups'), { recursive: true }); fs.copyFileSync(file, path.join(root, 'backups', Date.now() + '-before-stairs-' + name));
    // 再実行でも同じセットを重複して増やしません。
    map.tilesets = [...map.tilesets.filter(set => set.name !== 'common-stairs'), stairs]; fs.writeFileSync(file, JSON.stringify(map, null, 2) + '\n');
  }
  // 追加した枚数と置き先を表示します。
  console.log('共通階段1枚を全マップへ登録しました。配置は変更していません。');
}
// 失敗した場合は、理由を示して止めます。
build().catch(error => { console.error(error); process.exitCode = 1; });
