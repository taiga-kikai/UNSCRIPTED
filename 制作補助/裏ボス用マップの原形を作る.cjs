// 自動で組み立てた画像名も日本語名へ統一します。
const imagePath=require('./画像の日本語名を解決する.cjs');
// クリア後の広域戦場3枚を作成します。以後はTiledで個別に編集できます。
const fs=require('node:fs');
const base=JSON.parse(fs.readFileSync(imagePath('public/マップ/第2層草原のマップ.tmj'),'utf8'));
const themes=[['裏ボス薄明の外縁街のマップ.tmj',5,13],['裏ボス星映しの湖畔のマップ.tmj',41,50],['裏ボス忘却の花園のマップ.tmj',73,82]];
// 床・壁は既存の共通タイルを使い、新しい素材の読み込みや別形式を増やしません。
for(let theme=0;theme<themes.length;theme++){
  const [file,floor,wall]=themes[theme],width=96,height=72,ground=[],walls=[];
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    let blocked=x<2||y<2||x>=width-2||y>=height-2;
    // 街は建物の区画、湖畔は水辺を模した島、花園は遺構を配置し、中央には広い決戦場を残します。
    if(theme===0)blocked ||= x>8&&x<86&&y>8&&y<64&&x%24<12&&y%22<10;
    if(theme===1)blocked ||= ((x-25)**2/150+(y-24)**2/100<1)||((x-73)**2/120+(y-49)**2/70<1);
    if(theme===2)blocked ||= x>12&&x<84&&y>10&&y<62&&x%20<4&&y%20<10;
    // 出入口から中央を通る十字の道は全テーマで確保します。ボスの安全円にも入れる幅です。
    if((x>38&&x<58&&y>3&&y<height-3)||(y>28&&y<44&&x>3&&x<width-3))blocked=false;
    // 基本床を多めにし、少数の傷・模様だけ混ぜます。市松模様で画面を騒がしくしません。
    const variation=(x*17+y*31)%29;ground.push(floor+(variation<3?variation+1:0));walls.push(blocked?(theme===0&&(x+y)%31===0?15:wall):0);
  }
  const map={...base,width,height,nextlayerid:5,nextobjectid:3,properties:[{name:'adaptiveBoss',type:'bool',value:true},{name:'echoBoss',type:'bool',value:true},{name:'randomSpawns',type:'bool',value:false},{name:'randomAlly',type:'bool',value:false}],layers:[{id:1,name:'Ground',type:'tilelayer',width,height,x:0,y:0,visible:true,opacity:1,data:ground},{id:2,name:'Walls',type:'tilelayer',width,height,x:0,y:0,visible:true,opacity:1,data:walls},{id:3,name:'Spawns',type:'objectgroup',x:0,y:0,visible:true,opacity:1,objects:[{id:1,name:'player',point:true,x:48*32+16,y:59*32+16}]},{id:4,name:'BossMarkers',type:'objectgroup',x:0,y:0,visible:true,opacity:1,objects:[{id:2,name:'god',point:true,x:48*32+16,y:34*32+16}]}]};
  fs.writeFileSync(imagePath('public/マップ/'+file),JSON.stringify(map,null,2)+'\n');
}
console.log('96×72マスの裏ボス戦場3枚を作成しました。');
