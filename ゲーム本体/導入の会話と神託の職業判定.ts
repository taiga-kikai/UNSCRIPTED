// ファイルの役割：導入会話・神託の質問と職業選択を管理します。詳しい場所の案内は 編集したい目的から探す案内.md。
// ストーリーは画像や画面処理から分け、会話順と職業決定を検査できるようにします。
import {allyJobs,type AllyJob} from './職業ごとの仲間の基本設定.ts';
// 職業の日本語名は戦闘と同じ表示を使い、神託と探索の職業を一致させます。
import {allyProfile} from './職業ごとの仲間の基本設定.ts';
import {defaultBalance} from './ゲーム設定の読み込み確認.ts';
// 質問の答えには対応する職業を記録し、最多の職業を神の提案にします。
export type OpeningChoice={id:string;text:string;jobs:AllyJob[]};
export type OpeningLine={id:string;type:'line'|'question'|'vocation'|'launch';scene:string;speaker:string;text:string;choices?:OpeningChoice[];accept?:string;reject?:string;rejectionText?:string;choiceText?:string;confirmText?:string;confirmYes?:string;confirmNo?:string};
export type OpeningData={version:string;title:string;scenes:Record<string,{image:string;alt:string}>;speakers:Record<string,{name:string;portrait?:string;portraitFrame?:number}>;controls:{next:string;start:string;skip:string;retry:string;hint?:string;choiceHint?:string};nodes:OpeningLine[]};
// JSONを手で編集したときも、壊れた内容や外部画像をそのまま使いません。
const record=(value:unknown):value is Record<string,unknown>=>typeof value==='object'&&value!==null&&!Array.isArray(value);
const text=(value:unknown,max=2000):value is string=>typeof value==='string'&&value.trim().length>0&&value.length<=max;
// 会話の参照と順番を確かめ、失敗した場合は冒険を開始させません。
export function parseOpening(input:unknown):OpeningData {
  // 必須の設定を確認し、巨大な配列による停止も防ぎます。
  if(!record(input)||!text(input.version,60)||!text(input.title,100)||!record(input.scenes)||!record(input.speakers)||!record(input.controls)||!Array.isArray(input.nodes)||input.nodes.length<6||input.nodes.length>200)throw Error('導入ストーリーの基本設定を確認してください。');
  // 画像はプロジェクト内のstoryフォルダーに限定します。
  for(const scene of Object.values(input.scenes))if(!record(scene)||!text(scene.image,180)||!/^素材\/会話シーン\/[\p{L}\p{N}-]+\.png$/u.test(scene.image)||!text(scene.alt,200))throw Error('場面の画像名と説明を確認してください。');
  // 表示する名前とボタン文言もJSON側で管理します。
  for(const speaker of Object.values(input.speakers))if(!record(speaker)||!text(speaker.name,60)||(speaker.portrait!==undefined&&(typeof speaker.portrait!=='string'||!/^素材\/会話シーン\/[\p{L}\p{N}-]+\.png$/u.test(speaker.portrait))))throw Error('話者の名前を確認してください。');
  // まとめ画像の位置は0〜2だけを認め、人物の切り出し位置を壊さないようにします。
  for(const person of Object.values(input.speakers))if(record(person)&&person.portraitFrame!==undefined&&(!person.portrait||!Number.isInteger(person.portraitFrame)||(person.portraitFrame as number)<0||(person.portraitFrame as number)>2))throw Error('会話イラストの位置は0〜2で指定してください。');
  for(const key of ['next','start','skip','retry'])if(!text(input.controls[key],100))throw Error('導入のボタン文言を確認してください。');
  // 補助説明を追加する場合も、画面へ安全に表示できる文章だけを認めます。
  for(const key of ['hint','choiceHint'])if(input.controls[key]!==undefined&&!text(input.controls[key],160))throw Error('操作案内の文章を確認してください。');
  // 同じIDや存在しない場面を拒否し、会話の途中で参照切れにしません。
  const ids=new Set<string>();let questions=0,vocations=0;
  for(const [index,node]of input.nodes.entries()){
    if(!record(node)||!text(node.id,80)||ids.has(node.id)||!['line','question','vocation','launch'].includes(String(node.type))||!text(node.text)||typeof node.scene!=='string'||!Object.hasOwn(input.scenes,node.scene)||typeof node.speaker!=='string'||!Object.hasOwn(input.speakers,node.speaker))throw Error('会話のID・種類・場面・話者・文章を確認してください。');ids.add(node.id);
    // 質問は職業の宣告より前に2〜5問置き、選択肢の職業名を検証します。
    if(node.type==='question'){questions++;if(vocations||!Array.isArray(node.choices)||node.choices.length<2||node.choices.length>allyJobs.length)throw Error('質問の順番と選択肢を確認してください。');const choices=new Set<string>();for(const choice of node.choices){if(!record(choice)||!text(choice.id,80)||choices.has(choice.id)||!text(choice.text,160)||!Array.isArray(choice.jobs)||!choice.jobs.length||choice.jobs.some(job=>!allyJobs.includes(job as AllyJob)))throw Error('質問の選択肢を確認してください。');choices.add(choice.id);}}
    // 職業決定の受諾・拒否・確認の文章を、編集可能な必須項目にします。
    if(node.type==='vocation'){vocations++;if(questions<2||questions>5)throw Error('職業決定前に質問を2〜5問置いてください。');for(const key of ['accept','reject','rejectionText','choiceText','confirmText','confirmYes','confirmNo'])if(!text(node[key]))throw Error('職業決定の文章を確認してください。');}
    // 探索開始は必ず最後にし、未決定のまま戦闘へ進む順序を禁止します。
    if(node.type==='launch'&&(index!==input.nodes.length-1||vocations!==1))throw Error('探索開始は職業決定後の最後に置いてください。');
  }
  // 最後まで読んでも探索ボタンが出ない設定を防ぎます。
  if(vocations!==1||input.nodes.at(-1).type!=='launch')throw Error('職業決定を1回と、最後の探索開始を設定してください。');
  return input as unknown as OpeningData;
}
// 同点なら一覧の先の職業を採用し、同じ答えで毎回違う結果にならないようにします。
export function recommendOpeningJob(answers:OpeningChoice[]):AllyJob {
  const scores=Object.fromEntries(allyJobs.map(job=>[job,0])) as Record<AllyJob,number>;
  // 1つの答えに同じ職業が重複しても二重加算しません。
  for(const answer of answers)for(const job of new Set(answer.jobs))scores[job]++;
  return allyJobs.reduce((best,job)=>scores[job]>scores[best]?job:best,allyJobs[0]);
}
// 画面のボタンを押した時だけ進む状態です。自動でセリフを飛ばしません。
export class OpeningStory {
  position=0;stage:'offer'|'reject'|'choose'|'confirm'='offer';selectedJob?:AllyJob;finished=false;private answers:OpeningChoice[]=[];
  // 読み込んだ会話データを保持します。テスト環境でも使える通常の代入にします。
  readonly data:OpeningData;
  constructor(data:OpeningData){this.data=data;}
  // 現在の会話と、答えから提案された職業を画面へ渡します。
  get node():OpeningLine{return this.data.nodes[this.position];}
  get offeredJob():AllyJob{return recommendOpeningJob(this.answers);}
  get jobName():string{return allyProfile(this.selectedJob??this.offeredJob,defaultBalance).name;}
  // 文章内の職業名だけを差し替え、HTMLとして解釈しません。
  format(value:string):string{return value.replaceAll('{job}',this.jobName);}
  // 質問や職業決定の途中では、背景クリックで飛ばさないようにします。
  next():void {if(this.finished)return;if(this.node.type==='vocation'){if(this.stage==='reject')this.stage='choose';return;}if(this.node.type==='question')return;if(this.node.type==='launch'){if(!this.selectedJob)throw Error('職業が未決定です。');this.finished=true;return;}this.position++;}
  // 質問の選択肢だけを受け付け、回答後は次の会話へ1回だけ進めます。
  answer(id:string):void {if(this.finished||this.node.type!=='question')return;const choice=this.node.choices!.find(item=>item.id===id);if(!choice)throw Error('質問の選択肢がありません。');this.answers.push(choice);this.position++;}
  // 受諾なら提案職で会話再開、拒否なら神の特別な許可を表示します。
  acceptOffer(accept:boolean):void {if(this.finished||this.node.type!=='vocation'||this.stage!=='offer')return;if(accept){this.selectedJob=this.offeredJob;this.position++;}else this.stage='reject';}
  // 拒否後だけ6職から選択し、確認前には確定させません。
  choose(job:AllyJob):void {if(this.finished||this.node.type!=='vocation'||this.stage!=='choose'||!allyJobs.includes(job))return;this.selectedJob=job;this.stage='confirm';}
  // 選び直す場合は候補へ戻り、承認した場合だけ神官との会話へ戻ります。
  confirm(accept:boolean):void {if(this.finished||this.node.type!=='vocation'||this.stage!=='confirm')return;if(accept)this.position++;else this.stage='choose';}
}
