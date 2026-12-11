// Tiledの実データから、4つのたたき台をまとめた確認画像を作ります。
const fs = require('node:fs'), path = require('node:path');
// インストール済みの描画機能を使い、ゲームの依存は増やしません。
const { createCanvas, loadImage } = require('@napi-rs/canvas');
// 生成する確認画像は、プロジェクトの素材フォルダーに置きます。
const root = path.resolve(__dirname, '..'), target = path.join(root, 'public/assets/world/theme-overview.png');
// 読み込み完了を待ってから描画します。
async function preview() {
  // 全マップが共有する、実際のゲーム用タイル画像です。
  const atlas = await loadImage(path.join(root, 'public/assets/world/dungeon-tiles-v2.png'));
  // 4マップを2列2段に並べます。
  const canvas = createCanvas(1280, 1024), context = canvas.getContext('2d'); context.imageSmoothingEnabled = false;
  // メタデータの一覧に従って、実際のマップを読みます。
  const themes = JSON.parse(fs.readFileSync(path.join(root, 'public/config/tile-themes.json'), 'utf8')).themes;
  // 地形の上に、開始位置と階段候補だけを目立つ色で示します。
  themes.forEach((theme, index) => {
    // 各マップは8ピクセルのタイルで縮小表示します。
    const ox = index % 2 * 640, oy = Math.floor(index / 2) * 512, map = JSON.parse(fs.readFileSync(path.join(root, 'public/maps', theme.map), 'utf8'));
    // タイトルの背景と名前を描きます。
    context.fillStyle = '#111827'; context.fillRect(ox, oy, 640, 512); context.fillStyle = '#f1e2bb'; context.font = 'bold 18px sans-serif'; context.fillText(theme.id.toUpperCase(), ox + 12, oy + 23);
    // GroundとWallsは、ゲームと同じ順に重ねます。
    for (const name of ['Ground', 'Walls']) map.layers.find(layer => layer.name === name).data.forEach((gid, cell) => { if (gid) context.drawImage(atlas, (gid - 1) % 4 * 32, Math.floor((gid - 1) / 4) * 32, 32, 32, ox + cell % map.width * 8, oy + 32 + Math.floor(cell / map.width) * 8, 8, 8); });
    // 青が開始、金が階段候補です。ゲーム内の見た目の実装ではありません。
    for (const [name, color] of [['Spawns', '#54c5ff'], ['Transitions', '#ffd26d']]) { const point = map.layers.find(layer => layer.name === name).objects[0]; context.fillStyle = color; context.fillRect(ox + point.x / 4 - 4, oy + 32 + point.y / 4 - 4, 8, 8); }
  });
  // 確認画像を保存し、元のマップを変更しません。
  fs.writeFileSync(target, canvas.toBuffer('image/png')); console.log(target);
}
// 確認画像の作成に失敗したら、理由を表示します。
preview().catch(error => { console.error(error); process.exitCode = 1; });
