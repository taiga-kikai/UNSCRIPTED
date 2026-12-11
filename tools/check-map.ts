// ファイルの役割：全設定とTiledマップが読み込めるか検査する開発補助ツールです。
// Tiledのマップと戦闘設定を、ブラウザーを開く前に検証します。
import fs from 'node:fs';
// ゲームと同じ読み込み規則を使い、検証と実行の食い違いを避けます。
import { parseRoom } from '../src/map.ts';
// 数値設定もゲームと同じ処理で検証します。
import { parseBalance } from '../src/balance.ts';
// 付属の1部屋を、JSONとして読み込みます。
const room = parseRoom(JSON.parse(fs.readFileSync(new URL('../public/maps/training-room.tmj', import.meta.url), 'utf8')));
// 戦闘の数値を検証します。
parseBalance(JSON.parse(fs.readFileSync(new URL('../public/config/balance.json', import.meta.url), 'utf8')));
// サイズと敵の数が見える短い結果を表示します。
console.log(`マップOK：${room.width}×${room.height}、スライム${room.slimes.length}体。設定OK。`);
