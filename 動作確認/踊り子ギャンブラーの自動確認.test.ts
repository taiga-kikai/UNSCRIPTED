// 新職の生死・確率の境界・全系統装備を、画像に依存しない戦闘で確認します。
import test from 'node:test';
import assert from 'node:assert/strict';
import {Battle} from '../ゲーム本体/戦闘移動回復の中心処理.ts';
import {allyProfile,type AllyJob} from '../ゲーム本体/職業ごとの仲間の基本設定.ts';
import {defaultBalance as b,parseBalance} from '../ゲーム本体/ゲーム設定の読み込み確認.ts';
import {knightStats} from '../ゲーム本体/経験値レベル覚醒の計算.ts';
import {weaponCompatible,rollChestWeapon} from '../ゲーム本体/武器の種類装備条件抽選.ts';
const room={width:40,height:30,tileSize:32,walls:new Set<string>(),player:{x:400,y:400},slimes:[],randomSpawns:false};
const idle={x:0,y:0,aim:{x:600,y:400},attack:false,dodge:false};
function game(job:AllyJob,random=()=>.9){const g=new Battle(room,{...b,slimeExperience:0},random);g.configureParty({player:job,companions:[]});return g;}
function enemy(g:Battle,x=430){const e=(g as any).makeSlime({x,y:400,kind:'slime'});e.hp=10000;e.until=Infinity;e.phase='recover';g.slimes.push(e);return e;}
// 改名で既存データの内部名を変えず、回復力と成長の関係を守ります。
test('僧侶への改名と新職の能力・覚醒を確認する',()=>{assert.equal(allyProfile('support-mage',b).name,'僧侶');assert.ok(allyProfile('dancer',b).attack<b.attackDamage);assert.ok(allyProfile('dancer',b).hp<b.playerHp);assert.ok(knightStats(1,b,'dancer').healing<knightStats(1,b,'support-mage').healing);assert.ok(allyProfile('gambler',b).attack<b.attackDamage);assert.throws(()=>parseBalance({...b,gamblerExecutePercent:101}));});
// 死亡・未救出・覚醒の各状態でオーラを切り替え、複数人分を掛けないようにします。
test('踊り子の速度オーラは生存中のみ、最も強い1つだけ',()=>{const g=game('warrior');g.configureParty({player:'warrior',companions:['dancer','gambler']});const dancer=g.knights.find(k=>k.job==='dancer')!;assert.equal(g.partySpeedMultiplier,1.3);dancer.level=15;assert.equal(g.partySpeedMultiplier,1.7);dancer.hp=0;assert.equal(g.partySpeedMultiplier,1);dancer.hp=1;dancer.rescued=false;assert.equal(g.partySpeedMultiplier,1);});
// 通常攻撃は前方だけへ当たり、第三スキルの全周攻撃は別に残します。
test('踊り子は弱い前方扇形通常攻撃と、予兆後の前進範囲技を使う',()=>{const g=game('dancer');const left=enemy(g,370),right=enemy(g,430);g.step(16,{...idle,attack:true});assert.equal(left.hp,10000);assert.ok(right.hp<10000);assert.ok(10000-right.hp<g.stats.attack);g.player.level=13;g.player.hp=g.stats.maxHp;g.step(16,{...idle,skill:3 as const});assert.equal(g.attackWarnings.length,1);for(let i=0;i<30;i++)g.step(50,idle);assert.ok(g.player.x>400);g.player.hp=0;assert.equal(g.partySpeedMultiplier,1);});
// 生存するギャンブラーのレジェンド区間は25％、覚醒後35％です。
test('ギャンブラーの宝箱抽選と覚醒後の確率・ミミック率',()=>{const g=game('gambler');assert.equal(g.chestBalance.chestLegendPercent,25);assert.match(rollChestWeapon(['gambler'],()=>.76,g.chestBalance),/^legend-/);assert.equal(g.gamblerMimicChance,b.gamblerMimicPercent);g.player.level=15;assert.equal(g.chestBalance.chestLegendPercent,35);assert.equal(g.gamblerMimicChance,b.gamblerMimicPercent/2);assert.equal(g.chestBalance.chestRarePercent+g.chestBalance.chestEpicPercent+g.chestBalance.chestLegendPercent,100);});
// 武器種は変わってもギャンブラー本人の低い能力値を使い、慈愛の杖は回復を行います。
test('ギャンブラーは全武器を装備し、弓・短剣・回復杖の方式を引き継ぐ',()=>{for(const weapon of ['iron-bow','iron-dagger','legend-healing-staff'] as const){const g=game('gambler');assert.ok(weaponCompatible(weapon,'gambler'));g.weaponCounts[weapon]=1;g.paused=true;assert.ok(g.equipWeapon(weapon));g.paused=false;g.player.hp=10;enemy(g,600);g.step(16,{...idle,attack:true});if(weapon==='iron-bow'){assert.equal(g.allyShots.length,1);assert.equal(g.allyShots[0].magic,false);}if(weapon==='iron-dagger')assert.equal((g as any).normalFollowups.length,1);if(weapon==='legend-healing-staff'){assert.equal(g.allyShots.length,1);assert.ok(g.player.hp>10);assert.equal((g as any).normalFollowups.length,0);}}});
// 50％の境界と一撃必殺の失敗を確認し、ボスは成功しても即死させません。
test('ギャンブラーの回復・毒と、大勝負は外れ不発、ボス成功時25％',()=>{for(const roll of [.49,.5]){const g=game('gambler',()=>roll);g.player.level=13;g.step(16,{...idle,skill:1 as const});assert.equal(!!g.partyRegen,roll<.5);assert.equal(g.ailments.length>0,roll>=.5);}const g=game('gambler',()=>0);g.player.level=13;const e=enemy(g);e.boss=true;const before=e.hp;(g as any).specialJobSkill(g.player,3);assert.ok(e.hp>0&&e.hp<before);const h=game('gambler',()=>.9);h.player.level=13;const target=enemy(h);(h as any).specialJobSkill(h.player,3);assert.equal(target.hp,10000);});
// 召喚地点は床に限り、置けない場合にCDを消費しません。
test('宝箱召喚は空いた床に1個だけ置き、壁の中に生成しない',()=>{const g=game('gambler');for(let i=0;i<12;i++)g.chests.push({x:800+i*32,y:700,opened:false});g.player.level=8;g.step(16,{...idle,skill:2 as const});assert.equal(g.chests.length,13);assert.equal(g.chests[12].mimicChance,b.gamblerSummonMimicPercent);assert.ok(g.player.skillReady[1]>g.elapsed);});

// 救出済みの新職NPCも、習得済みの技をCD終了後に自動使用します。
test('踊り子・ギャンブラーのNPCが自動で技を発動する',()=>{for(const job of ['dancer','gambler'] as const){const g=game('warrior',()=>0);g.configureParty({player:'warrior',companions:[job,'archer']});const actor=g.knights.find(k=>k.job===job)!;actor.level=13;actor.hp=knightStats(13,b,job).maxHp;const e=enemy(g,actor.x+40);e.y=actor.y;g.player.hp=20;g.step(16,idle);assert.ok(actor.skillReady[0]>g.elapsed);assert.ok(actor.skillReady[1]>g.elapsed);assert.ok(actor.skillReady[2]>g.elapsed);if(job==='dancer')assert.ok(g.danceBuffUntil>g.elapsed);else assert.ok(g.chests.some(c=>c.summoned));}});

// 繰り返し通常攻撃しても背後の味方を巻き込まず、第三スキルは全周攻撃を保つか確認します。
test('踊り子の通常攻撃は背後の味方へ当たらず、第三スキルは全周へ当たる',()=>{const g=game('dancer');g.configureParty({player:'dancer',companions:['knight','gambler']});g.balance.knightSpeed=0;g.knights[1].x=1200;const friend=g.knights[0];friend.x=360;friend.y=400;friend.attackReady=999999;const hp=friend.hp;const e=enemy(g,440);g.step(16,{...idle,attack:true});const first=e.hp;for(let i=0;i<10;i++)g.step(50,idle);g.step(16,{...idle,attack:true});assert.equal(friend.hp,hp);assert.ok(e.hp<first);(g as any).danceCircle(g.player,b.dancerSpinRadius,30);assert.ok(friend.hp<hp);assert.throws(()=>parseBalance({...b,dancerNormalArcDegrees:181}));});
