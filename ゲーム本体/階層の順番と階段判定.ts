// テーマと階層番号の対応にだけ使うため、マップの型を読み込みます。
import type {Room} from './Tiledマップの読み込みと検証.ts';
// ファイルの役割：階層の順序と階段の位置判定を定義します。詳しい場所の案内は 編集したい目的から探す案内.md。
// 旧セーブ向けの標準順。新しい冒険の2・3層は下のテーマ抽選で解決します。
export const floors = [{ key: 'room-cave', file: '第1層洞窟のマップ.tmj', label: '第1層・洞窟', tiles: 'tiles' }, { key: 'room-grassland', file: '第2層草原のマップ.tmj', label: '第2層・草原', tiles: 'tiles' }, { key: 'room-void', file: '第3層異界のマップ.tmj', label: '第3層・異界', tiles: 'tiles' }, { key: 'room-sanctuary', file: '本編ラスボスの神殿マップ.tmj', label: 'ボス会場・天空神殿', tiles: 'sanctuary-tiles' },{key:'room-after-town',file:'裏ボス薄明の外縁街のマップ.tmj',label:'裏ボス・薄明の外縁街',tiles:'tiles'},{key:'room-after-lake',file:'裏ボス星映しの湖畔のマップ.tmj',label:'裏ボス・星映しの湖畔',tiles:'tiles'},{key:'room-after-garden',file:'裏ボス忘却の花園のマップ.tmj',label:'裏ボス・忘却の花園',tiles:'tiles'}] as const;
// 同じ階段に立ち続けている間、確認を繰り返さないための判定です。
export function stairCell(room: { tileSize: number; stairs?: { x: number; y: number }[] }, point: { x: number; y: number }): string | undefined {
  // 足元と階段が同じマスに入ったか比較します。
  const col = Math.floor(point.x / room.tileSize), row = Math.floor(point.y / room.tileSize);
  // 階段のないマップでは何も起こしません。
  return room.stairs?.some(stair => Math.floor(stair.x / room.tileSize) === col && Math.floor(stair.y / room.tileSize) === row) ? `${col},${row}` : undefined;
}

// 階層番号とテーマを分離し、どのマップでも2層には中ボスと仲間を置けるようにします。
export const themeMaps={grassland:{key:'room-grassland',file:'第2層草原のマップ.tmj',name:'草原',tiles:'tiles'},volcano:{key:'room-volcano',file:'火山ステージの基盤マップ.tmj',name:'火山',tiles:'tiles'},undersea:{key:'room-undersea',file:'海中ステージの基盤マップ.tmj',name:'海中',tiles:'tiles'},void:{key:'room-void',file:'第3層異界のマップ.tmj',name:'異界',tiles:'tiles'}} as const;
export type DungeonTheme=keyof typeof themeMaps;
export type DungeonRoute=[DungeonTheme,DungeonTheme];
// 旧セーブは元の草原→異界で再開し、保存していた座標と別マップを組み合わせません。
export const legacyRoute:DungeonRoute=['grassland','void'];
// 未信頼の保存値から、許可した2種類だけを新しい配列へ取り出します。
export function parseDungeonRoute(value:unknown):DungeonRoute{if(!Array.isArray(value)||value.length!==2||value.some(v=>typeof v!=='string'||!Object.hasOwn(themeMaps,v))||value[0]===value[1])throw Error('階層の抽選データを確認してください。');return [value[0],value[1]] as DungeonRoute;}
// 2枚目は残りの候補から選び、同じ冒険でテーマが重複しないようにします。
export function rollDungeonRoute(random:()=>number=Math.random):DungeonRoute{const choices=Object.keys(themeMaps) as DungeonTheme[],pick=()=>choices.splice(Math.min(choices.length-1,Math.max(0,Math.floor(random()*choices.length))),1)[0];return [pick(),pick()];}
// 保存・表示・描画で同じ解決処理を使い、階層名と実際の地図を一致させます。
export function resolveFloor(index:number,route:DungeonRoute=legacyRoute){if(index===1||index===2){const map=themeMaps[route[index-1]];return {...map,label:'第'+(index+1)+'層・'+map.name};}return floors[index];}
// 火山・海中も先に読み込み、抽選後の階層移動で読み込み漏れを起こしません。
export const allFloorMaps=[...floors,themeMaps.volcano,themeMaps.undersea];

// マップの種類によらず、階層番号に応じて仲間・中ボス・経験値の設定をそろえます。
export function applyFloorRole(room:Room,index:number,route:DungeonRoute=legacyRoute):Room{room.roomId=resolveFloor(index,route).file;room.analysisFloor=index<3?index+1:undefined;if(index<3){room.randomAlly=index<2;room.stairGuardian=index===1;}return room;}
