// 別職の武器を持ったときも、ギャンブラーの手と握り位置が一致するか確認します。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {borrowedWeaponPose,type WeaponHandPose} from '../ゲーム本体/装備する武器の画像と持ち位置.ts';
const body=JSON.parse(fs.readFileSync('public/素材/キャラクター/gambler/walk-v1/frame-metadata.json','utf8'));
const read=(job:string)=>JSON.parse(fs.readFileSync('public/素材/キャラクター/'+job+'/walk-v1/frame-metadata.json','utf8'));
// 四方向・全歩行コマで2本の短剣が、それぞれ別の本人の手に接続されることを検査します。
test('ギャンブラーの双剣は全16コマで本人の両手へ接続し、元の盗賊設定を変更しない',()=>{const weapon=read('thief'),snapshot=JSON.stringify(weapon);for(let row=0;row<4;row++)for(let frame=0;frame<4;frame++){const own:WeaponHandPose=body.frames[row][frame],original:WeaponHandPose=weapon.frames[row][frame],pose=borrowedWeaponPose('gambler',own,original);assert.deepEqual(pose.hand,own.hand);assert.deepEqual(pose.secondary!.hand,own.offHand);assert.notDeepEqual(pose.hand,pose.secondary!.hand);assert.equal(pose.gearAngle,original.gearAngle);assert.equal(pose.secondary!.gearAngle,original.secondary!.gearAngle);assert.equal(pose.secondary!.display!.behind,row!==0);}assert.equal(JSON.stringify(weapon),snapshot);});
// 剣・杖・弓へ持ち替えても体の手は変えず、双剣をやめたら2本目を表示しません。
test('ギャンブラーの持ち替えでは本人の手を維持し、不要な副装備を追加しない',()=>{for(const job of ['warrior','offensive-mage','archer','gambler']){const source=read(job);for(let row=0;row<4;row++)for(let frame=0;frame<4;frame++){const pose=borrowedWeaponPose('gambler',body.frames[row][frame],source.frames[row][frame]);assert.deepEqual(pose.hand,body.frames[row][frame].hand);assert.equal(pose.secondary,undefined);}}});
// すでに手で調整された他職業の装備位置へ、今回の補正が波及しないようにします。
test('ギャンブラー以外の手動調整済みの持ち方はそのまま使う',()=>{for(const job of ['warrior','knight','thief','archer','offensive-mage','support-mage','dancer']){const pose=read(job).frames[0][0];assert.equal(borrowedWeaponPose(job,pose,pose),pose);}});
