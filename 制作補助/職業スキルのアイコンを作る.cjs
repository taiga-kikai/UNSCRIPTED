// 自動で組み立てた画像名も日本語名へ統一します。
const imagePath=require('./画像の日本語名を解決する.cjs');
// 8職×3技の絵を作り直す原本です。座標を整数に揃え、拡大してもドットの輪郭を保ちます。
const fs = require('node:fs');
const path = require('node:path');
// 色の明暗を共通にし、小さなスロットでも輪郭と光が分かれるようにします。
const ink='#07101e', white='#fff3cf', gold='#ffc75c', blue='#65d9ff', pink='#ff7ab3', green='#7cf5ac', purple='#bf8aff';
const rect=(x,y,w,h,c)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
const poly=(points,c)=>`<polygon points="${points}" fill="${c}"/>`;
const line=(points,c,w=2)=>`<polyline points="${points}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="miter"/>`;
// 星・心・盾・剣などの部品を組み合わせます。同じ部品でも技ごとの構図は変えます。
const star=(x,y,c=white)=>rect(x-1,y-4,2,8,c)+rect(x-4,y-1,8,2,c);
const heart=(x,y,c=green)=>poly(`${x},${y+2} ${x+2},${y} ${x+5},${y} ${x+7},${y+2} ${x+9},${y} ${x+12},${y} ${x+14},${y+2} ${x+14},${y+7} ${x+7},${y+14} ${x},${y+7}`,ink)+poly(`${x+2},${y+2} ${x+5},${y+2} ${x+7},${y+5} ${x+9},${y+2} ${x+12},${y+2} ${x+12},${y+7} ${x+7},${y+12} ${x+2},${y+7}`,c)+rect(x+3,y+3,3,2,white);
const shield=(x,y,c=blue)=>poly(`${x},${y} ${x+8},${y+3} ${x+16},${y} ${x+16},${y+13} ${x+13},${y+20} ${x+8},${y+24} ${x+3},${y+20} ${x},${y+13}`,gold)+poly(`${x+2},${y+3} ${x+8},${y+5} ${x+14},${y+3} ${x+14},${y+13} ${x+11},${y+19} ${x+8},${y+21} ${x+5},${y+18} ${x+2},${y+12}`,c)+rect(x+7,y+6,2,12,white)+rect(x+4,y+10,8,2,white);
const blade=()=>poly('8,36 11,39 34,16 38,6 28,10',ink)+poly('12,34 15,35 32,17 35,9 29,12',blue)+poly('14,33 16,33 33,13 32,11',white)+poly('7,29 20,39 17,42 5,32',gold)+poly('5,34 9,37 5,43 2,40','#b76e42');
const arrow=(c=white)=>poly('5,36 8,39 32,15 37,17 40,5 28,8 30,12',ink)+poly('7,36 9,37 33,13 35,14 38,7 31,9 32,11',c)+poly('4,32 10,33 11,39 5,40',gold);
const ring=(c=blue)=>line('8,21 12,13 21,9 32,12 38,21 35,32 25,37 14,33 8,21',c,3);
const note=(x,y,c=pink)=>rect(x+5,y,3,14,c)+rect(x+5,y,9,3,c)+rect(x,y+12,7,5,c);
const figures=()=>[10,23,36].map(x=>rect(x,30,4,4,white)+poly(`${x-2},36 ${x+6},36 ${x+8},43 ${x-4},43`,'#6588b4')).join('');
// 各行はスキル1・2・3です。文字を絵に焼き込まず、技名とキーは画面側に任せます。
const jobs={
  warrior:[
    line('7,9 21,9 33,17 38,26 35,34 25,40', '#226ca5',7)+line('13,8 24,12 33,21 34,29 27,36',blue,5)+line('23,12 31,20 32,28',white,2)+rect(4,24,17,2,blue)+rect(2,31,13,2,blue),
    blade()+heart(25,29,pink)+poly('5,15 10,8 15,15 12,15 12,23 8,23 8,15',gold)+star(37,28,gold),
    poly('5,39 13,17 25,7 40,4 34,20 25,32', '#b66c22')+poly('7,36 17,17 28,10 38,7 29,23 20,30',gold)+line('12,32 24,15 36,8',white,3)+star(32,29)+star(8,13,gold)
  ],
  knight:[
    rect(3,15,18,3,blue)+rect(1,23,14,3,blue)+rect(7,31,11,3,blue)+shield(23,10)+poly('15,20 22,25 15,30',white),
    figures()+shield(16,5, '#46b88b')+heart(4,16,green)+poly('35,12 39,4 43,12 40,12 40,20 37,20 37,12',gold),
    line('12,10 6,17 6,30 12,36',purple,3)+poly('8,7 19,9 12,17',pink)+line('35,36 41,29 41,16 35,10',pink,3)+poly('39,40 29,38 35,30',purple)+shield(16,12,'#7a62bf')
  ],
  thief:[
    rect(2,13,15,2,green)+rect(5,20,14,2,green)+rect(1,28,13,2,green)+poly('26,7 37,10 34,25 40,28 42,35 36,40 18,40 15,35 23,25',ink)+poly('27,10 34,12 31,27 38,30 39,34 35,37 19,37 19,34 26,26',green)+rect(21,34,16,3,'#e3ffc4')+star(16,9,gold),
    poly('8,32 12,15 20,7 29,7 36,15 40,32 34,39 28,35 22,39 15,35', '#674292')+poly('14,23 16,17 23,13 29,17 33,23 30,31 18,31',ink)+rect(18,21,4,2,purple)+rect(27,21,4,2,purple)+rect(4,34,8,2,purple)+rect(36,38,7,2,purple)+star(38,8,purple),
    blade()+heart(27,25,pink)+rect(30,7,11,10,gold)+rect(32,9,7,6,'#b47725')+rect(34,9,2,6,white)+line('29,20 24,21 21,25',pink,2)
  ],
  archer:[
    `<g transform="translate(0 7) scale(.78)">${arrow(green)}</g><g transform="translate(8 0) scale(.9)">${arrow(white)}</g><g transform="translate(11 13) scale(.75)">${arrow(gold)}</g>`,
    line('7,25 13,12 26,7 38,15 41,28 32,40 18,42 7,32', '#a66e2f',2)+rect(23,3,2,9,gold)+rect(23,36,2,9,gold)+rect(3,23,9,2,gold)+rect(36,23,9,2,gold)+arrow(gold)+star(35,11),
    line('8,14 15,8 28,8 38,17 38,29 30,38 17,38',green,3)+poly('14,32 20,42 10,41',green)+`<g transform="translate(5 7) scale(.75)">${arrow(white)}</g>`+star(36,12,green)
  ],
  'offensive-mage':[
    ring(purple)+poly('14,25 20,23 17,14 24,18 29,5 31,19 40,16 35,25 40,30 29,30 24,39 20,30 11,31', '#8c53d2')+poly('20,25 24,21 27,14 29,24 34,27 28,29 25,34 23,28 18,28',white)+star(8,9,purple),
    figures()+`<g transform="translate(7 -2) scale(.75)">${blade()}</g>`+poly('6,19 12,10 18,19 14,19 14,26 10,26 10,19',pink)+poly('31,19 37,10 43,19 39,19 39,26 35,26 35,19',pink)+star(25,8,gold),
    poly('2,35 5,44 46,10 42,1', '#6441a5')+poly('2,37 5,42 45,9 43,4',purple)+poly('3,39 5,40 44,7 43,6',white)+line('9,16 16,16 16,24',blue,2)+line('29,31 36,31 36,39',blue,2)+star(7,37,blue)+star(40,9)
  ],
  'support-mage':[
    ring('#278d69')+heart(17,19,green)+rect(22,8,4,13,white)+rect(18,12,12,4,white)+star(36,29,gold)+star(11,12,green),
    poly('21,39 7,31 3,18 16,24 22,32 22,11 26,11 26,32 32,24 45,18 41,31 27,39',white)+rect(22,8,4,21,gold)+rect(16,14,16,4,gold)+line('16,5 31,5',gold,2)+star(24,39,green),
    figures()+line('8,23 8,14 16,7 32,7 40,14 40,23',green,3)+poly('35,19 40,27 45,19',green)+heart(9,12,green)+heart(27,12,green)+star(24,5,gold)
  ],
  dancer:[
    heart(14,22,pink)+note(31,7,gold)+note(4,9,pink)+line('7,35 16,41 29,41 39,33', '#d878b1',2)+star(25,9,white),
    note(4,11,pink)+note(29,5,gold)+shield(24,22,'#b95a9a')+poly('12,22 17,15 22,22 19,22 19,33 15,33 15,22',gold)+star(22,9),
    line('6,24 12,14 27,10 40,18 42,29 33,38 18,40 8,34',pink,3)+poly('5,28 12,28 7,39',gold)+rect(22,11,6,6,white)+poly('22,19 29,19 32,29 38,33 25,36 15,31 21,27', '#d77cbb')+line('22,21 13,18 10,12',gold,2)+star(37,10)
  ],
  gambler:[
    poly('7,9 22,6 29,12 26,30 10,33 5,26',green)+poly('9,12 21,9 25,13 23,28 11,30 8,25',white)+rect(12,15,4,4,ink)+rect(20,23,4,4,ink)+poly('25,21 39,18 44,24 41,40 27,42 22,35',purple)+rect(28,26,4,4,white)+rect(35,33,4,4,white)+star(37,8,gold),
    line('8,37 5,42 39,42 42,37',purple,3)+poly('8,20 13,11 34,11 40,20',gold)+rect(8,21,32,17,'#a86632')+rect(10,22,28,5,ink)+poly('12,22 16,22 14,26 20,22 24,22 22,26 29,22 33,22 31,26',white)+rect(8,29,32,3,gold)+rect(22,28,5,8,gold)+star(7,8,purple)+star(40,8,gold),
    poly('8,11 26,5 36,33 18,40',gold)+poly('11,13 25,9 32,31 19,36',white)+poly('23,11 41,14 37,43 19,40',gold)+poly('25,15 37,17 34,39 23,37', '#a32d58')+poly('26,26 31,19 35,28 30,33',pink)+star(12,31,gold)+star(39,7,gold)
  ]
};
// 公開用フォルダーに24枚を書き出します。ゲームの数値・戦闘処理は変更しません。
const output=path.join(__dirname,'../public/素材/画面とスキルアイコン/job-skills-v2');
fs.mkdirSync(output,{recursive:true});
for(const [job,skills] of Object.entries(jobs)) skills.forEach((art,i)=>fs.writeFileSync(imagePath(path.join(output,`${job}-${i+1}.svg`)),`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" shape-rendering="crispEdges">${rect(0,0,48,48,'#101d30')}${rect(2,2,44,44,'#172a40')}${rect(3,3,42,1,'#33506b')}${art}</svg>\n`));
console.log('8職のスキルアイコン24枚を作成しました。');
