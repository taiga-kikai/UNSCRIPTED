// 3職の読み込み済み画像と、再生状態を画面内だけに保持します。
let models=[],selected=0,running=true,frame=0,lastTime=0;
// 方向別に4枚の比較用カードを作ります。
const cards=['前','左','右','後ろ'].map(label=>{const card=document.createElement('article');card.innerHTML=`<strong>${label}</strong><canvas width="96" height="96"></canvas>`;document.querySelector('#cards').append(card);return card;});
// 画面の状態に合わせて、現在のコマと一覧を描きます。
function paint(){
 // 全画像が読み込まれるまでは、未完成の絵を描きません。
 if(!models[selected])return;
 // 表示切替は元の素材を変えず、今回の描画だけへ反映します。
 const options={equipped:document.querySelector('#equipped').checked,guides:document.querySelector('#guides').checked},model=models[selected];
 // 同じ職業の4方向を、一緒に描きます。
 cards.forEach((card,row)=>model.render(card.querySelector('canvas').getContext('2d'),row,frame,options));
 // 一覧では各方向の歩行4コマを並べます。
 const ctx=document.querySelector('#sheet').getContext('2d');ctx.clearRect(0,0,384,384);
 // 表示と保存済み素材のコマ順を揃えます。
 for(let row=0;row<4;row++)for(let col=0;col<4;col++){const tile=document.createElement('canvas');tile.width=96;tile.height=96;model.render(tile.getContext('2d'),row,col,options);ctx.drawImage(tile,col*96,row*96);}
 // 再生状態と職業を、利用者にも分かる言葉で表示します。
 document.querySelector('#status').textContent=`${WALK_JOBS[selected].name}｜${running?'再生中':'停止中'} ${frame+1} / 4コマ・4方向`;
}
// 職業を変えたら、前の職業の絵を残さず1コマ目から描きます。
document.querySelector('#job').onchange=event=>{selected=Number(event.target.value);frame=0;lastTime=performance.now();paint();};
// 一時停止・再生は、画面を作り直さず切り替えます。
document.querySelector('#play').onclick=()=>{running=!running;document.querySelector('#play').textContent=running?'一時停止':'再生';lastTime=performance.now();paint();};
// コマ送りは停止状態にし、1枚ずつ見比べられるようにします。
document.querySelector('#step').onclick=()=>{running=false;frame=(frame+1)%4;document.querySelector('#play').textContent='再生';paint();};
// 装備や目印の切替を、その場で反映します。
document.querySelector('#equipped').onchange=document.querySelector('#guides').onchange=paint;
// 時間に合わせてコマを進め、端末の性能で再生速度が変わらないようにします。
function tick(time){if(running&&time-lastTime>=Number(document.querySelector('#speed').value)){frame=(frame+1)%4;lastTime=time;paint();}requestAnimationFrame(tick);}
// 同じフォルダー構成の画像を読み込むため、ローカルHTMLでも利用できます。
Promise.all(WALK_JOBS.map(async job=>{const [body,gear,secondary]=await Promise.all([WalkSprite.image(job.body),WalkSprite.image(job.gear),job.secondary?WalkSprite.image(job.secondary):null]);return new WalkSprite(body,gear,job.metadata,secondary);})).then(loaded=>{models=loaded;paint();requestAnimationFrame(tick);}).catch(error=>{document.querySelector('#status').textContent=error.message;});
