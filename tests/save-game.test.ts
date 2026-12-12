// セーブ3枠・不正入力・容量不足・他タブとの競合を、実際の保存処理で検証します。
import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle } from '../src/combat.ts';
import { defaultBalance as b } from '../src/balance.ts';
import { createSaveGame, decodeSave, parseSaveGame, SaveRepository, MAX_SAVE_BYTES } from '../src/save-game.ts';
import type { Room } from '../src/map.ts';
const room = (floor = 1): Room => ({ roomId: 'save-floor-' + floor, analysisFloor: floor < 4 ? floor : undefined, width: 40, height: 30, tileSize: 32, walls: new Set(), player: { x: 320, y: 320 }, slimes: [{ x: 640, y: 320, kind: 'skeleton' }], randomSpawns: false });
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
