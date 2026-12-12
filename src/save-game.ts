// ファイルの役割：3枠セーブの形式検証・保存・JSON入出力を、画面と戦闘から分離します。
import type { Balance } from './balance.ts';
import { allyJobs, type AllyJob } from './allies.ts';
import { floors } from './floors.ts';
import { lootWeapons, weaponCompatible, type WeaponId, type LootWeaponId } from './weapons.ts';
import { stolenSkills, stolenLevel } from './stolen-skills.ts';
import { experienceRequired } from './progression.ts';
import { emptyTotals, type FloorReport } from './combat-insights.ts';
import { emptyStyle, type CombatStyle } from './boss-adaptation.ts';
// 再開は階層入口です。弾・一時強化・途中の敵や宝箱の状態は保存対象にしません。
export type SavedMember = { job: AllyJob; level: number; experience: number; hp: number; weapon: WeaponId; rescued: boolean; x: number; y: number };
export type CheckpointProgress = { player: SavedMember; members: SavedMember[]; potionCount: number; weaponCounts: Partial<Record<LootWeaponId, number>>; stolenKills: Record<string, number>; stolenEquipped?: string; floorReports: FloorReport[]; floorStyles: CombatStyle[] };
export type SaveGame = { game: 'UNSCRIPTED'; version: 1; mode: 'floor-entry'; savedAt: string; rulesVersion: string; floorIndex: number; progress: CheckpointProgress };
// 値の上限は読み込みを安全にするための形式上の制限です。ゲームの強さはbalance.jsonで調整します。
export const MAX_SAVE_BYTES = 131072;
export type SaveStorage = Pick<Storage, 'getItem' | 'setItem'>;
export type SaveSlot = { slot: number; raw: string | null; state: 'empty' | 'ready' | 'broken' | 'unavailable'; data?: SaveGame; message?: string };
function fail(): never { throw Error('セーブ形式・職業・装備・成長設定を確認してください。対応する形式はバージョン1です。'); }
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
  if (!record(input) || input.game !== 'UNSCRIPTED' || input.version !== 1 || input.mode !== 'floor-entry' || typeof input.savedAt !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(input.savedAt) || !Number.isFinite(Date.parse(input.savedAt)) || typeof input.rulesVersion !== 'string' || !input.rulesVersion || input.rulesVersion.length > 80 || !integer(input.floorIndex, 0, floors.length - 1) || !record(input.progress)) fail();
  const p = input.progress, player = member(p.player, b);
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
  return { game: 'UNSCRIPTED', version: 1, mode: 'floor-entry', savedAt: input.savedAt, rulesVersion: input.rulesVersion, floorIndex: input.floorIndex, progress: { player, members, potionCount: p.potionCount, weaponCounts, stolenKills, ...(typeof p.stolenEquipped === 'string' ? { stolenEquipped: p.stolenEquipped } : {}), floorReports, floorStyles } };
}
// 破損・将来版・巨大ファイルを、保存先へ書き込む前に拒否します。
export function decodeSave(text: string, b: Balance): SaveGame { if (text.length > MAX_SAVE_BYTES) throw Error('セーブファイルが大きすぎます。128KB以内にしてください。'); return parseSaveGame(JSON.parse(text), b); }
export function createSaveGame(floorIndex: number, progress: CheckpointProgress, b: Balance): SaveGame { return parseSaveGame({ game: 'UNSCRIPTED', version: 1, mode: 'floor-entry', savedAt: new Date().toISOString(), rulesVersion: b.version, floorIndex, progress }, b); }
// 保存枠は1～3だけです。JSON内の値から保存先を変更する処理はありません。
function slotKey(slot: number): string { if (!integer(slot, 1, 3)) throw Error('保存枠は1～3を選んでください。'); return 'unscripted:save:' + slot; }
export class SaveRepository {
  // storageはブラウザーの保存領域です。遅れて取得し、保存禁止環境でもタイトルを表示できます。
  private storage: () => SaveStorage;
  private balance: Balance;
  constructor(storage: () => SaveStorage, balance: Balance) { this.storage = storage; this.balance = balance; }
  inspect(slot: number): SaveSlot {
    const key = slotKey(slot); let raw: string | null;
    try { raw = this.storage().getItem(key); } catch { return { slot, raw: null, state: 'unavailable', message: 'ブラウザーの保存領域を利用できません。JSONの書き出しで持ち運べます。' }; }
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
