// 自動で組み立てた画像名も日本語名へ統一します。
const imagePath=require('./画像の日本語名を解決する.cjs');
// 保管した内容を消していないか、画像の移動でゲームやTiledの参照が切れていないか確認します。
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict'), crypto = require('node:crypto');
// 実行場所によらず、このプロジェクト内のファイルだけを調べます。
const root = path.resolve(__dirname, '..'), archive = '過去に使ってたデータ';
// 指紋（SHA-256）を比較し、保管した全ファイルの内容が移動前と同じことを確かめます。
const manifest = JSON.parse(fs.readFileSync(imagePath(path.join(root, archive, '移動一覧.json')), 'utf8'));
for (const entry of manifest.files) {
  // 不正な台帳のパスがプロジェクト外を指していたら中止します。
  const target = path.resolve(root, entry.after);
  assert.ok(target.startsWith(path.join(root, archive) + path.sep), entry.after);
  assert.equal(crypto.createHash('sha256').update(fs.readFileSync(imagePath(target))).digest('hex'), entry.sha256, entry.after);
}
// Tiledの画像配置はゲームと別に画像を参照するため、編集用も含む全マップを調べます。
let mapCount = 0;
for (const name of fs.readdirSync(path.join(root, 'public/マップ')).filter(name => name.endsWith('.tmj'))) {
  const folder = path.join(root, 'public/マップ'), map = JSON.parse(fs.readFileSync(imagePath(path.join(folder, name)), 'utf8'));
  for (const tileset of map.tilesets) {
    // 外部タイルセットを追加した場合も、そのファイルの存在を確認します。
    if (tileset.source) assert.ok(fs.existsSync(imagePath(path.resolve(folder, tileset.source))), name + ': ' + tileset.source);
    const images = [tileset.image, ...(tileset.tiles || []).map(tile => tile.image)].filter(Boolean);
    for (const image of images) assert.ok(fs.existsSync(imagePath(path.resolve(folder, image))), name + ': ' + image);
  }
  mapCount++;
}
// 敵の名前から画像名へ変換する設定も、現在のPNGが存在するか確認します。
const art = JSON.parse(fs.readFileSync(imagePath(path.join(root, 'public/調整設定/モンスター画像の設定.json')), 'utf8'));
for (const image of Object.values(art)) assert.ok(fs.existsSync(imagePath(path.join(root, 'public/素材/地形とモンスター', image + '.png'))), image);
// サブフォルダーを含めて現在のコードをたどり、固定名で参照する配信素材の取り残しを見つけます。
function walk(folder) { return fs.readdirSync(folder, { withFileTypes: true }).flatMap(item => item.isDirectory() ? walk(path.join(folder, item.name)) : [path.join(folder, item.name)]); }
for (const file of [...walk(path.join(root, 'ゲーム本体')), path.join(root, 'index.html')]) {
  const text = fs.readFileSync(imagePath(file), 'utf8');
  for (const match of text.matchAll(/素材\/[\p{L}\p{N}_./-]+\.(?:png|svg|json)/gu)) assert.ok(fs.existsSync(imagePath(path.join(root, 'public', match[0]))), path.relative(root, file) + ': ' + match[0]);
}
// 旧素材がビルドの公開先へ紛れ込んでいないことも確認します。
assert.ok(!fs.existsSync(imagePath(path.join(root, 'public', archive))));
if (fs.existsSync(imagePath(path.join(root, 'dist')))) assert.ok(!fs.existsSync(imagePath(path.join(root, 'dist', archive))));
console.log(`保管${manifest.files.length}ファイルの内容一致・Tiled全${mapCount}マップの画像・コード内の固定素材参照を確認しました`);
