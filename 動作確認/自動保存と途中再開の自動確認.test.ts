// セーブ3枠・不正入力・容量不足・他タブとの競合を、実際の保存処理で検証します。
import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle } from '../ゲーム本体/戦闘移動回復の中心処理.ts';
import { defaultBalance as b } from '../ゲーム本体/ゲーム設定の読み込み確認.ts';
import { createSaveGame, createLiveSave, decodeSave, parseSaveGame, SaveRepository, MAX_SAVE_BYTES } from '../ゲーム本体/自動保存3枠と読み込み.ts';
import { allyJobs } from '../ゲーム本体/職業ごとの仲間の基本設定.ts';
import { guardianStory } from '../ゲーム本体/中ボスの出現と討伐イベント.ts';
import type { Room } from '../ゲーム本体/Tiledマップの読み込みと検証.ts';
const room = (floor = 1): Room => ({ roomId: 'save-floor-' + floor, analysisFloor: floor < 4 ? floor : undefined, width: 40, height: 30, tileSize: 32, walls: new Set(), player: { x: 320, y: 320 }, slimes: [{ x: 640, y: 320, kind: 'skeleton' }], randomSpawns: false });
test('初回説明の既読を保存・階層移動で保持し、旧セーブは未読として安全に読む', () => {
  const btl = new Battle(room(), b); btl.configureParty({ player:'warrior', companions:[] }); btl.tutorialSeen = true;
  const save = createLiveSave(0,btl.checkpointProgress(),btl.liveState(),b), copy = decodeSave(JSON.stringify(save),b), restored = new Battle(room(),b);
  restored.restoreCheckpoint(copy.progress); restored.restoreLiveState(copy.live!); assert.equal(restored.tutorialSeen,true);
  restored.enterRoom(room(2)); assert.equal(restored.tutorialSeen,true);
  const legacy = structuredClone(save); delete legacy.progress.tutorialSeen; assert.equal(parseSaveGame(legacy,b).progress.tutorialSeen,false);
  assert.throws(()=>parseSaveGame({...save,progress:{...save.progress,tutorialSeen:'yes'}},b));
});
// 実セーブやユーザーのブラウザーには触れず、検証用の保存領域を使います。
class MemoryStorage { data = new Map<string, string>(); full = false; getItem(key: string) { return this.data.get(key) ?? null; } setItem(key: string, value: string) { if (this.full) throw Error('quota'); this.data.set(key, value); } }
function fixture(floorIndex = 0) {
  const game = new Battle(room(), b); game.configureParty({ player: 'offensive-mage', companions: ['knight','archer'] });
  game.player.level = 4; game.player.experience = 5; game.player.hp = 40; game.knights[0].level = 3; game.knights[0].hp = 0; game.knights[1].level = 2;
  game.weaponCounts = { 'fire-staff': 1, 'iron-bow': 1 }; game.equippedWeapon = 'fire-staff'; game.knights[1].weapon = 'iron-bow'; game.stolen.kills.heal = 3; game.stolen.equipped = 'heal';
  if (floorIndex === 1) { game.elapsed = 1000; game.combatStyle = { observedMs: 100, nearMs: 20, farMs: 60, stillMs: 10 }; game.enterRoom(room(2)); }
  return { game, save: createSaveGame(floorIndex, game.checkpointProgress(), b) };
}
test('JSON往復で職業・仲間・死亡状態・装備・奪取技・分析を保持する', () => {
  const { save } = fixture(1), copy = decodeSave(JSON.stringify(save), b), restored = new Battle(room(2), b); restored.restoreCheckpoint(copy.progress);
  assert.deepEqual(restored.checkpointProgress(), copy.progress);
  assert.equal(restored.player.job, 'offensive-mage'); assert.equal(restored.player.x, room(2).player.x); assert.equal(restored.knights[0].hp, 0); assert.equal(restored.stolen.level('heal'), 2);
  assert.equal(restored.floorReports.length, 1); assert.equal(restored.floorStyles[0].farMs, 60); assert.equal(restored.equippedWeapon, 'fire-staff');
  assert.ok(restored.slimes[0].spawnStats!.level >= 4); assert.equal(restored.elapsed, 0);
  // 読み込み元のJSONを書き換えても、実行中の所持品は変わりません。
  copy.progress.weaponCounts['fire-staff'] = 99; assert.equal(restored.weaponCounts['fire-staff'], 1);
});
test('3枠を独立保存し、存在しない枠を読み書きしない', () => {
  const storage = new MemoryStorage(), repo = new SaveRepository(() => storage, b), { save } = fixture();
  for (const slot of [1,2,3]) { assert.equal(repo.inspect(slot).state, 'empty'); repo.write(slot, { ...save, savedAt: '2026-12-12T00:00:0' + slot + '.000Z' }, null); }
  assert.equal(repo.inspect(1).data!.savedAt, '2026-12-12T00:00:01.000Z'); assert.equal(repo.inspect(3).data!.savedAt, '2026-12-12T00:00:03.000Z');
  for (const slot of [0,4,1.5,NaN]) { assert.throws(() => repo.inspect(slot)); assert.throws(() => repo.write(slot, save, null)); }
});
test('壊れた保存を自動削除せず、不正JSONや将来版で既存データを上書きしない', () => {
  const storage = new MemoryStorage(), repo = new SaveRepository(() => storage, b), { save } = fixture(); repo.write(1, save, null); const before = storage.getItem('unscripted:save:1');
  const changes = [ { ...save, version: 2 }, { ...save, floorIndex: 99 }, { ...save, savedAt: 'not a date' }, { ...save, progress: { ...save.progress, members: [save.progress.player] } }, { ...save, progress: { ...save.progress, potionCount: Infinity } }, { ...save, progress: { ...save.progress, weaponCounts: {} } }, { ...save, progress: { ...save.progress, stolenEquipped: 'unknown' } } ];
  for (const invalid of changes) assert.throws(() => repo.write(1, invalid, before));
  assert.throws(() => decodeSave('{bad', b)); assert.throws(() => decodeSave(' '.repeat(MAX_SAVE_BYTES + 1), b)); assert.equal(storage.getItem('unscripted:save:1'), before);
  storage.setItem('unscripted:save:2', 'broken'); assert.equal(repo.inspect(2).state, 'broken'); assert.equal(storage.getItem('unscripted:save:2'), 'broken');
});
test('保存禁止・容量不足・別タブ更新では、保存成功を返さない', () => {
  const storage = new MemoryStorage(), repo = new SaveRepository(() => storage, b), { save } = fixture(); const written = repo.write(1, save, null);
  storage.full = true; assert.throws(() => repo.write(1, save, written.raw), /保存できません/); assert.equal(storage.getItem('unscripted:save:1'), written.raw);
  storage.full = false; storage.setItem('unscripted:save:1', JSON.stringify({ ...save, savedAt: '2026-12-12T09:00:00.000Z' })); const otherTab = storage.getItem('unscripted:save:1');
  assert.throws(() => repo.write(1, save, written.raw), /別のタブ/); assert.equal(storage.getItem('unscripted:save:1'), otherTab);
  const denied = new SaveRepository(() => { throw Error('denied'); }, b); assert.equal(denied.inspect(1).state, 'unavailable'); assert.throws(() => denied.write(1, save, null));
});
test('入口再開でラスボスのチーム能力と過去の戦闘傾向を作り直せる', () => {
  const { game } = fixture(1); game.enterRoom(room(3)); game.enterRoom({ ...room(4), adaptiveBoss: true, boss: { x: 640, y: 400 } });
  const save = createSaveGame(3, game.checkpointProgress(), b), restored = new Battle({ ...room(4), adaptiveBoss: true, boss: { x: 640, y: 400 } }, b);
  restored.restoreCheckpoint(parseSaveGame(save, b).progress);
  assert.equal(restored.slimes.find(enemy => enemy.boss)!.finalBoss!.power.totalLevel, game.slimes.find(enemy => enemy.boss)!.finalBoss!.power.totalLevel);
  assert.deepEqual(restored.explorationTotals, game.explorationTotals); assert.equal(restored.finalIntroPending, true);
});
// 実際に移動・入手後の保存を行い、入口に戻る旧方式との差を確認します。
test('途中保存で現在地・装備・宝箱・敵HP・CD・毒・拾い物を復元する', () => {
  const { game } = fixture(); game.elapsed = 4200; game.player.x = 440; game.player.y = 380;
  game.chests = [{ x: 400, y: 400, opened: true }]; game.slimes[0].hp = 7;
  game.drops = [{ x: 450, y: 400, id: 9, count: 1, kind: 'potion' }];
  game.skillReady = [6000, 7000, 8000]; game.player.skillReady = [6100, 7100, 8100];
  game.ailments = [{ target: { kind: 'player' }, kind: 'poison', until: 12000, nextTick: 5000 }];
  game.stolen.ready.heal = 10000; game.stolen.swapReady = 5000;
  game.stolen.buffs = [{ body: game.player, kind: 'armor', value: 20, until: 15000 }];
  const save = decodeSave(JSON.stringify(createLiveSave(0, game.checkpointProgress(), game.liveState(), b)), b);
  const restored = new Battle(room(), b); restored.restoreCheckpoint(save.progress); restored.restoreLiveState(save.live!);
  assert.equal(restored.player.x, 440); assert.equal(restored.player.y, 380); assert.equal(restored.elapsed, 4200);
  assert.equal(restored.equippedWeapon, 'fire-staff'); assert.equal(restored.slimes[0].hp, 7); assert.equal(restored.chests[0].opened, true);
  assert.deepEqual(restored.skillReady, [6000,7000,8000]);
  assert.equal(restored.stolen.ready.heal, 10000); assert.equal(restored.stolen.swapReady, 5000);
  assert.equal(restored.stolen.buffs[0].body, restored.player); assert.equal(restored.ailments[0].until, 12000);
  assert.deepEqual(restored.drops, game.drops); assert.deepEqual(restored.checkpointProgress(), game.checkpointProgress());
});
test('全8職の実際の移動・戦闘後に途中保存でき、再開後も戦闘を進められる', () => {
  for (const job of allyJobs) {
    const map = { ...room(), slimes: [{ x: 550, y: 320, kind: 'slime' as const }] }, game = new Battle(map, b, () => .5);
    game.configureParty({ player: job, companions: [] }); game.player.level = 15;
    for (let i = 0; i < 20; i++) game.step(50, { x: .1, y: 0, aim: { x: 600, y: 320 }, attack: i % 7 === 0, dodge: false, skill: i === 2 ? 2 : undefined });
    const save = createLiveSave(0, game.checkpointProgress(), game.liveState(), b), restored = new Battle(map, b, () => .5);
    restored.restoreCheckpoint(save.progress); restored.restoreLiveState(save.live!);
    assert.equal(restored.player.x, game.player.x, job); assert.equal(restored.player.job, job);
    restored.step(50, { x: 0, y: 0, aim: { x: 600, y: 320 }, attack: false, dodge: false });
    assert.equal(restored.result, 'playing', job);
  }
});
test('途中の戦闘分析を引き継ぎ、次の階層で同じ結果を集計する', () => {
  const { game } = fixture(); game.elapsed = 5000;
  game.events = [{ id: 1, kind: 'attack', attackId: 1 }, { id: 2, kind: 'hit', attackId: 1, amount: 10 }];
  game.combatStyle = { observedMs: 200, nearMs: 100, farMs: 50, stillMs: 30 };
  const save = createLiveSave(0, game.checkpointProgress(), game.liveState(), b), restored = new Battle(room(), b);
  restored.restoreCheckpoint(save.progress); restored.restoreLiveState(save.live!);
  assert.deepEqual(restored.floorTotals, game.floorTotals); restored.completeFloor(); game.completeFloor();
  assert.deepEqual(restored.floorReports, game.floorReports); assert.deepEqual(restored.floorStyles, game.floorStyles);
});
test('中ボス討伐後の会話と封印解除を再開しても失わない', () => {
  const map = { ...room(2), slimes: [], stairGuardian: true, stairs: [{ x: 640, y: 320 }] }, game = new Battle(map, b, () => .5);
  game.configureParty({ player: 'warrior', companions: [] });
  game.step(16, { x: 0, y: 0, aim: { x: 640, y: 320 }, attack: false, dodge: false });
  const boss = game.slimes.find(e => e.guardian)!; assert.ok(boss);
  (game as any).hit(boss, boss.hp + 100, 1, false);
  const save = createLiveSave(1, game.checkpointProgress(), game.liveState(), b), restored = new Battle(map, b);
  restored.restoreCheckpoint(save.progress); restored.restoreLiveState(save.live!);
  assert.equal(restored.guardianTalking, true); assert.equal(restored.stairsUnlocked, false);
  restored.guardianEvent!.phase = 'complete'; restored.guardianEvent!.line = guardianStory.lines.length;
  const complete = createLiveSave(1, restored.checkpointProgress(), restored.liveState(), b), again = new Battle(map, b);
  again.restoreCheckpoint(complete.progress); again.restoreLiveState(complete.live!); assert.equal(again.stairsUnlocked, true);
});
test('ラスボス第二形態・残りHP・会話既読と強さを保存する', () => {
  const map = { ...room(4), adaptiveBoss: true, boss: { x: 640, y: 400 } }, game = new Battle(map, b, () => .5);
  game.configureParty({ player: 'archer', companions: ['knight', 'support-mage'] }); game.completeFinalIntro();
  const boss = game.slimes.find(e => e.boss)!; boss.finalBoss!.form = 2; boss.hp = 150;
  const save = createLiveSave(3, game.checkpointProgress(), game.liveState(), b), restored = new Battle(map, b);
  restored.restoreCheckpoint(save.progress); restored.restoreLiveState(save.live!);
  assert.equal(restored.finalIntroPending, false); assert.equal(restored.slimes.find(e => e.boss)!.finalBoss!.form, 2);
  assert.equal(restored.slimes.find(e => e.boss)!.hp, 150);
});
test('破損した途中状態や人物不一致を拒否し、既存保存を保持する', () => {
  const { game } = fixture(), storage = new MemoryStorage(), repo = new SaveRepository(() => storage, b);
  const save = createLiveSave(0, game.checkpointProgress(), game.liveState(), b), written = repo.write(1, save, null);
  for (const change of [(v: any) => { v.live.player.x = NaN; }, (v: any) => { v.live.player.job = 'unknown'; }, (v: any) => { v.live.knights[0].level = 99; }, (v: any) => { v.live.slimes[0].phase = 'bad'; }, (v: any) => { v.live.slimes.push(v.live.slimes[0]); }, (v: any) => { v.live.finalMonologue = { line: 999, elapsed: 0 }; }]) {
    const bad = structuredClone(save); change(bad); assert.throws(() => repo.write(1, bad, written.raw)); assert.equal(repo.inspect(1).raw, written.raw);
  }
});
