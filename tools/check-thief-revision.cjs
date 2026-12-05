// 描き直しで、指定していない左右やユーザーの装備調整を変えていないか確認します。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),sharp=require('sharp');
// 盗賊の素材だけを検査対象にします。
const root=path.resolve(__dirname,'../public/assets/characters'),folder=path.join(root,'thief/walk-v1');
// 画像の中央2行は同一、前後2行は修正済みである必要があります。
async function main(){const old=await sharp(path.join(folder,'body-walk-before-v2.png')).ensureAlpha().raw().toBuffer(),now=await sharp(path.join(folder,'body-walk.png')).ensureAlpha().raw().toBuffer(),bytesPerRow=384*96*4;for(const row of [1,2])assert.ok(old.subarray(row*bytesPerRow,(row+1)*bytesPerRow).equals(now.subarray(row*bytesPerRow,(row+1)*bytesPerRow)));for(const row of [0,3])assert.ok(!old.subarray(row*bytesPerRow,(row+1)*bytesPerRow).equals(now.subarray(row*bytesPerRow,(row+1)*bytesPerRow)));
 // 保存済みの持ち位置・角度・前後関係は全16コマで一致させます。
 const metadata=JSON.parse(fs.readFileSync(path.join(folder,'frame-metadata.json'),'utf8')),saved=JSON.parse(fs.readFileSync(path.join(root,'walk-preview/user-adjustments.json'),'utf8')).jobs.find(job=>job.id==='thief');saved.frames.forEach((line,row)=>line.forEach((value,col)=>{for(const key of Object.keys(value))assert.deepEqual(metadata.frames[row][col][key],value[key]);}));console.log('盗賊の前後のみ変更、左右の画素維持、16コマのユーザー装備設定維持を確認しました');}
// 検証失敗を成功扱いせず報告します。
main().catch(error=>{console.error(error);process.exitCode=1;});
