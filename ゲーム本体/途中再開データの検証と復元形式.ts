// ファイルの役割：途中再開に必要な戦闘状態だけを検証し、実行する関数を保存に含めません。
import type { Battle, Slime } from './戦闘移動回復の中心処理.ts';
import type { GuardianEvent } from './中ボスの出現と討伐イベント.ts';
import { guardianStory } from './中ボスの出現と討伐イベント.ts';
import { finalConfrontation } from './神との最終会話の読み込み確認.ts';
import { allyJobs } from './職業ごとの仲間の基本設定.ts';
import { enemyKinds } from './モンスターの種類と画像名.ts';
import { lootWeapons } from './武器の種類装備条件抽選.ts';
import { stolenSkills } from './奪取スキルの習得と発動.ts';
import type { CombatStyle } from './戦い方に合わせるラスボス.ts';
import type { GameComment } from './イベントの会話履歴.ts';
// 各人物と敵の時計も保存するので、再開でスキルのCDや毒の時間がリセットされません。
export type LiveState = {
  elapsed: number; player: Battle['player']; knights: Battle['knights']; slimes: Slime[];
  chests: Battle['chests']; drops: Battle['drops']; statues: Battle['statues']; awakenedStatues: string[];
  ailments: Battle['ailments']; events: Battle['events']; combatStyle: CombatStyle;
  attackReady: number; skillReady: number[]; buffUntil: number; partyAttackUntil: number; partyRegen?: Battle['partyRegen'];
  nextSpawn: number; slimeId: number; knightId: number; dropId: number; attackId: number; eventId: number;
  floorStartEvent: number; floorStartTime: number; floorRecorded: boolean; successfulDodgeUntil: number;
  finalIntroSeen: boolean; finalMonologue?: { line: number; elapsed: number }; guardian?: GuardianEvent & { enemy: Slime };
  stolenReady: Record<string, number>; stolenSwapReady: number;
  stolenBuffs: { member: string; kind: string; value: number; until: number }[];
  revivals: Battle['revivals']; comments: GameComment[];
};
// 保存するのは値だけです。危険なキー・無限数・深すぎる構造・巨大な配列は拒否します。
type Check = (value: unknown) => boolean;
const num: Check = v => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= 1e12;
const bool: Check = v => typeof v === 'boolean';
const str: Check = v => typeof v === 'string' && v.length <= 2000;
const dict = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const one = (values: readonly unknown[]): Check => v => values.includes(v);
const list = (check: Check, max = 2000): Check => v => Array.isArray(v) && v.length <= max && v.every(check);
// schemaは必要な項目と型の一覧です。任意項目も、存在すれば必ず型を確かめます。
function shape(required: Record<string, Check>, optional: Record<string, Check> = {}): Check {
  return v => dict(v) && Object.entries(required).every(([key, check]) => check(v[key])) && Object.entries(optional).every(([key, check]) => v[key] === undefined || check(v[key]));
}
const numbers = (keys: string): Record<string, Check> => Object.fromEntries(keys.split(' ').map(key => [key, num]));
const point = shape(numbers('x y'));
const power = shape(numbers('maxHp damage defense speed totalLevel'));
const style = shape(numbers('observedMs nearMs farMs stillMs'));
const weapon = one(['starter', ...lootWeapons.map(w => w.id)]);
const ailment = one(['burn', 'poison']);
const knight = shape({ ...numbers('x y id hp level experience angle escapingUntil ffMoveUntil safetyWaitUntil homingUntil dodgeAngle dodgeUntil dodgeReady guardUntil counterUntil hasteUntil stealthUntil regenNext hurtUntil attackReady slashUntil wanderUntil navigateAt'), job: one(allyJobs), rescued: bool, walking: bool, skillReady: v => Array.isArray(v) && v.length === 3 && v.every(num) }, {
  // 傷は任意項目として検証し、古い保存との互換性を保ちます。
  echoWoundStacks:one([1,2,3]), ...Object.fromEntries(['echoWoundUntil','echoHealWindowUntil','echoHealUsed'].map(key=>[key,(v:unknown)=>num(v)&&(v as number)>=0])),
  ...numbers('stealUntil slowUntil slowPercent warriorBuffUntil targetId dodgeX dodgeY'), weapon,
  warningMove: point, ffMove: point, wander: point, waypoint: point, reviveTarget: str,
  snipe: shape({ started: num, homing: bool }), dance: shape(numbers('until next angle')),
  charge: shape({ ...numbers('angle remaining'), hits: list(str) }),
  doubleHit: shape(numbers('at angle damage'), { ailment }),
});
// 回避戦の時刻・円・段階を検証し、不正な形の保存は復元しません。
const duel=shape({phase:one(['approach','warning','attack','opening']),cycle:v=>Number.isInteger(v)&&(v as number)>=0&&(v as number)<=100000,started:v=>num(v)&&(v as number)>=0,until:v=>num(v)&&(v as number)>=0,angle:num,center:point,safeFrom:point,safeTo:point,radius:v=>num(v)&&(v as number)>=48&&(v as number)<=512},{marks:list(shape({...numbers('x y at until'),kind:one(['circle','cross'])}),24),nextMarkAt:v=>num(v)&&(v as number)>=0});
const finalBoss = shape({ introComplete: bool, power, form: one([1, 2]), ...numbers('pattern navigateAt recordStart repeatCount'), tendency: shape({ name: one(['balanced', 'dodge', 'aim', 'spacing']), weights: v => Array.isArray(v) && v.length === 5 && v.every(n => num(n) && (n as number) >= 0) && v.some(n => (n as number) > 0), reasons: list(str, 20) }) }, { duel, waypoint: point, previousPattern: num,echoVolley:one([0,1,2]),echoBurst:shape({kind:one([0,1,2]),...numbers('x y angle'),wave:v=>Number.isInteger(v)&&(v as number)>=1&&(v as number)<=6,nextAt:num,interval:v=>num(v)&&(v as number)>=50&&(v as number)<=2000}) });
const slime = shape({ ...numbers('x y id hp until flashUntil'), phase: one(['idle', 'chase', 'warning', 'recover']), blast: point }, {
  ...numbers('guardianAttack guardianNavigateAt slowUntil summonOwnerId summonReady renderScale attackAngle attackVisualUntil healReady healTargetId healVisualUntil'),
  guardian: power, guardianWaypoint: point, finalBoss, spawnStats: shape(numbers('floor level teamLevel hp damage defense speed experience')),
  machineCombo: shape(numbers('stage next angle')), mimicReward: bool, rangedAttack: bool, boss: bool, skeleton: bool,
  species: one(enemyKinds), beast: one(['dragon', 'golem']), variant: one(['normal', 'poison', 'fire', 'heal']),
});
const source = shape({ kind: one(['player', 'ally', 'enemy']) }, { id: num });
const event = shape({ id: num, kind: one(['attack', 'hit', 'hurt', 'dodge', 'heal', 'dodge-success', 'friendly-fire']) }, { source: one(['enemy', 'friendly', 'status', 'reflection']), attackId: num, amount: num, critical: bool });
const ready: Check = v => dict(v) && Object.entries(v).every(([key, value]) => stolenSkills.some(skill => skill.id === key) && num(value));
const schema = shape({
  ...numbers('elapsed attackReady buffUntil partyAttackUntil nextSpawn slimeId knightId dropId attackId eventId floorStartEvent floorStartTime successfulDodgeUntil stolenSwapReady'),
  player: knight, knights: list(knight, 2), slimes: list(slime, 2000),
  chests: list(shape({ ...numbers('x y'), opened: bool }, { mimicChance: num, summoned: bool })),
  drops: list(shape({ ...numbers('x y id count'), kind: one(['potion', ...lootWeapons.map(w => w.id)]) })),
  statues: list(shape({ ...numbers('x y'), key: str, phase: one(['dormant', 'glowing', 'awakened']) }, { renderScale: num })),
  awakenedStatues: list(str), ailments: list(shape({ target: source, kind: ailment, ...numbers('until nextTick') }, { source })),
  events: list(event, 100000), combatStyle: style, skillReady: v => Array.isArray(v) && v.length === 3 && v.every(num),
  floorRecorded: bool, finalIntroSeen: bool, stolenReady: ready,
  stolenBuffs: list(shape({ member: str, kind: one(['attack', 'speed', 'armor', 'defense']), ...numbers('value until') }), 100),
  revivals: list(shape({ ...numbers('x y progressMs'), target: str, helper: str }), 3),
  comments: list(shape({ ...numbers('id at'), text: str, speaker: str, kind: one(['event', 'loot', 'growth', 'dialogue', 'treasure', 'friendly-fire']) }), 40),
}, {
  partyRegen: shape(numbers('until next power')),
  finalMonologue: shape(numbers('line elapsed')),
  guardian: shape({ phase: one(['fighting', 'talking', 'complete']), ...numbers('enemyId line lineElapsed'), enemy: slime }, { announcedLine: num }),
});
function safeTree(value: unknown, depth = 0): boolean {
  if (depth > 16) return false;
  if (value === null || typeof value === 'boolean') return true;
  if (typeof value === 'number') return num(value);
  if (typeof value === 'string') return str(value);
  if (Array.isArray(value)) return value.length <= 100000 && value.every(item => safeTree(item, depth + 1));
  return dict(value) && Object.entries(value).every(([key, item]) => !['__proto__', 'prototype', 'constructor'].includes(key) && safeTree(item, depth + 1));
}
// 復元前に、人物・敵の重複番号や会話範囲も確認し、壊れた状態を戦闘へ渡しません。
export function parseLiveState(input: unknown): LiveState {
  if (!safeTree(input) || !schema(input)) throw Error('自動保存の戦闘データを読み込めません。');
  const v = input as LiveState, unique = (ids: number[]) => ids.every(Number.isInteger) && new Set(ids).size === ids.length;
  if (v.elapsed < 0 || v.player.id !== -1 || !unique(v.knights.map(m => m.id)) || v.knights.some(m => m.id < 0) || !unique(v.slimes.map(e => e.id)) || v.slimes.some(e => e.id < 0) || v.player.hp < 0 || v.knights.some(m => m.hp < 0) || !Number.isInteger(v.floorStartEvent) || v.floorStartEvent < 0 || v.floorStartEvent > v.events.length) throw Error('自動保存の番号・体力・分析を確認してください。');
  if (v.finalMonologue && (!Number.isInteger(v.finalMonologue.line) || v.finalMonologue.line < 0 || v.finalMonologue.line >= finalConfrontation.transform.length) || v.guardian && (!Number.isInteger(v.guardian.line) || v.guardian.line < 0 || v.guardian.line > guardianStory.lines.length || v.guardian.phase === 'talking' && v.guardian.line >= guardianStory.lines.length)) throw Error('自動保存の会話位置を確認してください。');
  // 段階の終了が開始より前にある保存は、不正な時計として拒否します。
  if(v.slimes.some(enemy=>enemy.finalBoss?.duel&&(enemy.finalBoss.duel.until<enemy.finalBoss.duel.started||enemy.finalBoss.duel.marks?.some(mark=>mark.at<0||mark.until<mark.at))))throw Error('回避戦の時刻を確認してください。');
  // コピーを返し、読み込み元と実行中の戦闘を同じオブジェクトにしません。
  return JSON.parse(JSON.stringify(v)) as LiveState;
}
