// 自動で組み立てた画像名も日本語名へ統一します。
const imagePath=require('./画像の日本語名を解決する.cjs');
// ファイルの役割：各Tiledマップへ敵画像の配置パレットを登録する開発補助ツールです。
// 右下の画像パレットだけを登録し、作成済みの床・壁・出現位置は変更しません。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
// ゲームの点名と同じ並びで画像を登録します。gid90～102はオブジェクト配置用です。
const kinds=['goblin','lizardman','orc','wolf','demon','slime','skeleton','dragon','golem','minotaur','kraken','lava-lizard','voidwalker','metal-slime','treant','saber-tiger','cerberus','spider','goblin-archer','goblin-shaman','hobgoblin','goblin-king','dark-elf','necromancer','mimic','killer-machine','gargoyle','gargoyle-statue'],art=require('../public/調整設定/モンスター画像の設定.json'),root=path.resolve(__dirname,'..'),dir=path.join(root,'public/マップ');
// 自動実行前に全素材の存在を確認し、欠けたパレットを書き込みません。
for(const kind of kinds)if(!fs.existsSync(imagePath(path.join(root,'public/素材/地形とモンスター',(art[kind]??kind)+'.png'))))throw Error(kind+'.pngがありません。');
const palette={firstgid:90,name:'monsters',tilewidth:64,tileheight:64,tilecount:kinds.length,columns:0,objectalignment:'bottomleft',grid:{orientation:'orthogonal',width:1,height:1},tiles:kinds.map((kind,id)=>({id,type:'enemy',image:imagePath('../素材/地形とモンスター/'+(art[kind]??kind)+'.png'),imagewidth:64,imageheight:64,properties:[{name:'名前',type:'string',value:kind},{name:'置くレイヤー',type:'string',value:'Spawns（画像オブジェクト）'}]}))};
// JSONの配列だけを差し替えるため、文字列内の括弧は数えずに終端を探します。
function arrayEnd(text,start){let depth=0,string=false,escape=false;for(let i=start;i<text.length;i++){const c=text[i];if(string){if(escape)escape=false;else if(c==='\\')escape=true;else if(c==='"')string=false;}else if(c==='"')string=true;else if(c==='[')depth++;else if(c===']'&&--depth===0)return i+1;}throw Error('tilesets配列の終端がありません。');}
// 既に登録されていれば何もせず、Tiledでの編集を優先します。
for(const name of fs.readdirSync(dir).filter(n=>n.endsWith('.tmj'))){const file=path.join(dir,name),before=fs.readFileSync(imagePath(file),'utf8'),map=JSON.parse(before);const old=map.tilesets.find(set=>set.name==='monsters');if(old&&JSON.stringify(old)===JSON.stringify(palette))continue;if(map.tilesets.some(set=>set.name!=='monsters'&&set.firstgid>=90))throw Error(name+'：番号90以降が使用されています。');
 // 変更前のバックアップを残してから、パレット情報の部分だけを追加します。
 const match=/"tilesets"\s*:\s*\[/.exec(before);if(!match)throw Error(name+'：tilesetsがありません。');const start=match.index+match[0].lastIndexOf('['),end=arrayEnd(before,start),after=before.slice(0,start)+JSON.stringify([...map.tilesets.filter(set=>set.name!=='monsters'),palette],null,2)+before.slice(end);assert.deepEqual(JSON.parse(after).layers,map.layers);fs.mkdirSync(path.join(root,'backups'),{recursive:true});fs.writeFileSync(imagePath(path.join(root,'backups',Date.now()+'-before-monsters-'+name)),before);fs.writeFileSync(imagePath(file),after);console.log(name+'：monstersを登録（地形・配置は維持）');}
