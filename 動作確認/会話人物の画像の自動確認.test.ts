// 自動で組み立てた画像名も共通の対応表で日本語名へ統一します。
import {imagePath} from '../ゲーム本体/画像の日本語パスを解決する.ts';
// 話者が変わったときに絵も正しく替わり、主人公の性別・外見を固定しないことを確認します。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {portraitForSpeaker} from '../ゲーム本体/話している人物の画像選択.ts';
import {parseOpening} from '../ゲーム本体/導入の会話と神託の職業判定.ts';
const data=()=>JSON.parse(fs.readFileSync(imagePath('public/会話データ/導入と神託のセリフ.json'),'utf8'));
// 主人公と地の文には、前の登場人物の絵を流用しません。
test('主人公・心の声・地の文・不明な話者には会話イラストを表示しない',()=>{for(const name of ['主人公','主人公・心の声','物語','','不明'])assert.equal(portraitForSpeaker(name),undefined);});
// 全NPCの素材が存在し、幼馴染と神官が別の絵になることを確認します。
test('幼馴染・神官・神・天使の会話イラストが登録済み',()=>{for(const name of ['幼馴染','神官','神','天使']){const person=portraitForSpeaker(name);assert.ok(person?.portrait);assert.ok(fs.existsSync(imagePath('public/'+person.portrait)));}assert.equal(portraitForSpeaker('神')?.portrait,'素材/会話シーン/神の会話用立ち絵.png');assert.equal(portraitForSpeaker('幼馴染')?.portraitFrame,1);assert.equal(portraitForSpeaker('神官')?.portraitFrame,2);});
// JSONで名前を変えても、導入のイラストとの対応が保たれます。
test('変更した話者名でも正しいイラストを選び、まとめ画像の不正な位置を拒否する',()=>{const d=data();d.speakers.friend.name='幼馴染アレン';assert.equal(portraitForSpeaker('幼馴染アレン',parseOpening(d).speakers)?.portraitFrame,1);for(const frame of [-1,3,1.5,'1']){const bad=data();bad.speakers.friend.portraitFrame=frame;assert.throws(()=>parseOpening(bad));}});
