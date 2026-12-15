// 自動で組み立てた画像名も日本語名へ統一します。
const imagePath=require('./画像の日本語名を解決する.cjs');
// EXTRA用の30枚を描く原本です。技を表す絵に金色の二重枠と輝きを添えます。
const fs=require('node:fs'),path=require('node:path'),catalog=require('../public/調整設定/奪取スキルの効果と成長設定.json');
// 64角の整数座標で描き、ゲームのドット調と揃えます。
const r=(x,y,w,h,c)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
const p=(points,c)=>`<polygon points="${points}" fill="${c}"/>`;
const l=(points,c,w=3)=>`<polyline points="${points}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="miter"/>`;
const gold='#ffcf68',white='#fff4d2',dark='#101827';
const star=(x,y,c=gold)=>r(x-1,y-4,2,8,c)+r(x-4,y-1,8,2,c);
// 矢・炎・心・盾などを使い、名前を読まなくても効果の系統が分かるようにします。
const arrow=c=>p('15,44 19,48 43,24 46,27 51,12 36,17 39,20',dark)+p('18,44 20,45 43,21 45,23 48,15 39,18 41,20',c)+p('13,37 21,39 23,47 15,49',gold);
const flame=c=>p('21,47 15,38 18,28 27,33 29,12 36,21 38,32 46,23 48,38 42,48 32,53',c)+p('26,46 23,39 30,33 33,24 36,38 41,35 39,46 33,49',gold)+p('29,45 31,37 35,42 34,47',white);
const heart=c=>p('18,25 23,20 29,20 32,24 35,20 41,20 47,26 47,35 32,50 18,36',c)+p('22,25 27,24 29,27 23,30',white);
const shield=c=>p('18,16 31,20 45,16 45,35 40,45 32,51 23,45 18,35',gold)+p('21,20 31,23 42,20 42,34 37,43 32,47 26,43 21,34',c)+r(30,25,4,17,white)+r(25,31,14,4,white);
const orb=c=>p('18,25 25,18 38,18 46,26 46,39 38,47 25,47 18,39',c)+p('22,25 27,21 33,21 30,26 25,28',white)+p('35,40 41,34 41,40 37,44','#7754a6');
const slash=c=>p('14,46 21,27 34,15 51,12 43,31 29,44',c)+p('18,42 30,25 46,16 33,32',white);
const ring=c=>l('13,32 18,20 31,14 45,20 51,32 45,45 32,51 19,45 13,32',c,3);
const people=()=>[17,30,43].map(x=>r(x,42,4,4,white)+p(`${x-2},48 ${x+6},48 ${x+8},55 ${x-4},55`,'#77acc5')).join('');
const speed=c=>r(12,21,21,3,c)+r(8,30,18,3,c)+r(11,39,15,3,c)+p('35,15 44,18 40,36 48,40 49,47 43,51 25,51 23,46 33,36',c)+r(28,46,18,3,white);
// 各技の中心の図柄です。連射は小さい残像、全員強化は人物、吸収は心を添えます。
const motifs={
 sticky:c=>l('13,40 23,34 37,22',c,5)+orb(c)+r(22,44,4,9,c)+r(39,43,4,7,c),
 'poison-orb':c=>orb(c)+p('24,28 29,28 29,33 24,33',dark)+r(36,28,5,5,dark)+p('28,36 36,36 39,42 25,42',dark)+l('10,48 49,13',white,2),
 fireball:c=>flame(c)+`<g transform="translate(-1 24) scale(.42)">${flame(c)}</g><g transform="translate(31 -3) scale(.42)">${flame(c)}</g>`,
 heal:()=>heart('#8bf3b9')+people()+r(29,10,6,17,white)+r(24,15,16,6,white),
 harden:c=>shield(c)+people(),
 'bone-arrow':c=>arrow(white)+r(12,26,4,4,c)+r(28,44,4,4,c),
 'poison-arrow':c=>arrow(c)+`<g transform="translate(-4 10) scale(.75)">${arrow(c)}</g><g transform="translate(18 7) scale(.65)">${arrow(c)}</g>`,
 'fire-arrow':c=>flame(c)+arrow(white),
 'fire-breath':c=>p('13,48 17,26 26,28 29,10 36,24 48,15 45,34 53,39 37,51',c)+flame('#ffba58'),
 quake:c=>l('9,42 20,37 26,44 34,33 43,41 54,36',c,5)+p('17,27 24,18 31,25 27,35', '#a98160')+p('36,19 43,17 49,28 40,31','#c5a380')+r(29,10,3,8,gold),
 'heavy-strike':c=>p('18,20 27,11 47,30 39,39',c)+p('24,17 28,15 42,29 39,33',white)+p('13,44 30,27 36,33 19,50','#b5824b')+star(47,47),
 'rapid-arrows':c=>arrow(c)+`<g transform="translate(-7 12) scale(.7)">${arrow(c)}</g><g transform="translate(21 6) scale(.7)">${arrow(c)}</g>`+r(9,20,10,2,gold)+r(34,48,12,2,gold),
 roar:c=>p('18,25 24,18 40,18 46,26 41,35 45,44 37,48 32,43 27,49 18,42 23,35',c)+p('23,26 28,25 28,29 23,29',white)+r(36,25,5,4,white)+p('26,34 38,34 36,42 28,42',dark)+people(),
 'royal-order':()=>p('14,20 22,29 31,12 40,29 49,20 45,38 18,38',gold)+r(19,39,26,5,white)+people()+star(32,31),
 'piercing-spear':c=>arrow(c)+l('14,49 44,19',white,3)+r(9,32,8,2,c)+r(31,47,10,2,c),
 slam:c=>p('16,15 37,15 44,24 41,38 24,40 14,31',c)+r(20,18,5,14,white)+l('10,49 22,44 32,51 44,44 54,49',gold,4),
 sprint:c=>speed(c)+people(),
 'dark-orb':c=>orb(c)+ring('#71519d')+p('24,31 31,23 40,31 32,43',dark)+star(33,31,white),
 charge:c=>speed(c)+p('11,24 28,33 11,42 17,33',gold),
 tentacle:c=>l('12,48 18,46 21,40 20,28 24,19 30,17',c,7)+l('29,49 34,42 33,28 39,21 46,25 44,32',c,7)+l('43,49 49,43 51,35',c,6)+r(21,30,3,3,white)+r(34,35,3,3,white),
 blink:c=>l('15,19 11,28 11,39 16,47',c,5)+l('46,19 51,27 51,38 46,47',c,5)+p('25,20 36,20 41,31 36,44 26,44 22,33',dark)+r(29,23,6,6,white)+p('27,31 36,31 40,43 23,43',c)+star(32,12),
 roots:c=>l('11,52 22,39 23,25 16,17',c,6)+l('25,51 36,39 34,24 41,14',c,6)+l('39,52 44,42 52,37',c,5)+p('13,14 22,13 22,21 16,21', '#a7df70'),
 pounce:c=>p('13,42 19,25 26,31 35,16 42,25 51,22 46,40 32,48',c)+l('17,48 25,32',white,3)+l('29,47 36,29',white,3)+l('41,43 47,30',white,3),
 'triple-fang':c=>[0,12,24].map(x=>p(`${13+x},20 ${24+x},25 ${17+x},45 ${13+x},35`,c)+l(`${16+x},23 ${18+x},28 ${15+x},37`,white,2)).join('')+star(28,14),
 web:c=>ring(c)+l('12,22 50,42 31,12 32,52 12,42 50,22 12,22',c,2)+p('27,25 36,25 40,32 36,39 27,39 23,32',white),
 drain:c=>orb(c)+heart('#f1719c')+l('13,20 11,32 17,42',c,2)+p('12,40 20,47 21,37',c),
 'soul-bolt':c=>orb(c)+p('25,25 37,25 41,32 38,42 34,38 29,42 24,34',white)+r(27,29,3,4,dark)+r(34,29,3,4,dark)+star(13,16,c)+star(49,40,c),
 devour:c=>p('14,21 23,16 41,16 51,25 48,43 36,50 21,45 13,34',c)+p('19,26 45,26 43,39 35,44 23,39',dark)+p('20,26 26,26 23,33 31,26 36,26 34,34 40,26 45,26 42,34',white)+heart('#e99eae'),
 'triple-strike':c=>slash(c)+`<g transform="translate(0 9) scale(.8)">${slash(gold)}</g>`+arrow(white),
 'stone-guard':c=>shield(c)+l('24,24 29,31 25,37 32,44', '#4c5967',2)+people()
};
// 進化の金枠を全技に揃え、通常版との見分けを色だけに頼りません。
const output=path.join(__dirname,'../public/素材/画面とスキルアイコン/stolen-extra');fs.mkdirSync(output,{recursive:true});
for(const skill of catalog.skills){const art=r(0,0,64,64,dark)+r(2,2,60,60,'#b18341')+r(4,4,56,56,'#34283b')+r(7,7,50,50,'#15263b')+motifs[skill.id](skill.color)+star(8,8)+star(56,56)+r(27,3,10,2,white);fs.writeFileSync(imagePath(path.join(output,skill.id+'.svg')),`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" shape-rendering="crispEdges">${art}</svg>\n`);}
console.log('EXTRA専用アイコン30枚を作成しました。');
