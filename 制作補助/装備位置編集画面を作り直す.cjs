// 自動で組み立てた画像名も日本語名へ統一します。
const imagePath=require('./画像の日本語名を解決する.cjs');
// ファイルの役割：装備編集のコードと画像を単体HTMLへまとめる開発補助ツールです。
// 画像と編集コードを1つのHTMLへまとめ、サーバーなしで開けるようにします。
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
// このプロジェクトの確認画面を元にします。
const root=path.resolve(__dirname,'..'),folder=path.join(root,'制作補助/装備位置編集の元データ');
// 既存の職業データを読み込み、元ファイルを変更せずコピーを使います。
const sandbox={};vm.createContext(sandbox);vm.runInContext(fs.readFileSync(imagePath(path.join(folder,'装備編集に渡す画像と接続データ.js')),'utf8'),sandbox);
// PNGの内容をHTMLへ埋め込み、画像への通信も不要にします。
for(const job of sandbox.WALK_JOBS){for(const key of ['body','gear','secondary'])if(job[key])job[key]='data:image/png;base64,'+fs.readFileSync(imagePath(path.resolve(folder,job[key]))).toString('base64');}
// 見た目は既存ページを利用し、古い動く一覧は軽量な編集用HTMLから除きます。
let html=fs.readFileSync(imagePath(path.join(folder,'装備位置編集画面の元になるHTML.html')),'utf8').replace(/<h2>6職の動く一覧<\/h2>[\s\S]*?<script src="装備編集に渡す画像と接続データ.js"><\/script>/,'<script src="装備編集に渡す画像と接続データ.js"></script>');
// 3職の画像と接続点を、通常のJavaScriptとして埋め込みます。
html=html.replace('<script src="装備編集に渡す画像と接続データ.js"></script>','<script>const WALK_JOBS='+JSON.stringify(sandbox.WALK_JOBS)+';</script>');
// 表示・操作・編集のコードを順番に組み込みます。
for(const name of ['体と装備を重ねて描く処理.js','装備編集の比較表示.js','武器位置のドラッグ保存操作.js'])html=html.replace(`<script src="${name}"></script>`,`<script>${fs.readFileSync(imagePath(path.join(folder,name)),'utf8')}</script>`);
// 画面上部で目的と保存方法が分かるようにします。
html=html.replace('<h1>キャラの歩行確認</h1>','<h1>キャラの装備位置編集</h1><p>このファイルだけで使えます。終了前に設定をJSONで保存し、次回読み込んでください。</p>');
// ユーザーがフォルダーから見つけやすい名前で書き出します。
fs.writeFileSync(imagePath(path.join(root,'装備位置編集.html')),html);
// 作成先を報告します。
console.log('装備位置編集.html を作成しました');
