// 操作する欄を短い名前で取得し、説明付きの編集画面を追加します。
const panel=document.createElement('section');panel.innerHTML=`<h2>装備の位置を編集</h2><label>編集する装備<select id="editSlot"><option value="0">主武器（剣・杖・右の短剣）</option><option value="1">副装備（盾・左の短剣）</option></select></label><p>方向とコマを選び、大きな画面をドラッグして武器を動かします。右向きの弓も「武器を隠す」を外せば調整できます。</p><label>方向<select id="direction"><option>前</option><option>左</option><option>右</option><option>後ろ</option></select></label><label>コマ<select id="editFrame"><option>1</option><option>2</option><option>3</option><option>4</option></select></label><br><canvas id="editCanvas" width="96" height="96" style="width:384px;max-width:100%;touch-action:none;cursor:move"></canvas><br><label>横の位置<input id="handX" type="number" min="0" max="95"></label><label>縦の位置<input id="handY" type="number" min="0" max="95"></label><label>角度<input id="gearAngle" type="number" min="-180" max="180"></label><label><input id="behind" type="checkbox">体の奥</label><label><input id="hideGear" type="checkbox">武器を隠す</label><label><input id="flipX" type="checkbox">武器を左右反転</label><br><button id="copyDirection">この方向の4コマへ適用</button><button id="resetFrame">このコマを元に戻す</button><button id="saveEdits">設定をJSONで保存</button><label>設定を読み込む<input id="loadEdits" type="file" accept=".json,application/json"></label><p id="editMessage" role="status">保存したJSONと、このHTMLを手元に残してください。保存だけでは元素材を書き換えません。</p>`;
// 画像一覧より前へ配置し、編集をすぐ始められるようにします。
document.querySelector('#cards').before(panel);
// 元設定を深くコピーし、後から1コマずつ元に戻せるよう残します。
const originals=JSON.parse(JSON.stringify(WALK_JOBS.map(job=>job.metadata)));
// 編集方向を覚えます。コマは既存の再生画面と共通です。
let editRow=0,editSlot=0,drag=null;
// 欄を取得する小さな関数です。
const field=id=>document.getElementById(id);
// 今選んでいる職業とコマの設定を取得します。
// 副装備がない職業では主武器へ戻し、存在しない手を作らないようにします。
function slotValue(value){return editSlot===1&&value.secondary?value.secondary:value;}
function current(){return slotValue(WALK_JOBS[selected].metadata.frames[editRow][frame]);}
// 武器の前後・非表示・反転を、コマ設定優先で求めます。
function displayOf(job,row,col){const secondary=editSlot===1&&job.metadata.secondary;return {...(secondary?job.metadata.secondary.directions[row]:job.metadata.directions[row]),...slotValue(job.metadata.frames[row][col]).display};}
// 拡大画面と入力欄を、現在の設定へ揃えます。
function refreshEditor(){
 // 画像読込前は待ちます。
 if(!models[selected])return;
 // 編集中も装備は表示対象にし、非表示設定だけを尊重します。
 models[selected].render(field('editCanvas').getContext('2d'),editRow,frame,{equipped:true,guides:true,guideSlot:editSlot});
 // コマの値と方向の初期値を読みます。
 const value=current(),display=displayOf(WALK_JOBS[selected],editRow,frame);field('editSlot').disabled=!WALK_JOBS[selected].metadata.secondary;
 // 座標と角度を表示します。
 field('handX').value=value.hand[0];field('handY').value=value.hand[1];field('gearAngle').value=value.gearAngle??display.angle;
 // チェック欄とコマ番号も同期します。
 for(const key of ['behind','hideGear','flipX'])field(key).checked=!!display[key];field('editFrame').selectedIndex=frame;
}
// 既存の描画を保ったまま、編集画面も一緒に更新します。
const previewPaint=paint;paint=()=>{previewPaint();refreshEditor();};
// 編集操作を始めたら再生を止め、コマが勝手に変わらないようにします。
function stopEditing(){running=false;field('play').textContent='再生';}
// 主武器と副装備のどちらを調整するか切り替えます。
field('editSlot').onchange=()=>{stopEditing();editSlot=Number(field('editSlot').value);paint();};
// 方向を切り替えます。
field('direction').onchange=()=>{stopEditing();editRow=field('direction').selectedIndex;paint();};
// 指定した歩行コマへ移ります。
field('editFrame').onchange=()=>{stopEditing();frame=field('editFrame').selectedIndex;paint();};
// 数値入力は有限の範囲だけ採用し、空欄や異常値で絵を壊しません。
function bounded(value,min,max){const number=Number(value);if(!Number.isFinite(number)||number<min||number>max)throw Error('位置は0〜95、角度は-180〜180で指定してください。');return number;}
// 入力欄から接続位置・角度・重なりを反映します。
function applyFields(){try{stopEditing();const value=current();value.hand=[bounded(field('handX').value,0,95),bounded(field('handY').value,0,95)];value.gearAngle=bounded(field('gearAngle').value,-180,180);value.display={};for(const key of ['behind','hideGear','flipX'])value.display[key]=field(key).checked;paint();field('editMessage').textContent='変更しました。「設定をJSONで保存」で残してください。';}catch(error){field('editMessage').textContent=error.message;}}
// 座標やチェック欄の変更を同じ処理へ渡します。
for(const id of ['handX','handY','gearAngle','behind','hideGear','flipX'])field(id).onchange=applyFields;
// 画面上のマウス位置を、画像の96四方の座標へ変換します。
function pointer(event){const rect=field('editCanvas').getBoundingClientRect();return [(event.clientX-rect.left)*96/rect.width,(event.clientY-rect.top)*96/rect.height];}
// ドラッグ開始点と元の手の位置を記録し、武器が急に飛ぶのを防ぎます。
field('editCanvas').onpointerdown=event=>{if(!models[selected])return;stopEditing();drag={start:pointer(event),hand:[...current().hand]};field('editCanvas').setPointerCapture(event.pointerId);paint();};
// 移動量だけ持ち手を動かし、整数のドット位置へ合わせます。
field('editCanvas').onpointermove=event=>{if(!drag)return;const point=pointer(event);current().hand=point.map((n,i)=>Math.max(0,Math.min(95,Math.round(drag.hand[i]+n-drag.start[i]))));paint();field('editMessage').textContent='位置を変更しました。JSONで保存してください。';};
// ボタンを離した場合と、操作中断の両方でドラッグを終了します。
field('editCanvas').onpointerup=field('editCanvas').onpointercancel=()=>{drag=null;};
// 位置の移動量を同方向の各コマへ適用し、歩行中の手の差は残します。
field('copyDirection').onclick=()=>{stopEditing();const value=current(),base=slotValue(originals[selected].frames[editRow][frame]),delta=value.hand.map((n,i)=>n-base.hand[i]);WALK_JOBS[selected].metadata.frames[editRow].forEach((item,col)=>{const target=slotValue(item);target.hand=slotValue(originals[selected].frames[editRow][col]).hand.map((n,i)=>Math.max(0,Math.min(95,n+delta[i])));target.gearAngle=value.gearAngle;target.display={...value.display};});paint();};
// 選んだコマだけを初期状態へ戻します。
field('resetFrame').onclick=()=>{stopEditing();WALK_JOBS[selected].metadata.frames[editRow][frame]=JSON.parse(JSON.stringify(originals[selected].frames[editRow][frame]));paint();};
// 保存するのは調整値だけです。画像やコードをJSONへ混ぜません。
// 保存時は選択中の装備に関係なく、両手の設定を漏れなく取り出します。
function savedValue(value,direction){const display={...direction,...value.display};return {hand:[...value.hand],gearAngle:value.gearAngle??direction.angle,display:{behind:!!display.behind,hideGear:!!display.hideGear,flipX:!!display.flipX}};}
function exportEdits(){return {version:1,jobs:WALK_JOBS.map(job=>({id:job.id,frames:job.metadata.frames.map((line,row)=>line.map(value=>({...savedValue(value,job.metadata.directions[row]),...(value.secondary?{secondary:savedValue(value.secondary,job.metadata.secondary.directions[row])}:{} )})))}))};}
// ダウンロード用の一時リンクを作り、次回読み込めるJSONを保存します。
field('saveEdits').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(exportEdits(),null,2)],{type:'application/json'})),link=document.createElement('a');link.href=url;link.download='装備位置の設定.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);field('editMessage').textContent='JSONをダウンロードしました。次回「設定を読み込む」で選んでください。';};
// 外部JSONは全件検証し、正常な場合だけまとめて反映します。
function validateEdits(data){
 // 対応版と職業数を限定します。
 // 以前の3職版JSONも職業IDで読み、追加した職業の設定は維持します。
 if(data?.version!==1||!Array.isArray(data.jobs)||!data.jobs.length||data.jobs.length>WALK_JOBS.length||new Set(data.jobs.map(job=>job.id)).size!==data.jobs.length||data.jobs.some(input=>!WALK_JOBS.some(job=>job.id===input.id)))throw Error('対応する装備設定JSONではありません。');
 // 元画像の範囲などは読み込まず、許可した調整値だけを新しく作ります。
 return WALK_JOBS.map((job,index)=>{const input=data.jobs.find(input=>input.id===job.id)||exportEdits().jobs[index];if(!Array.isArray(input.frames)||input.frames.length!==4)throw Error('方向数が違います。');return input.frames.map((line,row)=>{if(!Array.isArray(line)||line.length!==4)throw Error('コマ数が違います。');return line.map((value,col)=>{const cleaned=validateValue(value);if(value.secondary){if(!job.metadata.secondary)throw Error('副装備がない職業です。');cleaned.secondary=validateValue(value.secondary);}return cleaned;});});});
}
// 主武器と副装備に同じ座標・角度・表示フラグの検証を適用します。
function validateValue(value){if(!value||!Array.isArray(value.hand)||value.hand.length!==2||!value.hand.every(n=>typeof n==='number')||typeof value.gearAngle!=='number'||!value.display||!['behind','hideGear','flipX'].every(key=>typeof value.display[key]==='boolean'))throw Error('調整値が不正です。');return {hand:value.hand.map(n=>bounded(n,0,95)),gearAngle:bounded(value.gearAngle,-180,180),display:{behind:value.display.behind,hideGear:value.display.hideGear,flipX:value.display.flipX}};}
// ファイル容量を制限し、検証に失敗しても編集中の値を残します。
field('loadEdits').onchange=async event=>{try{const file=event.target.files[0];if(!file)return;if(file.size>100000)throw Error('設定ファイルが大きすぎます。');const validated=validateEdits(JSON.parse(await file.text()));validated.forEach((rows,index)=>rows.forEach((line,row)=>line.forEach((value,col)=>Object.assign(WALK_JOBS[index].metadata.frames[row][col],value))));stopEditing();paint();field('editMessage').textContent='設定を読み込みました。';}catch(error){field('editMessage').textContent=`読み込めませんでした。現在の設定は維持しています。${error.message}`;}finally{event.target.value='';}};
