// 自動で組み立てた画像名も共通の対応表で日本語名へ統一します。
import {imagePath} from '../ゲーム本体/画像の日本語パスを解決する.ts';
// 実装中の設定と計算式から、進化アイコン付きの閲覧用一覧を作成します。
import {writeFileSync} from 'node:fs';
import {stolenSkills,stolenDetails} from '../ゲーム本体/奪取スキルの習得と発動.ts';
import {defaultBalance} from '../ゲーム本体/ゲーム設定の読み込み確認.ts';
// 名前や説明に記号が含まれても、HTMLとして実行しないように文字を保護します。
const escape=(value:string)=>value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
// プロジェクト直下の入口には、全30技を一度に並べます。
const allCards:string[]=[];let firstDocument='';
// 10技ずつ3ページに分け、画像でも文字を読める大きさを保ちます。
for(let page=0;page<3;page++){
  const cards=stolenSkills.slice(page*10,page*10+10).map((skill,i)=>imagePath(`<article><img src="../public/素材/画面とスキルアイコン/stolen-extra/${skill.id}.svg" alt="${escape(skill.extra.name)}"><div><small>${page*10+i+1} ／ ${escape(skill.name)} →</small><h2>${escape(skill.extra.name)}</h2><p>${escape(skill.extra.description)}</p><details><summary>数値と待ち時間</summary><p>${escape(stolenDetails(skill,4,defaultBalance))}</p></details></div></article>`)).join('');
  allCards.push(cards.replaceAll('../public/','public/'));
  const html=`<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>EXTRA進化一覧 ${page+1}/3</title><style>*{box-sizing:border-box}body{margin:0;padding:28px;background:#0c1420;color:#eef2f7;font:16px system-ui}header{margin-bottom:20px}h1{margin:0 0 8px;color:#ffd678;font-size:27px}header p{margin:0;color:#bdccdb}main{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}article{display:flex;gap:16px;align-items:center;min-height:153px;padding:18px;background:#182738;border:1px solid #4c5867;border-radius:8px}img{width:88px;height:88px;image-rendering:pixelated;flex:none}small{color:#9eb4ca}h2{color:#ffe0a0;font-size:21px;margin:5px 0 8px}p{margin:0;line-height:1.6}details{margin-top:8px;color:#a9bdce;font-size:13px}summary{cursor:pointer}@media(max-width:650px){main{grid-template-columns:1fr}body{padding:16px}img{width:64px;height:64px}h2{font-size:18px}}</style><header><h1>EXTRA SKILLS — ${page+1} / 3</h1><p>同じ技の取得元を合計30体討伐で進化。現在の進化名・効果・専用アイコン（数値は仮調整）。</p></header><main>${cards}</main></html>`;
  writeFileSync(imagePath(new URL(`./EXTRAスキルの資料${page+1}ページ目.html`,import.meta.url)),html);
  if(page===0)firstDocument=html;
}
// 外部サーバー・読み込み処理を使わないHTMLなので、ダブルクリックでも絵と数値を表示できます。
const entry=firstDocument.replace('<title>EXTRA進化一覧 1/3</title>','<title>スキル画像と効果の一覧</title>').replace('EXTRA SKILLS — 1 / 3','EXTRAスキル｜画像と効果の一覧').replace('</header>','<p style="margin-top:12px">全30種を掲載。各カードの「数値と待ち時間」で詳細を開けます。Ctrl＋Fで技名を検索できます。</p></header>').replace(/<main>[\s\S]*?<\/main>/,'<main>'+allCards.join('')+'</main>');
writeFileSync(imagePath(new URL('../スキル画像と効果の一覧.html',import.meta.url)),entry);
console.log('直下の「スキル画像と効果の一覧.html」と、10技ずつの3ページを作成しました。');
