// 自動で組み立てた画像名も共通の対応表で日本語名へ統一します。
import {imagePath} from '../ゲーム本体/画像の日本語パスを解決する.ts';
// JSONの演出設定と、画面の外への視点・3問の職業判定を確認します。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {validDialogueCue,cueDelay,cueTotalMs} from '../ゲーム本体/セリフの表示速度と間.ts';
import {finalConfrontation,parseFinalConfrontation} from '../ゲーム本体/神との最終会話の読み込み確認.ts';
import {guardianStory,parseGuardianStory} from '../ゲーム本体/中ボスの出現と討伐イベント.ts';
import {Battle} from '../ゲーム本体/戦闘移動回復の中心処理.ts';
import {defaultBalance} from '../ゲーム本体/ゲーム設定の読み込み確認.ts';
import {parseOpening} from '../ゲーム本体/導入の会話と神託の職業判定.ts';
const idle={x:0,y:0,aim:{x:700,y:400},attack:false,dodge:false};
// 許可する演出だけを受け入れ、JSONへ不正な数値を書いた場合に止めます。
test('赤文字・文字サイズ・間の設定を検証し、表示時間と沈黙を別に数える',()=>{assert.ok(validDialogueCue({red:true,fontScale:1.65,delayMs:1600,addressViewer:true}));assert.equal(cueDelay({}),0);assert.equal(cueTotalMs({durationMs:3000,delayMs:700}),3700);for(const cue of [{fontScale:10},{fontScale:NaN},{delayMs:-1},{delayMs:5001},{red:'yes'},{addressViewer:1}]){assert.equal(validDialogueCue(cue),false);const d=structuredClone(finalConfrontation);Object.assign(d.intro[0],cue);assert.throws(()=>parseFinalConfrontation(d));const g=structuredClone(guardianStory);Object.assign(g.lines[0],cue);assert.throws(()=>parseGuardianStory(g));}});
// 主人公への問いではなく、外のプレイヤーへの呼びかけを赤く大きく表示します。
test('採用した会話はプレイヤーへの呼びかけと中ボス後の伏線を含む',()=>{const line=finalConfrontation.intro.find(l=>l.text==='画面の前で、こちらを見ているおまえだ。')!;assert.equal(line.speaker,'神');assert.equal(line.red,true);assert.equal(line.addressViewer,true);assert.ok(line.fontScale!>1&&line.delayMs!>=1000);assert.ok(guardianStory.lines.some(l=>l.text.includes('私が選んだ者だけ')));});
// 自動会話の沈黙中も戦闘は止まり、一時停止中は会話の時計も止まります。
test('中ボス後の間はスキップせず、表示後の指定時間が過ぎてから次へ進む',()=>{const g=new Battle({roomId:'test-guardian',stairGuardian:true,width:40,height:30,tileSize:32,walls:new Set(),player:{x:400,y:400},slimes:[],stairs:[{x:700,y:400}],randomSpawns:false},defaultBalance,()=>.5);g.step(16,idle);const e=g.slimes.find(e=>e.guardian)!;(g as any).hit(e,e.hp+100,0,false);assert.equal(g.guardianLine!.pending,true);const clock=g.elapsed;g.paused=true;for(let i=0;i<20;i++)g.step(50,idle);assert.equal(g.guardianEvent!.lineElapsed,0);g.paused=false;for(let i=0;i<14;i++)g.step(50,idle);assert.equal(g.guardianLine!.pending,false);assert.equal(g.guardianEvent!.line,0);assert.equal(g.elapsed,clock);for(let i=0;i<60;i++)g.step(50,idle);assert.equal(g.guardianEvent!.line,1);});
// 追加した2問も全8職から選べ、踊り子・ギャンブラーが同じ文章を繰り返しません。
test('神託は3問、踊り子・ギャンブラーの回答は3種類ずつ',()=>{const d=parseOpening(JSON.parse(fs.readFileSync(imagePath('public/会話データ/導入と神託のセリフ.json'),'utf8'))),questions=d.nodes.filter(n=>n.type==='question');assert.equal(questions.length,3);for(const job of ['dancer','gambler']){const answers=questions.map(q=>q.choices!.filter(c=>c.jobs.includes(job as 'dancer')).map(c=>c.text));assert.ok(answers.every(a=>a.length===1));assert.equal(new Set(answers.flat()).size,3);}assert.ok(questions.every(q=>q.choices!.length===8));});
