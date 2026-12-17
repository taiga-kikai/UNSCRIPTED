// ファイルの役割：全12マップと戦闘設定を、ゲーム起動前に検査します。
import fs from 'node:fs';
import {parseRoom} from '../ゲーム本体/Tiledマップの読み込みと検証.ts';
import {parseBalance} from '../ゲーム本体/ゲーム設定の読み込み確認.ts';
// 特定の洞窟だけでなく、追加ステージ・ボス会場・配置見本も検査対象へ含めます。
const folder=new URL('../public/マップ/',import.meta.url),files=fs.readdirSync(folder).filter(name=>name.endsWith('.tmj'));
let chests=0,enemies=0;
for(const file of files){
 // ファイル名を添えて報告し、どのマップをTiledで修正すればよいか分かるようにします。
 try{const room=parseRoom(JSON.parse(fs.readFileSync(new URL(file,folder),'utf8')));chests+=room.chests?.length??0;enemies+=room.slimes.length;}
 catch(error){throw Error(file+'：'+(error instanceof Error?error.message:String(error)));}
}
// 共通設定も読み、マップ以外の入力ミスで起動に失敗する場合を見つけます。
parseBalance(JSON.parse(fs.readFileSync(new URL('../public/調整設定/強さ時間出現率の調整.json',import.meta.url),'utf8')));
console.log('全'+files.length+'マップOK：宝箱'+chests+'個、初期敵'+enemies+'体。設定OK。');
