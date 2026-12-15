// 装備の比較値と入手通知が、実際の戦闘データに一致することを確認します。
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Battle} from '../ゲーム本体/戦闘移動回復の中心処理.ts';
import {defaultBalance} from '../ゲーム本体/ゲーム設定の読み込み確認.ts';
import {allyJobs,type AllyJob} from '../ゲーム本体/職業ごとの仲間の基本設定.ts';
import {weaponFamily,type LootWeaponId} from '../ゲーム本体/武器の種類装備条件抽選.ts';
// 素材の配置とは独立した、敵のいない小部屋を使います。
const room={width:30,height:20,tileSize:32,walls:new Set<string>(),player:{x:400,y:400},slimes:[],randomSpawns:false};
const idle={x:0,y:0,aim:{x:500,y:400},attack:false,dodge:false};
// 操作中の職業と仲間の両方を同じ条件で比較します。
function game(job:AllyJob,npc=false){const g=new Battle({...room,knights:npc?[{x:600,y:400,job}]:[]},defaultBalance);if(npc)g.knights[0].rescued=true;else g.configureParty({player:job,companions:[]});return g;}
// 覚醒や一時強化があっても、装備後の戦闘値そのものを予測できることを確認します。
test('全8職・仲間の装備比較が装備後の攻撃力と一致し、比較だけでは変更しない',()=>{for(const npc of [false,true])for(const job of allyJobs){const g=game(job,npc),key=npc?'ally:0':'player',member=npc?g.knights[0]:g.player;member.level=15;g.buffUntil=9999;member.warriorBuffUntil=9999;g.partyAttackUntil=9999;g.paused=true;const id=((job==='support-mage'||job==='dancer')?'legend-healing-staff':'legend-'+weaponFamily(job)) as LootWeaponId;g.weaponCounts[id]=3;const before=g.memberStats(key)!.attack,comparison=g.equipmentComparison(key,id)!;assert.equal(comparison.current,before);assert.equal(g.memberStats(key)!.attack,before);assert.equal(g.equipmentFor(key).find(x=>x.equipped)?.id,'starter');assert.equal(comparison.hits,job==='thief'?4:(job==='support-mage'||job==='dancer')?1:2);assert.equal(g.equipWeapon(id,key),true);assert.equal(g.memberStats(key)!.attack,comparison.next);assert.equal(g.equipmentComparison(key,id)?.difference,0);const back=g.equipmentComparison(key,'starter')!;assert.ok((job==='support-mage'||job==='dancer')?back.healingDifference<0:back.difference<0);g.equipWeapon('starter',key);assert.equal(g.memberStats(key)!.attack,back.next);}});
// 属性だけが違う武器は攻撃力差0となり、重複所持で値は増えません。
test('鉄と属性武器の比較は同値、本数に応じて攻撃力を掛けない',()=>{const g=game('warrior');g.weaponCounts['iron-sword']=1;g.weaponCounts['fire-sword']=5;g.paused=true;g.equipWeapon('iron-sword');assert.equal(g.equipmentComparison('player','fire-sword')?.difference,0);assert.equal(g.equipmentComparison('player','fire-sword')?.next,g.stats.attack);assert.equal(g.equipmentComparison('player','poison-sword'),undefined);});
// レア・エピック・薬では専用通知を出さず、レジェンドを拾った時だけ発生させます。
test('レジェンド取得だけ通知し、連続入手は順番に表示、一時停止で消えない',()=>{const g=game('warrior');g.drops=[{...g.player,id:1,count:1,kind:'iron-sword'},{...g.player,id:2,count:1,kind:'fire-sword'},{...g.player,id:3,count:1,kind:'potion'}];g.step(50,idle);assert.equal(g.legendAcquisitions.length,0);
// 同時に二つ拾っても、それぞれ4秒の表示時間を確保します。
g.drops.push({...g.player,id:4,count:1,kind:'legend-sword'},{...g.player,id:5,count:2,kind:'legend-sword'});g.step(50,idle);assert.equal(g.legendAcquisitions.length,2);assert.deepEqual(g.legendAcquisitions.map(x=>x.count),[1,2]);assert.equal(g.legendAcquisitions[1].until-g.legendAcquisitions[0].until,4000);assert.equal(g.weaponCounts['legend-sword'],3);const first=g.legendAcquisitions[0].until;g.paused=true;for(let i=0;i<100;i++)g.step(50,idle);assert.equal(g.legendAcquisitions[0].until,first);g.paused=false;for(let i=0;i<80;i++)g.step(50,idle);assert.equal(g.legendAcquisitions.length,1);assert.equal(g.legendAcquisitions[0].count,2);for(let i=0;i<80;i++)g.step(50,idle);assert.equal(g.legendAcquisitions.length,0);});
