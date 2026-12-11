// ファイルの役割：各Tiledマップへ共通階段の素材を登録する開発補助ツールです。
// 保存済みマップの階段登録だけを補い、床・壁・点の配置は変更しません。
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
// マップの保存先を、このプロジェクト内に固定します。
const root = path.resolve(__dirname, '..'), maps = path.join(root, 'public/maps');
// 画像を作り直さず、既存の共通階段を登録します。
const stairs = { firstgid: 89, name: 'common-stairs', tilewidth: 32, tileheight: 32, tilecount: 1, columns: 1, spacing: 0, margin: 0, image: '../assets/world/common-stairs.png', imagewidth: 32, imageheight: 32, tiles: [{ id: 0, type: 'floor', properties: [{ name: '名前', type: 'string', value: '共通の降り階段' }, { name: '置くレイヤー', type: 'string', value: 'Ground' }] }] };
// 存在しない画像を登録して、表示エラーを増やさないようにします。
if (!fs.existsSync(path.join(root, 'public/assets/world/common-stairs.png'))) throw Error('common-stairs.pngが見つかりません。');
// 共通パレットを使うマップだけを調べます。
for (const name of fs.readdirSync(maps).filter(name => name.endsWith('.tmj'))) {
  // 保存データを読み、既に登録されているマップは触りません。
  const file = path.join(maps, name), map = JSON.parse(fs.readFileSync(file, 'utf8'));
  // 別のタイルセットの番号と衝突する場合は、勝手に登録しません。
  if (!map.tilesets?.some(set => set.name === 'training-tiles') || map.tilesets.some(set => set.name === 'common-stairs')) continue;
  // 先頭88枚以外のセットがあれば、人が確認できるよう処理を止めます。
  if (map.tilesets.length !== 1 || map.tilesets[0].tilecount > 88) throw Error(`${name}：階段の番号89が空いているか確認してください。`);
  // 変更前のデータを残し、登録だけを追加します。
  fs.mkdirSync(path.join(root, 'backups'), { recursive: true }); fs.copyFileSync(file, path.join(root, 'backups', Date.now() + '-before-stairs-repair-' + name)); map.tilesets.push(stairs);
  // 直前に別のアプリで保存された場合は、その編集を上書きせず止めます。
  const before = fs.readFileSync(file, 'utf8'); assert.deepEqual(JSON.parse(before).layers, map.layers);
  // 修復内容を保存し、配置が一致していることを再確認します。
  fs.writeFileSync(file, JSON.stringify(map, null, 2) + '\n'); assert.deepEqual(JSON.parse(fs.readFileSync(file, 'utf8')).layers, map.layers); console.log(`${name}：共通階段を登録しました。配置は維持しています。`);
}
