// 職業・技IDからの画像読み込みと、現役ファイルの改名漏れを確認します。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {imagePath} from '../ゲーム本体/画像の日本語パスを解決する.ts';
import names from '../public/調整設定/画像ファイル名の対応.json' with {type:'json'};
// フォルダーの中まで調べ、実ファイルと設定を照合します。
function images(dir:string):string[]{return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?images(path.join(dir,e.name)):/\.(png|svg)$/.test(e.name)?[path.join(dir,e.name)]:[]);}
test('現役182画像は日本語名で存在し、自動名の対応先もすべて実在する',()=>{const files=images('public/素材');assert.equal(files.length,182);for(const file of files)assert.ok(/[^\x00-\x7F]/.test(path.basename(file)),file);for(const target of Object.values(names))assert.ok(files.some(file=>path.basename(file)===target),target);});
// 入力を二度変換しても同じ結果になり、ブラウザー用と制作道具用が同じ名前を使うか確認します。
test('職業技・状態・敵・装備の動的パスを同じ日本語名へ解決する',()=>{const tool=createRequire(import.meta.url)('../制作補助/画像の日本語名を解決する.cjs');for(const old of ['warrior-1.svg','heal.svg','effect-attack.svg','slime-v3.png','legend-warrior.png']){const before='素材/確認用/'+old,after=imagePath(before);assert.ok(after.endsWith((names as Record<string,string>)[old]));assert.equal(tool(before),after);assert.equal(imagePath(after),after);}assert.equal(imagePath('素材/未登録.png'),'素材/未登録.png');assert.equal(imagePath('過去に使ってたデータ/slime-v3.png'),'過去に使ってたデータ/slime-v3.png');});
// Nodeの確認ツールで使うURL形式も、元の値を変更せず利用できることを確かめます。
test('URL形式の画像参照は新名へ変わり、元URLは維持する',()=>{const before=new URL('file:///tmp/slime-v3.png'),after=imagePath(before);assert.equal(decodeURIComponent(after.pathname),'/tmp/スライム.png');assert.equal(before.pathname,'/tmp/slime-v3.png');});
