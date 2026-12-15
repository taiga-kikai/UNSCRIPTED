// ファイルの役割：会話人物の拡大率・位置・接近時間を調整します。詳しい場所の案内は 編集したい目的から探す案内.md。
// 神の接近は画像を作り直さず、大きさ・位置・移動時間をJSONから変更します。
export type PortraitStage={scale:number;x:number;y:number;durationMs:number};
// xは画面横幅、yは画面高さに対する％です。負なら左／上へ移動します。
export const defaultPortraitStage:PortraitStage={scale:1,x:0,y:0,durationMs:900};
export function validPortraitStage(value:unknown):boolean {if(value===undefined)return true;if(!value||typeof value!=='object')return false;const s=value as PortraitStage;return Number.isFinite(s.scale)&&s.scale>=.5&&s.scale<=4&&Number.isFinite(s.x)&&s.x>=-45&&s.x<=45&&Number.isFinite(s.y)&&s.y>=-40&&s.y<=60&&Number.isFinite(s.durationMs)&&s.durationMs>=0&&s.durationMs<=5000;}
// 指定のない行は直前の距離を引き継ぎ、主人公の返答のたびに遠ざかるのを防ぎます。
export function portraitStageAt(lines:{portraitStage?:PortraitStage}[],index:number):PortraitStage {let stage=defaultPortraitStage;for(let i=0;i<=index&&i<lines.length;i++)if(lines[i].portraitStage)stage=lines[i].portraitStage!;return {...stage};}
// ゲームと編集画面が同じ位置・倍率を使い、確認時だけ違う見た目にならないようにします。
export function applyPortraitStage(element:HTMLElement,stage:PortraitStage,animate=true):void {element.style.transformOrigin='center center';element.style.transition=animate?'transform '+stage.durationMs+'ms cubic-bezier(.2,.65,.25,1)':'none';element.style.transform=`translate(${stage.x}vw,${stage.y}vh) scale(${stage.scale})`;}
