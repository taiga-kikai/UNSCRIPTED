// 自動で組み立てた画像名も共通の対応表で日本語名へ統一します。
import {imagePath} from './画像の日本語パスを解決する.ts';
// ファイルの役割：Tiledの床・壁・出現位置を読み込み検証します。詳しい場所の案内は 編集したい目的から探す案内.md。
// 属性敵の配置名を、自然出現と同じ一覧で検証します。
import { enemyKinds, tiledEnemyKinds, enemyArtFile, type EnemySpawn, type EnemyKind } from './モンスターの種類と画像名.ts';
// 仲間の点の名前を、戦闘と同じ職業一覧で検証します。
import { allyJobs, type AllyJob } from './職業ごとの仲間の基本設定.ts';
// 座標は、マップ左上から右・下へ数えるピクセル位置です。
export type Point = { x: number; y: number };
// 全テーマの共通タイルを、同じ規則で検証します。
import { isFloorTile, isWallTile, isChestTile } from './タイル番号と通行判定.ts';
// ゲームが使う部屋の情報を、Tiled固有の細部から切り離します。
export type GargoyleSpawn=Point&{statueId:string;renderScale?:number};
// 自我を持った影の戦場を、本編の神の間と区別します。
export type EchoRoom={echoBoss?:boolean};
export type Room = EchoRoom & { adaptiveBoss?:boolean;analysisFloor?:number;stairGuardian?:boolean; randomAlly?:boolean; roomId?:string; gargoyles?:GargoyleSpawn[]; width: number; height: number; tileSize: number; walls: Set<string>; player: Point; slimes: EnemySpawn[]; stairs?: Point[]; randomSpawns?: boolean; boss?: Point; chests?: Point[]; potions?: Point[]; knights?: (Point & { job?: AllyJob })[] };
// 外部データが辞書型かどうかを確かめます。
function record(value: unknown): value is Record<string, unknown> { return typeof value === 'object' && value !== null && !Array.isArray(value); }
// 有限の数だけを座標として受け入れます。
function number(value: unknown): value is number { return typeof value === 'number' && Number.isFinite(value); }
// Tiledで保存したマップを検証し、壁・開始位置を読み取ります。
export function parseRoom(data: unknown): Room {
  // この試作は、固定サイズの直交マップだけに対応します。
  if (!record(data) || data.type !== 'map' || data.orientation !== 'orthogonal' || data.infinite !== false) throw Error('固定サイズ・直交のTiledマップを使ってください。');
  // 巨大な部屋や不正な寸法による処理停止を防ぎます。
  const { width, height, tilewidth, tileheight, layers, tilesets } = data;
  // タイルは床や壁を描く小さな正方形で、今回は32ピクセルです。
  // 裏ボスの広域戦場に合わせ上限を96×72へ拡張し、既存の小さいマップも受け入れます。
  if (!number(width) || !Number.isInteger(width) || width < 10 || width > 96 || !number(height) || !Number.isInteger(height) || height < 8 || height > 72 || tilewidth !== 32 || tileheight !== 32 || !Array.isArray(layers)) throw Error('マップは幅10〜96、高さ8〜72、タイル32×32で作ってください。');
  // 付属タイルセットと同じ名前・番号であることを確認します。
  if (!Array.isArray(tilesets) || tilesets.length < 1 || tilesets.length > 3 || !record(tilesets[0]) || tilesets[0].name !== 'training-tiles' || tilesets[0].firstgid !== 1 || tilesets[0].source) throw Error('埋め込みのtraining-tilesタイルセットを維持してください。');
  // 共通階段は追加の1枚だけ許可し、元の88枚の番号は変えません。
  if (tilesets.length >= 2 && (!record(tilesets[1]) || tilesets[1].name !== 'common-stairs' || tilesets[1].firstgid !== 89 || tilesets[1].tilecount !== 1 || tilesets[1].source)) throw Error('共通階段はcommon-stairs・開始番号89・1枚の埋め込みタイルにしてください。');
  // 3番目はオブジェクト配置専用のモンスター画像集です。床・壁へは置けません。
  if(tilesets.length===3){const set=tilesets[2];if(!record(set)||set.name!=='monsters'||set.firstgid!==90||set.source||set.tilecount!==tiledEnemyKinds.length||!Array.isArray(set.tiles)||set.tiles.length!==tiledEnemyKinds.length||set.tiles.some((tile:unknown,i:number)=>!record(tile)||tile.id!==i||tile.image!==imagePath('../素材/地形とモンスター/'+enemyArtFile(tiledEnemyKinds[i])+'.png')))throw Error('monstersは開始番号90の定義済みの画像集を維持してください。');}
  // 名前付きレイヤーを探し、重複や欠落は明示して止めます。
  const named = (name: string) => { const found = layers.filter(layer => record(layer) && layer.name === name); if (found.length !== 1 || !record(found[0])) throw Error(`レイヤー「${name}」を1つ置いてください。`); return found[0]; };
  // 歩ける場所には床を敷き、壁の下の床は空欄でも受け入れます。
  const ground = named('Ground'), wallLayer = named('Walls'), objects = named('Spawns');
  // 圧縮や無限マップを避け、JSONの数値配列だけを受け入れます。
  for (const [layer, name] of [[wallLayer, 'Walls'], [ground, 'Ground']] as const) {
    // レイヤー設定とマスの置き間違いを分けて案内します。
    if (layer.type !== 'tilelayer' || layer.width !== width || layer.height !== height || !Array.isArray(layer.data) || layer.data.length !== width * height || layer.offsetx || layer.offsety || layer.x || layer.y || layer.visible === false || (layer.opacity !== undefined && layer.opacity !== 1)) throw Error(`「${name}」のサイズ・表示ON・不透明度100%・位置ずれなしを確認してください。`);
    // 壁を先に検証し、正しい壁があるマスに限って床の空欄を許可します。
    const index = layer.data.findIndex((tile: unknown, cell: number) => !number(tile) || !Number.isInteger(tile) || tile === 89 && tilesets.length < 2 || !(name === 'Walls' ? tile === 0 || isWallTile(tile) : isFloorTile(tile) || tile === 0 && (wallLayer.data as number[])[cell] !== 0));
    // 左上を横1・縦1とした位置と、具体的な直し方を表示します。
    if (index !== -1) throw Error(`「${name}」横${index % width + 1}・縦${Math.floor(index / width) + 1}：${name === 'Ground' ? (layer.data[index] === 0 ? '床が空欄です。床で埋めてください。' : '床以外の絵か反転タイルです。床（置くレイヤー：Ground）で塗り直してください。') : '壁以外の絵か反転タイルです。消すか、壁・障害物（置くレイヤー：Walls）にしてください。'} Tiledの「マップ→床・壁の問題をチェック」で問題のマスを選択表示できます。`);
  }
  // 壁の座標を、素早く探せる文字列の集合へ変えます。
  const sharedTiles = typeof tilesets[0].image === 'string' && tilesets[0].image.endsWith('洞窟の地形タイル.png');
  // 以前Wallsへ置いた宝箱も、共通画像の場合に限って通れる調べ物へ変えます。
  const walls = new Set<string>(); (wallLayer.data as number[]).forEach((gid, index) => { if (gid !== 0 && !(sharedTiles && isChestTile(gid))) walls.add(`${index % width},${Math.floor(index / width)}`); });
  // 出現位置は点オブジェクトで置きます。
  if (objects.type !== 'objectgroup' || !Array.isArray(objects.objects) || objects.offsetx || objects.offsety || objects.x || objects.y || objects.visible === false) throw Error('「Spawns」は表示中・オフセットなしのオブジェクトレイヤーにしてください。');
  // 開始地点と敵を別々に集めます。
  const gargoyles:GargoyleSpawn[]=[];
  const players: Point[] = [], slimes: EnemySpawn[] = [], knights: (Point & { job?: AllyJob })[] = [];
  // 名前を確認し、意図しない敵や位置を黙って無視しないようにします。
  for (const object of objects.objects) {
    // pointはTiledの「点を挿入」で作られる目印です。
    // 点の名前と、右下のmonstersから置いた画像オブジェクトの両方を受け付けます。
    if(!record(object)||!number(object.x)||!number(object.y)||object.rotation)throw Error('Spawnsには回転していない点かモンスター画像を置いてください。');
    // タイル画像は左下基準なので、変更後の幅から足元中央を求めます。見た目だけを拡大縮小します。
    const tile=object.gid===undefined?undefined:object.gid,placed=tile!==undefined;
    if(placed&&(!number(tile)||!Number.isInteger(tile)||tile<90||tile>=90+tiledEnemyKinds.length||tilesets.length!==3||!number(object.width)||!number(object.height)||object.width!==object.height||object.width<16||object.width>128))throw Error('モンスター画像はmonstersからSpawnsへ幅と高さを同じ16〜128pxにして、反転・回転なしで置いてください。');
    const kind=placed?tiledEnemyKinds[(tile as number)-90]:String(object.name);
    if(!placed&&object.point!==true||!['player','gargoyle-statue',...enemyKinds,...allyJobs].includes(kind)||placed&&object.name&&object.name!==kind)throw Error(`SpawnsのID${object.id??'?'}（${object.name||'名前なし'}）：${!placed&&object.point!==true?'画像でも点でもありません。青い四角は図形です。「タイルオブジェクトを挿入」か「点を挿入」で置き直してください。':'点名、または画像と名前の組み合わせを確認してください。画像の名前は空欄でも使えます。'}`);
    // 端から1マス以上離すと、キャラが画面外へはみ出しません。
    const size=placed?object.width as number:64;
    const point = { x: object.x+(placed?size/2:0), y: object.y, ...(placed&&size!==64?{renderScale:size/64}:{}) };
    // 壁の中や直近に出現しないよう、半径16の範囲を確認します。
    if (point.x < 32 || point.y < 32 || point.x > (width - 1) * 32 || point.y > (height - 1) * 32 || !canStand({ width, height, tileSize: 32, walls } as Room, point.x, point.y, 16)) throw Error('出現位置は壁・マップ端から離れた床へ置いてください。');
    // 名前ごとの配列へ登録します。
    if(kind==='gargoyle-statue'){gargoyles.push({...point,statueId:String(object.id??point.x+':'+point.y)});continue;}
    if (kind === 'player') players.push(point); else if (enemyKinds.includes(kind as EnemyKind)) slimes.push(kind==='slime'?point:{...point,kind:kind as EnemyKind}); else knights.push({ ...point, job: kind as AllyJob });
  }
  // 戦闘を成立させ、処理量を抑えるための制限です。
  if (players.length !== 1 || slimes.length > 100 || gargoyles.length>100 || knights.length > 20) throw Error('playerを1点、敵は0〜100体、仲間は0〜20人にしてください。');
  // 同じIDで別の像を登録すると起動記録が衝突するため、読み込み時に拒否します。
  if(new Set(gargoyles.map(g=>g.statueId)).size!==gargoyles.length)throw Error('石像のオブジェクトIDが重複しています。');
  // 出現直後の重なりを防ぎます。
  const all = [...players, ...slimes, ...knights,...gargoyles]; for (let a = 0; a < all.length; a++) for (let b = a + 1; b < all.length; b++) if (Math.hypot(all[a].x - all[b].x, all[a].y - all[b].y) < 34) throw Error('出現位置同士を34ピクセル以上離してください。');
  // 階段の絵と点を同じマス単位へまとめ、重複した階段を1つにします。
  const stairs = new Map<string, Point>();
  // 階段の位置は足元のマスの中央として扱います。
  const addStairs = (x: number, y: number) => {
    // 点が少しずれていても、置いたマスで判定できるようにします。
    const col = Math.floor(x / 32), row = Math.floor(y / 32), point = { x: (col + 0.5) * 32, y: (row + 0.5) * 32 };
    // 壁の中やマップ外では階段を踏めないため、具体的な場所を案内します。
    if (!canStand({ width, height, tileSize: 32, walls } as Room, point.x, point.y, 10)) throw Error(`階段の横${col + 1}・縦${row + 1}を、壁のない歩ける床へ置いてください。`);
    // 同じマスに絵と点があっても、確認画面は1回だけ出します。
    stairs.set(`${col},${row}`, point);
  };
  // 共通階段の絵をGroundへ置くだけでも、階段として認識します。
  (ground.data as number[]).forEach((gid, index) => { if (gid === 89) addStairs(index % width * 32, Math.floor(index / width) * 32); });
  // 点で指定する従来の編集方法にも対応します。レイヤーがなくても遊べます。
  const transitions = layers.filter(layer => record(layer) && layer.name === 'Transitions');
  // 重複や非表示・位置ずれを、黙って無視しません。
  if (transitions.length > 1) throw Error('Transitionsレイヤーは1つにしてください。');
  // 点がある場合だけ、その形式と位置を検証します。
  if (transitions.length === 1) {
    // 外部のJSONは、内容を確認してから扱います。
    const layer = transitions[0]; if (!record(layer) || layer.type !== 'objectgroup' || !Array.isArray(layer.objects) || layer.visible === false || layer.x || layer.y || layer.offsetx || layer.offsety) throw Error('Transitionsは表示ON・位置ずれなしのオブジェクトレイヤーにしてください。');
    // 階段用の点だけを受け入れます。
    for (const point of layer.objects) { if (!record(point) || point.name !== 'stairs-down' || point.point !== true || !number(point.x) || !number(point.y)) throw Error('Transitionsにはstairs-downという名前の点を置いてください。'); addStairs(point.x, point.y); }
  }
  // 表示側と戦闘側で同じ部屋を共有します。
  // TiledのマッププロパティrandomSpawnsをfalseにすると、ボス会場で雑魚の自然出現を止められます。
  // Tiledのチェックで、その階層にランダム救出相手を1人出せます。
  // 階段の守護者はTiledのチェックボックスで第2層にだけ指定します。
  // 最終会場だけ二形態・傾向反映型のラスボスを有効にします。
  const adaptiveProperty=Array.isArray(data.properties)?data.properties.find((p:unknown)=>record(p)&&p.name==='adaptiveBoss'):undefined;
  if(adaptiveProperty&&(!record(adaptiveProperty)||adaptiveProperty.type!=='bool'||typeof adaptiveProperty.value!=='boolean'))throw Error('adaptiveBossはboolで設定してください。');
  const guardianProperty=Array.isArray(data.properties)?data.properties.find((p:unknown)=>record(p)&&p.name==='stairGuardian'):undefined;
  if(guardianProperty&&(!record(guardianProperty)||guardianProperty.type!=='bool'||typeof guardianProperty.value!=='boolean'))throw Error('stairGuardianはboolで設定してください。');
  const recruitProperty = Array.isArray(data.properties) ? data.properties.find((p: unknown) => record(p) && p.name === "randomAlly") : undefined;
  if (recruitProperty && (!record(recruitProperty) || recruitProperty.type !== "bool" || typeof recruitProperty.value !== "boolean")) throw Error("randomAllyはboolで設定してください。");
  const spawnProperty = Array.isArray(data.properties) ? data.properties.find((property: unknown) => record(property) && property.name === 'randomSpawns') : undefined;
  // 文字列などの誤設定は、意図しない敵出現を防ぐためエラーにします。
  if (spawnProperty && (!record(spawnProperty) || spawnProperty.type !== 'bool' || typeof spawnProperty.value !== 'boolean')) throw Error('randomSpawnsはTiledのbool（チェックボックス）で設定してください。');
  // 指定のない既存マップは、今までどおり自然出現します。
  // 神様の配置点があるマップだけ、ボス戦として読み込みます。
  const markers = layers.filter(layer => record(layer) && layer.name === 'BossMarkers'); let boss: Point | undefined;
  // 非表示や位置ずれを見落とさず、1体だけのボスを受け入れます。
  if (markers.length) {
    // Tiledの点は名前godで指定し、床の上へ置きます。
    const layer = markers[0]; if (markers.length !== 1 || !record(layer) || layer.type !== 'objectgroup' || layer.visible === false || layer.x || layer.y || layer.offsetx || layer.offsety || !Array.isArray(layer.objects) || layer.objects.length !== 1) throw Error('BossMarkersには表示ON・位置ずれなしでgodを1点置いてください。');
    // 外部JSONの座標と、開始位置との重なりを検証します。
    const point = layer.objects[0]; if (!record(point) || point.name !== 'god' || point.point !== true || !number(point.x) || !number(point.y) || !canStand({ width, height, tileSize: 32, walls } as Room, point.x, point.y, 16) || Math.hypot(point.x - players[0].x, point.y - players[0].y) < 64) throw Error('godは壁から離れた床へ、playerから64ピクセル以上離して置いてください。');
    // 検証できた位置だけを戦闘処理へ渡します。
    boss = { x: point.x, y: point.y };
  }
  // 宝箱はマスごとにまとめ、同じ場所へ二重に置いても報酬を増殖させません。
  const chestPoints = new Map<string, Point>(), potionPoints = new Map<string, Point>();
  // 調べ物や落ちている薬は、通れる床の上へ置きます。
  const addItem = (kind: string, x: number, y: number) => { const col = Math.floor(x / 32), row = Math.floor(y / 32), point = { x: col * 32 + 16, y: row * 32 + 16 }; if (!canStand({ width, height, tileSize: 32, walls } as Room, point.x, point.y, 8)) throw Error(`Itemsの横${col + 1}・縦${row + 1}を歩ける床へ置いてください。`); (kind === 'chest' ? chestPoints : potionPoints).set(`${col},${row}`, point); };
  // 既存の宝箱タイルは、Groundへ塗るだけで開けられるようにします。
  if (sharedTiles) for (const layer of [ground, wallLayer]) (layer.data as number[]).forEach((gid, index) => { if (isChestTile(gid)) addItem('chest', index % width * 32, Math.floor(index / width) * 32); });
  // 洞窟でも使えるよう、Itemsのchest点・potion点にも対応します。
  const itemLayers = layers.filter(layer => record(layer) && layer.name === 'Items');
  // 隠れた物や位置ずれを黙って無視せず、編集方法を案内します。
  if (itemLayers.length) { const layer = itemLayers[0]; if (itemLayers.length !== 1 || !record(layer) || layer.type !== 'objectgroup' || layer.visible === false || layer.x || layer.y || layer.offsetx || layer.offsety || !Array.isArray(layer.objects) || layer.objects.length > 200) throw Error('Itemsは表示ON・位置ずれなしのオブジェクトレイヤー1つ、点200個以内にしてください。'); for (const point of layer.objects) { if (!record(point) || point.point !== true || !['chest', 'potion'].includes(String(point.name)) || !number(point.x) || !number(point.y)) throw Error('Itemsにはchestかpotionという名前の点を置いてください。'); addItem(String(point.name), point.x, point.y); } }
  // ボス戦では雑魚を自動出現させず、神様との戦いに集中させます。
  const echoProperty=Array.isArray(data.properties)?data.properties.find((p:unknown)=>record(p)&&p.name==='echoBoss'):undefined;
  if(echoProperty&&(!record(echoProperty)||echoProperty.type!=='bool'||typeof echoProperty.value!=='boolean'))throw Error('echoBossはboolで設定してください。');
  return { echoBoss:echoProperty?.value===true,adaptiveBoss:adaptiveProperty?.value===true, stairGuardian:guardianProperty?.value===true, randomAlly: recruitProperty?.value === true, width, height, tileSize: 32, walls, player: players[0], slimes, gargoyles, stairs: [...stairs.values()], randomSpawns: boss ? false : spawnProperty ? spawnProperty.value as boolean : true, boss, chests: [...chestPoints.values()], potions: [...potionPoints.values()], knights };
}
// 足元の四角い当たり判定が床の上に収まるかを調べます。
export function canStand(room: Room, x: number, y: number, radius: number): boolean {
  // マップの外は壁として扱います。
  if (x - radius < 0 || y - radius < 0 || x + radius >= room.width * room.tileSize || y + radius >= room.height * room.tileSize) return false;
  // 足元がまたがる全タイルを確認します。
  for (let row = Math.floor((y - radius) / room.tileSize); row <= Math.floor((y + radius) / room.tileSize); row++) for (let col = Math.floor((x - radius) / room.tileSize); col <= Math.floor((x + radius) / room.tileSize); col++) if (room.walls.has(`${col},${row}`)) return false;
  // 壁がなければ移動できます。
  return true;
}
// 剣が壁の向こうの敵へ届かないよう、線分に壁がないか調べます。
export function lineClear(room: Room, from: Point, to: Point): boolean {
  // 4ピクセル刻みで調べ、細い壁も飛び越えません。
  const steps = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / 4));
  // 始点から終点の床を順番に確認します。
  for (let index = 0; index <= steps; index++) if (!canStand(room, from.x + (to.x - from.x) * index / steps, from.y + (to.y - from.y) * index / steps, 0)) return false;
  // 途中に壁がなければ攻撃が通ります。
  return true;
}
