// 支援の魔力弾・回復杖・奪取ヒールを、実際の戦闘と装備処理で確認します。
import test from 'node:test';
import assert from 'node:assert/strict';
import {Battle} from '../ゲーム本体/戦闘移動回復の中心処理.ts';
import {defaultBalance} from '../ゲーム本体/ゲーム設定の読み込み確認.ts';
import {weaponBonus,weaponHealingBonus,weaponCompatible,chestWeaponPool} from '../ゲーム本体/武器の種類装備条件抽選.ts';
import {allyProfile} from '../ゲーム本体/職業ごとの仲間の基本設定.ts';
const r={width:40,height:30,tileSize:32,walls:new Set<string>(),player:{x:400,y:400},slimes:[],randomSpawns:false};
const idle={x:0,y:0,aim:{x:600,y:400},attack:false,dodge:false};
function support(){const g=new Battle(r,{...defaultBalance,slimeExperience:0},()=>0);g.configureParty({player:'support-mage',companions:['knight','archer']});for(const k of g.knights){k.skillReady=[Infinity,Infinity,Infinity];k.attackReady=Infinity;}return g;}
function equip(g:Battle){g.weaponCounts['legend-healing-staff']=1;g.paused=true;assert.ok(g.equipWeapon('legend-healing-staff'));g.paused=false;}
function advance(g:Battle,ms:number){for(let n=0;n<ms;n+=50)g.step(Math.min(50,ms-n),idle);}
function learn(g:Battle,n=1){for(let i=0;i<n;i++){const e=(g as any).makeSlime({x:700,y:400,kind:'heal-slime'});g.slimes.push(e);(g as any).hit(e,99999,0,false);}}
// 通常弾は低威力のまま、専用杖の補正は回復力にだけ反映します。
test('支援は低威力の魔力弾を使い、慈愛の杖は攻撃を増やさず回復力を上げる',()=>{const g=support(),attack=g.stats.attack,healing=g.healingPower(g.player);assert.equal(allyProfile('support-mage',defaultBalance).mode,'ranged');assert.ok(attack<allyProfile('offensive-mage',defaultBalance).attack);equip(g);assert.equal(g.stats.attack,attack);assert.equal(g.healingPower(g.player),healing+defaultBalance.legendSupportHealingBonus);assert.equal(weaponBonus('legend-healing-staff',defaultBalance),0);assert.equal(weaponHealingBonus('legend-healing-staff',defaultBalance),defaultBalance.legendSupportHealingBonus);assert.equal(g.equipmentComparison('player','legend-healing-staff')!.hits,1);g.player.hp=20;g.knights[0].hp=10;g.step(16,{...idle,attack:true});assert.equal(g.allyShots.length,1);assert.equal(g.allyShots[0].magic,true);assert.equal(g.allyShots[0].damage,attack);assert.ok(g.knights[0].hp>10);assert.equal(g.player.hp,20);assert.equal((g as any).normalFollowups.length,0);});
// 武器の抽選候補・装備可否も専用化し、魔法使いの二連杖を維持します。
test('慈愛の杖は支援専用、双星の杖は攻撃魔法専用で候補も分かれる',()=>{assert.ok(weaponCompatible('legend-healing-staff','support-mage'));assert.equal(weaponCompatible('legend-healing-staff','offensive-mage'),false);assert.equal(weaponCompatible('legend-staff','support-mage'),false);assert.ok(chestWeaponPool(['support-mage']).includes('legend-healing-staff'));assert.equal(chestWeaponPool(['support-mage']).includes('legend-staff'),false);assert.ok(chestWeaponPool(['offensive-mage']).includes('legend-staff'));assert.equal(chestWeaponPool(['offensive-mage']).includes('legend-healing-staff'),false);});
// NPCも同じ通常攻撃の入口を通り、自分を回復候補に含めます。
test('仲間の支援も魔力弾1発＋最もHP割合の低い本人を回復する',()=>{const g=new Battle({...r,knights:[{x:400,y:400,job:'support-mage' as const}]},defaultBalance,()=>0),member=g.knights[0];member.rescued=true;member.weapon='legend-healing-staff';member.hp=10;(g as any).jobAttack(member);assert.equal(g.allyShots.length,1);assert.ok(member.hp>10);assert.equal((g as any).normalFollowups.length,0);});
// 同じ敵の二重計上を避け、仲間の討伐と階層移動でも習得数を保持します。
test('ヒールスライム1体でLv1、合計3体でLv2。二重討伐と他の敵は数えない',()=>{const g=support();learn(g);assert.equal(g.stolenHealLevel,1);(g as any).hit(g.slimes[0],9999,0,false);assert.equal(g.stolenHealKills,1);learn(g,2);assert.equal(g.stolenHealLevel,2);g.enterRoom(r);assert.equal(g.stolenHealKills,3);assert.equal(g.stolenEquipped,undefined);});
// 変更後5秒と本来の8秒CDは別に保持し、メニューで経過させたり消したりできません。
test('4枠への変更は停止中だけで5秒禁止、付け替えで元のCDを消さない',()=>{const g=support();learn(g);assert.equal(g.equipStolenSkill('heal'),false);g.paused=true;assert.ok(g.equipStolenSkill('heal'));const lock=g.stolenReady;advance(g,6000);assert.equal(g.elapsed,0);g.paused=false;g.player.hp=20;g.step(50,{...idle,stolenSkill:true});assert.equal(g.player.hp,20);advance(g,lock);g.step(16,{...idle,stolenSkill:true});assert.ok(g.player.hp>20);const original=g.stolenHealReady;g.paused=true;g.equipStolenSkill(undefined);g.equipStolenSkill('heal');assert.equal(g.stolenHealReady,original);assert.equal(g.stolenReady,Math.max(original,g.elapsed+5000));});
// 80％ちょうどは自分優先にせず、次の仲間へ回復を回します。
test('奪取ヒールは自分80％未満→仲間80％未満→全員80％以上ならランダム',()=>{const g=support();learn(g);g.stolenEquipped='heal';g.player.hp=35;g.knights[0].hp=10;g.step(16,{...idle,stolenSkill:true});assert.ok(g.player.hp>35);assert.equal(g.knights[0].hp,10);g.stolenHealReady=0;g.player.hp=56;g.step(16,{...idle,stolenSkill:true});assert.ok(g.knights[0].hp>10);assert.equal(g.player.hp,56);g.stolenHealReady=0;g.player.hp=63;g.knights[0].hp=144;g.step(16,{...idle,stolenSkill:true});assert.ok(g.player.hp>63);assert.equal(g.knights[0].hp,144);});
