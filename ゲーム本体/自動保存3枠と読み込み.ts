// ファイルの役割：3枠の自動保存と形式検証を、画面・戦闘から分離します。
import type { Balance } from './ゲーム設定の読み込み確認.ts';
import { allyJobs, type AllyJob } from './職業ごとの仲間の基本設定.ts';
import { floors,parseDungeonRoute,type DungeonRoute } from './階層の順番と階段判定.ts';
import { lootWeapons, weaponCompatible, type WeaponId, type LootWeaponId } from './武器の種類装備条件抽選.ts';
import { stolenSkills, stolenLevel } from './奪取スキルの習得と発動.ts';
import { experienceRequired } from './経験値レベル覚醒の計算.ts';
import { emptyTotals, type FloorReport } from './階層ごとの戦闘の振り返り.ts';
import { emptyStyle, type CombatStyle } from './戦い方に合わせるラスボス.ts';
// 新しい保存形式は、場所・宝箱・敵・CDを含む途中状態を検証します。旧入口セーブも読めます。
import { parseLiveState, type LiveState } from './途中再開データの検証と復元形式.ts';
import type {AfterstoryRecord} from './裏ボスの準備と再挑戦.ts';
// 成長と所持品の共通形式です。現在地などの途中状態はLiveStateで別に保持します。
export type SavedMember = { job: AllyJob; level: number; experience: number; hp: number; weapon: WeaponId; rescued: boolean; x: number; y: number };
export type CheckpointProgress = { dungeonRoute?:DungeonRoute; tutorialSeen?: boolean; player: SavedMember; members: SavedMember[]; potionCount: number; weaponCounts: Partial<Record<LootWeaponId, number>>; stolenKills: Record<string, number>; stolenEquipped?: string; floorReports: FloorReport[]; floorStyles: CombatStyle[] };
export type SaveGame = { game: 'UNSCRIPTED'; version: 1 | 2; mode: 'floor-entry' | 'live'; savedAt: string; rulesVersion: string; floorIndex: number; progress: CheckpointProgress; live?: LiveState;afterstory?:AfterstoryRecord };
// 値の上限は読み込みを安全にするための形式上の制限です。ゲームの強さは強さ時間出現率の調整.jsonで調整します。
export const MAX_SAVE_BYTES = 2097152;
export type SaveStorage = Pick<Storage, 'getItem' | 'setItem'>;
export type SaveSlot = { slot: number; raw: string | null; state: 'empty' | 'ready' | 'broken' | 'unavailable'; data?: SaveGame; message?: string };
function fail(): never { throw Error('セーブ形式・職業・装備・成長設定を確認してください。'); }
// 配列やnullを辞書として扱わず、有限の数と整数を明確に分けて検査します。
function record(value: unknown): value is Record<string, unknown> { return value !== null && typeof value === 'object' && !Array.isArray(value); }
function number(value: unknown, max = 1e12): value is number { return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= max; }
function integer(value: unknown, min: number, max: number): value is number { return number(value, max) && Number.isInteger(value) && value >= min; }
function member(value: unknown, b: Balance): SavedMember {
  if (!record(value) || !allyJobs.includes(value.job as AllyJob) || !integer(value.level, 1, b.maxLevel) || !number(value.experience, 1e9) || !number(value.hp, 1e9) || !number(value.x, 100000) || !number(value.y, 100000) || typeof value.rescued !== 'boolean' || !(value.weapon === 'starter' || lootWeapons.some(weapon => weapon.id === value.weapon)) || !weaponCompatible(value.weapon as WeaponId, value.job as AllyJob)) fail();
  const result = value as unknown as SavedMember;
  // レベル上限では経験値0、途中レベルでは次のレベル未満であることを確認します。
  if (result.level === b.maxLevel ? result.experience !== 0 : result.experience >= experienceRequired(result.level, b)) fail();
  return { job: result.job, level: result.level, experience: result.experience, hp: result.hp, weapon: result.weapon, rescued: result.rescued, x: result.x, y: result.y };
}
// 必要な項目だけを新しい辞書へ取り出し、読み込んだJSONの余分な値を実行状態へ混入させません。
export function parseSaveGame(input: unknown, b: Balance): SaveGame {
  if (!record(input) || input.game !== 'UNSCRIPTED' || !(input.version === 1 && input.mode === 'floor-entry' || input.version === 2 && input.mode === 'live') || typeof input.savedAt !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(input.savedAt) || !Number.isFinite(Date.parse(input.savedAt)) || typeof input.rulesVersion !== 'string' || !input.rulesVersion || input.rulesVersion.length > 80 || !integer(input.floorIndex, 0, floors.length - 1) || !record(input.progress)) fail();
  const p = input.progress, player = member(p.player, b);
  // 旧保存には抽選情報がなくてもよく、新保存の値が壊れていれば読み込みを拒否します。
  const dungeonRoute=p.dungeonRoute===undefined?undefined:parseDungeonRoute(p.dungeonRoute);
  // 本編クリアの印と挑戦成績を読みます。途中の裏ボス保存には、この印を必須にします。
  const source=input.afterstory;let afterstory:AfterstoryRecord|undefined;
  if(source!==undefined){if(!record(source)||!integer(source.attempts,0,1000000)||!integer(source.victories,0,source.attempts as number)||typeof source.inBattle!=='boolean')fail();afterstory={attempts:source.attempts as number,victories:source.victories as number,inBattle:source.inBattle};if(afterstory.inBattle&&(input.floorIndex<4||input.mode!=='live'))fail();}
  if(input.floorIndex>=4&&!afterstory)fail();
  // 旧セーブに印がなければ未読として扱い、不正な値は拒否します。
  if (p.tutorialSeen !== undefined && typeof p.tutorialSeen !== 'boolean') fail();
  if (!player.rescued || !Array.isArray(p.members) || p.members.length > 2 || !integer(p.potionCount, 0, b.potionMaxCount) || !record(p.weaponCounts) || !record(p.stolenKills)) fail();
  const members = p.members.map(value => member(value, b)), jobs = [player.job, ...members.map(value => value.job)];
  if (new Set(jobs).size !== jobs.length || ![player, ...members].some(value => value.rescued && value.hp > 0)) fail();
  const weaponCounts: Partial<Record<LootWeaponId, number>> = {}, equipped: Partial<Record<LootWeaponId, number>> = {};
  for (const [id, count] of Object.entries(p.weaponCounts)) { if (!lootWeapons.some(weapon => weapon.id === id) || !integer(count, 1, 100000)) fail(); weaponCounts[id as LootWeaponId] = count as number; }
  for (const m of [player, ...members]) if (m.weapon !== 'starter') { equipped[m.weapon] = (equipped[m.weapon] ?? 0) + 1; if (equipped[m.weapon]! > (weaponCounts[m.weapon] ?? 0)) fail(); }
  const stolenKills: Record<string, number> = {};
  for (const [id, kills] of Object.entries(p.stolenKills)) { if (!stolenSkills.some(skill => skill.id === id) || !integer(kills, 0, 10000000)) fail(); stolenKills[id] = kills as number; }
  if (p.stolenEquipped !== undefined && (typeof p.stolenEquipped !== 'string' || !stolenSkills.some(skill => skill.id === p.stolenEquipped) || !stolenLevel(p.stolenEquipped, stolenKills[p.stolenEquipped] ?? 0, b))) fail();
  // 過去の階層の分析は引き継ぎ、再開してもラスボスの対策が消えないようにします。
  if (!Array.isArray(p.floorReports) || !Array.isArray(p.floorStyles) || p.floorReports.length > input.floorIndex || p.floorReports.length !== p.floorStyles.length) fail();
  const seen = new Set<number>(), floorReports: FloorReport[] = [], floorStyles: CombatStyle[] = [];
  for (const report of p.floorReports) {
    if (!record(report) || !integer(report.floor, 1, input.floorIndex) || seen.has(report.floor) || typeof report.advice !== 'string' || report.advice.length > 2000 || !record(report.totals)) fail();
    const totals = emptyTotals();
    for (const key of Object.keys(totals) as (keyof typeof totals)[]) { if (!number(report.totals[key])) fail(); totals[key] = report.totals[key] as number; }
    if (totals.hitAttacks > totals.attacks || totals.dodgeSuccess > totals.dodges) fail();
    seen.add(report.floor); floorReports.push({ floor: report.floor, advice: report.advice, totals });
  }
  for (const source of p.floorStyles) { if (!record(source)) fail(); const style = emptyStyle(); for (const key of Object.keys(style) as (keyof CombatStyle)[]) { if (!number(source[key])) fail(); style[key] = source[key] as number; } if (style.nearMs > style.observedMs || style.farMs > style.observedMs || style.stillMs > style.observedMs) fail(); floorStyles.push(style); }
  const live = input.mode === 'live' ? parseLiveState(input.live) : undefined;
  // 成長・装備の検証と途中状態が食い違う保存は拒否し、別の人物へ経験値を移しません。
  if (live) {
    const actors = [live.player, ...live.knights], saved = [player, ...members];
    if (actors.length !== saved.length || actors.some((m, i) => ['job', 'level', 'experience', 'hp', 'rescued', 'x', 'y'].some(key => m[key as keyof typeof m] !== saved[i][key as keyof SavedMember]) || i > 0 && (m.weapon ?? 'starter') !== saved[i].weapon)) fail();
  }
  return { game: 'UNSCRIPTED', version: input.version as 1 | 2, mode: input.mode as 'floor-entry' | 'live', savedAt: input.savedAt, rulesVersion: input.rulesVersion, floorIndex: input.floorIndex, progress: { ...(dungeonRoute?{dungeonRoute}:{}),tutorialSeen: p.tutorialSeen ?? false, player, members, potionCount: p.potionCount, weaponCounts, stolenKills, ...(typeof p.stolenEquipped === 'string' ? { stolenEquipped: p.stolenEquipped } : {}), floorReports, floorStyles }, ...(live ? { live } : {}),...(afterstory?{afterstory}:{}) };
}
// 保存領域の破損・将来版・巨大データを、復元前に拒否します。
export function decodeSave(text: string, b: Balance): SaveGame { if (text.length > MAX_SAVE_BYTES) throw Error('セーブデータが大きすぎます。'); return parseSaveGame(JSON.parse(text), b); }
export function createSaveGame(floorIndex: number, progress: CheckpointProgress, b: Balance,afterstory?:AfterstoryRecord): SaveGame { return parseSaveGame({ game: 'UNSCRIPTED', version: 1, mode: 'floor-entry', savedAt: new Date().toISOString(), rulesVersion: b.version, floorIndex, progress,...(afterstory?{afterstory}:{}) }, b); }
// 手動操作なしで、同じ枠へ現在の冒険を保存する形式を作ります。
export function createLiveSave(floorIndex: number, progress: CheckpointProgress, live: LiveState, b: Balance,afterstory?:AfterstoryRecord): SaveGame { return parseSaveGame({ game: 'UNSCRIPTED', version: 2, mode: 'live', savedAt: new Date().toISOString(), rulesVersion: b.version, floorIndex, progress, live,...(afterstory?{afterstory}:{}) }, b); }
// 保存枠は1～3だけです。JSON内の値から保存先を変更する処理はありません。
function slotKey(slot: number): string { if (!integer(slot, 1, 3)) throw Error('保存枠は1～3を選んでください。'); return 'unscripted:save:' + slot; }
export class SaveRepository {
  // storageはブラウザーの保存領域です。遅れて取得し、保存禁止環境でもタイトルを表示できます。
  private storage: () => SaveStorage;
  private balance: Balance;
  constructor(storage: () => SaveStorage, balance: Balance) { this.storage = storage; this.balance = balance; }
  inspect(slot: number): SaveSlot {
    const key = slotKey(slot); let raw: string | null;
    try { raw = this.storage().getItem(key); } catch { return { slot, raw: null, state: 'unavailable', message: 'ブラウザーの保存領域を利用できません。保存を許可してから再開してください。' }; }
    if (raw === null) return { slot, raw, state: 'empty' };
    try { return { slot, raw, state: 'ready', data: decodeSave(raw, this.balance) }; } catch { return { slot, raw, state: 'broken', message: '読み込めないデータです。自動では削除しません。' }; }
  }
  // expectedRawは画面で確認した保存内容です。他タブの更新を無断で上書きしないよう比較します。
  write(slot: number, input: unknown, expectedRaw: string | null): SaveSlot {
    const key = slotKey(slot), data = parseSaveGame(input, this.balance), raw = JSON.stringify(data);
    if (raw.length > MAX_SAVE_BYTES) throw Error('保存内容が大きすぎます。');
    try { const storage = this.storage(); if (storage.getItem(key) !== expectedRaw) throw Error('別のタブで保存内容が変わりました。タイトルで枠を選び直してください。'); storage.setItem(key, raw); }
    catch (error) { throw Error(error instanceof Error && error.message.includes('別のタブ') ? error.message : '保存できませんでした。容量・ブラウザーの保存許可を確認してください。既存データは変更しません。'); }
    return { slot, raw, state: 'ready', data };
  }
}
