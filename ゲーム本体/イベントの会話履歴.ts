// ファイルの役割：戦闘中のイベント履歴を保持します。詳しい場所の案内は 編集したい目的から探す案内.md。
// イベントと将来の案内役のセリフを、戦闘の集計記録とは別に保持します。
export type CommentKind='event'|'loot'|'growth'|'dialogue'|'treasure'|'friendly-fire';
// 番号は同じ文章が続いても区別するため、時刻は冒険の経過時間です。
export type GameComment={id:number;at:number;text:string;speaker:string;kind:CommentKind};
// 長く遊んでもデータが増え続けないよう、直近40件だけ残します。
export class CommentFeed {
  readonly items:GameComment[]=[]; private nextId=0;
  // 同じ文をまとめず、1回のイベントごとに独立したコメントを追加します。
  add(text:string,at:number,kind:CommentKind='event',speaker='冒険の記録'):void {
    // 空のセリフは表示せず、本文はHTMLとして解釈しません。
    if(!text.trim())return;
    // 将来はspeakerに天使の名前、kindにdialogueを指定して同じ欄へ出せます。
    this.items.push({id:++this.nextId,at,text,speaker,kind});
    // 古い行だけを外し、新しい入手記録を優先して残します。
    if(this.items.length>40)this.items.splice(0,this.items.length-40);
  }
}
// 追加があったときだけDOMを更新し、チャージの毎フレーム更新と分離します。
export function renderComments(list:HTMLElement,feed:Pick<CommentFeed,'items'>,preferSpeaker=false):void {
  // 同じ一覧なら処理せず、読んでいる位置や選択中の文章を保ちます。
  const signature=feed.items.map(item=>item.id).join(',');if(list.dataset.comments===signature)return;
  // 一番下を読んでいる場合だけ最新へ追従し、過去ログ閲覧を邪魔しません。
  const bottom=list.scrollHeight-list.scrollTop-list.clientHeight<24,previous=list.scrollTop;
  // 未信頼の文字列もtextContentで置き、タグやスクリプトとして動かしません。
  const ids=new Set(feed.items.map(item=>String(item.id)));for(const row of Array.from(list.children))if(!ids.has((row as HTMLElement).dataset.id??''))row.remove();for(const item of feed.items){if(Array.from(list.children).some(row=>(row as HTMLElement).dataset.id===String(item.id)))continue;const row=document.createElement('li'),label=document.createElement('span'),body=document.createElement('span');row.dataset.id=String(item.id);row.className='event-comment comment-'+item.kind;label.className='comment-speaker';label.textContent=preferSpeaker?item.speaker:item.kind==='loot'?'入手':item.kind==='growth'?'成長':item.speaker;body.textContent=item.text;row.append(label,body);list.append(row);}
  // データの番号を控え、ログ欄内部だけをスクロールします。
  list.dataset.comments=signature;list.scrollTop=bottom?list.scrollHeight:previous;
}
