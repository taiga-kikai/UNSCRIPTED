// ゲーム・確認画面は、画像の呼び名を共通の対応表から取得します。
import names from '../public/調整設定/画像ファイル名の対応.json' with {type:'json'};
// 引数と戻り値の型を保ち、URLを渡した処理でも同じ形で受け取れるようにします。
export function imagePath<T>(value:T):T {if(typeof value==='string'){if(value.includes('過去に使ってたデータ'))return value;return value.replace(/[a-z0-9][a-z0-9-]*\.(?:png|svg)/gi,name=>(names as Record<string,string>)[name]??name) as T;}if(value instanceof URL)return new URL(imagePath(value.href)) as T;return value;}
