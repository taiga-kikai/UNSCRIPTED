// 自動で組み立てた画像名も日本語名へ統一します。
const imagePath=require('./画像の日本語名を解決する.cjs');
// ファイルの役割：ユーザーの装備位置JSONを検証して反映する開発補助ツールです。
// ユーザーが保存した装備JSONを、編集画面と同じ検証で取り込みます。
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
// 素材フォルダーと、入力ファイルを指定します。
const root=path.resolve(__dirname,'../public/素材/キャラクター'),input=process.argv[2];
// ファイルを丸ごと読み込む前に容量を制限します。
if(!input||fs.statSync(input).size>100000)throw Error('入力JSONがないか、大きすぎます');
// 検証処理が参照する画面部品だけを、操作しない代用品で用意します。
const elements=new Map(),element=id=>{if(!elements.has(id))elements.set(id,{before(){},value:'',checked:false});return elements.get(id);};
// 入力データはコードとして実行せず、JSONとしてだけ扱います。
const sandbox={document:{createElement:()=>element('panel'),querySelector:element,getElementById:element},console};vm.createContext(sandbox);
// 現在の6職データと、実際の編集画面の検証関数を読みます。
vm.runInContext(fs.readFileSync(imagePath(path.resolve(__dirname,'装備位置編集の元データ/装備編集に渡す画像と接続データ.js')),'utf8')+';let selected=0,frame=0,running=false,models=[];function paint(){}',sandbox);vm.runInContext(fs.readFileSync(imagePath(path.resolve(__dirname,'装備位置編集の元データ/武器位置のドラッグ保存操作.js')),'utf8'),sandbox);
// 全コマの検証が済むまでは既存素材を変更しません。
sandbox.inputData=JSON.parse(fs.readFileSync(imagePath(input),'utf8'));const validated=vm.runInContext('validateEdits(inputData)',sandbox);
// 検証済みの調整値だけを、再書き出しでも消えないファイルへ残します。
const jobs=sandbox.WALK_JOBS.map((job,index)=>({id:job.id,frames:validated[index]}));fs.writeFileSync(imagePath(path.resolve(__dirname,'装備位置編集の元データ/保存した装備位置の調整値.json')),JSON.stringify({version:1,jobs},null,2));
// 各職の接続データも同じ値へ合わせます。画像範囲は入力から受け取りません。
for(const job of jobs){const target=path.join(root,job.id,'walk-v1/frame-metadata.json'),metadata=JSON.parse(fs.readFileSync(imagePath(target),'utf8'));job.frames.forEach((line,row)=>line.forEach((value,col)=>Object.assign(metadata.frames[row][col],value)));fs.writeFileSync(imagePath(target),JSON.stringify(metadata,null,2));}
// 取り込んだ範囲を報告します。
console.log('装備位置JSONを検証し、6職分の調整値を保持しました');
