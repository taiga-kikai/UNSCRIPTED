const names=require('../public/調整設定/画像ファイル名の対応.json');
// IDから組み立てた旧画像名を、対応表にある日本語の実ファイル名へ変換します。
// 文字列とURLを受け付け、画像以外の値や過去の保管資料はそのまま返します。
function imagePath(value){if(typeof value==='string'){if(value.includes('過去に使ってたデータ'))return value;return value.replace(/[a-z0-9][a-z0-9-]*\.(?:png|svg)/gi,name=>names[name]??name);}if(value instanceof URL)return new URL(imagePath(value.href));return value;}
module.exports=imagePath;
