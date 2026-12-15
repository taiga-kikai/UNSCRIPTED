// 自動で組み立てた画像名も共通の対応表で日本語名へ統一します。
import {imagePath} from '../ゲーム本体/画像の日本語パスを解決する.ts';
// 天使の言葉が事実・戦闘人数・乱数を変えず、FF通知が連投されないことを確認します。
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {angelComments,parseAngelLines} from '../ゲーム本体/天使のサポート会話.ts';
import {CommentFeed} from '../ゲーム本体/イベントの会話履歴.ts';
import {Battle} from '../ゲーム本体/戦闘移動回復の中心処理.ts';
import {defaultBalance} from '../ゲーム本体/ゲーム設定の読み込み確認.ts';
import {parseOpening} from '../ゲーム本体/導入の会話と神託の職業判定.ts';
const raw=()=>JSON.parse(readFileSync(imagePath('public/会話データ/天使のサポート会話.json'),'utf8'));
// 手編集で壊れたセリフや外部URLを、ゲーム表示に使う前に拒否します。
test('天使の実設定と画像は存在し、不正な設定や事実の差し込み忘れを拒否',()=>{const lines=parseAngelLines(raw());assert.ok(existsSync(imagePath('public/'+lines.portrait)));for(const change of [(d:any)=>d.name='',(d:any)=>d.portrait='https://example.com/a.png',(d:any)=>d.growth=[],(d:any)=>d.loot=['やったね！'],(d:any)=>d.friendlyFire=[5]]){const d=raw();change(d);assert.throws(()=>parseAngelLines(d));}});
// 表示の変換は元記録を書き換えず、毎回同じ言葉を返します。
test('レベル・武器名・本数を残し、複数セリフを使い分けても原記録を変更しない',()=>{const feed=new CommentFeed();for(let i=0;i<8;i++)feed.add('騎士 Lv.1 → Lv.2',i,'growth');feed.add('炎の剣 ×2',10,'loot');feed.add('宝箱から双刻の剣！',11,'treasure');feed.add('味方への命中',12,'friendly-fire');const before=JSON.stringify(feed.items),lines=parseAngelLines(raw()),comments=angelComments(feed.items,lines);assert.equal(JSON.stringify(feed.items),before);assert.deepEqual(comments,angelComments(feed.items,lines));assert.ok(new Set(comments.slice(0,8).map(c=>c.text)).size>1);for(let i=0;i<8;i++)assert.ok(comments[i].text.includes('騎士 Lv.1 → Lv.2'));assert.match(comments[8].text,/炎の剣 ×2/);assert.match(comments[9].text,/双刻の剣/);assert.ok(comments.every(c=>c.speaker===lines.name));assert.ok(lines.friendlyFire.includes(comments[10].text));});
// FF入口を直接通し、敵の攻撃や無敵で誤通知しないことも確かめます。
test('味方への実命中だけを注意し、連撃は2.5秒間隔に抑える',()=>{const b=new Battle({width:30,height:20,tileSize:32,walls:new Set(),player:{x:400,y:400},slimes:[],knights:[{x:450,y:400,job:'knight'}],randomSpawns:false},defaultBalance),g=b as any,k=b.knights[0];g.hurtPlayer(10,false);assert.equal(b.comments.items.length,0);g.hurtPlayer(10,true);assert.equal(b.comments.items.length,0);b.player.hurtUntil=0;g.hurtPlayer(10,true);assert.equal(b.comments.items.length,1);g.hurtKnight(k,10,true);assert.equal(b.comments.items.length,1);b.elapsed=defaultBalance.friendlyFireCommentCooldownMs;k.hurtUntil=0;g.hurtKnight(k,10,true);assert.equal(b.comments.items.length,2);assert.ok(b.comments.items.every(c=>c.kind==='friendly-fire'));assert.equal(b.knights.length,1);assert.equal(b.player.experience,0);});
// 職業を決めた後にだけ紹介し、画像パスの安全性も保ちます。
test('神託後に天使が挨拶し、立ち絵はローカル画像だけを使う',()=>{const d=JSON.parse(readFileSync(imagePath('public/会話データ/導入と神託のセリフ.json'),'utf8')),parsed=parseOpening(d),blessing=parsed.nodes.findIndex(n=>n.id==='blessing'),angel=parsed.nodes.findIndex(n=>n.id==='angel-greeting');assert.ok(angel>blessing);assert.equal(parsed.nodes[angel].speaker,'angel');assert.ok(existsSync(imagePath('public/'+parsed.speakers.angel.portrait)));d.speakers.angel.portrait='../outside.png';assert.throws(()=>parseOpening(d));});
