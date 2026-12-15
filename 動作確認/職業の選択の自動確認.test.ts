// 開始編成と6職の操作を、描画に依存しない本物の戦闘処理で確認します。
import { test } from 'node:test';
// 比較にはNode標準の検証を使います。
import assert from 'node:assert/strict';
// 敵の移動と出現を止めた部屋で、操作による変化だけを検査します。
import { Battle } from '../ゲーム本体/戦闘移動回復の中心処理.ts';
// 実際の初期能力と解放レベルを使います。
import { defaultBalance } from '../ゲーム本体/ゲーム設定の読み込み確認.ts';
// 全6職と、表示にも使う成長式を読みます。
import { allyJobs, type AllyJob } from '../ゲーム本体/職業ごとの仲間の基本設定.ts';
import { knightStats } from '../ゲーム本体/経験値レベル覚醒の計算.ts';
import { validateParty } from '../ゲーム本体/出会う仲間の選出と配置.ts';
// 広い床を使い、テスト中だけ敵と仲間の移動を止めます。
const b={...defaultBalance,slimeHp:100000,slimeSpeed:0,slimeTriggerRange:0,knightSpeed:0,mageSpeed:0,supportSpeed:0,archerSpeed:0,thiefSpeed:0,potionDropPercent:0,criticalChancePercent:0};
// 選択しなかった職業から2人を選び、主人公の左右に配置します。
function game(job:AllyJob){const battle=new Battle({width:40,height:30,tileSize:32,walls:new Set(),player:{x:400,y:400},slimes:[],knights:[{x:600,y:600,job:'thief'}],randomSpawns:false},b);const rest=allyJobs.filter(other=>other!==job);battle.configureParty({player:job,companions:[rest[0],rest[1]]});return battle;}
// 入力のない時間も、予兆と弾が進むようにします。
const idle={x:0,y:0,aim:{x:560,y:400},attack:false,dodge:false};
// 仲間の自動攻撃を止め、操作キャラの攻撃だけを測ります。
function isolate(battle:Battle){for(const ally of battle.knights){ally.x=1000;ally.y=700;ally.attackReady=Infinity;ally.skillReady=[Infinity,Infinity,Infinity];}}
// 範囲内に高HPの敵を1体置きます。
function enemy(battle:Battle,x=430){const point={x,y:400};const target={...point,id:80,hp:b.slimeHp,phase:'idle' as const,until:0,blast:point,flashUntil:0};battle.slimes.push(target);return target;}
// 全職について、主役・初期HP・仲間2人・配置の重複防止を確認します。
test('全6職から操作キャラを選び、残りの異なる2職だけを即同行させる',()=>{for(const job of allyJobs){const battle=game(job);assert.equal(battle.player.job,job);assert.equal(battle.player.hp,knightStats(1,b,job).maxHp);assert.equal(battle.knights.length,2);assert.ok(battle.knights.every(ally=>ally.rescued&&ally.job!==job));assert.notEqual(battle.knights[0].x,battle.knights[1].x);}});
// 不正な編成で、現在のキャラを上書きしないことを確認します。
test('重複・不正な編成を拒否する',()=>{assert.throws(()=>validateParty({player:'warrior',companions:['warrior','knight']}));assert.throws(()=>validateParty({player:'archer',companions:['thief','thief']}));const battle=game('knight');const before=battle.player.hp;assert.throws(()=>battle.configureParty({player:'warrior',companions:['warrior','thief']}));assert.equal(battle.player.hp,before);assert.equal(battle.player.job,'knight');});
// 手動の弾が本人へ命中せず、通常攻撃で各職が敵へダメージを与えます。
test('全職の通常攻撃が敵へ当たり、本人にはFFしない',()=>{for(const job of allyJobs){const battle=game(job);isolate(battle);const target=enemy(battle),hp=battle.player.hp;battle.step(50,{...idle,attack:true});for(let i=0;i<8;i++)battle.step(50,idle);assert.ok(target.hp<b.slimeHp,job);assert.equal(battle.player.hp,hp,job);}});
// HP・成長・職業と2人編成を次の階層へ持ち越し、Tiledの仲間を増やしません。
test('階層移動しても選択編成を維持する',()=>{const battle=game('support-mage');battle.player.level=8;battle.player.hp=20;const jobs=battle.knights.map(ally=>ally.job);battle.enterRoom({...battle.room,player:{x:600,y:600},knights:[{x:800,y:800,job:'thief'}]});assert.equal(battle.player.job,'support-mage');assert.equal(battle.player.level,8);assert.equal(battle.player.hp,20);assert.deepEqual(battle.knights.map(ally=>ally.job),jobs);});
// 攻撃魔法の予兆とFFを確認し、術者自身には当てません。
test('手動の円形魔法はカーソルへ予兆後に発動し、仲間にも当たる',()=>{const battle=game('offensive-mage');battle.player.level=4;isolate(battle);const target=enemy(battle,560),friend=battle.knights[0];friend.x=560;friend.y=400;const hp=battle.player.hp;battle.step(50,{...idle,skill:1});assert.equal(target.hp,b.slimeHp);assert.equal(battle.attackWarnings.length,1);for(let i=0;i<20;i++)battle.step(50,idle);assert.ok(target.hp<b.slimeHp);assert.equal(battle.player.hp,hp);assert.ok(friend.hp<knightStats(1,b,friend.job).maxHp);});
// 支援のヒールはLv.2から手動発動し、対象なしではCDを消費しません。
test('手動ヒールはLv2で使え、対象なしではCDを消費しない',()=>{const battle=game('support-mage');battle.player.level=2;battle.player.hp=battle.stats.maxHp;isolate(battle);battle.step(50,{...idle,skill:1});assert.equal(battle.player.skillReady[0],0);battle.player.hp=10;battle.step(50,{...idle,skill:1});assert.ok(battle.player.hp>10);assert.ok(battle.player.skillReady[0]>battle.elapsed);});
// スナイプを2秒以上溜めても勝手に撃たず、離した瞬間に発射します。
test('手動スナイプはキーを離すまで溜め、CDは発射時から数える',()=>{const battle=game('archer');battle.player.level=8;isolate(battle);battle.step(50,{...idle,skill:2,snipeHeld:true});for(let i=0;i<60;i++)battle.step(50,{...idle,snipeHeld:true});assert.ok(battle.player.snipe);assert.equal(battle.player.skillReady[1],0);battle.step(50,{...idle,snipeHeld:false,snipeReleased:true});assert.equal(battle.player.snipe,undefined);assert.ok(battle.allyShots[0].damage>=knightStats(8,b,'archer').attack*(b.archerSnipeBaseMultiplier+3*b.archerSnipeBonusPerSecond));assert.ok(battle.player.skillReady[1]>battle.elapsed);});
// 選択画面以外の停止でも、溜め時間や敵の出現時刻を進めません。
test('一時停止中は手動スキルの溜めも進めない',()=>{const battle=game('archer');battle.player.level=8;battle.step(50,{...idle,skill:2,snipeHeld:true});battle.paused=true;const now=battle.elapsed;battle.step(5000,{...idle,snipeReleased:true});assert.equal(battle.elapsed,now);assert.ok(battle.player.snipe);});
// 操作する騎士にも、敵の攻撃を無効化して返す既存スキルを適用します。
test('操作騎士のカウンターは被弾を無効化して攻撃者へ返す',()=>{const battle=game('knight');battle.player.level=13;isolate(battle);const target=enemy(battle);battle.step(50,{...idle,skill:3});const hp=battle.player.hp;const action=battle as unknown as {enemyArea:(enemy:typeof target,radius:number,power:number)=>void};action.enemyArea(target,100,50);assert.equal(battle.player.hp,hp);assert.ok(target.hp<b.slimeHp);});
// 主人公を支援職にしても、仲間を距離無制限・全快で起こせます。
test('操作する支援職は、遠くの仲間を即時・全快で蘇生する',()=>{const battle=game('support-mage');battle.player.level=8;isolate(battle);const ally=battle.knights[0];ally.hp=0;battle.step(50,{...idle,skill:2});assert.equal(ally.hp,knightStats(ally.level,b,ally.job).maxHp);assert.ok(battle.player.skillReady[1]>battle.elapsed);});
// ステルス中の主人公は敵の認知対象から外れ、範囲の誤爆までは無効化しません。
test('操作盗賊のステルスは敵からの認知対象を外す',()=>{const battle=game('thief');battle.player.level=8;isolate(battle);const target=enemy(battle,550);battle.step(50,{...idle,skill:2});assert.ok(battle.player.stealthUntil>battle.elapsed);assert.equal(target.phase,'idle');});
// 短い溜めから2分の溜めまで、実際に矢を当てて線形の威力増加を確認します。
test('スナイプは1・5・30・120秒の溜めに比例し、実際の命中ダメージにも上限がない',()=>{
  // 各回を独立した戦闘にし、前回のCDや強化を持ち込みません。
  let previous=0;
  for(const seconds of [1,5,30,120]){
    // 仲間の攻撃と敵の出現を止め、Lv8の弓使いだけで溜めます。
    const battle=game('archer');battle.player.level=8;isolate(battle);battle.step(50,{...idle,skill:2,snipeHeld:true});
    // 本番と同じ50ms刻みで進め、NPC用の2秒自動発射が紛れ込まないことも確認します。
    for(let i=0;i<seconds*20;i++)battle.step(50,{...idle,snipeHeld:true});
    // 表示倍率と威力が、既存設定の上限なしの式に一致します。
    const charge=battle.playerSnipeCharge!;assert.equal(charge.seconds,seconds);assert.equal(charge.multiplier,b.archerSnipeBaseMultiplier+seconds*b.archerSnipeBonusPerSecond);assert.equal(charge.damage,Math.floor(battle.stats.attack*charge.multiplier));assert.ok(charge.damage>previous);
    // 近い敵へ離した瞬間の矢を当て、表示ではなく実際のHP減少量を検査します。
    const target=enemy(battle,450);target.hp=1e9;const started=battle.player.snipe!.started;battle.step(50,{...idle,snipeHeld:false,snipeReleased:true});const expected=Math.floor(battle.stats.attack*(b.archerSnipeBaseMultiplier+(battle.elapsed-started)/1000*b.archerSnipeBonusPerSecond));for(let i=0;i<8;i++)battle.step(50,idle);assert.equal(1e9-target.hp,expected);assert.equal(battle.playerSnipeCharge,undefined);previous=expected;
  }
});
// 手動・仲間の両方で、成長・覚醒後にも50％を2回与えることを確認します。
test('盗賊の通常攻撃は同レベル戦士の半分を2回、全体強化も同じ比率で適用する',()=>{
  for(const level of [1,8,15])for(const manual of [true,false])for(const buffed of [false,true]){
    // 敵と仲間を固定し、1回の操作または自動攻撃だけを許可します。
    const battle=game('thief');isolate(battle);const actor=manual?battle.player:battle.knights.find(ally=>ally.job==='warrior')!;actor.job='thief';actor.level=level;actor.attackReady=0;actor.skillReady=[Infinity,Infinity,Infinity];actor.x=400;actor.y=400;
    if(!manual){battle.player.x=200;battle.player.y=400;}if(buffed)battle.partyAttackUntil=10000;
    const target=enemy(battle,430),warrior=knightStats(level,b,'warrior').attack,expected=Math.floor(warrior*b.thiefNormalWarriorMultiplier*(buffed?b.mageAttackBuffMultiplier:1));
    // 1発目を見てから100ms後の二段目を確認し、各発の実ダメージを比較します。
    battle.step(50,{...idle,attack:manual});assert.equal(b.slimeHp-target.hp,expected,`${level}/${manual}/${buffed}の1発目`);actor.attackReady=Infinity;for(let i=0;i<Math.ceil(b.thiefDoubleHitDelayMs/50);i++)battle.step(50,idle);assert.equal(b.slimeHp-target.hp,expected*2,`${level}/${manual}/${buffed}の2発合計`);
  }
});
// 全職へ異なるCDを設定し、各NPCが自分の設定だけを使うことを実際の攻撃で確認します。
test('仲間全職の通常攻撃CDを個別変更でき、設定期限までは再攻撃しない',()=>{
  const keys={dancer:'allyDancerAttackCooldownMs',gambler:'allyGamblerAttackCooldownMs',warrior:'allyWarriorAttackCooldownMs',knight:'allyKnightAttackCooldownMs','offensive-mage':'allyMageAttackCooldownMs','support-mage':'allySupportAttackCooldownMs',thief:'allyThiefAttackCooldownMs',archer:'allyArcherAttackCooldownMs'} as const;
  for(const [index,job]of allyJobs.entries()){
    // 職業ごとに500～1000msを与え、他職業の値と混同しないことを検証します。
    const cooldown=500+index*100,settings={...b,[keys[job]]:cooldown},battle=new Battle({...game('warrior').room,player:{x:200,y:400},knights:[{x:400,y:400,job}]},settings),actor=battle.knights[0];actor.rescued=true;enemy(battle,430);
    // 初回の攻撃と、その直前・期限後の再攻撃を確認します。
    battle.step(50,idle);const ready=actor.attackReady;assert.equal(ready-battle.elapsed,cooldown,job);for(let i=0;i<cooldown/50-1;i++)battle.step(50,idle);assert.equal(actor.attackReady,ready,job);battle.step(50,idle);assert.ok(actor.attackReady>ready,job);
    // NPCの変更が、操作キャラの通常攻撃間隔へ影響しないことも確認します。
    assert.equal(settings.attackCooldownMs,b.attackCooldownMs);
  }
});
