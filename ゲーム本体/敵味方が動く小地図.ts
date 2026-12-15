// ファイルの役割：Tiledの地形と敵味方の位置を小地図に描画します。詳しい場所の案内は 編集したい目的から探す案内.md。
// マップの寸法とキャラの位置は、ゲームと同じデータを使います。
import type { Point, Room } from './Tiledマップの読み込みと検証.ts';
// 地形は一度だけ描き、キャラの位置だけを毎フレーム重ねる小地図です。
export class Minimap {
  // 地形の保存先と、画面に表示する描画先を分けます。
  private terrain: HTMLCanvasElement; private context: CanvasRenderingContext2D;
  // マップ全体を縦横比を変えずに枠へ収める倍率と余白です。
  private scale: number; private offsetX: number; private offsetY: number;
  // Tiledから検証した部屋と、右上のキャンバスを受け取ります。
  constructor(private canvas: HTMLCanvasElement, room: Room) {
    // 描画できない場合は、ゲーム側の読み込みエラーへ理由を伝えます。
    const context = canvas.getContext('2d'); if (!context) throw Error('ミニマップを描画できません。'); this.context = context;
    // 大きな部屋も小さな部屋も、周囲に6ピクセルの余白を取ります。
    this.scale = Math.min((canvas.width - 12) / (room.width * room.tileSize), (canvas.height - 12) / (room.height * room.tileSize)); this.offsetX = (canvas.width - room.width * room.tileSize * this.scale) / 2; this.offsetY = (canvas.height - room.height * room.tileSize * this.scale) / 2;
    // 地形専用の画面外キャンバスを用意します。
    this.terrain = document.createElement('canvas'); this.terrain.width = canvas.width; this.terrain.height = canvas.height;
    // 背景の黒は壁・通れない場所を表します。
    const terrain = this.terrain.getContext('2d')!; terrain.fillStyle = '#080d15'; terrain.fillRect(0, 0, canvas.width, canvas.height);
    // TiledのWallsと同じ判定で、歩ける床を明るく描きます。
    for (let y = 0; y < room.height; y++) for (let x = 0; x < room.width; x++) {
      // 床は灰色、通路に接する壁は白灰、壁の奥は黒にします。
      const wall = room.walls.has(`${x},${y}`), edge = wall && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => x + dx >= 0 && x + dx < room.width && y + dy >= 0 && y + dy < room.height && !room.walls.has(`${x + dx},${y + dy}`));
      // タイルごとに塗り、元のマップと同じ通路の形を残します。
      terrain.fillStyle = wall ? edge ? '#abb8c9' : '#080d15' : '#566579'; terrain.fillRect(this.offsetX + x * room.tileSize * this.scale, this.offsetY + y * room.tileSize * this.scale, room.tileSize * this.scale + 0.1, room.tileSize * this.scale + 0.1);
    }
    // 階段は金色の四角で示し、広いマップでも出口を探せるようにします。
    for (const stair of room.stairs ?? []) { terrain.fillStyle = '#ffd26d'; terrain.fillRect(this.offsetX + stair.x * this.scale - 2, this.offsetY + stair.y * this.scale - 2, 4, 4); }
  }
  // 自分・仲間・生きている敵の位置を更新します。仲間がいない場合は空の配列です。
  draw(player: Point, allies: readonly Point[], enemies: readonly Point[]): void {
    // 前回の点を消し、保存済みの地形へ戻します。
    this.context.drawImage(this.terrain, 0, 0);
    // 色と形の両方で識別し、地図が小さくても自分を見失わないようにします。
    const marker = (point: Point, color: string, radius: number, square: boolean) => {
      // ゲーム内のピクセル位置を、地図上の位置へ変換します。
      const x = this.offsetX + point.x * this.scale, y = this.offsetY + point.y * this.scale;
      // 輪郭を暗くして、明るい床の上でも点が見えるようにします。
      this.context.fillStyle = color; this.context.strokeStyle = '#060c16'; this.context.lineWidth = 1.5; this.context.beginPath();
      // 自分は四角、仲間と敵は丸で表示します。
      if (square) this.context.rect(x - radius, y - radius, radius * 2, radius * 2); else this.context.arc(x, y, radius, 0, Math.PI * 2);
      // 点の中と外枠を描きます。
      this.context.fill(); this.context.stroke();
    };
    // 敵を先に描き、自分と仲間が重なっても見えるようにします。
    enemies.forEach(point => marker(point, '#ff747b', 3, false)); allies.forEach(point => marker(point, '#85e899', 3.5, false)); marker(player, '#69c9ff', 4, true);
  }
}
