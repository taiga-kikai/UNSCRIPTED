// 状態異常を本物の戦闘時計で進め、付与・継続ダメージ・反射・死亡を検証します。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Battle } from '../ゲーム本体/戦闘移動回復の中心処理.ts';
import { defaultBalance, parseBalance } from '../ゲーム本体/ゲーム設定の読み込み確認.ts';
// 成長や攻撃を混ぜず、状態異常だけのHP変化を観察します。
const b={...defaultBalance,playerHp:100,slimeHp:1000,skeletonHp:2000,bossHp:10000,slimeSpeed:0,knightSpeed:0,slimeTriggerRange:1,slimeWarningMs:10000,potionDropPercent:0};
const idle={x:0,y:0,aim:{x:401,y:400},attack:false,dodge:false};
// 仲間の全スキルを止め、回復や攻撃でテスト値が変わらないようにします。
function game(){const battle=new Battle({width:60,height:40,tileSize:32,walls:new Set(),player:{x:400,y:400},slimes:[{x:1000,y:1000}],knights:[{x:450,y:400,job:'knight'}],randomSpawns:false},b,()=>1);const ally=battle.knights[0];ally.rescued=true;ally.attackReady=Infinity;ally.skillReady=[Infinity,Infinity,Infinity];return battle;}
// 1フレームの上限と同じ50ms刻みで進め、一時停止も本番と同じ扱いにします。
function advance(battle:Battle,ms:number){for(let i=0;i<ms/50;i++)battle.step(50,idle);}
// 最大HP100なら炎は2×5、毒は1×10。付与の瞬間や期限後には追加しません。
test('炎は1秒ごとに最大HP2%を5回、毒は1%を10回与える',()=>{for(const [kind,seconds,left]of [['burn',5,90],['poison',10,90]] as const){const battle=game();assert.equal(battle.applyStatus({kind:'player'},kind,{kind:'enemy',id:0}),true);advance(battle,950);assert.equal(battle.player.hp,100);advance(battle,seconds*1000-950);assert.ok(Math.abs(battle.player.hp-left)<1e-8);assert.deepEqual(battle.statusKinds({kind:'player'}),[]);advance(battle,2000);assert.ok(Math.abs(battle.player.hp-left)<1e-8);}});
// 毒と炎を同時に受けても、それぞれの周期と終了時刻を保ちます。
test('毒と炎は併存し、同じ種類は重ならず時間だけ更新する',()=>{const battle=game();battle.applyStatus({kind:'player'},'burn');battle.applyStatus({kind:'player'},'poison');advance(battle,1000);assert.equal(battle.player.hp,97);advance(battle,500);battle.applyStatus({kind:'player'},'burn');assert.equal(battle.ailments.length,2);const burn=battle.ailments.find(effect=>effect.kind==='burn')!;assert.equal(burn.until,6500);assert.equal(burn.nextTick,2000);advance(battle,500);assert.equal(battle.player.hp,94);assert.deepEqual(battle.statusKinds({kind:'player'}).sort(),['burn','poison']);});
// 防御・回避・攻撃後の無敵によって継続ダメージが消えないことを確認します。
test('仲間・スライム・スケルトン・ボスも各自の最大HPが基準になる',()=>{const battle=game(),ally=battle.knights[0];ally.hurtUntil=10000;ally.dodgeUntil=10000;battle.applyStatus({kind:'ally',id:ally.id},'poison');const normal=battle.slimes[0],skeleton={...normal,id:1,skeleton:true,hp:b.skeletonHp},boss={...normal,id:2,boss:true,hp:b.bossHp};battle.slimes.push(skeleton,boss);for(const enemy of battle.slimes)battle.applyStatus({kind:'enemy',id:enemy.id},'burn',{kind:'player'});advance(battle,1000);assert.ok(Math.abs(ally.hp-b.knightHp*.99)<1e-8);assert.equal(normal.hp,b.slimeHp*.98);assert.equal(skeleton.hp,b.skeletonHp*.98);assert.equal(boss.hp,b.bossHp*.98);});
// 操作する騎士も仲間の騎士も、付与元に1回だけ状態を返します。
test('騎士のカウンターは敵とFF元に反射し、反射同士でも往復しない',()=>{const battle=game(),ally=battle.knights[0];ally.counterUntil=5000;assert.equal(battle.applyStatus({kind:'ally',id:ally.id},'burn',{kind:'enemy',id:0}),true);assert.deepEqual(battle.statusKinds({kind:'ally',id:ally.id}),[]);assert.deepEqual(battle.statusKinds({kind:'enemy',id:0}),['burn']);battle.player.job='knight';battle.player.counterUntil=5000;battle.applyStatus({kind:'player'},'poison',{kind:'ally',id:ally.id});assert.deepEqual(battle.statusKinds({kind:'player'}),[]);assert.deepEqual(battle.statusKinds({kind:'ally',id:ally.id}),['poison']);advance(battle,1000);assert.equal(battle.slimes[0].hp,b.slimeHp*.98);assert.ok(ally.hp<b.knightHp);});
// プレイヤーの別名-1でも、カウンターとプロフィールが同一人物を参照します。
test('操作キャラの内部番号-1も反射・状態更新で同一対象になる',()=>{const battle=game();battle.player.counterUntil=5000;battle.applyStatus({kind:'ally',id:-1},'poison',{kind:'enemy',id:0});assert.deepEqual(battle.statusKinds({kind:'player'}),[]);assert.deepEqual(battle.statusKinds({kind:'enemy',id:0}),['poison']);});
// メニューを開いた時間は、持続時間にもダメージ間隔にも足しません。
test('一時停止中は時間もダメージも進まず、付与も受け付けない',()=>{const battle=game();battle.applyStatus({kind:'player'},'poison');advance(battle,500);battle.paused=true;advance(battle,10000);assert.equal(battle.elapsed,500);assert.equal(battle.player.hp,100);assert.equal(battle.applyStatus({kind:'player'},'burn'),false);battle.paused=false;advance(battle,500);assert.equal(battle.player.hp,99);});
// 毒で戦闘不能になっても通常の蘇生が機能し、状態は棺桶へ残しません。
test('死亡時に毒炎を解除し、蘇生後へ持ち越さない',()=>{const battle=game(),ally=battle.knights[0];battle.player.hp=1;battle.applyStatus({kind:'player'},'poison');advance(battle,1000);assert.equal(battle.player.hp,0);assert.equal(battle.result,'playing');assert.deepEqual(battle.statusKinds({kind:'player'}),[]);assert.equal(battle.ailments.length,0);advance(battle,b.reviveDurationMs+1000);assert.ok(battle.player.hp>0);assert.equal(battle.applyStatus({kind:'enemy',id:999},'burn'),false);ally.hp=0;assert.equal(battle.applyStatus({kind:'ally',id:ally.id},'poison'),false);});
// ボスへの炎で勝利し、通常敵への毒でも経験値とドロップの入口を維持します。
test('状態異常で敵を倒すと経験値を得て、ボスならクリアする',()=>{const battle=game();battle.slimes[0].hp=1;battle.applyStatus({kind:'enemy',id:0},'poison',{kind:'player'});advance(battle,1000);assert.equal(battle.slimes[0].hp,0);assert.ok(battle.player.experience>0||battle.player.level>1);const boss=game();boss.slimes[0].boss=true;boss.slimes[0].hp=1;boss.applyStatus({kind:'enemy',id:0},'burn',{kind:'player'});advance(boss,1000);assert.equal(boss.result,'won');});
// 階層移動で古い敵の状態を持ち込まず、生存するパーティーの経過時間は維持します。
test('階層移動はパーティーの状態を保持し、古い敵の状態を解除する',()=>{const battle=game();battle.applyStatus({kind:'player'},'poison');battle.applyStatus({kind:'enemy',id:0},'burn');advance(battle,500);battle.enterRoom({...battle.room,player:{x:600,y:600},slimes:[]});assert.deepEqual(battle.statusKinds({kind:'player'}),['poison']);assert.equal(battle.ailments.length,1);advance(battle,500);assert.equal(battle.player.hp,99);});
// 不正な設定は読み込み時点で拒否し、無限に継続ダメージを計算させません。
test('状態異常の割合・間隔の不正値を拒否する',()=>{assert.doesNotThrow(()=>parseBalance(defaultBalance));assert.throws(()=>parseBalance({...defaultBalance,burnDamagePercent:101}));assert.throws(()=>parseBalance({...b,poisonTickIntervalMs:0}));assert.throws(()=>parseBalance({...b,burnTickIntervalMs:10000}));});
