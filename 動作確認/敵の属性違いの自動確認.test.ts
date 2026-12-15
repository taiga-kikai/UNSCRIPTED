// 自動で組み立てた画像名も共通の対応表で日本語名へ統一します。
import {imagePath} from '../ゲーム本体/画像の日本語パスを解決する.ts';
// 新しい敵は実際の戦闘・Tiled検証・状態付与を通して検査します。
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {Battle,type Slime} from '../ゲーム本体/戦闘移動回復の中心処理.ts';
import {defaultBalance,parseBalance} from '../ゲーム本体/ゲーム設定の読み込み確認.ts';
import {parseRoom,type Room} from '../ゲーム本体/Tiledマップの読み込みと検証.ts';
import {enemyKinds,enemyProfile,rollEnemyKind,type EnemyKind} from '../ゲーム本体/モンスターの種類と画像名.ts';
// 敵の移動を止め、短い予兆で命中・回復を観察します。元設定は変更しません。
const b={...defaultBalance,slimeHp:1000,skeletonHp:1000,playerHp:100,slimeSpeed:0,skeletonSpeed:0,slimeDamage:1,skeletonDamage:1,slimeWarningMs:100,skeletonWarningMs:100,skeletonRecoveryMs:1000,potionDropPercent:0};
const idle={x:0,y:0,aim:{x:700,y:400},attack:false,dodge:false};
function room(kinds:EnemyKind[]):Room{return {width:40,height:30,tileSize:32,walls:new Set(),player:{x:400,y:400},slimes:kinds.map((kind,i)=>({x:440+i*100,y:400,kind})),randomSpawns:false};}
function advance(game:Battle,ms:number){for(let i=0;i<ms/50;i++)game.step(50,idle);}
// TiledのSpawnsへ各名の点を置けば、攻撃方式と属性を登録できます。
test('Tiledの全敵名を読み、属性・回復役・新種を生成する',()=>{const data=JSON.parse(fs.readFileSync(imagePath(new URL('../public/マップ/第1層洞窟のマップ.tmj',import.meta.url)),'utf8'));data.width=40;data.height=20;data.layers=[{type:'tilelayer',name:'Ground',width:40,height:20,data:Array(800).fill(1)},{type:'tilelayer',name:'Walls',width:40,height:20,data:Array(800).fill(0)},{type:'objectgroup',name:'Spawns',objects:[{name:'player',point:true,x:80,y:80},...enemyKinds.map((name,i)=>({name,point:true,x:160+(i%12)*80,y:160+Math.floor(i/12)*80}))]}];const parsed=parseRoom(data),battle=new Battle(parsed,b);assert.equal(battle.slimes.length,enemyKinds.length);assert.deepEqual(battle.slimes.map(enemy=>[!!enemy.skeleton,enemy.variant]),enemyKinds.map(kind=>{const p=enemyProfile(kind);return [p.skeleton,p.variant];}));data.layers[2].objects[1].name='heal-skeleton';assert.throws(()=>parseRoom(data));});
// 割合の境界で、毒→炎→ヒール→通常の残りになることを確認します。
test('ファミリー内の出現割合と0％・100％を扱う',()=>{assert.equal(rollEnemyKind(false,0,b),'poison-slime');assert.equal(rollEnemyKind(false,.2,b),'fire-slime');assert.equal(rollEnemyKind(false,.4,b),'heal-slime');assert.equal(rollEnemyKind(false,.5,b),'slime');assert.equal(rollEnemyKind(true,0,b),'poison-skeleton');assert.equal(rollEnemyKind(true,.25,b),'fire-skeleton');assert.equal(rollEnemyKind(true,.5,b),'skeleton');assert.equal(rollEnemyKind(false,.2,{...b,poisonSlimeSpawnPercent:0,fireSlimeSpawnPercent:0,healSlimeSpawnPercent:0}),'slime');});
// 既存の出現間隔と上限を使いながら、追加種が時間経過で出ます。
test('時間経過で新しい敵を抽選し、同時出現上限も守る',()=>{for(const [skeleton,roll,expected]of [[0,.1,'poison'],[0,.3,'fire'],[0,.45,'heal'],[100,.1,'poison'],[100,.4,'fire']] as const){const game=new Battle({...room([]),randomSpawns:true},{...b,skeletonSpawnPercent:skeleton,hobgoblinSpawnPercent:0,spawnIntervalSeconds:.1,spawnMinDistanceTiles:2,maxMonsters:1},()=>roll);advance(game,500);assert.equal(game.slimes.length,1);assert.equal(game.slimes[0].variant,expected);assert.equal(game.slimes[0].skeleton,skeleton===100);}});
// スライムは予兆後の実際の攻撃で、毒・炎を付与します。
test('毒・炎スライムは攻撃命中時に対応状態を付与する',()=>{for(const [kind,effect]of [['poison-slime','poison'],['fire-slime','burn']] as const){const game=new Battle(room([kind]),b);advance(game,200);assert.ok(game.player.hp<100);assert.ok(game.statusKinds({kind:'player'}).includes(effect));const dodge=new Battle(room([kind]),b);dodge.player.dodgeUntil=10000;advance(dodge,200);assert.equal(dodge.player.hp,100);assert.deepEqual(dodge.statusKinds({kind:'player'}),[]);}});
// 矢は発射時の属性を保持し、プレイヤー・仲間・別の敵へ命中できます。
test('毒・炎スケルトンの矢が実際に命中して状態を付与する',()=>{for(const [kind,effect]of [['poison-skeleton','poison'],['fire-skeleton','burn']] as const){const game=new Battle(room([kind]),b);game.slimes[0].x=550;advance(game,1500);assert.ok(game.player.hp<100);assert.ok(game.statusKinds({kind:'player'}).includes(effect));}});
// 属性免疫は同種だけで、逆属性と通常ダメージは有効です。
test('炎系は炎、毒系は毒だけ無効。逆属性と物理攻撃は通る',()=>{for(const kind of ['fire-slime','fire-skeleton','poison-slime','poison-skeleton'] as const){const game=new Battle(room([kind]),b),fire=kind.startsWith('fire');assert.equal(game.applyStatus({kind:'enemy',id:0},fire?'burn':'poison',{kind:'player'}),false);assert.equal(game.applyStatus({kind:'enemy',id:0},fire?'poison':'burn',{kind:'player'}),true);game.step(50,{...idle,attack:true});assert.ok(game.slimes[0].hp<1000);}});
// 自分の属性を反射されても耐性を維持し、騎士へ状態を残しません。
test('騎士が反射した炎・毒も、付与元が同属性なら無効',()=>{for(const [kind,status]of [['fire-slime','burn'],['poison-skeleton','poison']] as const){const game=new Battle(room([kind]),b);game.player.job='knight';game.player.counterUntil=10000;assert.equal(game.applyStatus({kind:'player'},status,{kind:'enemy',id:0}),false);assert.deepEqual(game.statusKinds({kind:'player'}),[]);assert.deepEqual(game.statusKinds({kind:'enemy',id:0}),[]);}});
// ピンクは自分以外の敵だけを回復し、操作キャラを回復・攻撃しません。
test('ヒールスライムは敵1体を回復し、攻撃せず、自分や主人公は回復しない',()=>{const game=new Battle({...room(['heal-slime','slime']),player:{x:80,y:80}},b),healer=game.slimes[0],target=game.slimes[1];healer.hp=500;target.hp=400;game.player.hp=50;advance(game,50);assert.equal(target.hp,480);assert.equal(healer.hp,500);assert.equal(game.player.hp,50);assert.equal(game.arrows.length,0);advance(game,2950);assert.equal(target.hp,480);advance(game,50);assert.equal(target.hp,560);game.paused=true;advance(game,6000);assert.equal(target.hp,560);});
// 壁・距離・死亡・最大HPを共通の回復判定で守ります。
test('ヒールは壁越し・死亡者に効かず、最大HPを超えない',()=>{const game=new Battle({...room(['heal-slime','slime']),player:{x:80,y:80}},b);game.slimes[1].hp=990;advance(game,50);assert.equal(game.slimes[1].hp,1000);game.slimes[1].hp=0;advance(game,4000);assert.equal(game.slimes[1].hp,0);const blocked=new Battle({...room(['heal-slime','slime']),player:{x:80,y:80}},b);blocked.room.walls.add('15,12');blocked.slimes[1].hp=400;advance(blocked,4000);assert.equal(blocked.slimes[1].hp,400);});
// 比率の合計を超える設定は、誤った抽選を始める前に拒否します。
test('新種の割合と回復量を検証し、全属性0％も許可する',()=>{assert.doesNotThrow(()=>parseBalance(defaultBalance));assert.doesNotThrow(()=>parseBalance({...defaultBalance,poisonSlimeSpawnPercent:0,fireSlimeSpawnPercent:0,healSlimeSpawnPercent:0,poisonSkeletonSpawnPercent:0,fireSkeletonSpawnPercent:0}));assert.throws(()=>parseBalance({...defaultBalance,poisonSlimeSpawnPercent:80,fireSlimeSpawnPercent:30}));assert.throws(()=>parseBalance({...defaultBalance,poisonSkeletonSpawnPercent:70,fireSkeletonSpawnPercent:40}));assert.throws(()=>parseBalance({...defaultBalance,healSlimeHealPercent:101}));});
