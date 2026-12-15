// 自動で組み立てた画像名も共通の対応表で日本語名へ統一します。
import {imagePath} from '../ゲーム本体/画像の日本語パスを解決する.ts';
// 中ボスの出現条件・能力・討伐・会話・階段封印を、本番の戦闘モデルで検査します。
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Battle,type Slime} from '../ゲーム本体/戦闘移動回復の中心処理.ts';
import {defaultBalance} from '../ゲーム本体/ゲーム設定の読み込み確認.ts';
import {guardianPower,guardianStory,parseGuardianStory} from '../ゲーム本体/中ボスの出現と討伐イベント.ts';
import {enemyMaxHp} from '../ゲーム本体/モンスターの種類と画像名.ts';
import {parseRoom,type Room} from '../ゲーム本体/Tiledマップの読み込みと検証.ts';
// 平らな検査室に階段と仲間を置き、地形編集中のデータに左右されないようにします。
const room=(id='second'):Room=>({roomId:id,stairGuardian:true,width:60,height:40,tileSize:32,walls:new Set(),player:{x:400,y:400},slimes:[],stairs:[{x:720,y:400}],randomSpawns:false});
const input={x:0,y:0,aim:{x:900,y:400},attack:false,dodge:false};
function game(){const g=new Battle(room(),defaultBalance,()=>.5);g.configureParty({player:'warrior',companions:['knight','support-mage']});for(const k of g.knights){k.attackReady=Infinity;k.skillReady=[Infinity,Infinity,Infinity];}return g;}
function advance(g:Battle,ms:number){for(let t=0;t<ms;t+=50)g.step(Math.min(50,ms-t),input);}
// 距離の境界と死亡中の仲間も含む合計レベルを検査します。
test('階段10マス以内で1体だけ出現し、合計レベルを固定して強化する',()=>{const g=game();g.player.x=399;g.step(16,input);assert.equal(g.slimes.length,0);assert.equal(g.stairsUnlocked,false);g.player.x=400;g.player.level=5;g.knights[0].level=6;g.knights[1].level=7;g.knights[1].hp=0;g.step(16,input);const enemy=g.slimes.find(e=>e.guardian)!;assert.ok(enemy);assert.equal(enemy.renderScale,defaultBalance.guardianRenderScale);assert.deepEqual(enemy.guardian,guardianPower(18,defaultBalance));assert.equal(enemyMaxHp(enemy,defaultBalance),enemy.hp);g.player.level=15;advance(g,100);assert.equal(g.slimes.filter(e=>e.guardian).length,1);assert.equal(enemy.guardian!.totalLevel,18);assert.ok(guardianPower(40,defaultBalance).maxHp>enemy.hp);});
// 編集可能な台詞の文言に固定せず、全行の表示と会話中の戦闘停止を確認します。
test('討伐ではゲームクリアせず、神の赤い台詞から天使まで全行を自動再生してから階段解放',()=>{const g=game();g.step(16,input);const enemy=g.slimes.find(e=>e.guardian)!;(g as any).hit(enemy,enemy.hp+10000,1,false);assert.equal(g.result,'playing');assert.equal(g.guardianTalking,true);assert.equal(g.stairsUnlocked,false);assert.equal(g.guardianLine!.red,true);const before={time:g.elapsed,hp:g.player.hp,x:g.player.x};g.step(50,{...input,x:1,attack:true});assert.deepEqual({time:g.elapsed,hp:g.player.hp,x:g.player.x},before);g.paused=true;advance(g,3000);assert.equal(g.guardianEvent!.line,0);g.paused=false;const seenLines=new Set<number>();let sawAngel=false;for(let i=0;i<1000&&g.guardianTalking;i++){if(!g.guardianLine!.pending)seenLines.add(g.guardianEvent!.line);assert.equal(g.stairsUnlocked,false);sawAngel ||= g.guardianLine!.speaker==='angel';g.step(50,input);}assert.equal(seenLines.size,guardianStory.lines.length);assert.ok(sawAngel);assert.equal(g.stairsUnlocked,true);assert.equal(g.guardianTalking,false);assert.equal(g.comments.items.filter(c=>c.text.includes('誰に話しかけて')).length,1);assert.equal(g.result,'playing');});
// 通常の敵と違い認知距離を超えても追い、壁の切れ目を探して進みます。
test('遠ざかっても追跡を止めず、壁越しでは経路をたどる',()=>{const g=game();g.step(16,input);const enemy=g.slimes.find(e=>e.guardian)!;enemy.x=240;enemy.y=240;g.player.x=1200;g.player.y=240;for(let y=0;y<12;y++)g.room.walls.add('20,'+y);const before=enemy.y;for(let i=0;i<25;i++)(g as any).advanceGuardian(enemy,g.player,50);assert.equal(enemy.phase,'chase');assert.ok(enemy.x!==240||enemy.y!==before);assert.ok(!g.room.walls.has(Math.floor(enemy.x/32)+','+Math.floor(enemy.y/32)));});
// 噛みつき・遠隔円・三方向弾がそれぞれ発生し、予兆の間は即命中しません。
test('専用3攻撃を予兆後に使い、瀕死では予兆が短くなる',()=>{const g=game();g.step(16,input);const enemy=g.slimes.find(e=>e.guardian)!;enemy.x=g.player.x+50;enemy.y=g.player.y;for(const mode of [0,1,2]){enemy.phase='chase';enemy.guardianAttack=mode;g.player.hurtUntil=0;const hp=g.player.hp;(g as any).advanceGuardian(enemy,g.player,16);assert.equal(enemy.phase,'warning');assert.equal(g.player.hp,hp);g.elapsed=enemy.until;(g as any).advanceGuardian(enemy,g.player,16);assert.equal(enemy.phase,'recover');if(mode===2)assert.equal(g.arrows.length,3);else assert.ok(g.player.hp<hp);}enemy.hp=enemy.guardian!.maxHp*.2;enemy.phase='chase';const now=g.elapsed;(g as any).advanceGuardian(enemy,g.player,16);assert.ok(enemy.until-now<defaultBalance.guardianWarningMs);});
// 再訪でHPの回復や複製が起きず、討伐と会話完了も同じ冒険に残ります。
test('再訪時は同じ中ボスを保持し、倒した後は再出現しない',()=>{const g=game();g.step(16,input);const enemy=g.slimes.find(e=>e.guardian)!;enemy.hp-=20;g.enterRoom({...room('other'),stairGuardian:false});g.enterRoom(room());assert.equal(g.slimes.filter(e=>e.guardian).length,1);assert.equal(g.slimes.find(e=>e.guardian),enemy);(g as any).hit(enemy,enemy.hp+10000,1,false);advance(g,guardianStory.lines.reduce((n,l)=>n+l.durationMs+(l.delayMs??0),0)+100);g.enterRoom({...room('other'),stairGuardian:false});g.enterRoom(room());g.step(16,input);assert.equal(g.slimes.filter(e=>e.guardian).length,0);assert.equal(g.stairsUnlocked,true);});
// イベントは草原だけに設定し、編集ミスは無言で無効にせず検出します。
test('Tiledで草原だけ中ボスを有効化し、誤った型と会話時間を拒否',()=>{for(const file of ['第1層洞窟のマップ.tmj','第2層草原のマップ.tmj','第3層異界のマップ.tmj']){const data=JSON.parse(readFileSync(imagePath('public/マップ/'+file),'utf8'));assert.equal(parseRoom(data).stairGuardian,file==='第2層草原のマップ.tmj');if(file==='第2層草原のマップ.tmj'){data.properties.find((p:any)=>p.name==='stairGuardian').value='true';assert.throws(()=>parseRoom(data));}}const story=structuredClone(guardianStory);story.lines[0].durationMs=0;assert.throws(()=>parseGuardianStory(story));});
