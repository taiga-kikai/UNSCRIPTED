// ファイルの役割：範囲攻撃の予兆と発動待ちを管理します。詳しい場所の案内は 編集したい目的から探す案内.md。
// 範囲スキルの予兆を、描画と仲間の退避で共通に使います。
import { canStand, lineClear, type Point, type Room } from './Tiledマップの読み込みと検証.ts';
// 攻撃の形を、発射前の安全判定と揃えます。
import type { AttackShape } from './味方への誤射の安全確認.ts';
// 位置と向きは予告時に固定し、実行処理だけを終了時に呼びます。
export type AttackWarning = { id: number; ownerId: number | 'player'; origin: Point; target: Point; end: Point; shape: AttackShape; started: number; until: number; execute: () => void };
// 線や突進の表示は、壁・マップ端の手前で止めます。
export function warningEnd(room: Room, origin: Point, target: Point, shape: AttackShape): Point { const angle = Math.atan2(target.y - origin.y, target.x - origin.x), max = shape.kind === 'laser' ? Math.hypot(room.width * 32, room.height * 32) + 32 : shape.range, point = { ...origin }; for (let distance = 5; distance <= max; distance += 5) { const next = { x: origin.x + Math.cos(angle) * distance, y: origin.y + Math.sin(angle) * distance }; if (!canStand(room, next.x, next.y, 2) || !lineClear(room, point, next)) break; point.x = next.x; point.y = next.y; } return point; }
// 仲間が予兆内にいるかを幾何学で素早く調べ、退避先も同じ形で判定します。
export function insideWarning(room: Room, warning: AttackWarning, point: Point): boolean {
  // 円は予告された敵位置を中心にします。
  const s = warning.shape; if (s.kind === 'area') return Math.hypot(point.x - warning.target.x, point.y - warning.target.y) <= s.radius + s.margin + s.friendRadius && lineClear(room, warning.target, point);
  // 近接の必殺技やマルチは、扇全体を避ける保守的な予測です。
  const angle = Math.atan2(warning.target.y - warning.origin.y, warning.target.x - warning.origin.x), dx = point.x - warning.origin.x, dy = point.y - warning.origin.y; if (s.kind === 'melee' || s.kind === 'multi') { const diff = Math.atan2(Math.sin(Math.atan2(dy, dx) - angle), Math.cos(Math.atan2(dy, dx) - angle)); return Math.hypot(dx, dy) <= s.range + s.margin + s.friendRadius && Math.abs(diff) <= s.arc * Math.PI / 360 + 0.08 && lineClear(room, warning.origin, point); }
  // レーザー・突進は線分との距離を使い、壁の向こうを危険と誤認しません。
  const vx = warning.end.x - warning.origin.x, vy = warning.end.y - warning.origin.y, length = vx * vx + vy * vy, t = length ? Math.max(0, Math.min(1, (dx * vx + dy * vy) / length)) : 0; return Math.hypot(point.x - warning.origin.x - vx * t, point.y - warning.origin.y - vy * t) <= s.radius + s.friendRadius + s.margin && lineClear(room, warning.origin, point);
}
