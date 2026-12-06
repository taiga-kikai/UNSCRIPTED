// 通常の魔力弾は白、炎の杖はオレンジ、毒の杖は紫で描き分けます。
import type { AilmentKind } from './status.ts';
// 弾自身が保持する属性を参照し、発射後の装備変更で色が変わらないようにします。
export function magicBoltColor(ailment?: AilmentKind): number {return ailment==='burn'?0xffa137:ailment==='poison'?0xb184ef:0xffffff;}
