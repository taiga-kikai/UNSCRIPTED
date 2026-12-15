// Qの回復先を、80％の境界・最大HPの違い・対象なし・所持数で検証します。
import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle } from '../ゲーム本体/戦闘移動回復の中心処理.ts';
import { defaultBalance, parseBalance } from '../ゲーム本体/ゲーム設定の読み込み確認.ts';
const balance = {...defaultBalance,playerHp:100,knightHp:200,archerHp:100,potionSelfPriorityPercent:80,potionHealPercent:30,potionStartCount:2};
const input = {x:0,y:0,aim:{x:400,y:400},attack:false,dodge:false,potion:true};
function game() {
  const battle = new Battle({width:40,height:30,tileSize:32,walls:new Set(),player:{x:400,y:400},slimes:[],randomSpawns:false},balance,()=>.5);
  battle.configureParty({player:'warrior',companions:['knight','archer']});return battle;
}
test('自分がちょうど80％なら、より瀕死の仲間がいても自分を回復する',()=>{
  const b=game();b.player.hp=80;b.knights[0].hp=1;b.step(16,input);
  assert.equal(b.player.hp,100);assert.equal(b.knights[0].hp,1);assert.equal(b.potionCount,1);
});
test('自分が80％より多ければ、HPの絶対値ではなく割合が最低の仲間へ渡す',()=>{
  const b=game();b.player.hp=81;b.knights[0].hp=40;b.knights[1].hp=30;b.step(16,input);
  assert.equal(b.player.hp,81);assert.equal(b.knights[0].hp,100);assert.equal(b.knights[1].hp,30);assert.equal(b.potionCount,1);
  assert.ok(b.comments.items.some(item=>item.text.includes('騎士がポーションで60回復')));
});
test('自分が満タンでも仲間へ使え、死亡・未救出・満タンの仲間を対象にしない',()=>{
  const b=game();b.knights[0].hp=0;b.knights[1].hp=95;b.step(16,input);
  assert.equal(b.knights[0].hp,0);assert.equal(b.knights[1].hp,100);assert.equal(b.potionCount,1);
  b.knights[1].rescued=false;b.knights[1].hp=1;b.step(16,input);assert.equal(b.potionCount,1);assert.equal(b.knights[1].hp,1);
});
test('使える対象なし・所持0・一時停止・主人公死亡では消費しない',()=>{
  const b=game();b.player.hp=90;b.step(16,input);assert.equal(b.player.hp,90);assert.equal(b.potionCount,2);
  b.knights[0].hp=20;b.potionCount=0;b.step(16,input);assert.equal(b.knights[0].hp,20);
  b.potionCount=2;b.paused=true;b.step(16,input);assert.equal(b.potionCount,2);b.paused=false;b.player.hp=0;b.step(16,input);assert.equal(b.potionCount,2);
  assert.throws(()=>parseBalance({...balance,potionSelfPriorityPercent:101}));
});
