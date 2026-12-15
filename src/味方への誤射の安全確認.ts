// ファイルの役割：味方への誤射と攻撃前の安全確認を判定します。詳しい場所の案内は 編集したい目的から探す案内.md。
// 発射前の巻き込み予測だけを担当します。実際のFFダメージ判定は変更しません。
import { canStand, lineClear, type Point, type Room } from './Tiledマップの読み込みと検証.ts';
// 攻撃の形と広さを渡し、職業ごとの攻撃へ同じ安全確認を使います。
export type AttackShape = { kind: 'melee' | 'shot' | 'area' | 'laser' | 'charge' | 'multi'; range: number; radius: number; arc: number; count?: number; friendRadius: number; enemyRadius: number; margin: number };
// 生存する味方が攻撃範囲にいれば危険と判定します。本人は呼び出し側で除きます。
export function friendlyFireRisk(room: Room, origin: Point, target: Point, friends: Point[], enemies: Point[], shape: AttackShape): boolean {
  // 円形魔法は術者ではなく、敵を中心とする爆発範囲を調べます。
  if (shape.kind === 'area') return friends.some(friend => Math.hypot(friend.x - target.x, friend.y - target.y) <= shape.radius + shape.margin && lineClear(room, target, friend));
  // 近接攻撃は向き・角度・射程を実際の扇と揃え、少しだけ余裕を取ります。
  const aim = Math.atan2(target.y - origin.y, target.x - origin.x); if (shape.kind === 'melee') return friends.some(friend => { const angle = Math.atan2(friend.y - origin.y, friend.x - origin.x), difference = Math.atan2(Math.sin(angle - aim), Math.cos(angle - aim)); return Math.hypot(friend.x - origin.x, friend.y - origin.y) <= shape.range + shape.margin && Math.abs(difference) <= shape.arc * Math.PI / 360 + 0.08 && lineClear(room, origin, friend); });
  // マルチショットは中央の1本だけでなく、扇の全ての矢を確認します。
  const count = shape.kind === 'multi' ? shape.count ?? 1 : 1; for (let ray = 0; ray < count; ray++) { const angle = aim + (count === 1 ? 0 : ray / (count - 1) - 0.5) * shape.arc * Math.PI / 180, point = { ...origin }, max = shape.kind === 'laser' ? Math.hypot(room.width * 32, room.height * 32) + 32 : shape.range;
    // 壁まで小刻みに調べ、壁の向こうの味方は巻き込み候補にしません。
    for (let distance = 0; distance <= max; distance += 5) { const next = { x: origin.x + Math.cos(angle) * distance, y: origin.y + Math.sin(angle) * distance }; if (!canStand(room, next.x, next.y, 2) || !lineClear(room, point, next)) break; point.x = next.x; point.y = next.y;
      // 非貫通弾は最初の敵で止まるため、その後ろだけにいる味方は危険に数えません。
      const enemy = shape.kind === 'shot' || shape.kind === 'multi' ? enemies.filter(enemy => Math.hypot(enemy.x - point.x, enemy.y - point.y) <= shape.enemyRadius + shape.radius).sort((a, b) => Math.hypot(a.x - point.x, a.y - point.y) - Math.hypot(b.x - point.x, b.y - point.y))[0] : undefined;
      // 貫通レーザーと突進は、敵より後ろの味方まで確認します。
      if (friends.some(friend => Math.hypot(friend.x - point.x, friend.y - point.y) <= shape.friendRadius + shape.radius + shape.margin && (!enemy || Math.hypot(friend.x - point.x, friend.y - point.y) <= Math.hypot(enemy.x - point.x, enemy.y - point.y)))) return true; if (enemy) break;
    }
  } return false;
}

// 巻き込み候補を人数で数え、多少のFFは許容する調整に使います。
export function friendlyFireCount(room: Room, origin: Point, target: Point, friends: Point[], enemies: Point[], shape: AttackShape): number { return friends.filter(friend => friendlyFireRisk(room, origin, target, [friend], enemies, shape)).length; }
