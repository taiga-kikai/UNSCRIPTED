// 棺桶からの復帰と、主人公死亡後も仲間が戦う条件を検査します。
import { test } from 'node:test';
// HP・時間・全滅判定を比較します。
import assert from 'node:assert/strict';
// 本番と同じ戦闘処理を、画面なしで動かします。
import { Battle } from '../ゲーム本体/戦闘移動回復の中心処理.ts';
// 設定検証も共通のものを使います。
import { defaultBalance, parseBalance } from '../ゲーム本体/ゲーム設定の読み込み確認.ts';
// 仮の部屋を作るため、地形の型を読みます。
import type { Room } from '../ゲーム本体/Tiledマップの読み込みと検証.ts';
// 蘇生の決定値は固定し、編集された能力値から検査を切り離します。
const balance = { ...defaultBalance, reviveRangeTiles: 2, reviveDurationMs: 5000, reviveHpPercent: 30, playerHp: 100, knightHp: 160 };
// 敵のいない床へ、2マス以内の仲間を配置します。
const room = (): Room => ({ width: 40, height: 24, tileSize: 32, walls: new Set(), player: { x: 400, y: 304 }, slimes: [], knights: [{ x: 440, y: 304 }], randomSpawns: false });
// 移動・攻撃をしない操作です。
const idle = { x: 0, y: 0, aim: { x: 600, y: 304 }, attack: false, dodge: false };
// 実際と同じ短いフレームで、指定した時間を経過させます。
function advance(game: Battle, frames: number) { for (let i = 0; i < frames; i++) game.step(50, idle); }
// 生きている主人公が範囲内で付き添うと、仲間がHP30%で起きます。
test('2マス以内にいると5秒ちょうどで仲間をHP30%へ蘇生する', () => {
  // 仲間を救出済み・HP0にし、プレイヤーが近くにいる状態です。
  const game = new Battle(room(), balance); game.knights[0].rescued = true; game.knights[0].hp = 0;
  // 5秒未満ではHP0のまま、ゲージだけが進みます。
  advance(game, 99); assert.equal(game.knights[0].hp, 0); assert.equal(game.revivals[0].progressMs, 4950); assert.equal(game.result, 'playing');
  // 5秒で最大HP160の30%、48HPへ戻ります。
  game.step(50, idle); assert.equal(game.knights[0].hp, 48); assert.equal(game.revivals.length, 0); assert.equal(game.knights[0].rescued, true);
});
// 移動・攻撃・回避でも継続し、離れた時間を足し合わせないようにします。
test('蘇生は離脱でリセットし行動中は継続し、メニュー停止中は凍結する', () => {
  // 途中まで進め、停止時に時間が増えないことを確認します。
  const game = new Battle(room(), balance); game.knights[0].rescued = true; game.knights[0].hp = 0; advance(game, 40); game.paused = true; const progress = game.revivals[0].progressMs; advance(game, 40); assert.equal(game.revivals[0].progressMs, progress); game.paused = false;
  // 範囲内の移動・攻撃・回避でも、経過時間を継続します。
  game.step(50, { ...idle, x: 1 }); assert.equal(game.revivals[0].progressMs, progress + 50);
  game.step(50, { ...idle, attack: true }); assert.equal(game.revivals[0].progressMs, progress + 100);
  game.step(50, { ...idle, dodge: true }); assert.equal(game.revivals[0].progressMs, progress + 150);
  // 一度離れた場合は、元の位置へ戻っても最初からです。
  game.player.x = 100; advance(game, 10); assert.equal(game.revivals.length, 0); game.player.x = 400; game.step(50, idle); assert.equal(game.revivals[0].progressMs, 50);
});
// 主人公が棺桶でも仲間が生存すれば、入力だけを止めて救助を続行します。
test('主人公が倒れても仲間が5秒付き添って蘇生し、死亡中の入力は無効', () => {
  // 生存する救出済みの騎士を残して、主人公を倒します。
  const game = new Battle(room(), balance); game.knights[0].rescued = true; game.player.hp = 0; const position = { x: game.player.x, y: game.player.y }, potions = game.potionCount;
  // 死亡中の移動・回避・スキル・薬の操作は消費も移動も発生しません。
  for (let i = 0; i < 99; i++) game.step(50, { ...idle, x: 1, attack: true, dodge: true, skill: 3, potion: true, interact: true }); assert.equal(game.result, 'playing'); assert.equal(game.player.hp, 0); assert.equal(game.player.x, position.x); assert.equal(game.player.y, position.y); assert.equal(game.potionCount, potions); assert.equal(game.attackReady, 0); assert.deepEqual(game.skillReady, [0, 0, 0]); assert.equal(game.revivals[0].target, 'player'); assert.equal(game.revivals[0].progressMs, 4950);
  // 5秒ちょうどで主人公は30HPへ復帰します。
  game.step(50, idle); assert.equal(game.player.hp, 30); assert.equal(game.result, 'playing');
});
// 複数人が近くても5秒を短縮せず、騎士同士でも救助できるようにします。
test('人数で蘇生を加速させず、騎士も別の騎士を助けられる', () => {
  // 主人公のそばに2人いても、100フレームが必要です。
  const game = new Battle({ ...room(), knights: [{ x: 440, y: 304 }, { x: 450, y: 320 }] }, balance); for (const knight of game.knights) knight.rescued = true; game.player.hp = 0; advance(game, 99); assert.equal(game.player.hp, 0); assert.equal(game.revivals.length, 1); game.step(50, idle); assert.equal(game.player.hp, 30);
  // 主人公が離れている場合は、騎士が近くの仲間を蘇生します。
  const friends = new Battle({ ...room(), player: { x: 1000, y: 304 }, knights: [{ x: 440, y: 304 }, { x: 480, y: 304 }] }, balance); for (const knight of friends.knights) knight.rescued = true; friends.knights[0].hp = 0; advance(friends, 100); assert.equal(friends.knights[0].hp, 48); assert.equal(friends.result, 'playing');
});
// 蘇生できる味方がいない場合だけ、全滅として終了します。
test('救助役が死ぬと進捗を捨てて全滅し、未救出の騎士はチームへ数えない', () => {
  // 未救出の騎士が遠くで生きていても、仲間全滅を取り消しません。
  const game = new Battle({ ...room(), knights: [{ x: 440, y: 304 }, { x: 800, y: 304 }] }, balance); game.knights[0].rescued = true; game.player.hp = 0; advance(game, 40); assert.ok(game.revivals.length); game.knights[0].hp = 0; game.step(50, idle); assert.equal(game.result, 'lost'); assert.equal(game.revivals.length, 0); advance(game, 120); assert.equal(game.player.hp, 0);
  // 主人公1人だけの場合も、HP0で全滅です。
  const solo = new Battle({ ...room(), knights: [] }, balance); solo.player.hp = 0; solo.step(50, idle); assert.equal(solo.result, 'lost');
});
// 壁越しの蘇生を防ぎ、主人公死亡後は生存仲間へ敵の狙いを変えます。
test('壁越しには蘇生できず、主人公死亡後も敵は生きている仲間を狙う', () => {
  // 壁で隔てた棺桶へ、主人公のゲージは進みません。
  const data = room(); data.knights = [{ x: 464, y: 304 }]; data.walls.add('13,9'); const game = new Battle(data, balance); game.knights[0].rescued = true; game.knights[0].hp = 0; advance(game, 110); assert.equal(game.knights[0].hp, 0); assert.equal(game.revivals.length, 0);
  // 棺桶の主人公ではなく、右側の生存仲間へ弓の照準を出します。
  const enemies = new Battle({ ...room(), knights: [{ x: 480, y: 304 }], slimes: [{ x: 600, y: 304 }] }, balance); enemies.knights[0].rescued = true; enemies.player.hp = 0; enemies.slimes[0].skeleton = true; enemies.step(50, idle); assert.equal(enemies.result, 'playing'); assert.equal(enemies.slimes[0].phase, 'warning'); assert.ok(enemies.slimes[0].blast.x > enemies.player.x);
  // 蘇生設定の誤入力も、ゲームへ渡す前に拒否します。
  for (const invalid of [{ reviveDurationMs: 0 }, { reviveHpPercent: 101 }, { reviveRangeTiles: 101 }]) assert.throws(() => parseBalance({ ...balance, ...invalid }));
});

// 生存者全員を棺桶へ集めず、付き添い1人と戦闘を続ける1人に分かれることを確認します。
test('NPC1人が蘇生サークルにいれば他のNPCは攻撃を続け、死亡時は交代する',()=>{const g=new Battle({...room(),knights:[{x:440,y:304},{x:700,y:304}],slimes:[{x:740,y:304}]},{...balance,slimeHp:10000,slimeSpeed:0},()=>.5);for(const k of g.knights)k.rescued=true;g.player.hp=0;g.slimes[0].phase='recover';g.slimes[0].until=999999;g.step(50,idle);assert.equal(g.knights[0].reviveTarget,'player');assert.equal(g.knights[1].reviveTarget,undefined);assert.equal(g.knights[1].targetId,g.slimes[0].id);assert.ok(g.slimes[0].hp<10000);const progress=g.revivals[0].progressMs;g.step(50,idle);assert.equal(g.revivals[0].progressMs,progress+50);g.knights[0].hp=0;g.step(50,idle);assert.equal(g.knights[1].reviveTarget,'player');assert.equal(g.knights[1].walking,true);});
// 主人公が範囲内にいるだけでも担当済みとして扱い、ほかのNPCを戦闘へ残します。
test('主人公が付き添う棺桶へNPCは集まらず、同じ担当がサークルを離れたら救助へ切り替わる',()=>{const g=new Battle({...room(),knights:[{x:440,y:304},{x:500,y:304}],slimes:[{x:540,y:304}]},{...balance,slimeHp:10000,slimeSpeed:0},()=>.5);for(const k of g.knights)k.rescued=true;g.knights[0].hp=0;g.slimes[0].phase='recover';g.slimes[0].until=999999;g.step(50,idle);assert.equal(g.revivals[0].helper,'player');assert.equal(g.knights[1].reviveTarget,undefined);assert.equal(g.knights[1].targetId,g.slimes[0].id);g.player.x=1000;g.step(50,idle);assert.equal(g.knights[1].reviveTarget,'knight:'+g.knights[0].id);});
// 複数の棺桶がある場合も、各担当が分かれ、同じ人へ重複依頼しないようにします。
test('複数の棺桶には別のNPCを1人ずつ割り当てる',()=>{const g=new Battle({...room(),knights:[{x:700,y:304},{x:440,y:304},{x:720,y:304}]},balance);for(const k of g.knights)k.rescued=true;g.player.hp=0;g.knights[0].hp=0;g.step(50,idle);assert.equal(g.knights[1].reviveTarget,'player');assert.equal(g.knights[2].reviveTarget,'knight:'+g.knights[0].id);assert.equal(g.revivals.length,2);});
// 世界の消去の安全円内でも、救助担当の情報と5秒の蘇生を継続します。
test('世界の消去の予兆中も安全円内の仲間が主人公を蘇生できる',()=>{
 const game=new Battle(room(),balance),helper=game.knights[0];helper.rescued=true;game.player.hp=0;
 // 敵の攻撃処理は進めず、本物の安全円回避と蘇生処理の組み合わせを確認します。
 game.slimes.push({id:999,x:700,y:304,hp:100,phase:'warning',until:999999,blast:{x:420,y:304},flashUntil:0,finalBoss:{pattern:4,introComplete:true}} as any);
 for(let i=0;i<100;i++){(game as any).advanceKnights(50);(game as any).advanceRevivals(50);if(i===49)assert.equal(game.revivals[0].progressMs,2500);}
 assert.ok(game.player.hp>0);assert.equal(game.revivals.length,0);
});
