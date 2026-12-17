// 今回の実際のバランス値と、窃盗の最後の一撃の条件を確認します。
import test from 'node:test';
import assert from 'node:assert/strict';
import {Battle} from '../ゲーム本体/戦闘移動回復の中心処理.ts';
import {defaultBalance as b} from '../ゲーム本体/ゲーム設定の読み込み確認.ts';
import {jobSpeed} from '../ゲーム本体/出会う仲間の選出と配置.ts';
import {knightStats} from '../ゲーム本体/経験値レベル覚醒の計算.ts';
import {guardianPower} from '../ゲーム本体/中ボスの出現と討伐イベント.ts';
import {finalBossPower} from '../ゲーム本体/本編ラスボスの能力と形態.ts';
const idle={x:0,y:0,aim:{x:600,y:400},attack:false,dodge:false};
const room={width:40,height:30,tileSize:32,walls:new Set<string>(),player:{x:400,y:400},slimes:[],randomSpawns:false};
function game(job:'warrior'|'thief'|'knight'|'archer',random=()=>.5){const g=new Battle(room,{...b,potionDropPercent:0,slimeExperience:0},random);g.configureParty({player:job,companions:[]});return g;}
function enemy(g:Battle,hp=1000,x=430,y=400){const e=(g as any).makeSlime({x,y,kind:'slime'});e.hp=hp;e.phase='recover';e.until=Infinity;g.slimes.push(e);return e;}
// 同じ覚醒段階で、踊り子の自己バフ込みの速さが盗賊を超えません。
test('戦士は攻撃24・防御4・HP130、踊り子はバフ込みでも盗賊より遅い',()=>{assert.deepEqual([b.attackDamage,b.playerDefense,b.playerHp],[24,4,130]);for(const level of [1,15]){const aura=level>=b.awakeningLevel?b.dancerAwakeningAuraMultiplier:b.dancerAuraMultiplier;assert.ok(jobSpeed('dancer',level,0,0,b)*aura<jobSpeed('thief',level,0,0,b));}});
// 20％の境界を実戦の命中で確認し、仲間戦士にも固有効果があることを調べます。
test('戦士のクリティカルは基本10％＋固有10ポイント、仲間にも適用',()=>{for(const roll of [.1999,.2]){const g=game('warrior',()=>roll),e=enemy(g);g.step(16,{...idle,attack:true});assert.equal(1000-e.hp,b.attackDamage*(roll<.2?b.criticalDamageMultiplier:1));assert.equal(g.warriorCriticalChance,20);}const g=game('warrior',()=>.19);g.configureParty({player:'warrior',companions:['knight','archer']});const actor=g.knights[0];actor.job='warrior';const e=enemy(g);(g as any).allyHit(actor,e,10);assert.equal(e.hp,980);});
// 設定の5秒が操作キャラのカウンター期限へそのまま入ります。
test('騎士カウンターは5秒へ延長',()=>{const g=game('knight');g.player.level=13;g.step(16,{...idle,skill:3});assert.equal(g.player.counterUntil-g.elapsed,5000);});
// 低HPの敵への過剰ダメージではなく、減らしたHPの20％だけを回復します。
test('窃盗中は実ダメージ20％吸収、ラストアタック時だけ武器抽選を1回',()=>{const g=game('thief',()=>0);g.player.level=13;g.player.hp=20;g.step(16,{...idle,skill:3});assert.equal(g.player.stealUntil!-g.elapsed,b.thiefStealDurationSeconds*1000);const e=enemy(g,10);(g as any).allyHit(g.player,e,999);assert.equal(g.player.hp,22);assert.equal(g.drops.filter(d=>d.kind!=='potion').length,1);(g as any).allyHit(g.player,e,999);assert.equal(g.player.hp,22);assert.equal(g.drops.length,1);});
// 味方盗賊も同じ仕様ですが、他人の撃破・時間切れ・FFでは盗めません。
test('仲間の窃盗も有効、他職の撃破と効果切れでは武器を落とさない',()=>{const g=game('warrior',()=>0);g.configureParty({player:'warrior',companions:['thief','archer']});const thief=g.knights.find(k=>k.job==='thief')!;thief.hp=20;thief.stealUntil=1000;const e=enemy(g,10);(g as any).allyHit(thief,e,999);assert.equal(thief.hp,22);assert.equal(g.drops.length,1);const other=enemy(g,10);(g as any).allyHit(g.knights.find(k=>k.job==='archer'),other,999);assert.equal(g.drops.length,1);thief.stealUntil=0;(g as any).allyHit(thief,enemy(g,10),999);assert.equal(thief.hp,22);assert.equal(g.drops.length,1);});
// 強い範囲技の回復は各命中単位、FFそのものからは回復しません。
test('窃盗の非致死攻撃も吸収し、FFでは回復しない',()=>{const g=game('thief');g.player.hp=20;g.player.stealUntil=1000;const e=enemy(g);(g as any).allyHit(g.player,e,20);assert.equal(g.player.hp,24);g.configureParty({player:'thief',companions:['knight','archer']});g.player.hp=20;g.player.stealUntil=1000;(g as any).weaponAllyHit(g.knights[0],20,undefined,{kind:'player'});assert.equal(g.player.hp,20);});
// 矢の外縁が広がることを、中心線から19px離れた敵への実際の命中で確認します。
test('弓の半径8pxと表示24×4を適用し、射線から少しずれた敵にも当たる',()=>{const g=game('archer'),e=enemy(g,1000,500,419);(g as any).fireAllyShot(g.player,0);assert.equal(g.allyShots[0].radius,8);for(let i=0;i<20;i++)g.step(50,idle);assert.ok(e.hp<1000);assert.equal(b.archerArrowVisualLength,24);assert.equal(b.archerArrowVisualWidth,4);});
// 合計レベルによる成長は維持し、HPは変更前に戻し、攻撃を受ける広さだけを増やします。
test('中ボスHPは維持し、本編ラスボスHPは強化設定を反映',()=>{for(const level of [1,24,45]){assert.equal(guardianPower(level,b).maxHp,600+level*110);assert.equal(finalBossPower(level,b).maxHp,2200+level*280);}});
