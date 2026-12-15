// 自動で組み立てた画像名も日本語名へ統一します。
const imagePath=require('./画像の日本語名を解決する.cjs');
// ファイルの役割：現在の画像と接続点を装備編集用データへ変換する開発補助ツールです。
// 確認画面の職業一覧を、6職の書き出し済み画像から再構成します。
const fs=require('node:fs'),path=require('node:path');
// 既存3職の並びは保存済みJSONとの対応を保つため変更しません。
const entries=[['warrior','戦士'],['offensive-mage','攻撃魔法使い（女の子）'],['archer','弓使い'],['thief','盗賊'],['support-mage','支援魔法使い（女の子）'],['knight','騎士']];
// 素材フォルダーだけを参照します。
const root=path.resolve(__dirname,'../public/素材/キャラクター');
// 各職の画像名と接続データを読み、必要な副装備も登録します。
const jobs=entries.map(([id,name])=>{const metadata=JSON.parse(fs.readFileSync(imagePath(path.join(root,id,'walk-v1/frame-metadata.json')),'utf8')),prefix=imagePath(`../../public/素材/キャラクター/${id}/walk-v1/`);return {id,name,body:prefix+metadata.bodyFile,gear:prefix+(metadata.gearFile||metadata.swordFile),...(metadata.secondary?{secondary:prefix+metadata.secondary.gearFile}:{}),metadata};});
// HTMLを直接開いても通信を使わずデータを読める形式で保存します。
fs.writeFileSync(imagePath(path.resolve(__dirname,'装備位置編集の元データ/装備編集に渡す画像と接続データ.js')),'// 6職の画像と装備の接続点を画面へ渡します。\nconst WALK_JOBS='+JSON.stringify(jobs)+';\nglobalThis.WALK_JOBS=WALK_JOBS;\n');
