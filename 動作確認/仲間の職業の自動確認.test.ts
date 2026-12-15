// 自動で組み立てた画像名も共通の対応表で日本語名へ統一します。
import {imagePath} from '../ゲーム本体/画像の日本語パスを解決する.ts';
// 全職の配置・行動・職業を保った持ち越しを確認します。
import { test } from 'node:test';
// 結果を比較し、職業の取り違えを検出します。
import assert from 'node:assert/strict';
// 素材とマップの検査用コピーを読みます。
import fs from 'node:fs';
// 実際の配置読み込み・戦闘・職業設定を使います。
import { parseRoom, type Room } from '../ゲーム本体/Tiledマップの読み込みと検証.ts';
// 画面なしで通常攻撃を再現します。
import { Battle } from '../ゲーム本体/戦闘移動回復の中心処理.ts';
// 設定と職業一覧を共通で使います。
import { defaultBalance } from '../ゲーム本体/ゲーム設定の読み込み確認.ts';
// 素材と初期能力の対応を調べます。
import { allyJobs, allyProfile } from '../ゲーム本体/職業ごとの仲間の基本設定.ts';
// 仲間の移動を止め、攻撃対象の動きに左右されない検査値です。
const balance = { ...defaultBalance,archerArrowRadius:3,warriorCriticalBonusPercent:0, allyFFAllowedTargets: 0, knightSpeed: 0, slimeSpeed: 0, slimeHp: 1000, slimeWarningMs: 10000, skeletonSpawnPercent: 0 };
// 主人公の右側に仲間、その先に敵がいる検査用の部屋です。
const room = (): Room => ({ width: 40, height: 24, tileSize: 32, walls: new Set(), player: { x: 400, y: 304 }, slimes: [{ x: 640, y: 304 }], randomSpawns: false });
// 主人公は戦わず、仲間の行動だけを確認します。
const idle = { x: 0, y: 0, aim: { x: 700, y: 304 }, attack: false, dodge: false };
// 弾の飛行時間も通常と同じ刻みで進めます。
function advance(game: Battle, frames = 30) { for (let i = 0; i < frames; i++) game.step(50, idle); }
// Tiledの名前から全職が読み込まれ、素材ファイルがそろうことを検査します。
test('全6職の点名を読み込み、職業別の体と装備を使う', () => { const data = JSON.parse(fs.readFileSync(imagePath(new URL('../public/マップ/第1層洞窟のマップ.tmj', import.meta.url)), 'utf8')); data.width = 30; data.height = 18; data.layers = [{ type: 'tilelayer', name: 'Ground', width: 30, height: 18, data: Array(540).fill(1) }, { type: 'tilelayer', name: 'Walls', width: 30, height: 18, data: Array(540).fill(0) }, { type: 'objectgroup', name: 'Spawns', objects: [{ name: 'player', point: true, x: 80, y: 80 }, ...allyJobs.map((name, i) => ({ name, point: true, x: 160 + i * 70, y: 160 }))] }]; assert.deepEqual(parseRoom(data).knights?.map(member => member.job), [...allyJobs]); for (const job of allyJobs) { const base = new URL(imagePath('../public/素材/キャラクター/' + job + '/walk-v1/'), import.meta.url), metadata = JSON.parse(fs.readFileSync(imagePath(new URL('frame-metadata.json', base)), 'utf8')); assert.equal(metadata.frames.length, 4); assert.ok(fs.existsSync(imagePath(new URL(metadata.bodyFile, base)))); assert.ok(fs.existsSync(imagePath(new URL(metadata.gearFile ?? metadata.swordFile, base)))); } data.layers[2].objects[1].name = 'unknown-job'; assert.throws(() => parseRoom(data)); });
// 弓と魔法は離れた敵へ弾を飛ばし、プレイヤーを狙いません。
test('弓と攻撃魔法は遠距離攻撃し、壁と味方への命中も扱う', () => { for (const job of ['archer', 'offensive-mage'] as const) { const game = new Battle({ ...room(), knights: [{ x: 500, y: 304, job }] }, balance); game.knights[0].rescued = true; advance(game); assert.ok(game.slimes[0].hp < balance.slimeHp, job); const blocked = new Battle({ ...room(), knights: [{ x: 500, y: 304, job }] }, balance); blocked.knights[0].rescued = true; blocked.step(50, idle); blocked.room.walls.add('18,9'); advance(blocked); assert.equal(blocked.slimes[0].hp, balance.slimeHp); const ff = new Battle({ ...room(), knights: [{ x: 500, y: 304, job }, { x: 560, y: 304, job: 'knight' }] }, balance); ff.knights[0].rescued = true; ff.knights[1].rescued = true; ff.knights[1].attackReady = 100000; advance(ff, 15); assert.equal(ff.knights[1].hp, balance.knightHp); ff.allyShots = [{ x: 500, y: 304, ownerId: ff.knights[0].id, angle: 0, damage: 20, remaining: 200, magic: job === 'offensive-mage' }]; for (let i = 0; i < 8; i++) (ff as unknown as { advanceAllyShots: (dt: number) => void }).advanceAllyShots(50); assert.ok(ff.knights[1].hp < balance.knightHp); } });
// 盗賊は短い射程で近接攻撃します。
test('盗賊は近接攻撃し、支援魔法使いは味方を回復する', () => { const thief = new Battle({ ...room(), knights: [{ x: 590, y: 304, job: 'thief' }] }, balance); thief.knights[0].rescued = true; thief.step(50, idle); assert.ok(thief.slimes[0].hp < balance.slimeHp); const support = new Battle({ ...room(), slimes: [], knights: [{ x: 500, y: 304, job: 'support-mage' }] }, balance); support.knights[0].rescued = true; support.knights[0].level = 2; support.player.hp = 10; support.step(50, idle); assert.ok(support.player.hp > 10); const healed = support.player.hp; support.step(50, idle); assert.equal(support.player.hp, healed); });
// 全職が同じ救出・蘇生・階層移動の仕組みを利用します。
test('全職が救出され、主人公を蘇生し、職業と成長を持ち越す', () => { for (const job of allyJobs) { const game = new Battle({ ...room(), slimes: [], knights: [{ x: 440, y: 304, job }] }, balance); game.step(50, idle); assert.equal(game.knights[0].rescued, true); game.player.hp = 0; advance(game, 100); assert.ok(game.player.hp > 0, job); game.knights[0].level = 3; game.enterRoom({ ...room(), slimes: [] }); assert.equal(game.knights[0].job, job); assert.equal(game.knights[0].level, 3); assert.equal(allyProfile(job, balance).hp > 0, true); } });
