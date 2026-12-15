// 自動で組み立てた画像名も日本語名へ統一します。
const imagePath=require('./画像の日本語名を解決する.cjs');
// ファイルの役割：本番のエンディング表示を動かし、両分岐の会話送りと失敗時の復帰を検証します。
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), assert = require('node:assert/strict'), esbuild = require('esbuild');
const root = path.resolve(__dirname, '..');
// 本番の表示コードをそのまま使い、検査専用の別実装で成功したことにしません。
const source = esbuild.buildSync({ entryPoints: [path.join(root, 'ゲーム本体/エンディングの会話画面.ts')], bundle: true, write: false, platform: 'browser', format: 'iife', globalName: 'Ending', define: { 'import.meta.env.BASE_URL': JSON.stringify('public/') } }).outputFiles[0].text;
// ブラウザーの画面部品だけを代用します。実際の見た目はブラウザーで別に確認します。
class Element {
  constructor(tag) { this.tag = tag; this.children = []; this.style = {}; this.dataset = {}; this.inert = false; this.textContent = ''; this.attributes = {}; }
  append(...children) { for (const child of children) { child.parent = this; this.children.push(child); } }
  setAttribute(key, value) { this.attributes[key] = value; }
  addEventListener() {}
  focus() { this.focused = true; }
  remove() { this.parent.children = this.parent.children.filter(child => child !== this); }
}
// 画像の存在確認も行い、JSON上のパスと公開素材の取り違えを検出します。
async function check(roll, broken = false) {
  const body = new Element('body'), main = new Element('main'), header = new Element('header'), focus = new Element('button'); header.inert = true; body.append(main, header);
  const json = JSON.parse(fs.readFileSync(imagePath(path.join(root, 'public/会話データ/エンディングの会話と分岐.json')), 'utf8')), images = [];
  const sandbox = { HTMLElement: Element, document: { body, activeElement: focus, createElement: tag => new Element(tag), querySelectorAll: () => [main, header] }, Image: class { set src(file) { assert.ok(fs.existsSync(imagePath(path.join(root, file))), file); images.push(file); } }, fetch: async () => ({ ok: true, json: async () => broken ? { title: '壊れたデータ' } : json }), Math: Object.assign(Object.create(Math), { random: () => roll }) };
  vm.createContext(sandbox); vm.runInContext(source, sandbox);
  let completed = 0; await sandbox.Ending.playEnding(() => { completed++; });
  const screen = body.children.find(child => child.tag === 'section');
  assert.ok(main.inert && header.inert);
  if (broken) {
    const button = screen.children.find(child => child.tag === 'button'); assert.ok(button); button.onclick(); button.onclick();
  } else {
    const expected = json.branches[roll < 0.5 ? 0 : 1]; assert.equal(screen.dataset.endingBranch, expected.id); assert.equal(images.length, 3);
    const panel = screen.children.find(child => child.className === 'ending-dialog'), words = panel.children[1], button = panel.children[2].children[1], lines = [...json.lines, ...expected.lines];
    let scene = '';
    for (const line of lines) {
      scene = line.scene ?? scene; assert.equal(words.textContent, line.text); assert.equal(screen.dataset.endingScene, scene); assert.ok(screen.style.backgroundImage.includes(json.scenes[scene])); button.onclick();
    }
    // 画面を閉じた後の残ったイベントから、終了通知が二重に発生しないことも確認します。
    button.onclick();
  }
  assert.equal(completed, 1); assert.equal(main.inert, false); assert.equal(header.inert, true); assert.equal(focus.focused, true); assert.ok(!body.children.includes(screen));
}
// 両方の結末と、不正JSONからの結果画面復帰をすべて実行します。
Promise.all([check(0), check(0.9999), check(0, true)]).then(() => console.log('両エンディングの全文・背景3場面・一度だけの終了・不正JSONからの復帰を確認しました')).catch(error => { console.error(error); process.exitCode = 1; });
