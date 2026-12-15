// 自動で組み立てた画像名も共通の対応表で日本語名へ統一します。
import {imagePath} from '../ゲーム本体/画像の日本語パスを解決する.ts';
// 神託の回答・拒否・選び直し・探索開始を、画面から独立して検査します。
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {parseOpening,OpeningStory,recommendOpeningJob,type OpeningData} from '../ゲーム本体/導入の会話と神託の職業判定.ts';
import {allyJobs,type AllyJob} from '../ゲーム本体/職業ごとの仲間の基本設定.ts';
import {Battle} from '../ゲーム本体/戦闘移動回復の中心処理.ts';
import {defaultBalance} from '../ゲーム本体/ゲーム設定の読み込み確認.ts';
// ユーザーが編集する実際の会話データを検証対象にします。
const raw=()=>JSON.parse(readFileSync(imagePath('public/会話データ/導入と神託のセリフ.json'),'utf8'));
// 同じ職業に対応する回答を選び、神の宣告まで会話を進めます。
function oracle(job:AllyJob){const g=new OpeningStory(parseOpening(raw()));for(let i=0;i<100&&g.node.type!=='vocation';i++){if(g.node.type==='question')g.answer(g.node.choices!.find(c=>c.jobs.includes(job))!.id);else g.next();}assert.equal(g.node.type,'vocation');return g;}
// 6職すべてが答えから提案され、そのままの職業で探索へ進めます。
test('神託を受諾すると回答の職業を保持し、翌朝まで読んでから一人で探索開始',()=>{for(const job of allyJobs){const g=oracle(job);assert.equal(g.offeredJob,job);assert.equal(g.selectedJob,undefined);g.acceptOffer(true);assert.equal(g.selectedJob,job);assert.equal(g.node.id,'blessing');assert.ok(!g.finished);let morning=false;for(let i=0;i<30&&!g.finished;i++){if(g.node.scene==='entrance')morning=true;g.next();}assert.ok(morning);assert.ok(g.finished);const b=new Battle({width:30,height:20,tileSize:32,walls:new Set(),player:{x:400,y:400},slimes:[],randomSpawns:false},defaultBalance);b.configureParty({player:g.selectedJob!,companions:[]});assert.equal(b.player.job,job);assert.equal(b.knights.length,0);}});
// 拒否の会話から6職選択へ進み、確認を取り消すと再選択できるようにします。
test('拒否すると特別な6職選択になり、確認した職業で物語を再開',()=>{for(const job of allyJobs){const g=oracle('warrior');g.acceptOffer(false);assert.equal(g.stage,'reject');g.next();assert.equal(g.stage,'choose');g.choose('archer');assert.equal(g.stage,'confirm');g.confirm(false);assert.equal(g.stage,'choose');g.choose(job);assert.equal(g.node.type,'vocation');g.confirm(true);assert.equal(g.node.id,'blessing');assert.equal(g.selectedJob,job);assert.equal(g.format('職業は{job}'), '職業は'+g.jobName);}});
// 質問や確認の途中では次へ入力だけで探索を開始させません。
test('質問と職業の選択待ちを背景クリックで飛ばさず、完了後の入力も無視',()=>{const g=new OpeningStory(parseOpening(raw()));while(g.node.type!=='question')g.next();const at=g.position;g.next();assert.equal(g.position,at);assert.throws(()=>g.answer('unknown'));const v=oracle('knight');v.next();assert.equal(v.node.type,'vocation');v.choose('thief');assert.equal(v.selectedJob,undefined);v.acceptOffer(false);v.next();v.choose('thief');v.next();assert.equal(v.node.type,'vocation');v.confirm(true);while(!v.finished)v.next();const end=v.position;v.next();assert.equal(v.position,end);});
// 同点を乱数で変えず、同じ回答では同じ結果を出します。
test('同点の提案は固定順で、同じ回答の職業重複は二重加点しない',()=>{assert.equal(recommendOpeningJob([{id:'a',text:'a',jobs:['knight','knight']},{id:'b',text:'b',jobs:['warrior']}]),'warrior');});
// 手動編集で壊れやすい参照・選択肢・順序を検証します。
test('不正な画像URL・話者・重複ID・質問・職業・確認漏れを拒否する',()=>{for(const change of [(d:any)=>d.scenes.town.image='https://example.com/a.png',(d:any)=>d.nodes[0].speaker='missing',(d:any)=>d.nodes[1].id=d.nodes[0].id,(d:any)=>d.nodes.find((n:any)=>n.type==='question').choices[0].jobs=['wizard'],(d:any)=>delete d.nodes.find((n:any)=>n.type==='vocation').confirmText,(d:any)=>d.nodes.pop(),(d:any)=>{d.nodes=d.nodes.filter((n:any)=>n.type!=='question'||n.id==='q1');}]){const d=raw();change(d);assert.throws(()=>parseOpening(d));}});
// 指定画像が存在し、確定した職業のセリフへ置換できることを確かめます。
test('全背景が実在し、JSON編集だけでセリフと名前が変えられる',()=>{const d=raw();d.speakers.friend.name='幼馴染（仮）';d.nodes[0].text='変更したセリフ';const parsed=parseOpening(d);for(const scene of Object.values(parsed.scenes))assert.ok(existsSync(imagePath('public/'+scene.image)));const g=new OpeningStory(parsed);assert.equal(g.node.text,'変更したセリフ');assert.equal(parsed.speakers.friend.name,'幼馴染（仮）');assert.equal(parsed.nodes.filter(n=>n.type==='question').length,3);});
