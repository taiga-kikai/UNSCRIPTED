// 自動で組み立てた画像名も共通の対応表で日本語名へ統一します。
import {imagePath} from '../ゲーム本体/画像の日本語パスを解決する.ts';
import {createEchoDuel} from '../ゲーム本体/裏ボスの攻撃パターンと回避判定.ts';
// 裏ボスの自由編成・強化値・セーブ互換・広域マップを検証します。
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {afterstoryConfig,afterstoryBalance,afterstoryLines,applyAfterstoryLoadout,validateAfterstoryLoadout,completeAfterstoryRecord,type AfterstoryLoadout} from '../ゲーム本体/裏ボスの準備と再挑戦.ts';
import {parseRoom,lineClear} from '../ゲーム本体/Tiledマップの読み込みと検証.ts';import {Battle} from '../ゲーム本体/戦闘移動回復の中心処理.ts';import {defaultBalance as b} from '../ゲーム本体/ゲーム設定の読み込み確認.ts';import {finalBossPower,finalBossStats} from '../ゲーム本体/本編ラスボスの能力と形態.ts';import {floors} from '../ゲーム本体/階層の順番と階段判定.ts';import {createLiveSave,createSaveGame,decodeSave,parseSaveGame} from '../ゲーム本体/自動保存3枠と読み込み.ts';import {stolenSkills} from '../ゲーム本体/奪取スキルの習得と発動.ts';
import {echoVolleyAngles} from '../ゲーム本体/裏ボスの旧弾幕と威力上限.ts';
const loadout:AfterstoryLoadout={party:{player:'warrior',companions:['support-mage','knight']},weapons:['legend-sword','legend-healing-staff','legend-sword'],skill:'heal',arena:0};
const map=(i=0)=>parseRoom(JSON.parse(fs.readFileSync(imagePath(new URL('../public/マップ/'+afterstoryConfig.arenas[i].file,import.meta.url)),'utf8')));
function game(){const value=new Battle(map(),afterstoryBalance(b),()=>.5);applyAfterstoryLoadout(value,structuredClone(loadout));return value;}
test('3つの新戦場は96×72・本編の後に登録され、開始地点からボスへ歩ける',()=>{assert.equal(floors.length,7);for(let i=0;i<3;i++){const room=map(i);assert.equal(room.width,96);assert.equal(room.height,72);assert.equal(room.echoBoss,true);assert.equal(room.adaptiveBoss,true);assert.equal(room.randomSpawns,false);assert.ok(lineClear(room,room.player,room.boss!));assert.equal(floors[4+i].file,afterstoryConfig.arenas[i].file);}});
test('裏ボスはLv合計45で高HP・高速・低威力。黒い姿のまま変身会話を挟まない',()=>{const g=game(),boss=g.slimes.find(e=>e.boss)!,normal=finalBossPower(45,b);assert.equal(boss.finalBoss!.power.totalLevel,45);assert.ok(boss.hp>normal.maxHp);const divine=finalBossStats({...boss.finalBoss!,power:normal,form:2},b);assert.ok(boss.finalBoss!.power.damage<divine.damage*.2);assert.ok(boss.finalBoss!.power.speed>divine.speed);assert.equal(g.finalIntroPending,false);(g as any).hit(boss,boss.hp*.75+1000,0,false);assert.ok(boss.hp>0);assert.equal(boss.finalBoss!.form,1);assert.equal(g.finalBossTalking,false);});
test('主人公と仲間全員がLv15・全回復・選択武器を持ち、EXTRAは1種だけ持ち込む',()=>{const g=game();for(const m of [g.player,...g.knights]){assert.equal(m.level,15);assert.equal(m.rescued,true);assert.ok(m.hp>0);}assert.equal(g.equippedWeapon,'legend-sword');assert.equal(g.knights[0].weapon,'legend-healing-staff');assert.equal(g.stolen.level('heal'),4);assert.equal(stolenSkills.filter(s=>g.stolen.level(s.id)).length,1);assert.equal(g.stolen.equip('fireball'),false);assert.equal(Object.keys(g.weaponCounts).length,17);});
test('重複職・職業外の武器・存在しないEXTRA・戦場を適用前に拒否する',()=>{for(const mutate of [(v:AfterstoryLoadout)=>v.party.companions=['warrior','knight'],(v:AfterstoryLoadout)=>v.weapons[0]='legend-bow',(v:AfterstoryLoadout)=>v.skill='missing',(v:AfterstoryLoadout)=>v.arena=3]){const value=structuredClone(loadout);mutate(value);assert.throws(()=>validateAfterstoryLoadout(value));}});
test('1～7回目は専用の導入、8回目以降も抽選会話が返る',()=>{const firstSeven=Array.from({length:7},(_,i)=>afterstoryLines(i+1).map(l=>l.text).join(''));assert.equal(new Set(firstSeven).size,7);assert.match(firstSeven[1],/負け|止めきれ/);for(const random of [0,.5,.999])assert.ok(afterstoryLines(8,()=>random).length>=2);assert.ok(afterstoryLines(100,()=>1).length>=2);});
test('本編の旧保存は未解放。クリア印と挑戦・討伐回数は保存往復で残る',()=>{const room={width:40,height:30,tileSize:32,walls:new Set<string>(),player:{x:320,y:320},slimes:[],randomSpawns:false},g=new Battle(room,b);g.configureParty({player:'warrior',companions:[]});const old=createSaveGame(0,g.checkpointProgress(),b);assert.equal(decodeSave(JSON.stringify(old),b).afterstory,undefined);const cleared=createSaveGame(3,g.checkpointProgress(),b,{attempts:7,victories:0,inBattle:false});assert.deepEqual(decodeSave(JSON.stringify(cleared),b).afterstory,{attempts:7,victories:0,inBattle:false});for(const invalid of [{attempts:-1,victories:0,inBattle:false},{attempts:0,victories:1,inBattle:false},{attempts:1,victories:0,inBattle:true}])assert.throws(()=>parseSaveGame({...old,afterstory:invalid},b));});
test('裏ボス途中保存は敵HP・EXTRA・編成・CDと一緒に復元できる',()=>{const g=game();g.elapsed=2500;g.stolen.ready.heal=8000;g.slimes[0].hp-=500;const saved=createLiveSave(4,g.checkpointProgress(),g.liveState(),g.balance,{attempts:3,victories:0,inBattle:true}),copy=decodeSave(JSON.stringify(saved),b),restored=new Battle(map(),afterstoryBalance(b));restored.restoreCheckpoint(copy.progress);restored.restoreLiveState(copy.live!);assert.equal(restored.slimes[0].hp,g.slimes[0].hp);assert.equal(restored.elapsed,2500);assert.equal(restored.stolen.ready.heal,8000);assert.equal(restored.stolen.level('heal'),4);assert.equal(restored.finalIntroPending,false);assert.throws(()=>parseSaveGame({...saved,afterstory:undefined},b));});
test('EXTRA解放は大きな通知を一度追加し、他の技を装備中でも取得した技名を保持する',()=>{const g=game();g.stolen.kills.fireball=29;g.stolen.record('fire-slime');assert.equal(g.stolen.acquisitions.length,1);assert.equal(g.stolen.acquisitions[0].name,stolenSkills.find(s=>s.id==='fireball')!.extra.name);assert.equal(g.stolen.acquisitions[0].until,5000);g.stolen.record('fire-slime');assert.equal(g.stolen.acquisitions.length,1);});
test('敗北・勝利を成績へ一度だけ反映し、勝利後も次の準備へ戻れる記録になる',()=>{for(const won of [false,true]){const result=completeAfterstoryRecord({attempts:7,victories:0,inBattle:true},won);assert.deepEqual(result,{attempts:7,victories:won?1:0,inBattle:false});assert.deepEqual(completeAfterstoryRecord(result,won),result);}const g=game(),boss=g.slimes.find(e=>e.boss)!;boss.finalBoss!.duel=createEchoDuel(g.room,boss,g.elapsed);boss.finalBoss!.duel.phase='opening';(g as any).hit(boss,1e8,0,false);assert.equal(g.result,'won');assert.equal(g.finalBossTalking,false);});
// 旧セーブの高い威力や強攻撃にも、同じ上限が働くことを確認します。
test('高威力の旧攻撃でも最大HP10％以下、同一瞬間の多重命中でも即死しない',()=>{const g=game(),boss=g.slimes.find(e=>e.boss)!;for(const member of [g.player,...g.knights]){const maxHp=member.hp,target=member===g.player?{kind:'player'}:{kind:'ally',id:member.id};for(let hit=0;hit<5;hit++){g.elapsed+=b.hurtInvincibleMs+1;const before=member.hp;(g as any).enemyContact(target,100000,boss.id);assert.ok(before-member.hp<=maxHp*.1+1e-8);assert.ok(member.hp>0);const after=member.hp;(g as any).enemyContact(target,100000,boss.id);assert.equal(member.hp,after);}}});
test('新弾幕の種類を途中保存し、旧保存の種類なしも読める。不正な種類は拒否する',()=>{const g=game();g.slimes[0].finalBoss!.echoVolley=2;const save=createLiveSave(4,g.checkpointProgress(),g.liveState(),g.balance,{attempts:1,victories:0,inBattle:true});assert.equal(decodeSave(JSON.stringify(save),b).live!.slimes[0].finalBoss!.echoVolley,2);const old=structuredClone(save);delete old.live!.slimes[0].finalBoss!.echoVolley;assert.doesNotThrow(()=>parseSaveGame(old,b));const bad=structuredClone(save);(bad.live!.slimes[0].finalBoss as any).echoVolley=3;assert.throws(()=>parseSaveGame(bad,b));});
// 時間差の波が、同じ予告地点から回転しながら出ることを確かめます。
test('連続弾幕の途中保存を復元し、不正な波数は拒否する',()=>{const g=game(),boss=g.slimes[0];boss.finalBoss!.echoBurst={kind:1,x:boss.x,y:boss.y,angle:0,wave:2,nextAt:500,interval:240};const save=createLiveSave(4,g.checkpointProgress(),g.liveState(),g.balance,{attempts:1,victories:0,inBattle:true}),copy=decodeSave(JSON.stringify(save),b);assert.deepEqual(copy.live!.slimes[0].finalBoss!.echoBurst,boss.finalBoss!.echoBurst);const bad=structuredClone(save);bad.live!.slimes[0].finalBoss!.echoBurst!.wave=999;assert.throws(()=>parseSaveGame(bad,b));});
test('全方位弾には回転する抜け道があり、弾の同時数を200以内に保つ',()=>{const g=game(),boss=g.slimes[0];for(let i=0;i<20;i++)(g as any).fireEchoWave(boss,2,0,i);assert.equal(g.arrows.length,afterstoryConfig.maxActiveProjectiles);const angles=echoVolleyAngles(1,0,13),sorted=[...angles,angles[0]+Math.PI*2];assert.ok(sorted.some((a,i)=>i>0&&a-sorted[i-1]>.5));assert.notDeepEqual(echoVolleyAngles(1,0,13,0),echoVolleyAngles(1,0,13,1));});
// NPCの攻撃を止め、FFや反撃を混ぜずに回避AIだけでは無傷で済まないことを確認します。

// 傷は裏ボスの実被弾だけで付与し、回復手段を重ねても共通の上限を使います。
import {addEchoWound,echoHealing,echoWoundEffects} from '../ゲーム本体/旧仕様の影の傷と回復制限.ts';
test('影の傷は3段階、4秒回避で解除。回復枠は受け手ごとに共有する',()=>{
 const body={hp:0} as {hp:number;echoWoundStacks?:number;echoWoundUntil?:number};
 addEchoWound(body,100);assert.equal(echoHealing(body,100,10,100),6.5);
 addEchoWound(body,200);assert.equal(echoHealing(body,100,10,200),3);
 addEchoWound(body,300);assert.equal(echoHealing(body,100,1000,300),.2);
 assert.equal(echoHealing(body,100,1000,1299),0);
 assert.equal(echoHealing(body,100,1000,1300),.2);
 assert.equal(echoHealing(body,100,1000,4300),100);
 assert.equal(body.echoWoundStacks,undefined);
 addEchoWound(body,4400);assert.equal(body.echoWoundStacks,1);
});
test('実被弾でだけ影の傷が増え、連続回復で耐えるより回避して解除する方が有利',()=>{
 const g=game(),boss=g.slimes[0],target={kind:'player'},max=g.stats.maxHp;
 g.player.dodgeUntil=100;(g as any).enemyContact(target,100000,boss.id);assert.equal(g.player.echoWoundStacks,undefined);
 for(let i=0;i<3;i++){g.elapsed=1000+i*700;(g as any).enemyContact(target,100000,boss.id);}
 assert.equal(g.player.echoWoundStacks,3);
 g.player.hp=max/2;const before=g.player.hp;
 for(let i=0;i<10;i++)(g as any).healMember(g.player,max,100000);
 assert.ok(Math.abs(g.player.hp-before-max*.002)<1e-8);
 assert.match(echoWoundEffects(g.player,g.elapsed)[0].label,/影の傷 3/);
 g.elapsed+=4000;(g as any).healMember(g.player,max,100000);assert.equal(g.player.hp,max);
 assert.deepEqual(echoWoundEffects(g.player,g.elapsed),[]);
});
test('本編の回復は通常どおり。死亡時は傷を消す',()=>{
 const g=game();addEchoWound(g.player,0);addEchoWound(g.player,0);addEchoWound(g.player,0);
 g.room.echoBoss=false;g.player.hp=1;(g as any).healMember(g.player,g.stats.maxHp,100000);assert.equal(g.player.hp,g.stats.maxHp);
 (g as any).clearAllyEffects(g.player);assert.equal(g.player.echoWoundStacks,undefined);
});
test('傷と回復枠を途中保存し、不正な傷の重なり数や回復量を拒否',()=>{
 const g=game();g.elapsed=1000;for(let i=0;i<3;i++)addEchoWound(g.player,g.elapsed);g.player.hp/=2;(g as any).healMember(g.player,g.stats.maxHp,100000);
 const save=createLiveSave(4,g.checkpointProgress(),g.liveState(),g.balance,{attempts:1,victories:0,inBattle:true});
 const copy=decodeSave(JSON.stringify(save),b);assert.equal(copy.live!.player.echoWoundStacks,3);assert.ok(Math.abs(copy.live!.player.echoHealUsed!-g.stats.maxHp*.002)<1e-8);
 for(const [key,value]of [['echoWoundStacks',999],['echoHealUsed',-1]] as const){const bad=structuredClone(save);(bad.live!.player as any)[key]=value;assert.throws(()=>parseSaveGame(bad,b));}
});

test('僧侶が高回復を連打しても連続被弾中はHPが減り、4秒避けると回復できる',()=>{
 const g=game(),boss=g.slimes[0],max=g.stats.maxHp;g.player.hp=max*.75;
 for(let i=0;i<3;i++){g.elapsed=1000+i*1000;(g as any).enemyContact({kind:'player'},100000,boss.id);}
 const before=g.player.hp;
 for(let i=0;i<10;i++){g.elapsed+=1000;(g as any).enemyContact({kind:'player'},100000,boss.id);for(let j=0;j<5;j++)(g as any).healMember(g.player,max,100000);}
 assert.ok(g.player.hp<before,'回復連打で連続被弾を上回ってはいけない');
 g.elapsed+=4000;(g as any).healMember(g.player,max,100000);assert.equal(g.player.hp,max);
});

test('仲間が倒れた後、戦士が立ち止まって攻撃と回復を連打しても裏ボスを倒しきれない',()=>{
 const g=game(),boss=g.slimes[0];for(const k of g.knights)k.hp=0;
 g.player.x=boss.x+64;g.player.y=boss.y;
 for(let i=0;i<3600&&g.result==='playing';i++)g.step(50,{x:0,y:0,aim:boss,attack:true,dodge:false,skill:([2,1,3] as const)[i%3],stolenSkill:true,potion:true});
 assert.equal(g.result,'lost');assert.ok(boss.hp>0);
});
