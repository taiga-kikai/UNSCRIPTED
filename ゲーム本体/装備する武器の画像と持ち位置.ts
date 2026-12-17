// ファイルの役割：装備した武器の画像と持ち位置を選択します。詳しい場所の案内は 編集したい目的から探す案内.md。
// 通常の魔力弾は白、炎の杖はオレンジ、毒の杖は紫で描き分けます。
import type { AilmentKind } from './毒炎などの状態異常.ts';
// 弾自身が保持する属性を参照し、発射後の装備変更で色が変わらないようにします。
export function magicBoltColor(ailment?: AilmentKind): number {return ailment==='burn'?0xffa137:ailment==='poison'?0xb184ef:0xffffff;}

// 武器の支点と体の手は別の情報です。両手の座標は96pxの体画像内の位置です。
export type WeaponHandPose={hand:[number,number];gearAngle?:number;display?:{behind?:boolean;hideGear?:boolean;flipX?:boolean};offHand?:[number,number];offHandBehind?:boolean;secondary?:{hand:[number,number];gearAngle?:number;display?:{behind?:boolean;hideGear?:boolean;flipX?:boolean}}};
// 他職の武器を使うギャンブラーだけ、画像の支点はそのまま、接続先を本人の手へ合わせます。
export function borrowedWeaponPose(bodyJob:string,body:WeaponHandPose,weapon:WeaponHandPose):WeaponHandPose{
  if(bodyJob!=='gambler')return weapon;
  // 右手はギャンブラーの歩行コマに従い、盗賊の広い腕幅へ引っ張られないようにします。
  const pose:WeaponHandPose={...weapon,hand:[...body.hand],display:{...weapon.display,...(body.display?.behind===undefined?{}:{behind:body.display.behind})}};
  // 短剣のもう1本は左手へ接続します。元の画像・角度・反転設定は武器側を使います。
  if(weapon.secondary)pose.secondary={...weapon.secondary,hand:body.offHand?[...body.offHand]:[96-body.hand[0],body.hand[1]],display:{...weapon.secondary.display,...(body.offHandBehind===undefined?{}:{behind:body.offHandBehind})}};
  return pose;
}
