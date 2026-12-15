// ボスの勝敗・予兆・停止を、描画と独立した戦闘本体で確認します。
import { test } from 'node:test';
// 結果と数値を比較します。
import assert from 'node:assert/strict';
// 本番と同じ戦闘処理を使います。
import { Battle } from '../ゲーム本体/戦闘移動回復の中心処理.ts';
// ユーザーの設定は書き換えず、検査用コピーを使います。
import { defaultBalance } from '../ゲーム本体/ゲーム設定の読み込み確認.ts';
// 検査専用の部屋を定義するための型です。
import type { Room } from '../ゲーム本体/Tiledマップの読み込みと検証.ts';
// 壁のない小部屋で、攻撃が届く距離に神様を配置します。
const room = (): Room => ({ width: 30, height: 18, tileSize: 32, walls: new Set(), player: { x: 400, y: 300 }, boss: { x: 440, y: 300 }, slimes: [], randomSpawns: false });
// 何も操作しない入力も、神様の方を向くようにします。
const idle = { x: 0, y: 0, aim: { x: 440, y: 300 }, attack: false, dodge: false };
// 通常攻撃・飛ぶ斬撃・必殺斬りで同じ勝利条件へ到達できることを確認します。
test('ボス撃破だけでクリアし、通常攻撃・斬撃・必殺斬りが命中する', () => {
  // 3通りの攻撃方法を、それぞれ新しい戦闘から試します。
  for (const skill of [undefined, 1, 3] as const) {
    // 1発で倒れるHPにして、威力設定そのものとは独立して勝利処理を検査します。
    const battle = new Battle(room(), { ...defaultBalance, bossHp: 1 }); battle.player.level = 15;
    // 必要な攻撃だけ入力し、斬撃が届くまで更新します。
    battle.step(50, { ...idle, attack: !skill, skill }); for (let i = 0; i < 20 && battle.result === 'playing'; i++) battle.step(50, idle);
    // ボス撃破時に勝利し、HPが負になりません。
    assert.equal(battle.result, 'won'); assert.equal(battle.slimes[0].hp, 0);
    // 勝利後は入力しても動かず、ダメージや時計も増えません。
    const before = JSON.stringify(battle); battle.step(50, { ...idle, attack: true, x: 1 }); assert.equal(JSON.stringify(battle), before);
  }
});
// 足元攻撃は予告した場所へ固定し、停止・回避・死亡を確認します。
test('ボス予兆は追尾せず、停止中は凍結、回避で防ぎ、HP0で敗北する', () => {
  // 短い予兆を使い、時間境界を確認します。
  const battle = new Battle(room(), { ...defaultBalance, bossWarningMs: 100, bossDamage: 10000 });
  // 最初の更新で予兆が出ます。
  battle.step(50, idle); const boss = battle.slimes[0]; assert.equal(boss.phase, 'warning'); assert.deepEqual(boss.blast, { x: 400, y: 300 });
  // メニュー停止中は予兆も時間も進みません。
  battle.paused = true; const before = JSON.stringify(battle); battle.step(50, idle); assert.equal(JSON.stringify(battle), before); battle.paused = false;
  // プレイヤーを動かしても予告地点は固定です。
  battle.step(50, { ...idle, x: -1 }); assert.equal(boss.blast.x, 400);
  // 攻撃成立の瞬間に回避すると、円内でも被弾しません。
  battle.step(50, { ...idle, dodge: true }); assert.equal(battle.player.hp, defaultBalance.playerHp); assert.equal(boss.phase, 'recover');
  // 別の戦闘で回避しなければHP0になり、敗北で停止します。
  const lost = new Battle(room(), { ...defaultBalance, bossWarningMs: 100, bossDamage: 10000 }); for (let i = 0; i < 3; i++) lost.step(50, idle); assert.equal(lost.result, 'lost'); assert.equal(lost.player.hp, 0);
});
