// 自動で組み立てた画像名も日本語名へ統一します。
const imagePath=require('./画像の日本語名を解決する.cjs');
// ファイルの役割：会話演出編集の保存・読み戻し・画像参照を検査する開発補助ツールです。
// ブラウザー操作の代わりに、実際の単体HTMLの編集・保存処理を代用DOMで検査します。
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(__dirname,'..'),html=fs.readFileSync(imagePath(path.join(root,'会話演出を編集.html')),'utf8');
// 外部のJavaScriptを使わないため、ダブルクリック時にもモジュール取得は不要です。
assert.ok(!/<script[^>]+src=/.test(html));const script=html.match(/<script>([\s\S]*)<\/script>/)[1];
const ids=new Map(),downloads=[];
class Node {
  constructor(tag='div'){this.tag=tag;this.children=[];this.className='';this.style={setProperty(key,value){this[key]=value;}};this.attributes={};this.value='';this.checked=false;this.textContent='';this.hidden=false;this.classList={add:(name)=>this.toggleClass(name,true),remove:(name)=>this.toggleClass(name,false),toggle:(name,on)=>this.toggleClass(name,on)};}
  // 表示位置の計算はブラウザーの仕事なので、ここでは設定値の受け渡しだけを検査します。
  toggleClass(name,on){const classes=new Set(this.className.split(' ').filter(Boolean));if(on)classes.add(name);else classes.delete(name);this.className=[...classes].join(' ');return on;}
  append(...nodes){for(const node of nodes){node.parent=this;this.children.push(node);}}
  replaceChildren(...nodes){this.children=[];this.append(...nodes);}
  setAttribute(key,value){this.attributes[key]=value;}
  removeAttribute(key){delete this.attributes[key];}
  getBoundingClientRect(){return {width:360,height:270};}
  remove(){if(this.parent)this.parent.children=this.parent.children.filter(n=>n!==this);}
  focus(){}
  querySelector(selector){return find(this,selector.split(' ').at(-1));}
  click(){if(this.tag==='a')downloads.push(this);}
}
// 最小限の要素検索で、描画部品そのものの作成・更新を動かします。
function find(node,selector){for(const child of node.children){if(selector.startsWith('.')?child.className.split(' ').includes(selector.slice(1)):child.tag===selector)return child;const nested=find(child,selector);if(nested)return nested;}return null;}
const body=new Node('body'),get=id=>{if(!ids.has(id))ids.set(id,new Node());return ids.get(id);};get('editor-skip').checked=true;
let latestBlob;
const sandbox={document:{body,getElementById:get,createElement:tag=>new Node(tag),querySelector:selector=>{const scene=find(body,'.confrontation-screen');if(selector.includes(' ')&&scene)return find(scene,selector.split(' ').at(-1));return find(body,selector);},querySelectorAll:()=>[]},Element:Node,Blob,structuredClone,console,URL:{createObjectURL:blob=>{latestBlob=blob;return 'blob:test';},revokeObjectURL(){}},setTimeout:()=>1,clearTimeout(){}};
vm.createContext(sandbox);vm.runInContext(script,sandbox);
// 最後の借り物の姿を選び、大きさの変更がその場で画像のtransformへ届くか確認します。
get('editor-line').value='22';get('editor-line').onchange();get('editor-scale').value='3.2';get('editor-scale').oninput();assert.match(find(body,'.dialogue-speaker-portrait').style.transform,/scale\(3\.2\)/);
// ダウンロードの中身が有効なJSONで、読み戻しても位置・姿を保持するか確認します。
async function main(){get('editor-save').onclick();assert.equal(downloads.at(-1).download,'神との最終決戦の会話.json');const saved=JSON.parse(await latestBlob.text());assert.equal(saved.intro[22].portraitStage.scale,3.2);assert.equal(saved.intro[22].portrait,'素材/地形とモンスター/ラスボス第一形態.png');get('editor-load').files=[{size:100,text:async()=>JSON.stringify(saved)}];await get('editor-load').onchange();get('editor-line').value='22';get('editor-line').onchange();assert.equal(get('editor-scale').value,'3.2');
  // 壊れたJSONの読み込み後も、編集中の設定を失いません。
  get('editor-load').files=[{size:10,text:async()=>'{broken'}];await get('editor-load').onchange();get('editor-save').onclick();assert.deepEqual(JSON.parse(await latestBlob.text()),saved);assert.match(get('editor-notice').textContent,/保存したJSON/);
  // 設定パネルを隠しても、会話の表示を壊しません。
  get('editor-toggle').onclick();assert.equal(get('editor-panel').hidden,true);get('editor-toggle').onclick();assert.equal(get('editor-panel').hidden,false);
  // 単体HTMLが使う画像は、同梱されるpublicフォルダー内に実在します。
  const story=JSON.parse(fs.readFileSync(imagePath(path.join(root,'public/会話データ/神との最終決戦の会話.json')),'utf8'));for(const asset of [story.background,'素材/会話シーン/神の会話用立ち絵.png',...story.intro.flatMap(l=>l.portrait?[l.portrait]:[])])assert.ok(fs.existsSync(imagePath(path.join(root,'public',asset))),asset);
  console.log('会話編集HTML：即時反映・JSON保存／読み戻し・不正JSON時の保持・画像パスを確認しました。');
}
main().catch(error=>{console.error(error);process.exitCode=1;});
