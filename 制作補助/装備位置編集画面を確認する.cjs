// 自動で組み立てた画像名も日本語名へ統一します。
const imagePath=require('./画像の日本語名を解決する.cjs');
// ファイルの役割：装備編集の操作・JSON検証・画像埋め込みを検査する開発補助ツールです。
// 編集操作とJSON検証を、ブラウザーの外でも繰り返し確認します。
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
// 画面の欄と描画先を、小さな代用品で用意します。
const elements=new Map(),element=id=>{if(!elements.has(id))elements.set(id,{value:'',checked:false,selectedIndex:0,textContent:'',before(){},getContext(){return {};},getBoundingClientRect(){return {left:0,top:0,width:384,height:384};},setPointerCapture(){}});return elements.get(id);};
// コードの参照先をプロジェクト内へ固定します。
const root=path.resolve(__dirname,'装備位置編集の元データ');
// ブラウザー固有の部分だけを代用し、編集ロジックは実物を読みます。
const sandbox={document:{createElement:()=>element('panel'),querySelector:id=>element(id),getElementById:element},console,setTimeout,Blob,URL};vm.createContext(sandbox);
// 実際の職業データと編集処理を読み込みます。
vm.runInContext(fs.readFileSync(imagePath(path.join(root,'装備編集に渡す画像と接続データ.js')),'utf8')+';let selected=2,frame=0,running=true;let models=WALK_JOBS.map(()=>({render(){}}));function paint(){}',sandbox);vm.runInContext(fs.readFileSync(imagePath(path.join(root,'武器位置のドラッグ保存操作.js')),'utf8'),sandbox);
// 操作結果を同じ環境で取得するための関数です。
const run=code=>vm.runInContext(code,sandbox);
// ドラッグした距離が、画面倍率を考慮して手の位置へ反映されることを確認します。
const before=run('JSON.stringify(current().hand)');element('editCanvas').onpointerdown({clientX:100,clientY:100,pointerId:1});element('editCanvas').onpointermove({clientX:120,clientY:112});assert.notEqual(run('JSON.stringify(current().hand)'),before);element('editCanvas').onpointerup();
// 全96コマをJSONへ変換し、保存・再読込しても同じ調整値になるか確かめます。
run('const saved=exportEdits();const decoded=validateEdits(JSON.parse(JSON.stringify(saved)));');assert.equal(run('decoded.length'),6);assert.equal(run('decoded[2][0][0].hand[0]'),run('current().hand[0]'));
// 騎士の盾を編集し、剣と独立した値が保存されることを確認します。
run('selected=5;editSlot=1;current().hand=[60,55];');assert.equal(run('exportEdits().jobs[5].frames[0][0].secondary.hand[0]'),60);assert.notEqual(run('exportEdits().jobs[5].frames[0][0].hand[0]'),60);
// 旧3職のファイルを読んでも、追加した騎士の盾は維持されます。
assert.equal(run('validateEdits({version:1,jobs:saved.jobs.slice(0,3)})[5][0][0].secondary.hand[0]'),60);
// 重複した職業や、副装備の不正な座標も拒否します。
assert.throws(()=>run('validateEdits({version:1,jobs:[saved.jobs[0],saved.jobs[0]]})'));assert.throws(()=>run('{const bad=exportEdits();bad.jobs[5].frames[0][0].secondary.hand=[-1,55];validateEdits(bad);}'));
// 誤った版、足りないコマ、範囲外の位置を拒否することを確かめます。
for(const change of ['bad.version=99','bad.jobs[0].frames.pop()','bad.jobs[0].frames[0][0].hand[0]=999'])assert.throws(()=>run(`{const bad=JSON.parse(JSON.stringify(saved));${change};validateEdits(bad);}`));
// 読込処理で失敗しても、編集中の設定が書き換わらないことを確認します。
async function main(){const snapshot=run('JSON.stringify(WALK_JOBS)');await element('loadEdits').onchange({target:{files:[{size:10,text:async()=>'{broken'}],value:'test'}});assert.equal(run('JSON.stringify(WALK_JOBS)'),snapshot);
 // 単体HTMLには外部スクリプトや画像参照が残らないことを確認します。
 const html=fs.readFileSync(imagePath(path.resolve(__dirname,'../装備位置編集.html')),'utf8');assert.equal((html.match(/const originals=/g)||[]).length,1);assert.ok(!/<script src=/.test(html));assert.ok(!/<img[^>]+src=/.test(html));console.log('ドラッグ、JSON往復、不正JSON時の保持、単体HTMLの埋め込みを確認しました');}
// 検証失敗を隠さず報告します。
main().catch(error=>{console.error(error);process.exitCode=1;});
