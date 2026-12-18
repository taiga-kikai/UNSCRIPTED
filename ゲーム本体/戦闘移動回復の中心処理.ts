// 冒険中の抽選結果を保存し、階層移動や再開で引き直さないようにします。
import type {DungeonRoute} from './階層の順番と階段判定.ts';
// 専用回避戦の図形・時計を、表示と同じ規則で扱います。
import {createEchoDuel,beginEchoCycle,echoDuelDanger,echoEscapeGoal,recordEchoMarks,duelRules,duelNames} from './裏ボスの攻撃パターンと回避判定.ts';
// 影の傷は裏ボスの実被弾と、全回復手段の共通入口で扱います。
import { addEchoWound, clearEchoWounds, echoHealing, echoWoundHitFloor } from './旧仕様の影の傷と回復制限.ts';
// ファイルの役割：攻撃・移動・回復・敵味方の戦闘処理します。詳しい場所の案内は 編集したい目的から探す案内.md。
// 距離・移動の実測と職業から、ボスの対策技を説明可能な規則で選びます。
import {emptyStyle,combineStyles,adaptiveBossTendency,nextAdaptivePattern,insideBossSanctuary,type CombatStyle} from './戦い方に合わせるラスボス.ts';
// 奪取スキルの成長・弾・強化を共通部品で管理します。
import {StolenSystem,type StolenTarget} from './奪取スキルの習得と発動.ts';
// 神の会話は、表示前の沈黙と表示時間を分けて進めます。
import {cueDelay,cueTotalMs} from './セリフの表示速度と間.ts';
// 最終決戦前の対話と変身時の独白は、戦闘と独立した時計で進めます。
import {finalConfrontation} from './神との最終会話の読み込み確認.ts';
// 階層の助言とラスボスの傾向は、戦闘記録とルールだけで決めます。
import {summarizeCombat,combineTotals,floorAdvice,bossTendency,chooseBossPattern,type FloorReport} from './階層ごとの戦闘の振り返り.ts';
import {finalBossPower,finalBossStats,type FinalBossState} from './本編ラスボスの能力と形態.ts';
// 裏ボスの終盤の手数は専用JSONに集約し、本編の神へ影響させません。
import afterstorySettings from '../public/調整設定/裏ボスの難易度調整.json' with {type:'json'};
import {echoVolleyAngles,echoHitPower,type EchoVolley} from './裏ボスの旧弾幕と威力上限.ts';
// 階段の守護者と神の割り込み会話を共通設定から読みます。
import {guardianAppearance,guardianPower,guardianStory,rollGuardian,guardianDisplayName,type GuardianPower,type GuardianEvent} from './中ボスの出現と討伐イベント.ts';
// 入手品・成長・蘇生の文章を、上書きせずコメント欄へ残します。
import { CommentFeed } from './イベントの会話履歴.ts';
// 属性敵の攻撃・免疫・自然出現を共通定義から読みます。
// 通常敵の能力と経験値は、出現時の階層・チーム平均レベルで一度だけ決定します。
// セーブには入口での成長・装備・仲間・分析だけを保存し、実行中の攻撃関数を混ぜません。
import type { CheckpointProgress, SavedMember } from './自動保存3枠と読み込み.ts';
import type { LiveState } from './途中再開データの検証と復元形式.ts';
import { snapshotEnemyStats, type EnemySpawnStats } from './階層とレベルに応じた敵の強さ.ts';
import { enemyAilment, enemyProfile, enemyMaxHp, newEnemyStats, type NewEnemyKind, rollNaturalEnemy, rollBeast, rollEnemyKind, type BeastKind, type EnemyVariant, type EnemySpawn } from './モンスターの種類と画像名.ts';
// 宝箱と装備は職業別の共通カタログから選びます。
import { isLegendWeapon, rarityLabels, weaponFamily, lootWeapons, weaponDefinition, weaponBonus, weaponCompatible, weaponHealingBonus, rollChestWeapon, type LootWeaponId, type WeaponId } from './武器の種類装備条件抽選.ts';
export type { WeaponId } from './武器の種類装備条件抽選.ts';
// 毒・炎の共通データを戦闘時計で進めます。
import { refreshAilment, activeAilments, ailmentConfig, statusKey, type Ailment, type AilmentKind, type StatusTarget } from './毒炎などの状態異常.ts';
// スナイプの溜め倍率を、画面表示と共通の式で求めます。
import { snipeCharge } from './弓の溜め時間と威力.ts';
// 仮の開始編成と、職業ごとの操作設定を共通の一覧から読みます。
import { allyNormalCooldown, validateParty, jobMilestones, jobCooldowns, jobSpeed, starterWeapon, type PartySelection } from './出会う仲間の選出と配置.ts';
// 範囲スキルは予兆を共有し、仲間が退避してから実行します。
import { insideWarning, warningEnd, type AttackWarning } from './範囲攻撃の予兆.ts';
// 仲間の発射前だけ巻き込みを予測し、FFそのものの判定とは分離します。
import { friendlyFireRisk, friendlyFireCount, type AttackShape } from './味方への誤射の安全確認.ts';
// 職業ごとの通常行動と表示名を共通設定から読みます。
import { allyJobs, allyProfile, allyDisplayName, type AllyJob } from './職業ごとの仲間の基本設定.ts';
// 戦闘の数値と床の判定を読み込み、描画には依存させません。
import type { Balance } from './ゲーム設定の読み込み確認.ts';
// Pointは座標、RoomはTiledから検証した部屋です。
import { canStand, lineClear, type Point, type Room } from './Tiledマップの読み込みと検証.ts';
// 戦闘イベントは結果集計へ渡すための記録です。
import type { BattleEvent } from './戦闘記録の集計と助言.ts';
// 成長後の能力計算を、表示側と共通にします。
import { knightStats, experienceRequired, distributeExperience, playerStats } from './経験値レベル覚醒の計算.ts';
// 騎士の状態と、壁を避ける移動を表示から独立して使います。
import { makeKnight, moveKnight, waypoint, type Knight } from './仲間の初期状態と移動.ts';
// 1回の更新で渡す操作です。押した瞬間だけの操作と、押し続ける移動を分けます。
export type Input = { x: number; y: number; aim: Point; attack: boolean; dodge: boolean; skill?: 1 | 2 | 3; snipeHeld?: boolean; snipeReleased?: boolean; potion?: boolean; interact?: boolean; stolenSkill?:boolean };
// 飛ぶ斬撃は、発射時の威力・方向と残りの飛距離を持ちます。
export type FlyingSlash = Point & { angle: number; remaining: number; damage: number; critical: boolean; attackId: number };
// ダメージや回復の文字は、戦闘時刻に合わせて消します。
export type CombatText = Point & { id: number; text: string; color: string; started: number; until: number };
// 敵は接近・予兆・攻撃後の休みを順に繰り返します。
export type Slime = Point & { spawnStats?: EnemySpawnStats; id: number; hp: number; finalBoss?:FinalBossState; guardian?:GuardianPower; guardianAttack?:number; guardianWaypoint?:Point; guardianNavigateAt?:number; slowUntil?: number; summonOwnerId?: number; summonReady?: number; mimicReward?: boolean; machineCombo?: {stage:number;next:number;angle:number}; renderScale?: number; species?: NewEnemyKind; rangedAttack?: boolean; beast?: BeastKind; attackAngle?: number; attackVisualUntil?: number; variant?: EnemyVariant; healReady?: number; healTargetId?: number; healVisualUntil?: number; boss?: boolean; skeleton?: boolean; phase: 'idle' | 'chase' | 'warning' | 'recover'; until: number; blast: Point; flashUntil: number };
// 敵の矢は発射方向と残距離を持ち、壁やプレイヤーに触れると消えます。
export type EnemyArrow = Point & { angle: number; remaining: number; ownerId?: number; damage?:number; speed?:number; magic?:boolean; web?:boolean; ailment?: AilmentKind };
// 武器の種類を固定し、所持していない名前や不正な値を装備させません。

// 攻撃者の陣営と番号を持ち、FFでも元の攻撃者へ反射できるようにします。
export type AttackSource = { kind: 'player' } | { kind: 'ally' | 'enemy'; id: number };
// Battleは画面表示を持たない戦闘本体で、テストからも同じ処理を動かせます。
export class Battle {
  // 部屋と設定を保持し、Nodeの型除去だけでもテストできる形で宣言します。
  room: Room; readonly balance: Balance;
  // 戦闘内の経過時間だけを使い、一時停止中に攻撃時間が進まないようにします。
  // 初回の説明を読み終えた印です。階層移動・自動保存でも維持します。
  tutorialSeen = false;
  elapsed = 0; paused = false; result: 'playing' | 'lost' | 'won' = 'playing';
  // プレイヤーの位置・HP・向きをまとめます。
  player: Knight & { level: number; experience: number; hp: number; angle: number; dodgeUntil: number; dodgeReady: number; hurtUntil: number; dodgeX: number; dodgeY: number };
  // 選択編成ではTiledの救出待ちNPCを追加せず、選んだ2人を維持します。
  // 通常攻撃の追加分だけを時刻付きで保持し、スキルからは予約しません。
  private normalFollowups: {owner:Knight;at:number;execute:()=>void}[]=[];
  partySelection?: PartySelection;
  // 各階層の出会いを冒険中だけ記録し、再訪時の増殖・職業の重複を防ぎます。
  private recruitEncounters = new Map<string, Knight>();
  // 状態異常は1体・1種類につき1件だけ保持し、ダメージを重複予約しません。
  ailments: Ailment[] = [];
  // 敵の状態と、ルール分析用の記録です。
  slimes: Slime[]; events: BattleEvent[] = [];
  // 攻撃の次回受付時刻と、演出中の方向を保持します。
  attackReady = 0; slashUntil = 0; slashAngle = 0;
  // 重複しない攻撃番号を、この戦闘内で増やします。
  private attackId = 0; private eventId = 0;
  // 各スキルのCDと自己強化の終了時刻は、一時停止中に進めません。
  skillReady = [0, 0, 0]; buffUntil = 0; projectiles: FlyingSlash[] = [];
  // 扇の表示位置と、短い案内・ダメージ文字を保持します。
  fan?: Point & { angle: number; until: number }; combatTexts: CombatText[] = []; private textId = 0;
  // スキルが使えない理由も画面へ伝えます。
  skillMessage = ''; skillMessageUntil = 0;
  // この冒険の履歴は階層をまたいで保持し、再挑戦では新しくなります。
  readonly comments = new CommentFeed();
  // 敵の矢も戦闘時刻で管理し、メニュー停止中は動かしません。
  arrows: EnemyArrow[] = [];
  // 仲間の矢と魔法弾は、発射した人・威力・飛距離を覚えて進めます。
  allyShots: (Point & { ownerId: number; attackId?:number; charged?:boolean; angle: number; damage: number; remaining: number; magic: boolean; dagger?: boolean; radius?: number; homing?: boolean; targetId?: number; ailment?: AilmentKind })[] = [];
  // 範囲攻撃だけを短く予約し、通常攻撃・単発弾には待ち時間を追加しません。
  attackWarnings: AttackWarning[] = []; private warningId = 0;
  // 全員への攻撃強化と持続回復は重複加算せず、終了時刻と回復力を保持します。
  partyAttackUntil = 0; partyRegen?: { until: number; next: number; power: number };
  // 円形魔法とレーザーは短い演出だけを残し、命中を何度も繰り返しません。
  magicAreas: (Point & { radius: number; until: number })[] = []; laserBeams: { from: Point; to: Point; until: number }[] = [];
  // 薬の所持数は階層移動でも保持し、宝箱と落ちた薬は現在の部屋ごとに管理します。
  potionCount: number; weaponCounts: Partial<Record<LootWeaponId,number>> = {}; chests: (Point & { opened: boolean; mimicChance?:number; summoned?:boolean })[] = []; drops: (Point & { id: number; count: number; kind: 'potion' | LootWeaponId })[] = []; private dropId = 0;
  // 所持本数と装備中の武器を分け、初期の剣へ戻せるようにします。
  equippedWeapon: WeaponId = 'starter';
  // 拾ったレジェンドの通知は通常メッセージと別に記録し、同時入手も順に表示します。
  legendAcquisitions: {name:string;count:number;until:number}[]=[];
  // 4秒ずつ順番に表示し、同じ時刻の複数入手で前の通知を消しません。
  private announceLegend(name:string,count:number):void {
    const previous=this.legendAcquisitions.at(-1)?.until??this.elapsed;
    this.legendAcquisitions.push({name,count,until:Math.max(this.elapsed,previous)+4000});
  }

  // 救出前の騎士と仲間になった騎士を、同じ番号で追跡します。
  knights: Knight[] = []; private knightId = 0;
  // 蘇生は対象ごとに1人が5秒続け、人数による加速はさせません。
  revivals: (Point & { target: string; helper: string; progressMs: number })[] = [];
  // 起動済みの像は冒険中ずっと記録し、再入場や撃破で復活させません。
  readonly awakenedStatues=new Set<string>();
  statues:(Point&{key:string;phase:'dormant'|'glowing'|'awakened';renderScale?:number})[]=[];
  private roomIds=new WeakMap<Room,string>();private roomSequence=0;
  // 部屋を識別し、同じ部屋へ戻ったときも像の起動記録を参照します。
  private prepareStatues(room:Room):void {let id=room.roomId??this.roomIds.get(room);if(!id){id='room:'+ ++this.roomSequence;this.roomIds.set(room,id);}this.statues=(room.gargoyles??[]).map(p=>{const key=id+':'+p.statueId;return {...p,key,phase:this.awakenedStatues.has(key)?'awakened' as const:'dormant' as const};});}
  // 出現時刻と敵番号、抽選方法を保持します。テストでは抽選を固定できます。
  private nextSpawn = 0; private slimeId = 0; private random: () => number;
  // 部屋と設定を受け取り、出現位置へキャラを配置します。
  constructor(room: Room, balance: Balance, random: () => number = Math.random) {
    // 外から渡された部屋と設定を、この戦闘に結び付けます。
    this.room = room; this.balance = balance; this.stolen.port.balance=balance; this.stolen.random=()=>this.random(); this.random = random; this.nextSpawn = balance.spawnIntervalSeconds * 1000;
    // 新しい冒険だけ開始個数を配り、部屋の宝箱と薬を配置します。
    this.potionCount = balance.potionStartCount; this.prepareItems(room);this.prepareStatues(room);
    // レベル1・経験値0から開始します。回避や被弾の無敵は開始時にはありません。
    this.player = { ...makeKnight({ ...room.player, job: 'warrior' }, -1, balance), rescued: true, ...room.player, level: 1, experience: 0, hp: balance.playerHp, angle: 0, dodgeUntil: 0, dodgeReady: 0, hurtUntil: 0, dodgeX: 0, dodgeY: 0 };
    // 各敵は独立した番号とHPを持ちます。
    this.slimes = room.slimes.slice(0, balance.maxMonsters).map(point => this.makeSlime(point));
    // 神様は雑魚の上限と別に、Tiledで指定した1体だけを配置します。
    if (room.boss) this.slimes.push({ ...this.makeSlime(room.boss), spawnStats: undefined, hp: balance.bossHp, boss: true });
    // Tiledのknight点は、最初は救出待ちの騎士として配置します。
    this.knights = (room.knights ?? []).map(point => makeKnight(point, this.knightId++, balance));
  }
  // 階層入口の状態を、JSONへ保存できる値だけの新しいデータにします。
  dungeonRoute?:DungeonRoute;
  checkpointProgress(): CheckpointProgress {
    const saveMember = (member: Knight, player = false): SavedMember => ({ job: member.job, level: member.level, experience: member.experience, hp: member.hp, weapon: player ? this.equippedWeapon : member.weapon ?? 'starter', rescued: member.rescued, x: member.x, y: member.y });
    return { ...(this.dungeonRoute?{dungeonRoute:[...this.dungeonRoute] as DungeonRoute}:{}),tutorialSeen: this.tutorialSeen, player: saveMember(this.player, true), members: this.knights.map(member => saveMember(member)), potionCount: this.potionCount, weaponCounts: { ...this.weaponCounts }, stolenKills: { ...this.stolen.kills }, stolenEquipped: this.stolen.equipped, floorReports: this.floorReports.map(report => ({ ...report, totals: { ...report.totals } })), floorStyles: this.floorStyles.map(style => ({ ...style })) };
  }
  // 現在地・敵・宝箱・経過時間を値だけに写します。関数で予約した攻撃や短い弾の演出は含めません。
  liveState(): LiveState {
    const data: LiveState = {
      elapsed: this.elapsed, player: this.player, knights: this.knights, slimes: this.slimes,
      chests: this.chests, drops: this.drops, statues: this.statues, awakenedStatues: [...this.awakenedStatues],
      ailments: this.ailments, events: this.events, combatStyle: this.combatStyle,
      attackReady: this.attackReady, skillReady: this.skillReady, buffUntil: this.buffUntil,
      partyAttackUntil: this.partyAttackUntil, partyRegen: this.partyRegen,
      nextSpawn: this.nextSpawn, slimeId: this.slimeId, knightId: this.knightId, dropId: this.dropId,
      attackId: this.attackId, eventId: this.eventId, floorStartEvent: this.floorStartEvent,
      floorStartTime: this.floorStartTime, floorRecorded: this.floorRecorded, successfulDodgeUntil: this.successfulDodgeUntil,
      finalIntroSeen: this.finalIntroSeen, finalMonologue: this.finalMonologue, guardian: this.guardianEvent,
      stolenReady: this.stolen.ready, stolenSwapReady: this.stolen.swapReady,
      stolenBuffs: this.stolen.buffs.flatMap(buff => { const member = buff.body === this.player ? 'player' : this.knights.includes(buff.body as Knight) ? 'ally:' + (buff.body as Knight).id : undefined; return member ? [{ member, kind: buff.kind, value: buff.value, until: buff.until }] : []; }),
      revivals: this.revivals, comments: this.comments.items,
    };
    // JSONのコピーで、保存待ちのデータが次のフレームの移動に巻き込まれないようにします。
    return JSON.parse(JSON.stringify(data)) as LiveState;
  }
  // 検証した途中状態を明示した項目だけへ戻し、部屋や設定・乱数関数は上書きしません。
  restoreLiveState(data: LiveState): void {
    this.elapsed = data.elapsed; this.player = data.player; this.knights = data.knights; this.slimes = data.slimes;
    this.chests = data.chests; this.drops = data.drops; this.statues = data.statues;
    this.awakenedStatues.clear(); for (const key of data.awakenedStatues) this.awakenedStatues.add(key);
    this.ailments = data.ailments; this.events = data.events; this.combatStyle = data.combatStyle;
    this.attackReady = data.attackReady; this.skillReady = data.skillReady; this.buffUntil = data.buffUntil;
    this.partyAttackUntil = data.partyAttackUntil; this.partyRegen = data.partyRegen;
    this.nextSpawn = data.nextSpawn; this.slimeId = data.slimeId; this.knightId = data.knightId; this.dropId = data.dropId;
    this.attackId = data.attackId; this.eventId = data.eventId; this.floorStartEvent = data.floorStartEvent;
    this.floorStartTime = data.floorStartTime; this.floorRecorded = data.floorRecorded; this.successfulDodgeUntil = data.successfulDodgeUntil;
    this.finalIntroSeen = data.finalIntroSeen; this.finalMonologue = data.finalMonologue;
    // 中ボスの会話と封印解除を保存し、再開で再出現・階段封鎖を起こさないようにします。
    this.guardianEvents.clear();
    if (data.guardian) { const enemy = this.slimes.find(e => e.id === data.guardian!.enemyId) ?? data.guardian.enemy; this.guardianEvents.set(this.room.roomId ?? 'stair-guardian', { ...data.guardian, enemy }); }
    this.stolen.ready = data.stolenReady; this.stolen.swapReady = data.stolenSwapReady;
    this.stolen.buffs = data.stolenBuffs.flatMap(buff => { const body = buff.member === 'player' ? this.player : this.knights.find(m => 'ally:' + m.id === buff.member); return body ? [{ body, kind: buff.kind, value: buff.value, until: buff.until }] : []; });
    this.revivals = data.revivals; this.recruitEncounters.clear();
    this.comments.items.splice(0); for (const comment of data.comments) this.comments.add(comment.text, comment.at, comment.kind, comment.speaker);
    const waiting = this.knights.find(m => !m.rescued); if (waiting && this.room.roomId) this.recruitEncounters.set(this.room.roomId, waiting);
    // マップを後から編集した場合だけ、壁に重なった人物を現在の入口へ避難させます。
    for (const member of [this.player, ...this.knights]) { member.hp = Math.min(member.hp, knightStats(member.level, this.balance, member.job).maxHp); if (!canStand(this.room, member.x, member.y, this.balance.playerRadius)) { member.x = this.room.player.x; member.y = this.room.player.y; } }
  }
  // 検証済みのデータを新しいBattleへだけ適用し、入口からその階層をやり直します。
  restoreCheckpoint(progress: CheckpointProgress): void {
    if (this.elapsed !== 0) throw Error('再開は新しい戦闘で行ってください。');
    this.dungeonRoute=progress.dungeonRoute?[...progress.dungeonRoute]:undefined;
    const b = this.balance, saved = progress.player; this.tutorialSeen = progress.tutorialSeen ?? false;
    // 主人公の位置は現在のTiled入口を使い、編集後の壁の中へ復元しません。
    this.player = { ...makeKnight({ ...this.room.player, job: saved.job }, -1, b), ...this.room.player, level: saved.level, experience: saved.experience, hp: Math.min(saved.hp, knightStats(saved.level, b, saved.job).maxHp), rescued: true, angle: 0, dodgeX: 0, dodgeY: 0 };
    this.partySelection = { player: saved.job, companions: [] }; this.equippedWeapon = saved.weapon;
    // 救出待ちも含めて同じ職業を戻します。マップ編集で位置が塞がった人だけ入口へ寄せます。
    this.knights = progress.members.map((member, id) => ({ ...makeKnight({ x: member.x, y: member.y, job: member.job }, id, b), level: member.level, experience: member.experience, hp: Math.min(member.hp, knightStats(member.level, b, member.job).maxHp), rescued: member.rescued, weapon: member.weapon }));
    for (const member of this.knights) if (!canStand(this.room, member.x, member.y, b.playerRadius)) { member.x = this.room.player.x; member.y = this.room.player.y; }
    this.knightId = this.knights.length; this.recruitEncounters.clear();
    const waiting = this.knights.find(member => !member.rescued); if (waiting && this.room.roomId) this.recruitEncounters.set(this.room.roomId, waiting);
    // 所持品と奪取の討伐数を戻し、既存オブジェクトを読み込みJSONと共有しません。
    this.weaponCounts = { ...progress.weaponCounts }; this.potionCount = Math.min(progress.potionCount, b.potionMaxCount); this.stolen.kills = { ...progress.stolenKills }; this.stolen.equipped = progress.stolenEquipped;
    this.floorReports.push(...progress.floorReports.map(report => ({ ...report, totals: { ...report.totals } }))); this.floorStyles.push(...progress.floorStyles.map(style => ({ ...style })));
    // 味方のレベル復元後に、通常敵の出現時能力とラスボスの傾向を確定します。
    this.slimes = this.room.slimes.slice(0, b.maxMonsters).map(point => this.makeSlime(point));
    if (this.room.boss) this.slimes.push({ ...this.makeSlime(this.room.boss), spawnStats: undefined, hp: b.bossHp, boss: true });
    this.prepareFinalBoss();
  }
  // 新規開始時だけ編成を適用します。不正な指定は既存状態を書き換えません。
  configureParty(selection: PartySelection): void {
    validateParty(selection); if (this.elapsed !== 0) throw Error('編成は冒険の開始時に選んでください。');
    // 操作職の初期能力と、選んだ2人を設定します。元のTiledデータは保持します。
    this.partySelection = { player: selection.player, companions: [...selection.companions] };
    this.player.job = selection.player; this.player.hp = this.stats.maxHp;
    this.knights = selection.companions.map(job => ({ ...makeKnight({ ...this.room.player, job }, this.knightId++, this.balance), rescued: true }));
    // 共通の階層配置処理を使い、左右の安全な床へ並べます。
    this.placeParty();
    this.prepareFinalBoss();
    // 主人公だけの開始では、第1層の救出相手をまだ未加入の状態で配置します。
    if (!selection.companions.length) this.prepareRecruit();
  }
  // 本編の全滅後だけ、現在の成長・所持品・探索結果を失わず入口へ戻します。
  recoverAtEntrance():boolean{
    if(this.result!=='lost'||this.room.echoBoss||!canStand(this.room,this.room.player.x,this.room.player.y,this.balance.playerRadius))return false;
    const party=[this.player,...this.knights.filter(k=>k.rescued)],b=this.balance;
    // 全員の一時効果を消し、継続ダメージで復活直後に再死亡することを防ぎます。
    for(const member of party){this.clearAllyEffects(member);member.hp=Math.max(1,knightStats(member.level,b,member.job).maxHp*b.defeatReviveHpPercent/100);member.hurtUntil=this.elapsed+b.defeatReviveInvincibleMs;member.walking=false;member.slashUntil=0;member.waypoint=undefined;member.navigateAt=this.elapsed;member.wander=undefined;member.targetId=undefined;member.reviveTarget=undefined;}
    this.player.x=this.room.player.x;this.player.y=this.room.player.y;this.placeParty(true);
    // 戦闘中の弾・予兆・短い攻撃表示を消します。敵HP・宝箱・獲得品とCDは戻しません。
    this.arrows=[];this.allyShots=[];this.projectiles=[];this.fan=undefined;this.magicAreas=[];this.laserBeams=[];this.combatTexts=[];this.attackWarnings=[];this.normalFollowups=[];this.revivals=[];this.ailments=[];this.stolen.enterRoom();
    this.buffUntil=0;this.partyAttackUntil=0;this.partyRegen=undefined;this.danceBuffUntil=0;this.slashUntil=0;this.finalMonologue=undefined;
    // 敵の発動待ちも解除し、以前狙っていた場所への遅延攻撃を残しません。
    for(const enemy of this.slimes){enemy.phase='idle';enemy.until=this.elapsed;enemy.machineCombo=undefined;enemy.attackVisualUntil=0;enemy.blast={x:enemy.x,y:enemy.y};if(enemy.finalBoss){enemy.finalBoss.echoBurst=undefined;enemy.finalBoss.waypoint=undefined;enemy.finalBoss.navigateAt=this.elapsed;enemy.finalBoss.pattern=1;}}
    this.result='playing';this.paused=false;this.nextSpawn=Math.max(this.nextSpawn,this.elapsed+b.defeatReviveInvincibleMs);
    this.skillMessage='階層の入口で復活！ 全員HP'+b.defeatReviveHpPercent+'％';this.skillMessageUntil=this.elapsed+3000;this.comments.add(this.skillMessage,this.elapsed,'dialogue','天使');return true;
  }
  // 近い左右を優先し、通れる床がなければ開始位置で待機させます。
  private placeParty(rescuedOnly=false): void {
    const members=this.knights.filter(k=>!rescuedOnly||k.rescued),used: Point[] = [this.player]; for (let i=0;i<members.length;i++) { const member=members[i]; let goal: Point={...this.player}; find: for(let r=1;r<=Math.max(this.room.width,this.room.height);r++) for(const side of [i%2===0?-1:1,i%2===0?1:-1]) for(let y=-r;y<=r;y++) { const point={x:this.player.x+side*r*32,y:this.player.y+y*32}; if(canStand(this.room,point.x,point.y,this.balance.playerRadius)&&lineClear(this.room,this.player,point)&&used.every(other=>Math.hypot(other.x-point.x,other.y-point.y)>=32)){goal=point;break find;} } member.x=goal.x;member.y=goal.y;used.push(goal); }
  }
  // 職業固有の通常攻撃を、マウスの向きへ発動します。
  // 装備による攻撃方式はギャンブラーだけで切り替え、本人の能力値は変えません。
  normalJob(member:Knight):AllyJob {if(member.job!=='gambler')return member.job;const weapon=weaponDefinition(member===this.player?this.equippedWeapon:member.weapon);return !weapon?'gambler':({sword:'warrior',dagger:'thief',bow:'archer',staff:weapon.id==='legend-healing-staff'?'support-mage':'offensive-mage'} as const)[weapon.family];}
  // オーラは生存する救出済みの踊り子だけから選び、重複させません。
  get partySpeedMultiplier():number {return Math.max(1,...this.livingParty().filter(m=>m.point.job==='dancer').map(m=>m.point.level>=this.balance.awakeningLevel?this.balance.dancerAwakeningAuraMultiplier:this.balance.dancerAuraMultiplier));}
  danceBuffUntil=0;
  // 攻撃と防御の舞は同じ有効期限を共有します。
  private danceDefense():number{return this.elapsed<this.danceBuffUntil?this.balance.dancerBuffMultiplier:1;}
  // 操作キャラの通常攻撃を、剣・短剣・矢・魔力弾で同じ攻撃番号へ結び付けます。
  private playerAttackTrace?:number;
  private jobAttack(member: Knight): void {
    const b=this.balance, profile=allyProfile(this.normalJob(member),b); if(this.elapsed<member.attackReady)return;if(member===this.player){this.playerAttackTrace=++this.attackId;this.log({kind:'attack',attackId:this.playerAttackTrace});}
    member.attackReady=this.elapsed+(member.job==='thief'&&this.elapsed<member.hasteUntil?b.thiefHasteAttackCooldownMs:profile.cooldown);member.slashUntil=this.elapsed+220;
    if(member.job==='dancer')this.danceNormal(member,member.angle,this.allyAttack(member)*b.dancerNormalMultiplier);else if(profile.mode==='ranged')this.fireAllyShot(member,member.angle,1,member.job==='archer'&&this.elapsed<member.homingUntil,this.weaponStatus);
    else { const damage=this.normalMeleeDamage(member);this.allyMelee(member,member.angle,damage,undefined,undefined,this.weaponStatus); }
    this.queueNormalFollowups(member,member.angle);this.playerAttackTrace=undefined;
  }
  // 盗賊の2発目とレジェンドの追加セットを、現在の通常攻撃から予約します。
  private queueNormalFollowups(member:Knight,angle:number,warriorPower?:number,critical=false):void {
    // 武器・威力・属性・追尾は攻撃開始時の値を保持し、途中の装備変更を混ぜません。
    // 慈愛の杖は追加攻撃を予約せず、この通常攻撃と対になる回復を1回だけ行います。
    if((member===this.player?this.equippedWeapon:member.weapon)==='legend-healing-staff'){this.legendSupportHeal(member);return;}
    const weapon=member===this.player?this.equippedWeapon:member.weapon,legend=isLegendWeapon(weapon),thief=this.normalJob(member)==='thief',count=(thief?2:1)*(legend?2:1),ranged=allyProfile(this.normalJob(member),this.balance).mode==='ranged',damage=warriorPower??(ranged?this.allyAttack(member):this.normalMeleeDamage(member)),ailment=weaponDefinition(weapon)?.ailment,homing=member.job==='archer'&&this.elapsed<member.homingUntil,delay=thief?this.balance.thiefDoubleHitDelayMs:this.balance.legendRepeatDelayMs;
    // 独立した予約にすることで、高速行動中の連打でも前の追加攻撃を上書きしません。
    const analysisId=this.playerAttackTrace;
    for(let i=1;i<count;i++)this.normalFollowups.push({owner:member,at:this.elapsed+delay*i,execute:()=>{const previousTrace=this.playerAttackTrace;this.playerAttackTrace=analysisId;try{
      // 各発は現在位置から出し、接近・離脱・壁・FFの命中判定を毎回やり直します。
      member.slashUntil=this.elapsed+this.balance.attackVisualMs;
      if(member===this.player){this.slashUntil=member.slashUntil;this.slashAngle=angle;}
      if(ranged)this.fireAllyShot(member,angle,1,homing,ailment,damage);
      else if(member===this.player&&member.job==='warrior'){const id=++this.attackId;this.log({kind:'attack',attackId:id});this.hitFan(this.balance.attackRange,this.balance.attackArc,damage,id,critical,member,angle,ailment);}
      else if(member.job==='dancer')this.danceNormal(member,angle,damage*this.balance.dancerNormalMultiplier);else this.allyMelee(member,angle,damage,undefined,undefined,ailment);
    }finally{this.playerAttackTrace=previousTrace;}}});
  }
  // 停止中は呼ばれず、死亡や階層移動で破棄した攻撃は再生しません。
  private advanceNormalFollowups():void {
    // 実行前に予約から取り除き、同じ攻撃が何度も出ることを防ぎます。
    const ready=this.normalFollowups.filter(hit=>hit.at<=this.elapsed);this.normalFollowups=this.normalFollowups.filter(hit=>hit.at>this.elapsed);
    // 味方が死亡した場合や戦闘終了後は追加攻撃を出しません。
    for(const hit of ready){if(this.finished)break;if(hit.owner.hp>0&&(hit.owner===this.player||this.knights.includes(hit.owner)&&hit.owner.rescued))hit.execute();}
  }
  // 手動スキルは習得・CD・対象を確認し、対象がいない回復でCDを消費しません。
  private useJobSkill(member: Knight, skill: 1|2|3, dodging=false): boolean {
    const b=this.balance,now=this.elapsed,index=skill-1,required=jobMilestones(member.job,b)[index],aim={x:member.x+Math.cos(member.angle)*320,y:member.y+Math.sin(member.angle)*320};
    if(member.hp<=0||dodging||member.level<required||now<member.skillReady[index]) {this.skillMessage=member.level<required?'スキル'+skill+'はLv.'+required+'で解放':'回避中、またはクールダウン中です';this.skillMessageUntil=now+1500;return false;}
    if(member.job==='dancer'||member.job==='gambler')return this.specialJobSkill(member,skill);
    // スナイプは押下で溜め始め、離したときに威力とCDを確定します。
    if(member.job==='archer'&&skill===2){member.snipe??={started:now,homing:now<member.homingUntil};return true;}
    if(member.job==='support-mage'){
      if(skill===1){const target=this.livingParty(false).filter(item=>item.point.hp<item.maxHp&&Math.hypot(item.point.x-member.x,item.point.y-member.y)<=b.supportHealRangeTiles*32&&lineClear(this.room,member,item.point)).sort((a,c)=>a.point.hp/a.maxHp-c.point.hp/c.maxHp)[0];if(!target)return this.noSkillTarget();this.healMember(target.point,target.maxHp,this.healingPower(member)*b.supportHealMultiplier);}
      if(skill===2){if(!this.instantRevive(member))return this.noSkillTarget();return true;}
      if(skill===3)this.partyRegen={until:now+b.supportRegenDurationSeconds*1000,next:now+b.supportRegenIntervalMs,power:knightStats(member.level,b,member.job).healing*b.supportRegenHealMultiplier};
    }
    // 範囲攻撃の照準は構えた瞬間に固定し、既存と同じ予兆を表示します。
    if(member.job==='offensive-mage'){if(skill===2)this.partyAttackUntil=now+b.mageAttackBuffDurationSeconds*1000;else {const point=member.id===-1?this.manualAim:aim,center={...point,id:-999,hp:1,phase:'idle' as const,until:0,blast:point,flashUntil:0};this.queueAreaAttack(member.id===-1?'player':member.id,member,center,this.ffShape(member,skill===1?'area':'laser'),()=>skill===1?this.castMagicArea(member,center):this.castLaser(member,center));}}
    if(member.job==='knight'){if(skill===1){const direction=member.angle;this.queueAreaAttack(member.id===-1?'player':member.id,member,aim,this.ffShape(member,'charge'),()=>{member.charge={angle:direction,remaining:b.knightChargeRangeTiles*32,hits:[]};});}if(skill===2){member.guardUntil=now+b.knightGuardDurationSeconds*1000;member.regenNext=now+b.knightRegenIntervalMs;}if(skill===3)member.counterUntil=now+b.knightCounterDurationSeconds*1000;}
    if(member.job==='thief'){if(skill===1)member.hasteUntil=now+b.thiefHasteDurationSeconds*1000;if(skill===2)member.stealthUntil=now+b.thiefStealthDurationSeconds*1000;if(skill===3)member.stealUntil=now+b.thiefStealDurationSeconds*1000;}
    if(member.job==='archer'){if(skill===1){const angle=member.angle,homing=now<member.homingUntil;this.queueAreaAttack(member.id===-1?'player':member.id,member,aim,this.ffShape(member,'multi'),()=>{for(let i=0;i<b.archerMultiCount;i++)this.fireAllyShot(member,angle+(b.archerMultiCount===1?0:i/(b.archerMultiCount-1)-.5)*b.archerMultiArcDegrees*Math.PI/180,b.archerMultiMultiplier,homing);});}if(skill===3)member.homingUntil=now+b.archerHomingDurationSeconds*1000;}
    member.skillReady[index]=now+jobCooldowns(member.job,b)[index];return true;
  }
  // 踊り子の円は術者本人を除外し、壁の向こうへ届かせず、FFは通常どおり発生します。
  // 通常攻撃は前方の扇だけへ当て、第三スキルの全周攻撃とは別にします。
  private danceNormal(member:Knight,angle:number,power:number):void {
    // 体の後ろにいる味方を巻き込まず、前方へ重なった味方へのFFは従来どおり判定します。
    this.allyMelee(member,angle,power,this.balance.dancerRange,this.balance.dancerNormalArcDegrees,weaponDefinition(member===this.player?this.equippedWeapon:member.weapon)?.ailment);
    // 操作中の踊り子にも、実際の攻撃方向に沿った扇の表示を渡します。
    if(member===this.player){this.slashUntil=member.slashUntil;this.slashAngle=angle;}
  }
  private danceCircle(member:Knight,radius:number,power:number):void {this.magicAreas.push({...member,radius,until:this.elapsed+250});this.allyMelee(member,member.angle,power,radius,360,weaponDefinition(member===this.player?this.equippedWeapon:member.weapon)?.ailment);}
  // 回転中も壁判定を使い、停止時間はゲームの時計だけで数えます。
  private advanceDance(member:Knight,dt:number):void {const dance=member.dance;if(!dance)return;if(member.hp<=0||this.elapsed>=dance.until){member.dance=undefined;return;}this.move(member,Math.cos(dance.angle)*this.balance.dancerSpinSpeed*dt/1000,Math.sin(dance.angle)*this.balance.dancerSpinSpeed*dt/1000,this.balance.playerRadius);member.walking=true;if(this.elapsed>=dance.next){dance.next+=this.balance.dancerSpinIntervalMs;this.danceCircle(member,this.balance.dancerSpinRadius,this.allyAttack(member)*this.balance.dancerSpinMultiplier);}}
  // 生存する勝負師がいれば、宝箱の確率だけを覚醒後へ切り替えます。
  private get gamblerLuck():0|1|2 {const members=this.livingParty().filter(m=>m.point.job==='gambler');return members.some(m=>m.point.level>=this.balance.awakeningLevel)?2:members.length?1:0;}
  // 覚醒した勝負師はパーティーのクリティカル・薬ドロップ・武器属性成功率も改善します。
  private goodChance(percent:number):number{return Math.min(100,percent*(this.gamblerLuck===2?this.balance.gamblerAwakeningLuckMultiplier:1));}
  // 戦士の固有効果は確率へ加算します。勝負師の効果を含めても100％を超えません。
  get warriorCriticalChance():number{return this.goodChance(this.balance.criticalChancePercent+this.balance.warriorCriticalBonusPercent);}
  get gamblerMimicChance():number{return this.gamblerLuck?this.balance.gamblerMimicPercent*(this.gamblerLuck===2?.5:1):this.balance.mimicChestPercent;}
  get chestBalance():Balance {const b=this.balance;if(!this.gamblerLuck)return b;const legend=this.gamblerLuck===2?b.gamblerAwakeningLegendPercent:b.gamblerLegendPercent,total=b.chestRarePercent+b.chestEpicPercent,rareShare=total>0?b.chestRarePercent/total:50/93;return {...b,chestLegendPercent:legend,chestRarePercent:(100-legend)*rareShare,chestEpicPercent:(100-legend)*(1-rareShare)};}
  // 新職の技は操作キャラと仲間で同じ条件・抽選・CDを使います。
  private specialJobSkill(member:Knight,skill:1|2|3):boolean {const b=this.balance,now=this.elapsed,awakened=member.level>=b.awakeningLevel,target=this.slimes.filter(e=>e.hp>0&&Math.hypot(e.x-member.x,e.y-member.y)<=b.knightDetectionTiles*32&&lineClear(this.room,member,e)).sort((a,c)=>Math.hypot(a.x-member.x,a.y-member.y)-Math.hypot(c.x-member.x,c.y-member.y))[0];
    if(member.job==='dancer'){
      // ヒールは傷ついた生存者1人へ向け、全快ならCDを消費しません。
      if(skill===1){const friend=this.livingParty(false).filter(m=>m.point.hp<m.maxHp&&Math.hypot(m.point.x-member.x,m.point.y-member.y)<=b.supportHealRangeTiles*32&&lineClear(this.room,member,m.point)).sort((a,c)=>a.point.hp/a.maxHp-c.point.hp/c.maxHp)[0];if(!friend)return false;this.healMember(friend.point,friend.maxHp,this.healingPower(member));}
      if(skill===2)this.danceBuffUntil=now+b.dancerBuffDurationSeconds*1000;
      // 範囲の構えを見せてから、向きを固定してゆっくり前進します。
      if(skill===3){if(!target)return false;const angle=member===this.player?member.angle:Math.atan2(target.y-member.y,target.x-member.x),shape={...this.ffShape(member,'melee'),range:b.dancerSpinRadius,arc:360};this.queueAreaAttack(member===this.player?'player':member.id,member,member,shape,()=>{member.dance={angle,until:this.elapsed+b.dancerSpinDurationSeconds*1000,next:this.elapsed};});}
    }else{
      if(skill===1){if(this.random()*100<(awakened?b.gamblerAwakeningHealPercent:b.gamblerHealPercent)){const power=Math.max(1,Math.min(...this.livingParty().map(m=>m.maxHp))*b.gamblerRegenHpPercent/100);this.partyRegen={until:now+b.gamblerRegenDurationSeconds*1000,next:now+b.supportRegenIntervalMs,power};this.comments.add('運命の賽：全員に持続回復！',now);}else{for(const m of this.livingParty())this.applyStatus(m.point===this.player?{kind:'player'}:{kind:'ally',id:m.point.id},'poison',member===this.player?{kind:'player'}:{kind:'ally',id:member.id});this.comments.add('運命の賽：全員に毒……！',now);}}
      // 周囲の空いた床を探し、見つからなければ不発にします。宝箱の無限放置も上限10個で防ぎます。
      if(skill===2){if(this.chests.filter(c=>c.summoned&&!c.opened).length>=10)return false;let spot:Point|undefined;for(const radius of [48,80,112])for(let i=0;i<8&&!spot;i++){const point={x:member.x+Math.cos(i*Math.PI/4)*radius,y:member.y+Math.sin(i*Math.PI/4)*radius};if(canStand(this.room,point.x,point.y,16)&&lineClear(this.room,member,point)&&[...this.chests.filter(c=>!c.opened),...this.slimes.filter(e=>e.hp>0),...this.knights,this.player].every(p=>Math.hypot(p.x-point.x,p.y-point.y)>=32))spot=point;}if(!spot)return false;this.chests.push({...spot,opened:false,summoned:true,mimicChance:b.gamblerSummonMimicPercent*(awakened?.5:1)});this.comments.add('宝箱を召喚！ ミミックに注意！',now);}
      // ボスは即死させず、成功時だけ最大HPの設定割合を削ります。
      if(skill===3){if(!target)return false;const success=this.random()*100<(awakened?b.gamblerAwakeningExecutePercent:b.gamblerExecutePercent);if(success)this.hit(target,target.finalBoss||target.guardian||target.boss?enemyMaxHp(target,b)*b.gamblerBossDamagePercent/100:target.hp,0,false,member===this.player?'player':'knight',true);this.comments.add(success?'大勝負：大当たり！':'大勝負：はずれ……',now);}
    }
    member.skillReady[skill-1]=now+jobCooldowns(member.job,b)[skill-1];return true;
  }
  // 回復対象がいないときは、失敗理由だけを短く表示します。
  private noSkillTarget(): false {this.skillMessage='対象がいません';this.skillMessageUntil=this.elapsed+1500;return false;}
  // 円形魔法はカーソル位置を使い、発動待ちの途中では照準を追尾しません。
  private manualAim: Point={x:0,y:0};
  // チャージ中だけ、実際の発射計算と同じ時間・倍率・威力を画面へ返します。
  get playerSnipeCharge() {const p=this.player;return p.hp>0&&p.snipe?snipeCharge(p.snipe.started,this.elapsed,this.allyAttack(p),this.balance):undefined;}
  // スナイプは上限なしの溜め倍率を使い、溜め中に得た追尾を保持します。
  private releaseSnipe(): void {const p=this.player,charge=p.snipe;if(!charge)return;this.fireAllyShot(p,p.angle,snipeCharge(charge.started,this.elapsed,this.allyAttack(p),this.balance).multiplier,charge.homing,undefined,undefined,true);p.snipe=undefined;p.skillReady[1]=this.elapsed+this.balance.archerSkill2CooldownSeconds*1000;}
  // 階層移動ではキャラの成長・HP・CD・自己強化・経過時間を引き継ぎます。
  enterRoom(room: Room): void {
    // 前の階層を確定してから、新しい階層の計測開始点を置きます。
    this.completeFloor();this.floorStartEvent=this.events.length;this.floorStartTime=this.elapsed;this.floorRecorded=false;this.combatStyle=emptyStyle();
    // 移動先のTiledで決めたplayer点へ、足元だけを移します。
    this.ailments=this.ailments.filter(effect=>effect.target.kind!=='enemy'&&(effect.target.kind==='player'||effect.target.kind==='ally'&&(effect.target.id===-1||this.knights.some(member=>statusKey(effect.target)==='ally:'+member.id&&member.rescued))));
    this.normalFollowups=[]; this.room = room; this.prepareStatues(room); this.player.x = room.player.x; this.player.y = room.player.y; this.player.dance=undefined; this.player.dodgeUntil = this.elapsed; this.player.dodgeX = 0; this.player.dodgeY = 0;
    // 新しい階層の敵を配置し、古い階層の斬撃や予兆を持ち込みません。
    this.slimes = room.slimes.slice(0, this.balance.maxMonsters).map(point => this.makeSlime(point)); this.projectiles = []; this.fan = undefined; this.combatTexts = []; this.slashUntil = 0;
    // ボス会場へ到着した時点で、神様のHPと行動を初期化します。
    if (room.boss) this.slimes.push({ ...this.makeSlime(room.boss), spawnStats: undefined, hp: this.balance.bossHp, boss: true });
    // 再訪時は同じ守護者を復元し、倒した相手は再出現させません。
    const guardian=this.guardianEvent;if(guardian?.phase==='fighting')this.slimes.push(guardian.enemy);
    // 次の自然出現は、到着から設定した間隔を待ちます。
    this.nextSpawn = this.elapsed + this.balance.spawnIntervalSeconds * 1000; this.paused = false;
    // 前の階層から飛んできた矢は持ち込みません。
    this.stolen.enterRoom(); this.arrows = []; this.allyShots = []; this.magicAreas = []; this.laserBeams = []; this.attackWarnings = [];
    // 薬の所持数は残したまま、到着先に置かれた物を準備します。
    this.prepareItems(room);
    // 救出済みの仲間だけを次の階層へ連れて行き、未救出の騎士は元の部屋へ残します。
    this.knights = this.knights.filter(knight => knight.rescued);
    // 到着先の壁のない場所へ配置し、HPや死亡状態はそのまま保持します。
    const used: Point[] = [room.player]; for (const knight of this.knights) { let spot = { ...room.player }; find: for (let radius = 1; radius <= Math.max(room.width, room.height); radius++) for (let y = -radius; y <= radius; y++) for (let x = -radius; x <= radius; x++) { const point = { x: (Math.floor(room.player.x / 32) + x) * 32 + 16, y: (Math.floor(room.player.y / 32) + y) * 32 + 16 }; if (canStand(room, point.x, point.y, this.balance.playerRadius) && lineClear(room, room.player, point) && used.every(other => Math.hypot(other.x - point.x, other.y - point.y) >= 34)) { spot = point; break find; } } knight.x = spot.x; knight.y = spot.y; knight.walking = false; knight.charge = undefined; knight.doubleHit = undefined; knight.snipe = undefined; knight.ffMove = undefined; knight.safetyWaitUntil = 0; knight.warningMove = undefined; knight.escapingUntil = 0; knight.wander = undefined; knight.waypoint = undefined; knight.navigateAt = 0; used.push(spot); }
    // 次の部屋で新しく救出できる騎士も追加します。
    this.knights.push(...(this.partySelection ? [] : room.knights ?? []).map(point => makeKnight(point, this.knightId++, this.balance)));
    // 主人公のみで開始した冒険では、対象の階層に救出相手を1人配置します。
    if (this.partySelection && !this.partySelection.companions.length) this.prepareRecruit();
    // 入場直後の描画から、3層の集計とパーティーLvを反映したボスを表示します。
    this.prepareFinalBoss();
    // 階層を越えて途中の蘇生時間は持ち越しません。
    this.revivals = [];
  }
  // 既存戦闘のダメージ・反射・回復へ接続し、奪取だけ別ルールになるのを防ぎます。
  readonly stolen=new StolenSystem({balance:undefined as unknown as Balance,now:()=>this.elapsed,self:()=>({key:'player',body:this.player,maxHp:this.stats.maxHp,radius:this.balance.playerRadius}),members:()=>this.livingParty(false).map(p=>({key:p.point===this.player?'player':'ally:'+p.point.id,body:p.point,maxHp:p.maxHp,radius:this.balance.playerRadius})),enemies:()=>this.slimes.filter(e=>e.hp>0).map(e=>({key:'enemy:'+e.id,body:e,maxHp:enemyMaxHp(e,this.balance),radius:this.enemyHitRadius(e)})),attack:()=>this.stats.attack,clear:(a,b)=>canStand(this.room,b.x,b.y,2)&&lineClear(this.room,a,b),move:(body,dx,dy)=>this.move(body,dx,dy,this.balance.playerRadius),hit:(target,power)=>{const before=target.body.hp;if(target.key.startsWith('enemy:'))this.hit(target.body as Slime,power,0,false);else this.hurtKnight(target.body as Knight,power,true,{kind:'player'});return before-target.body.hp;},heal:(target,amount)=>this.healMember(target.body as Knight,target.maxHp,amount),ailment:(target,kind)=>this.applyStatus(this.stolenTarget(target),kind,{kind:'player'}),slow:(target,percent,duration)=>this.applySlow(this.stolenTarget(target),{kind:'player'},percent,duration),warn:(origin,target,skill,execute)=>this.queueAreaAttack('player',origin,target,{kind:skill.mode==='fan'||skill.mode==='combo'?'melee':'area',range:skill.range*32,radius:skill.range*32,arc:skill.arc,friendRadius:this.balance.playerRadius,enemyRadius:this.balance.slimeRadius,margin:0},execute),notice:text=>this.comments.add(text,this.elapsed,'dialogue','天使')});
  // 対象名を、既存の状態異常・カウンターの識別子へ変換します。
  private stolenTarget(target:StolenTarget):AttackSource{return target.key==='player'?{kind:'player'}:{kind:target.key.startsWith('enemy:')?'enemy':'ally',id:Number(target.key.split(':')[1])};}
  get stolenHealKills(){return this.stolen.kills.heal??0;} set stolenHealKills(value:number){this.stolen.kills.heal=value;}
  get stolenHealLevel(){return this.stolen.level('heal');}
  get stolenEquipped(){return this.stolen.equipped;} set stolenEquipped(value:string|undefined){this.stolen.equipped=value;}
  get stolenHealReady(){return this.stolen.ready.heal??0;} set stolenHealReady(value:number){this.stolen.ready.heal=value;}
  get stolenSwapReady(){return this.stolen.swapReady;} set stolenSwapReady(value:number){this.stolen.swapReady=value;}
  get stolenReady(){return this.stolen.readyAt;}
  // 装備変更は生存中の停止メニューだけで受け付け、元のCDを残します。
  equipStolenSkill(skill:string|undefined):boolean {return this.paused&&this.result==='playing'&&this.player.hp>0?this.stolen.equip(skill):false;}
  // 召喚敵・敵同士・イベントボスを除き、同じ技の討伐数を合算します。
  private recordStolenKill(enemy:Slime,source:string):void {if(source==='enemy'||enemy.summonOwnerId!==undefined||enemy.boss||enemy.guardian||enemy.finalBoss)return;const kind=enemy.species??enemy.beast??(enemy.skeleton?(enemy.variant==='poison'?'poison-skeleton':enemy.variant==='fire'?'fire-skeleton':'skeleton'):enemy.variant==='heal'?'heal-slime':enemy.variant==='poison'?'poison-slime':enemy.variant==='fire'?'fire-slime':'slime');this.stolen.record(kind);}
  // 操作キャラの各階層の記録を保存し、同じ降りる操作で二重に数えません。
  readonly floorReports:FloorReport[]=[];private floorStartEvent=0;private floorStartTime=0;private floorRecorded=false;private successfulDodgeUntil=-1;
  get floorTotals(){return summarizeCombat(this.events.slice(this.floorStartEvent),this.elapsed-this.floorStartTime);}
  get explorationTotals(){return combineTotals(this.floorReports.filter(report=>report.floor>=1&&report.floor<=3));}
  completeFloor():FloorReport|undefined {const floor=this.room.analysisFloor;if(!floor||floor>3||this.floorRecorded)return;this.floorStyles.push({...this.combatStyle});const totals=this.floorTotals,report={floor,totals,advice:floorAdvice(totals,this.balance)};this.floorRecorded=true;this.floorReports.push(report);this.comments.add('第'+floor+'層を振り返ると……'+report.advice,this.elapsed,'dialogue','天使');return report;}
  // 階層別の距離記録は探索の終わりに一度だけ保存します。
  readonly floorStyles:CombatStyle[]=[];combatStyle:CombatStyle=emptyStyle();
  private recordCombatStyle(dt:number,before:Point):void {if(this.player.hp<=0||this.finished)return;const visible=this.slimes.filter(e=>e.hp>0&&lineClear(this.room,this.player,e)),distance=Math.min(Infinity,...visible.map(e=>Math.hypot(e.x-this.player.x,e.y-this.player.y)/32));if(distance>this.balance.finalBossObserveTiles)return;const style=this.combatStyle;style.observedMs+=dt;if(distance<=this.balance.finalBossNearTiles)style.nearMs+=dt;if(distance>=this.balance.finalBossFarTiles)style.farMs+=dt;if(Math.hypot(this.player.x-before.x,this.player.y-before.y)<.1)style.stillMs+=dt;}
  // 合計レベルと3層分の傾向を、ボス入場後に一度だけ取り込みます。
  private prepareFinalBoss():void {if(!this.room.adaptiveBoss)return;const boss=this.slimes.find(enemy=>enemy.boss);if(!boss||boss.finalBoss)return;const total=this.player.level+this.knights.filter(k=>k.rescued).reduce((sum,k)=>sum+k.level,0),power=finalBossPower(total,this.balance),tendency=adaptiveBossTendency(this.explorationTotals,this.balance,this.normalJob(this.player),combineStyles(this.floorStyles));boss.hp=power.maxHp;boss.finalBoss={introComplete:this.finalIntroSeen,power,form:1,pattern:nextAdaptivePattern(tendency.weights,this.random,undefined,0,this.balance),tendency,navigateAt:0,recordStart:this.events.length,repeatCount:0};boss.renderScale=this.balance.finalBossRenderScale;}
  // 冒険中に対話を完了した印を保持し、再訪で同じ対話を繰り返しません。
  private finalIntroSeen=false;private finalMonologue?:{line:number;elapsed:number};
  get finalIntroPending():boolean{return !!this.slimes.find(e=>e.finalBoss&&!e.finalBoss.introComplete);}
  completeFinalIntro():void {if(!this.finalIntroPending)return;this.finalIntroSeen=true;for(const enemy of this.slimes)if(enemy.finalBoss)enemy.finalBoss.introComplete=true;}
  get finalBossTalking():boolean{return !!this.finalMonologue&&!!this.room.adaptiveBoss;}
  get finalBossLine(){return this.finalBossTalking?{...finalConfrontation.transform[this.finalMonologue!.line],elapsedMs:this.finalMonologue!.elapsed,pending:this.finalMonologue!.elapsed<cueDelay(finalConfrontation.transform[this.finalMonologue!.line])}:undefined;}
  // 一時停止や非表示中はstepの入口で止め、戦闘時計は進めず独白だけを自動再生します。
  private advanceFinalMonologue(delta:number):void {const state=this.finalMonologue;if(!state)return;state.elapsed+=Math.min(50,Math.max(0,delta));if(state.elapsed<cueTotalMs(finalConfrontation.transform[state.line]))return;state.elapsed=0;state.line++;if(state.line>=finalConfrontation.transform.length)this.finalMonologue=undefined;}
  // 裏ボスの1波分を発射します。発射前に上限を確かめ、他の敵の弾は消しません。
  private fireEchoWave(enemy:Slime,kind:EchoVolley,angle:number,wave:number,origin:Point=enemy):void {
    const state=enemy.finalBoss!,b=this.balance,available=Math.max(0,afterstorySettings.maxActiveProjectiles-this.arrows.filter(a=>a.ownerId===enemy.id).length),angles=echoVolleyAngles(kind,angle,b.finalBossProjectileCount,wave).slice(0,available),power=finalBossStats(state,b).damage*b.finalBossShotMultiplier;
    for(const direction of angles)this.arrows.push({x:origin.x,y:origin.y,angle:direction,remaining:b.finalBossProjectileRangeTiles*32,ownerId:enemy.id,damage:power,speed:b.finalBossProjectileSpeed,magic:true});
  }
  // 仲間は攻撃中だけ結界へ退避します。主人公が倒れたら帰還し、蘇生を試みます。
  get echoDuel(){return this.room.echoBoss?this.slimes.find(e=>e.hp>0&&e.finalBoss)?.finalBoss?.duel:undefined;}
  get echoCompanionsSheltered():boolean{return duelRules.companionShelter&&!!this.room.echoBoss&&this.player.hp>0&&this.result==='playing'&&this.echoDuel?.phase!=='opening';}
  get echoDuelMessage():string{const d=this.echoDuel;if(!d)return '';if(d.phase==='approach')return '紫の戦場へ入ろう。攻撃中は回避、守りが解けたら反撃！';if(this.player.hp<=0)return '主人公が戦闘不能！ 仲間が回避しながら蘇生を試みています';if(d.phase==='opening')return '反撃チャンス！ あと'+Math.max(0,Math.ceil((d.until-this.elapsed)/1000))+'秒 — 攻撃・回復しよう';return duelNames[d.cycle%duelNames.length]+(d.phase==='warning'?'：構えを見て、安全な場所へ！':d.cycle%duelNames.length===4?'：緑の円についていこう！':'：光線の間・弾の隙間へ。衝撃波はSpace！');}
  // 攻撃の段階が変わったら、前の弾や予約を消し、安全な反撃時間を確保します。
  private clearEchoAttacks(enemy:Slime):void{enemy.finalBoss!.echoBurst=undefined;this.arrows=this.arrows.filter(a=>a.ownerId!==enemy.id);}
  private advanceEchoDuel(enemy:Slime):void{
    const state=enemy.finalBoss!;
    if(!state.duel){state.duel=createEchoDuel(this.room,enemy,this.elapsed);this.clearEchoAttacks(enemy);for(const member of [this.player,...this.knights])clearEchoWounds(member);}
    const d=state.duel;
    // 狭く編集された戦場では到達不能な安全円を出さず、入場前に説明します。
    if(d.radius<160){this.skillMessage='ボスの周囲に半径5マス以上の広い床を用意してください';this.skillMessageUntil=this.elapsed+1000;return;}
    if(d.phase==='approach'){enemy.phase='idle';if(this.player.hp>0&&Math.hypot(this.player.x-d.center.x,this.player.y-d.center.y)<=d.radius-32){beginEchoCycle(d,this.player,this.elapsed);}return;}
    // 主人公が倒れても攻撃の時計は止めず、帰還した仲間が危険の中で蘇生を試みます。
    if(this.elapsed>=d.until){
      if(d.phase==='warning'){d.phase='attack';d.started=d.until;d.until=d.started+duelRules.attackMs;}
      else if(d.phase==='attack'){d.phase='opening';d.started=d.until;d.until=d.started+duelRules.openingMs;this.clearEchoAttacks(enemy);this.comments.add('今です！ 影の守りがほどけました。みんな、一緒に！',this.elapsed,'dialogue','天使');}
      else {d.cycle++;beginEchoCycle(d,this.player,this.elapsed);this.clearEchoAttacks(enemy);}
    }
    enemy.phase=d.phase==='opening'?'recover':'warning';enemy.until=d.until;
    // 今の位置を予告として保存し、歩いて離れれば爆発時には当たりません。
    recordEchoMarks(d,this.elapsed,this.livingParty().map(member=>member.point));
    // 命中は見える図形だけで決め、同時の複数図形でも既存の被弾無敵で一撃にまとめます。
    for(const {point} of this.livingParty()){if(this.finished)break;if(echoDuelDanger(d,this.elapsed,point,this.balance.playerRadius))this.enemyContact(point===this.player?{kind:'player'}:{kind:'ally',id:point.id},1,enemy.id,undefined,false,true);}
  }
  // 黒い人影と神の姿は同じHPを使い、近接・遠距離・範囲を重み付き抽選します。
  private advanceFinalBoss(enemy:Slime,target:Point,dt:number):void {
    if(this.room.echoBoss){this.advanceEchoDuel(enemy);return;}
    const state=enemy.finalBoss!,b=this.balance,stats=finalBossStats(state,b),mode=state.pattern,range=(mode===0?b.finalBossMeleeRadiusTiles:mode===3?b.finalBossCloseRadiusTiles:mode===4?Infinity:18)*32;
    // 影は姿を変えず、HPが減るにつれて手数を増やします。予兆の最低600msは維持します。
    if(this.room.echoBoss)stats.tempo*=enemy.hp<=state.power.maxHp*afterstorySettings.phase3HpPercent/100?afterstorySettings.phase3Tempo:enemy.hp<=state.power.maxHp*afterstorySettings.phase2HpPercent/100?afterstorySettings.phase2Tempo:1;
    // 予告済みの時間差弾幕は休憩や次の予兆の間も続きます。一時停止・死亡・戦闘終了時には呼び出されません。
    const burst=state.echoBurst;if(this.room.echoBoss&&burst){while(burst.wave<afterstorySettings.burstWaves&&this.elapsed>=burst.nextAt){this.fireEchoWave(enemy,burst.kind,burst.angle,burst.wave,burst);burst.wave++;burst.nextAt+=burst.interval;}if(burst.wave>=afterstorySettings.burstWaves)state.echoBurst=undefined;}
    // 休憩を終えた時点で次の予兆へ進み、攻撃途中に方式を変えません。
    if(enemy.phase==='recover'){if(this.elapsed<enemy.until)return;enemy.phase='chase';}
    if(enemy.phase==='warning'){
      if(this.elapsed<enemy.until)return;
      // 弾幕は従来の扇。足元攻撃はボス中心へ固定して強く叩きます。
      if(mode===1){if(this.room.echoBoss){const kind=state.echoVolley??0,angle=enemy.attackAngle??0,interval=afterstorySettings.burstIntervalMs/stats.tempo;this.fireEchoWave(enemy,kind,angle,0);if(afterstorySettings.burstWaves>1)state.echoBurst={kind,x:enemy.x,y:enemy.y,angle,wave:1,nextAt:this.elapsed+interval,interval};}else{const count=b.finalBossProjectileCount+(state.form===2?b.finalBossPhase2ExtraShots:0);for(let i=0;i<count;i++)this.arrows.push({x:enemy.x,y:enemy.y,angle:(enemy.attackAngle??0)+(i-(count-1)/2)*.18,remaining:b.finalBossProjectileRangeTiles*32,ownerId:enemy.id,damage:stats.damage*b.finalBossShotMultiplier,speed:b.finalBossProjectileSpeed,magic:true});}}
      // 全域攻撃は安全円の外側だけに一度命中。回避・防御・FFも共通入口を使います。
      else if(mode===4){for(const member of this.livingParty())if(!insideBossSanctuary(enemy.blast,member.point,b))this.enemyContact(member.point===this.player?{kind:'player'}:{kind:'ally',id:member.point.id},stats.damage*b.finalBossSanctuaryMultiplier,enemy.id);}
      else this.enemyArea(enemy,(mode===0?b.finalBossMeleeRadiusTiles:mode===3?b.finalBossCloseRadiusTiles:b.finalBossAreaRadiusTiles)*32,stats.damage*(mode===0?b.finalBossMeleeMultiplier:mode===3?b.finalBossCloseMultiplier:b.finalBossAreaMultiplier));
      enemy.attackVisualUntil=this.elapsed+300;enemy.phase='recover';enemy.until=this.elapsed+b.finalBossRecoveryMs/stats.tempo;
      // 三層の記録に今回の戦闘を足し、変えた戦い方にも次の攻撃から追従します。
      const current=summarizeCombat(this.events.slice(state.recordStart),this.elapsed),totals=combineTotals([{floor:0,advice:'',totals:this.explorationTotals},{floor:0,advice:'',totals:current}]);state.tendency=adaptiveBossTendency(totals,b,this.normalJob(this.player),this.combatStyle.observedMs>=b.finalBossStyleMinSeconds*1000?this.combatStyle:combineStyles([...this.floorStyles,this.combatStyle]));
      state.repeatCount=state.previousPattern===mode?state.repeatCount+1:1;state.previousPattern=mode;state.pattern=this.room.echoBoss&&afterstorySettings.barrageAfterOtherAttack&&mode!==1?1:nextAdaptivePattern(state.tendency.weights,this.random,mode,state.repeatCount,b);return;
    }
    const distance=Math.hypot(target.x-enemy.x,target.y-enemy.y);
    // 安全円へ移動する時間を、現在の全生存メンバーの速度から計算します。
    if(mode===4){const radius=b.finalBossSafeRadiusTiles*32,travel=this.livingParty().map(({point})=>{const speed=jobSpeed(point.job,point.level,this.elapsed,point.hasteUntil,b)*this.partySpeedMultiplier*this.stolen.multiplier(point,'speed')*(this.elapsed<(point.slowUntil??0)?1-(point.slowPercent??b.spiderSlowPercent)/100:1),safe={x:enemy.x+(point.x-enemy.x)*Math.min(1,(radius-24)/Math.max(1,Math.hypot(point.x-enemy.x,point.y-enemy.y))),y:enemy.y+(point.y-enemy.y)*Math.min(1,(radius-24)/Math.max(1,Math.hypot(point.x-enemy.x,point.y-enemy.y)))};return !canStand(this.room,safe.x,safe.y,b.playerRadius)||!lineClear(this.room,point,safe)?Infinity:Math.max(0,Math.hypot(point.x-enemy.x,point.y-enemy.y)-radius+24)/Math.max(1,speed)*1000;});const warning=Math.max(b.finalBossWarningMs,...travel)+b.finalBossSafeReactionMs;
      // 壁や極端な距離で円へ到達できない時は、避けられる弾幕へ切り替えます。
      if(warning>b.finalBossSafeMaxWarningMs){state.pattern=1;return;}enemy.phase='warning';enemy.blast={x:enemy.x,y:enemy.y};enemy.until=this.elapsed+warning;return;
    }
    // 狙いと円の位置は予兆開始時に固定し、発動直前に追尾させません。
    if(distance<=range&&lineClear(this.room,enemy,target)){if(this.room.echoBoss&&mode===1)state.echoVolley=((state.echoVolley===undefined?2:state.echoVolley)+1)%3 as EchoVolley;enemy.phase='warning';enemy.blast=mode===2?{x:target.x,y:target.y}:{x:enemy.x,y:enemy.y};enemy.attackAngle=Math.atan2(target.y-enemy.y,target.x-enemy.x);enemy.until=this.elapsed+Math.max(this.room.echoBoss?afterstorySettings.minimumWarningMs:600,(mode===3?b.finalBossCloseWarningMs:b.finalBossWarningMs)/stats.tempo);return;}
    // 射程外では従来の経路探索で接近し、障害物をすり抜けません。
    if(this.elapsed>=state.navigateAt){state.waypoint=waypoint(this.room,enemy,target,b.slimeRadius);state.navigateAt=this.elapsed+500;}const goal=lineClear(this.room,enemy,target)?target:state.waypoint;if(goal){const dx=goal.x-enemy.x,dy=goal.y-enemy.y,d=Math.hypot(dx,dy);if(d>1)this.move(enemy,dx/d*stats.speed*dt/1000,dy/d*stats.speed*dt/1000,b.slimeRadius);}
  }

  // 部屋ごとに守護者の実体と討伐状態を保存し、再訪・多重接近で増殖させません。
  private guardianEvents=new Map<string,GuardianEvent & {enemy:Slime}>();
  get guardianEvent(){return this.guardianEvents.get(this.room.roomId??'stair-guardian');}
  get guardianTalking():boolean{return this.guardianEvent?.phase==='talking';}
  // 中ボスが出る前から、天使の締めの言葉が終わるまで階段を封鎖します。
  get stairsUnlocked():boolean{return !this.room.stairGuardian||this.guardianEvent?.phase==='complete';}
  // 名前は保存された中ボスの種類から決め、再開時も同じ相手を表示します。
  get guardianName():string{return guardianDisplayName(this.guardianEvent?.enemy.species);}
  get guardianLine(){const event=this.guardianEvent;return event?.phase==='talking'?{...guardianStory.lines[event.line],text:guardianStory.lines[event.line].text.replaceAll('{boss}',this.guardianName),elapsedMs:event.lineElapsed,pending:event.lineElapsed<cueDelay(guardianStory.lines[event.line])}:undefined;}
  // 会話の時計だけを進め、戦闘時間・毒・敵の攻撃・スキルCDは止めます。
  private advanceGuardianDialogue(delta:number):void {const event=this.guardianEvent;if(!event||event.phase!=='talking')return;event.lineElapsed+=Math.min(50,Math.max(0,delta));const line=guardianStory.lines[event.line];if(line.speaker==='angel'&&event.announcedLine!==event.line&&event.lineElapsed>=cueDelay(line)){this.comments.add(line.text,this.elapsed,'dialogue','天使');event.announcedLine=event.line;}if(event.lineElapsed<cueTotalMs({...line,text:line.text.replaceAll('{boss}',this.guardianName)}))return;event.lineElapsed=0;event.line++;if(event.line>=guardianStory.lines.length){event.phase='complete';this.comments.add('階段を覆っていた力が消えました。先へ進めますよ。',this.elapsed,'dialogue','天使');return;}event.announcedLine=undefined;}
  // 階段から10マスで一度だけ出現。3人の合計レベルは生死を問わず出現時に固定します。
  private triggerGuardian():void {if(!this.room.stairGuardian||this.guardianEvent||this.player.hp<=0)return;const stairs=this.room.stairs?.find(p=>Math.hypot(p.x-this.player.x,p.y-this.player.y)<=this.balance.guardianTriggerTiles*32);if(!stairs)return;
    // 主人公からつながった床を探索し、壁・宝箱・生物と重ならない場所を探します。
    const start={x:Math.floor(this.player.x/32),y:Math.floor(this.player.y/32)},queue=[start],seen=new Set([start.x+','+start.y]);let spot:Point|undefined,best=-Infinity;
    for(let i=0;i<queue.length;i++){const cell=queue[i],point={x:(cell.x+.5)*32,y:(cell.y+.5)*32},distance=Math.hypot(point.x-this.player.x,point.y-this.player.y);if(Math.hypot(point.x-stairs.x,point.y-stairs.y)<=6*32&&distance>=3*32&&canStand(this.room,point.x,point.y,16)&&[...this.slimes.filter(e=>e.hp>0),...this.knights,...this.chests,...this.statues].every(p=>Math.hypot(p.x-point.x,p.y-point.y)>=48)&&distance>best){spot=point;best=distance;}for(const [dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]]){const x=cell.x+dx,y=cell.y+dy,key=x+','+y;if(seen.has(key)||!canStand(this.room,(x+.5)*32,(y+.5)*32,16))continue;seen.add(key);queue.push({x,y});}}
    // 狭い編集マップでは壁へ無理に置かず、広い床へ移動したフレームで再試行します。
    if(!spot)return;const total=this.player.level+this.knights.filter(k=>k.rescued).reduce((sum,k)=>sum+k.level,0),power=guardianPower(total,this.balance),candidate=rollGuardian(this.random),enemy={...this.makeSlime({...spot,kind:candidate.kind}),spawnStats:undefined,guardian:power,hp:power.maxHp,renderScale:this.balance.guardianRenderScale,guardianAttack:0};this.slimes.push(enemy);this.guardianEvents.set(this.room.roomId??'stair-guardian',{phase:'fighting',enemyId:enemy.id,line:0,lineElapsed:0,enemy});this.comments.add(this.guardianName+'が現れました！ 階段の封印を解くには、この守護者を倒す必要があります……！',this.elapsed,'dialogue','天使');
  }
  // 専用AIは認知距離で帰還せず、壁の向こうでも道を探して追跡します。
  private advanceGuardian(enemy:Slime,target:Point,dt:number):void {const b=this.balance,power=enemy.guardian!,rage=enemy.hp/power.maxHp<=b.guardianEnragePercent/100?b.guardianEnrageMultiplier:1,mode=(enemy.guardianAttack??0)%3,range=(mode===0?b.guardianBiteRadiusTiles:mode===1?10:12)*32;
    if(enemy.phase==='recover'){if(this.elapsed<enemy.until)return;enemy.phase='chase';}
    // 予兆開始時の狙いを固定し、攻撃が出るまでに回避できるようにします。
    if(enemy.phase==='warning'){if(this.elapsed<enemy.until)return;if(mode===2){for(const spread of [-.28,0,.28])this.arrows.push({x:enemy.x,y:enemy.y,angle:(enemy.attackAngle??0)+spread,ownerId:enemy.id,damage:power.damage*b.guardianShotMultiplier,speed:b.guardianShotSpeed,remaining:b.guardianShotRangeTiles*32,magic:true,ailment:'burn'});}else this.enemyArea(enemy,(mode===0?b.guardianBiteRadiusTiles:b.guardianHowlRadiusTiles)*32,power.damage*(mode===1?b.guardianHowlMultiplier:1));enemy.attackVisualUntil=this.elapsed+300;enemy.guardianAttack=(enemy.guardianAttack??0)+1;enemy.phase='recover';enemy.until=this.elapsed+b.guardianRecoveryMs/rage;return;}
    const distance=Math.hypot(target.x-enemy.x,target.y-enemy.y);if(distance<=range&&lineClear(this.room,enemy,target)){enemy.phase='warning';enemy.blast=mode===1?{x:target.x,y:target.y}:{x:enemy.x,y:enemy.y};enemy.attackAngle=Math.atan2(target.y-enemy.y,target.x-enemy.x);enemy.until=this.elapsed+b.guardianWarningMs/rage;return;}
    // 経路探索は500msごとに行い、壁抜けせず、遠ざかっても追い続けます。
    enemy.phase='chase';let goal:Point|undefined=target;if(!lineClear(this.room,enemy,target)){if(this.elapsed>=(enemy.guardianNavigateAt??0)||enemy.guardianWaypoint&&Math.hypot(enemy.x-enemy.guardianWaypoint.x,enemy.y-enemy.guardianWaypoint.y)<6){enemy.guardianWaypoint=waypoint(this.room,enemy,target,b.slimeRadius);enemy.guardianNavigateAt=this.elapsed+500;}goal=enemy.guardianWaypoint;}if(!goal)return;const dx=goal.x-enemy.x,dy=goal.y-enemy.y,d=Math.hypot(dx,dy);if(d>1){const travel=Math.min(d,power.speed*rage*dt/1000);this.move(enemy,dx/d*travel,dy/d*travel,b.slimeRadius);}
  }
  // Tiledで有効にした階層へ、入口から歩いて行ける救出相手を抽選します。
  private prepareRecruit(): void {
    // 階層名で記録を取り出し、既に救出した相手を二重に作りません。
    const room=this.room,key=room.roomId;if(!room.randomAlly||!key)return;const prior=this.recruitEncounters.get(key);
    // 未救出なら同じ相手を残し、救出済みなら同行者としてのみ扱います。
    if(prior){if(!prior.rescued&&!this.knights.includes(prior))this.knights.push(prior);return;}
    // 2回の出会いまでに制限し、主人公・同行者・別階層の候補との職業重複を避けます。
    if(this.recruitEncounters.size>=2)return;const jobs=allyJobs.filter(job=>job!==this.player.job&&!this.knights.some(k=>k.job===job)&&![...this.recruitEncounters.values()].some(k=>k.job===job));if(!jobs.length)return;
    // 入口のマスから上下左右へ探索し、壁で隔てられた孤立した床を候補にしません。
    const size=room.tileSize,start={x:Math.floor(room.player.x/size),y:Math.floor(room.player.y/size),distance:0},queue=[start],seen=new Set([start.x+','+start.y]);let spot:Point|undefined,count=0;
    // 入口から歩いて最大6マスの範囲を探索し、開始点から4マス以上離れた床で待ってもらいます。数値は強さ時間出現率の調整.jsonで調整できます。
    for(let i=0;i<queue.length;i++){const cell=queue[i],point={x:(cell.x+.5)*size,y:(cell.y+.5)*size};if(canStand(room,point.x,point.y,this.balance.playerRadius)&&Math.hypot(point.x-room.player.x,point.y-room.player.y)>=this.balance.recruitEntranceMinTiles*size&&(room.stairs??[]).every(p=>Math.hypot(p.x-point.x,p.y-point.y)>8*size)&&[...this.slimes,...this.knights,...this.statues,...(room.chests??[])].every(p=>Math.hypot(p.x-point.x,p.y-point.y)>=64)){count++;if(this.random()<1/count)spot=point;}
      // キャラが通れる隣のマスだけを訪ね、マップ外や同じマスの再探索を防ぎます。
      for(const [dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]]){const x=cell.x+dx,y=cell.y+dy,id=x+','+y;if(cell.distance>=this.balance.recruitEntranceMaxTiles||x<0||y<0||x>=room.width||y>=room.height||seen.has(id)||!canStand(room,(x+.5)*size,(y+.5)*size,this.balance.playerRadius))continue;seen.add(id);queue.push({x,y,distance:cell.distance+1});}}
    // 安全な場所がない場合は無理に壁へ置かず、編集時に直せるエラーを出します。
    if(!spot)throw Error('仲間の配置場所がありません。入口付近に敵・宝箱と重ならない床を作ってください。距離は強さ時間出現率の調整.jsonのrecruitEntranceMinTiles／recruitEntranceMaxTilesで調整できます（階段からは8マス離します）。');
    // 未救出の1人を作ります。近づくと既存の救出処理で同行を始めます。
    const job=jobs[Math.min(jobs.length-1,Math.floor(this.random()*jobs.length))],member=makeKnight({...spot,job},this.knightId++,this.balance);this.recruitEncounters.set(key,member);this.knights.push(member);
  }
  // 生きている救出済みの仲間がいれば、主人公の死亡だけでは終了しません。
  private checkTeamDefeat(): void { if (this.player.hp <= 0) this.clearAllyEffects(this.player); if (this.player.hp <= 0) this.attackWarnings = this.attackWarnings.filter(warning => warning.ownerId !== 'player'); if (this.player.hp <= 0 && !this.knights.some(knight => knight.rescued && knight.hp > 0)) { this.result = 'lost'; this.revivals = []; this.attackWarnings = []; } }
  // 蘇生対象の現在のレベルから職業名を求め、覚醒前の名前を残しません。
  memberDisplayName(key: string): string { if (key === 'player') return allyDisplayName(this.player.job, this.player.level, this.balance); const member = this.knights.find(member => 'knight:' + member.id === key); return member ? allyDisplayName(member.job, member.level, this.balance) : '仲間'; }
  // 蘇生できるのは主人公と救出済みの仲間です。救出前の騎士はチームに数えません。
  private deadMembers(): { key: string; point: Point; knight?: Knight }[] { const members: { key: string; point: Point; knight?: Knight }[] = []; if (this.player.hp <= 0) members.push({ key: 'player', point: this.player }); for (const knight of this.knights) if (knight.rescued && knight.hp <= 0) members.push({ key: `knight:${knight.id}`, point: knight, knight }); return members; }
  // 2マス以内で行動中でも同じ人が、同じ対象へ5秒間付き添ったか確認します。
  private advanceRevivals(dt: number): void {
    // 死亡・勝利後に進捗を残さず、蘇生で全滅を取り消しません。
    if (this.finished) { this.revivals = []; return; }
    // 主人公は近い棺桶を自動で蘇生し、追加キーは不要です。
    const dead = this.deadMembers(), playerTarget = this.player.hp > 0 ? [...dead].sort((a, b) => Math.hypot(a.point.x - this.player.x, a.point.y - this.player.y) - Math.hypot(b.point.x - this.player.x, b.point.y - this.player.y))[0] : undefined, candidates: { key: string; point: Point; target: string }[] = [];
    // 主人公は移動・攻撃・回避中も、範囲内なら付き添い時間を数えます。
    if (playerTarget) candidates.push({ key: 'player', point: this.player, target: playerTarget.key });
    // 騎士も移動状態に関係なく、範囲内なら付き添います。
    for (const knight of this.knights) if (knight.rescued && knight.hp > 0 && knight.reviveTarget) candidates.push({ key: `knight:${knight.id}`, point: knight, target: knight.reviveTarget });
    // 過去の進捗は対象と担当者が同じ場合だけ使い、離脱や交代なら0からにします。
    const next: typeof this.revivals = []; for (const target of dead) { const previous = this.revivals.find(item => item.target === target.key), helpers = candidates.filter(helper => helper.target === target.key && Math.hypot(helper.point.x - target.point.x, helper.point.y - target.point.y) <= this.balance.reviveRangeTiles * 32 && lineClear(this.room, helper.point, target.point)), helper = helpers.find(helper => helper.key === previous?.helper) ?? helpers[0]; if (!helper) continue; const progressMs = (previous?.helper === helper.key ? previous.progressMs : 0) + dt;
      // 必要時間に届かない間は、対象の位置と進捗を画面へ渡します。
      if (progressMs < this.balance.reviveDurationMs) { next.push({ ...target.point, target: target.key, helper: helper.key, progressMs }); continue; }
      // 完了したら最大HPの30%で起こし、短い被弾無敵は既存設定と共通にします。
      if (target.knight) { target.knight.hp = Math.max(1, knightStats(target.knight.level, this.balance, target.knight.job).maxHp * this.balance.reviveHpPercent / 100); target.knight.hurtUntil = this.elapsed + this.balance.hurtInvincibleMs; target.knight.reviveTarget = undefined; target.knight.wander = undefined; } else { this.player.hp = Math.max(1, this.stats.maxHp * this.balance.reviveHpPercent / 100); this.player.hurtUntil = this.elapsed + this.balance.hurtInvincibleMs; this.player.dodgeUntil = this.elapsed; }
      // 起きたことを知らせ、顔の復帰は描画側が現在HPから行います。
      this.skillMessage = `${this.memberDisplayName(target.key)}がHP${this.balance.reviveHpPercent}%で蘇生！`; this.skillMessageUntil = this.elapsed + 2800; this.comments.add(this.skillMessage,this.elapsed);
    }
    // 条件を失った対象のゲージは、次の更新へ持ち越しません。
    this.revivals = next;
  }
  // 呼び出した処理内で決まった勝敗を、同じフレームの後続処理へ伝えます。
  private get finished(): boolean { return this.result !== 'playing'||this.guardianTalking||this.finalIntroPending||this.finalBossTalking; }
  // FFの注意は全員共通で間隔を空け、連撃や範囲攻撃で話し続けないようにします。
  private nextFriendlyComment=0;
  private warnFriendlyFire():void {this.log({kind:'friendly-fire'});if(this.elapsed<this.nextFriendlyComment)return;this.nextFriendlyComment=this.elapsed+this.balance.friendlyFireCommentCooldownMs;this.comments.add('味方に攻撃が当たりました',this.elapsed,'friendly-fire');}
  // プレイヤーは回避・被弾直後の無敵と防御力で、敵味方どちらの攻撃も防ぎます。
  private hurtPlayer(power: number, friendly = false, source?: AttackSource, hitFloor = 0): void { const p = this.player; if (p.job !== 'warrior') { this.hurtKnight(p, power, friendly, source, hitFloor); return; } if (this.finished || p.hp <= 0 || this.elapsed < p.dodgeUntil || this.elapsed < p.hurtUntil) return; const damage = Math.min(p.hp, Math.max(1, hitFloor, Math.floor(power - this.stats.defense*this.danceDefense()*this.stolen.multiplier(p,'armor')))*(1-this.stolen.reduction(p))); p.hp -= damage; p.hurtUntil = this.elapsed + this.balance.hurtInvincibleMs; this.log({ kind: 'hurt', amount: damage,source:friendly?'friendly':'enemy' }); if(friendly)this.warnFriendlyFire(); if (friendly) this.combatTexts.push({ ...p, y: p.y - 65, id: ++this.textId, text: `FF -${damage}`, color: '#ffbc87', started: this.elapsed, until: this.elapsed + 800 }); this.checkTeamDefeat(); }
  // 騎士は防御強化・突進中の軽減・カウンターを、敵味方どちらの攻撃にも適用します。
  private hurtKnight(knight: Knight, power: number, friendly: boolean, source?: AttackSource, hitFloor = 0): void {
    // 死亡後の再命中を防ぎ、防御後に本来受けるダメージを計算します。
    // 結界内の仲間へはFFを含めて攻撃が届きません。
    if(knight!==this.player&&this.echoCompanionsSheltered)return;
    if (this.finished || knight.hp <= 0 || this.elapsed < knight.dodgeUntil) return; const defense = knightStats(knight.level, this.balance, knight.job).defense * this.danceDefense()*this.stolen.multiplier(knight,'armor') * (this.elapsed < knight.guardUntil ? this.balance.knightGuardDefenseMultiplier : 1), damage = Math.max(1, hitFloor, Math.floor(power - defense)) * (knight.charge ? 1 - this.balance.knightChargeReductionPercent / 100 : 1)*(1-this.stolen.reduction(knight));
    // カウンター中はHPを減らさず、そのままの量を攻撃者へ1回だけ返します。
    if (this.elapsed < knight.counterUntil) { if(friendly)this.warnFriendlyFire(); if (source) this.reflectDamage(source, damage); this.combatTexts.push({ ...knight, y: knight.y - 65, id: ++this.textId, text: 'カウンター！', color: '#8cdbff', started: this.elapsed, until: this.elapsed + 800 }); return; }
    // 通常被弾は既存の短い無敵時間を守ります。
    if (this.elapsed < knight.hurtUntil) return; const dealt = Math.min(knight.hp, damage); knight.hp -= dealt; if(friendly)this.warnFriendlyFire(); if(knight===this.player)this.log({kind:'hurt',amount:dealt,source:friendly?'friendly':'enemy'}); knight.hurtUntil = this.elapsed + this.balance.hurtInvincibleMs; this.combatTexts.push({ ...knight, y: knight.y - 65, id: ++this.textId, text: (friendly ? 'FF ' : '') + '-' + Number(dealt.toFixed(1)), color: friendly ? '#ffbc87' : '#ffffff', started: this.elapsed, until: this.elapsed + 800 });
    // 倒れたら一時効果や突進・二段目の予約も消し、全滅を確認します。
    if (knight.hp <= 0) this.clearAllyEffects(knight); this.checkTeamDefeat();
  }
  // 職業・敵の種類に依存せず、対象の実体を探します。-1は操作キャラの別名です。
  private statusMember(target: StatusTarget) {return statusKey(target)==='player'?this.player:target.kind==='enemy'?this.slimes.find(member=>member.id===target.id):this.knights.find(member=>statusKey(target)==='ally:'+member.id);}
  // 付与用の共通入口です。今後の敵や溶岩からも同じ関数を呼べます。
  applyStatus(target: StatusTarget,kind: AilmentKind,source?: StatusTarget): boolean {
    // 停止中・勝敗後・死亡対象・不正な状態名には付与しません。
    if(this.paused||this.finished||!['burn','poison'].includes(kind)||!this.statusMember(target)||this.statusMember(target)!.hp<=0)return false;
    // 反射判定は付与時に1回だけ行い、相互カウンターで往復させません。
    const recipient=this.resolveStatusRecipient(target,source),reflected=statusKey(recipient)!==statusKey(target),member=this.statusMember(recipient);if(!member||member.hp<=0)return false;
    // 炎系は炎、毒系は毒を無効にします。反射された状態にも同じ耐性を使います。
    if(recipient.kind==='enemy'&&enemyAilment((member as Slime).variant)===kind)return false;
    // 反射後の付与元を騎士にして、状態異常による撃破の陣営も正しく記録します。
    refreshAilment(this.ailments,recipient,kind,reflected?target:source,this.elapsed,this.balance);return true;
  }
  // 蜘蛛の糸は同じ効果を重ねず、時間だけを更新します。騎士は付与元へ一度反射します。
  applySlow(target:AttackSource,source?:AttackSource,percent=this.balance.spiderSlowPercent,duration=this.balance.spiderSlowDurationSeconds):boolean {if(this.paused||this.finished)return false;const member=this.statusMember(this.resolveStatusRecipient(target,source));if(!member||member.hp<=0)return false;(member as Point&{slowUntil?:number;slowPercent?:number}).slowUntil=this.elapsed+duration*1000;(member as Point&{slowPercent?:number}).slowPercent=percent;return true;}
  isSlowed(target:AttackSource):boolean {const member=this.statusMember(target);return !!member&&member.hp>0&&this.elapsed<((member as Point&{slowUntil?:number}).slowUntil??0);}
  // プロフィールへは有効な種類だけを返します。死亡したら色を残しません。
  statusKinds(target: StatusTarget): AilmentKind[] {return (this.statusMember(target)?.hp??0)>0?activeAilments(this.ailments,target,this.elapsed):[];}
  // 毒・炎は防御や短い被弾無敵に左右されず、最大HPに比例したHPを直接減らします。
  private advanceAilments(): void {
    // 期限の最終回も含めて処理します。炎は1～5秒、毒は1～10秒に発生します。
    for(const effect of [...this.ailments]){const config=ailmentConfig(effect.kind,this.balance);while(effect.nextTick<=this.elapsed&&effect.nextTick<=effect.until){
      // 先に次の時刻へ進め、死亡や勝利で処理が中断されても二重命中を防ぎます。
      effect.nextTick+=config.interval;const member=this.statusMember(effect.target);if(!member||member.hp<=0||this.finished)break;if(effect.target.kind==='ally'&&this.echoCompanionsSheltered)continue;
      // 操作キャラと仲間は現在レベルの最大HP、敵は種類ごとの最大HPを基準にします。
      const enemy=effect.target.kind==='enemy'?member as Slime:undefined,maxHp=enemy?(enemyMaxHp(enemy,this.balance)):member===this.player?this.stats.maxHp:knightStats((member as Knight).level,this.balance,(member as Knight).job).maxHp,power=maxHp*config.percent/100;
      // 敵の撃破は既存の経験値・ドロップ・ボスクリア処理へ渡し、小数も保持します。
      if(enemy){this.hit(enemy,power,0,false,effect.source?.kind==='enemy'?'enemy':effect.source?.kind==='player'||effect.source?.kind==='ally'&&effect.source.id===-1?'player':'knight',true);if(enemy.hp<=0)this.ailments=this.ailments.filter(item=>statusKey(item.target)!==statusKey(effect.target));}
      else {
        // 継続ダメージでは攻撃後の無敵時間を付けず、通常攻撃と別に時計を進めます。
        const damage=Math.min(member.hp,power);member.hp=Math.max(0,member.hp-damage);if(member===this.player)this.log({kind:'hurt',amount:damage,source:'status'});
        // 炎と毒のどちらで減ったかだけを短く知らせ、残り時間は表示しません。
        this.combatTexts.push({...member,y:member.y-65,id:++this.textId,text:(effect.kind==='burn'?'炎':'毒')+' -'+Number(damage.toFixed(2)),color:effect.kind==='burn'?'#ffad9b':'#d7b0ff',started:this.elapsed,until:this.elapsed+800});
        // 死亡時に状態を解除し、蘇生直後の再死亡を防ぎます。
        if(member.hp<=0)this.clearAllyEffects(member as Knight);this.checkTeamDefeat();
      }
    }}
    // 期限切れ・死亡・消えた敵の状態を片付けます。
    this.ailments=this.ailments.filter(effect=>effect.until>this.elapsed&&(this.statusMember(effect.target)?.hp??0)>0);
  }
  // 状態異常の付与時に受け手を決め、カウンター中なら付与者へ返します。
  resolveStatusRecipient(target: AttackSource, source?: AttackSource): AttackSource { const member = target.kind === 'player' ? this.player : target.kind === 'ally' ? (target.id===-1?this.player:this.knights.find(member => member.id === target.id)) : undefined; return member && member.hp > 0 && this.elapsed < member.counterUntil && source ? source : target; }
  // 反射ダメージは再び防御・反射させず、攻撃者のHPから直接引きます。
  private reflectDamage(source: AttackSource, damage: number): void {
    // 敵への反射撃破も、仲間による撃破として経験値を分配します。
    if (source.kind === 'enemy') { const enemy = this.slimes.find(member => member.id === source.id); if (enemy) this.hit(enemy, damage, 0, false, 'knight', true, '反射'); return; }
    // FFした主人公や仲間へも返しますが、反射同士の無限ループは発生させません。
    const member = source.kind === 'player' ? this.player : (source.id === -1 ? this.player : this.knights.find(member => member.id === source.id)); if (!member || member.hp <= 0 || member!==this.player&&this.echoCompanionsSheltered) return; const dealt = Math.min(member.hp, damage); member.hp -= dealt; this.combatTexts.push({ ...member, y: member.y - 65, id: ++this.textId, text: '反射 -' + Number(dealt.toFixed(1)), color: '#8cdbff', started: this.elapsed, until: this.elapsed + 900 }); if (source.kind === 'player' || member === this.player) this.log({ kind: 'hurt', amount: dealt,source:'reflection' }); else if (member.hp <= 0) this.clearAllyEffects(member as Knight); this.checkTeamDefeat();
  }
  // 死亡・階層移動で途中の突進や二段攻撃を持ち越しません。
  private clearAllyEffects(member: Knight): void { clearEchoWounds(member); this.normalFollowups=this.normalFollowups.filter(hit=>hit.owner!==member); this.ailments=this.ailments.filter(effect=>statusKey(effect.target)!==(member===this.player?'player':'ally:'+member.id)); member.slowUntil=0; this.stolen.buffs=this.stolen.buffs.filter(buff=>buff.body!==member); member.warriorBuffUntil = 0; member.guardUntil = 0; member.counterUntil = 0; member.stealUntil=0; member.hasteUntil = 0; member.stealthUntil = 0; member.dance=undefined; member.charge = undefined; member.doubleHit = undefined; member.homingUntil = 0; member.snipe = undefined; member.dodgeUntil = 0; member.ffMove = undefined; member.safetyWaitUntil = 0; member.warningMove = undefined; member.escapingUntil = 0; this.attackWarnings = this.attackWarnings.filter(warning => warning.ownerId !== member.id); }
  // 同じ扇・同じ壁判定を、敵と味方の両方に使います。
  // これはボスが攻撃を受ける広さだけです。移動の壁判定や、ボスが与える攻撃範囲は変えません。
  private bossHitRadius(enemy:Point):number {const boss=enemy as Slime;return boss.guardian?guardianAppearance(boss.species,this.balance).hitRadius:boss.boss||boss.finalBoss?this.balance.finalBossHitRadius:0;}
  // 普通の敵の命中判定は従来どおり、ボスだけ大きい円として攻撃を受けます。
  private enemyHitRadius(enemy:Slime):number{return this.bossHitRadius(enemy)||this.balance.slimeRadius;}
  private inFan(origin: Point, point: Point, angle: number, range: number, arc: number, radius=0): boolean {
    // ボスの外側に剣が届けば、足元の中心まで届かなくても命中します。背後や壁越しへの命中は防ぎます。
    const distance=Math.hypot(point.x-origin.x,point.y-origin.y),direction=Math.atan2(point.y-origin.y,point.x-origin.x),difference=Math.atan2(Math.sin(direction-angle),Math.cos(direction-angle)),margin=radius>0?Math.asin(Math.min(1,radius/Math.max(distance,.001))):0;
    return distance<=range+radius&&(distance<=radius||Math.abs(difference)<=arc*Math.PI/360+margin)&&lineClear(this.room,origin,point);
  }
  // 攻撃方式に合う射程や幅を選び、位置変更先でも同じ判定を使います。
  private ffShape(member: Knight, kind: AttackShape['kind']): AttackShape { const b = this.balance; return { kind, range: kind === 'area' ? b.knightDetectionTiles * 32 : kind === 'charge' ? b.knightChargeRangeTiles * 32 : kind === 'melee' ? allyProfile(member.job, b).range : member.job === 'offensive-mage' ? allyProfile(member.job, b).range : member.job === 'thief' ? allyProfile(member.job,b).range : b.archerProjectileRangeTiles * 32, radius: kind === 'area' ? b.mageAreaRadiusTiles * 32 : kind === 'laser' ? b.mageLaserRadius : kind === 'charge' ? b.playerRadius + 4 : member.job === 'offensive-mage' ? b.mageBoltRadius : kind==='shot'||kind==='multi'?b.archerArrowRadius:3, arc: kind === 'multi' ? b.archerMultiArcDegrees : kind==='melee'&&member.job==='dancer'?b.dancerNormalArcDegrees:b.knightAttackArc, count: b.archerMultiCount, friendRadius: b.playerRadius, enemyRadius: b.slimeRadius, margin: b.allyFFSafetyMargin }; }
  // 現在見えている味方を保護します。ステルス中は認知できず、誤爆の可能性が残ります。
  private ffFriends(member: Knight): Point[] { return [...(member.id !== -1 && this.player.hp > 0 && this.elapsed >= this.player.stealthUntil ? [this.player] : []), ...this.knights.filter(other => other.id !== member.id && other.hp > 0 && this.elapsed >= other.stealthUntil)]; }
  // 危険なら発射とCD消費を保留し、安全な横位置を探します。
  private avoidFriendlyFire(member: Knight, target: Point, kind: AttackShape['kind']): boolean {
    // 発射前の現在位置で判定し、飛んだ後の弾はここでは無敵化しません。
    const friends = this.ffFriends(member), enemies = this.slimes.filter(enemy => enemy.hp > 0), shape = this.ffShape(member, kind); if (friendlyFireCount(this.room, member, target, friends, enemies, shape) <= this.balance.allyFFAllowedTargets) return false;
    // 最大3マスの周囲から、安全に攻撃できて壁へ入らない行き先を探します。
    const aim = Math.atan2(target.y - member.y, target.x - member.x), candidates: Point[] = []; for (let radius = 32; radius <= this.balance.allyFFRepositionTiles * 32; radius += 32) for (const offset of [Math.PI / 2, -Math.PI / 2, Math.PI / 4, -Math.PI / 4, Math.PI * 3 / 4, -Math.PI * 3 / 4, Math.PI]) { const point = { x: member.x + Math.cos(aim + offset) * radius, y: member.y + Math.sin(aim + offset) * radius }; if (canStand(this.room, point.x, point.y, this.balance.playerRadius) && lineClear(this.room, member, point) && Math.hypot(point.x - this.player.x, point.y - this.player.y) <= this.balance.knightRoamTiles * 32 && friends.every(friend => Math.hypot(friend.x - point.x, friend.y - point.y) > this.balance.playerRadius * 2) && lineClear(this.room, point, target) && (kind === 'laser' || Math.hypot(point.x - target.x, point.y - target.y) <= shape.range)) candidates.push(point); }
    // 円形魔法など、術者が動くだけでは安全にならない場合も、いったん横へ避けて再確認します。
    member.ffMove = candidates.find(point => !friendlyFireRisk(this.room, point, target, friends, enemies, shape)) ?? candidates[0]; member.ffMoveUntil = this.elapsed + this.balance.allyFFRepositionDurationMs; member.safetyWaitUntil = this.elapsed + this.balance.allyFFRepositionDurationMs; return true;
  }
  // 予告位置をコピーして、発動直前に味方へ追尾するような攻撃にしません。
  private queueAreaAttack(ownerId: number | 'player', origin: Point, target: Point, shape: AttackShape, execute: () => void): void { const from = { x: origin.x, y: origin.y }, to = { x: target.x, y: target.y }; this.attackWarnings.push({ id: ++this.warningId, ownerId, origin: from, target: to, end: warningEnd(this.room, from, to, shape), shape, started: this.elapsed, until: this.elapsed + this.balance.areaAttackWarningMs, execute }); }
  // 期限に達した予約だけを1回実行し、死亡・全滅・階層移動で残さないようにします。
  private advanceAreaAttacks(): void { const ready = this.attackWarnings.filter(warning => warning.until <= this.elapsed); this.attackWarnings = this.attackWarnings.filter(warning => warning.until > this.elapsed && (warning.ownerId === 'player' ? this.player.hp > 0 : this.knights.some(member => member.id === warning.ownerId && member.hp > 0 && member.rescued))); for (const warning of ready) { if (this.finished) break; const alive = warning.ownerId === 'player' ? this.player.hp > 0 : this.knights.some(member => member.id === warning.ownerId && member.hp > 0 && member.rescued); if (alive) warning.execute(); } }
  // 仲間は他人の範囲予兆を見つけると、通常攻撃より先に歩いて外へ出ます。
  private escapeWarnings(member: Knight, dt: number): boolean {
    // 術者本人と期限切れの予兆は避けません。味方と戦士の第3スキルを共通で見ます。
    const warnings = this.attackWarnings.filter(warning => warning.ownerId !== member.id && warning.until >= this.elapsed), danger = warnings.filter(warning => insideWarning(this.room, warning, member)); if (!danger.length) { member.warningMove = undefined; if (member.escapingUntil >= this.elapsed && warnings.length) return true; member.escapingUntil = 0; return false; }
    // すでに選んだ退避先が安全なら、そのまま進んで左右の往復を防ぎます。
    let goal = member.warningMove; if (!goal || warnings.some(warning => insideWarning(this.room, warning, goal!)) || !canStand(this.room, goal.x, goal.y, this.balance.playerRadius) || !lineClear(this.room, member, goal)) { const candidates: Point[] = []; for (let radius = 32; radius <= this.balance.allyWarningEscapeTiles * 32; radius += 32) for (let i = 0; i < 12; i++) { const point = { x: member.x + Math.cos(i * Math.PI / 6) * radius, y: member.y + Math.sin(i * Math.PI / 6) * radius }; if (canStand(this.room, point.x, point.y, this.balance.playerRadius) && lineClear(this.room, member, point) && Math.hypot(point.x - this.player.x, point.y - this.player.y) <= this.balance.knightRoamTiles * 32) candidates.push(point); } goal = candidates.find(point => !warnings.some(warning => insideWarning(this.room, warning, point))); }
    // 道がないときは壁を抜けず、その場で回避を試みます。完全なFF無効にはしません。
    member.warningMove = goal; member.escapingUntil = Math.max(...danger.map(warning => warning.until)); if (goal) moveKnight(member, goal, this.room, this.balance, this.elapsed, dt, (point, dx, dy, radius) => this.move(point, dx*this.partySpeedMultiplier, dy*this.partySpeedMultiplier, radius)); return true;
  }
  // 回復力は装備込みの値を全回復スキル・通常攻撃・表示で共用します。
  healingPower(member:Knight):number {return knightStats(member.level,this.balance,member.job).healing+weaponHealingBonus(member===this.player?this.equippedWeapon:member.weapon??'starter',this.balance);}
  // 慈愛の杖は自分を含む生存する救出済みパーティーから、HP割合が最低の1人を選びます。
  private legendSupportHeal(member:Knight):void {const target=this.livingParty(false).filter(item=>item.point.hp<item.maxHp).sort((a,c)=>a.point.hp/a.maxHp-c.point.hp/c.maxHp)[0];if(target)this.healMember(target.point,target.maxHp,this.healingPower(member)*this.balance.legendSupportNormalHealMultiplier);}
  // 魔法使いの全体強化を、仲間の基礎攻撃力へ掛けます。
  private allyAttack(member: Knight): number { return this.attackForWeapon(member,member.id===-1?this.equippedWeapon:member.weapon??'starter',member.warriorBuffUntil??0); }
  // 実際の戦闘と仮装備の表示で同じ計算を使い、小数の切り捨て順も一致させます。
  private attackForWeapon(member:Knight,weapon:WeaponId,buffUntil:number):number {
    // 装備1本の補正を足してから、自己強化と全体強化を順番に掛けます。
    return (knightStats(member.level,this.balance,member.job).attack+weaponBonus(weapon,this.balance))*(this.elapsed<buffUntil?this.balance.skill2AttackMultiplier:1)*Math.max(this.elapsed<this.partyAttackUntil?this.balance.mageAttackBuffMultiplier:1,this.danceDefense())*this.stolen.multiplier(member,'attack');
  }
  // 盗賊の通常攻撃は、同レベル戦士の基礎攻撃力の半分を1発分にします。
  private normalMeleeDamage(member: Knight): number {
    // 他職の通常攻撃は今までの計算を使います。盗賊のスキル威力とは分けて管理します。
    if(member.job==='gambler'&&this.normalJob(member)==='thief')return this.allyAttack(member)*.5; if (member.job !== 'thief') return this.allyAttack(member);
    // 二段目にもこの威力を予約し、成長・覚醒後も戦士との比率を維持します。
    const base = playerStats(member.level, this.balance).attack * this.balance.thiefNormalWarriorMultiplier + (member.id===-1?this.weaponAttackBonus:weaponBonus(member.weapon??'starter',this.balance));
    // 全体攻撃強化は通常攻撃にも1回だけ掛けます。小数は命中時の共通処理で切り捨てます。
    return base * Math.max(this.elapsed < this.partyAttackUntil ? this.balance.mageAttackBuffMultiplier : 1,this.danceDefense())*this.stolen.multiplier(member,'attack');
  }
  // 生存するパーティーを、最大HPとともにまとめます。単体回復ではステルスを除外できます。
  private livingParty(includeStealth = true) { return [...(this.player.hp > 0 && (includeStealth || this.elapsed >= this.player.stealthUntil) ? [{ point: this.player, maxHp: this.stats.maxHp }] : []), ...this.knights.filter(member => member.rescued && member.hp > 0 && (includeStealth || this.elapsed >= member.stealthUntil)).map(member => ({ point: member, maxHp: knightStats(member.level, this.balance, member.job).maxHp }))]; }
  // 回復量を最大HPまでに制限し、回復した量だけ文字で知らせます。
  private healMember(point: Point & { hp: number }, maxHp: number, power: number): void { if (point.hp <= 0) return; const heal = this.room.echoBoss ? echoHealing(point, maxHp, power, this.elapsed,!!this.echoDuel) : Math.max(0, Math.min(maxHp - point.hp, power)); point.hp += heal; if (heal > 0) { this.combatTexts.push({ ...point, y: point.y - 65, id: ++this.textId, text: '+' + Number(heal.toFixed(1)) + ' HP', color: '#9cefae', started: this.elapsed, until: this.elapsed + 900 }); if (point === this.player) this.log({ kind: 'heal', amount: heal }); } }
  // 全員への再生は、指定間隔ごとに生存者を回復します。死亡者を復活させません。
  private advancePartyRegen(): void { const regen = this.partyRegen; if (!regen) return; while (regen.next <= this.elapsed && regen.next <= regen.until) { for (const member of this.livingParty()) this.healMember(member.point, member.maxHp, regen.power); regen.next += this.balance.supportRegenIntervalMs; } if (this.elapsed >= regen.until) this.partyRegen = undefined; }
  // 支援職の即蘇生は距離や壁を問わず、死亡者1人を全回復で起こします。
  private instantRevive(member: Knight): boolean { const b = this.balance; if (member.job !== 'support-mage' || member.level < b.secondSkillLevel || this.elapsed < member.skillReady[1]) return false; const target = this.deadMembers()[0]; if (!target) return false; if (target.knight) { target.knight.hp = knightStats(target.knight.level, b, target.knight.job).maxHp; target.knight.hurtUntil = this.elapsed + b.hurtInvincibleMs; } else { this.player.hp = this.stats.maxHp; this.player.hurtUntil = this.elapsed + b.hurtInvincibleMs; } member.skillReady[1] = this.elapsed + b.supportSkill2CooldownSeconds * 1000; this.revivals = this.revivals.filter(item => item.target !== target.key); this.skillMessage = this.memberDisplayName(target.key) + 'を即時蘇生！ HP全回復'; this.skillMessageUntil = this.elapsed + 2800; this.comments.add(this.skillMessage,this.elapsed); return true; }
  // 矢や魔法弾を発射し、ホーミングは発射時に確定して弾そのものへ記録します。
  private fireAllyShot(member: Knight, angle: number, multiplier = 1, homing = false, ailment?: AilmentKind, snapshotDamage?:number,charged=false): void { const b = this.balance, magic = this.normalJob(member)==='offensive-mage'||this.normalJob(member)==='support-mage'; this.allyShots.push({ x: member.x, y: member.y, ownerId: member.id, charged, attackId:member===this.player?this.playerAttackTrace:undefined, angle, damage: snapshotDamage ?? this.allyAttack(member) * multiplier, remaining: homing ? Infinity : magic ? allyProfile(this.normalJob(member), b).range : b.archerProjectileRangeTiles * 32, magic, radius: magic ? (member.job==='support-mage'?b.supportBoltRadius:b.mageBoltRadius) : b.archerArrowRadius, homing,ailment }); }
  // 仲間の攻撃に、戦士の吸収効果を共通適用します。撃破後の余剰分は回復に含めません。
  private allyHit(member: Knight | undefined, enemy: Slime, power: number, ailment?: AilmentKind,analysisId=this.playerAttackTrace): void {
    // 仲間の戦士にも職業固有のクリティカル率を使い、操作キャラと同じ倍率にします。
    const before=enemy.hp,critical=member?.job==='warrior'&&this.random()<this.warriorCriticalChance/100;
    this.hit(enemy,power*(critical?this.balance.criticalDamageMultiplier:1),member===this.player?analysisId??0:0,critical,member===this.player?'player':'knight');
    // 実際に減ったHPだけを回復の対象にし、死体への追撃では抽選しません。
    const dealt=before-enemy.hp;if(!member||member.hp<=0||dealt<=0)return;
    this.weaponContact({kind:'enemy',id:enemy.id},ailment,member.id===-1?{kind:'player'}:{kind:'ally',id:member.id});
    if(member.job==='warrior'&&this.elapsed<(member.warriorBuffUntil??0))this.healMember(member,knightStats(member.level,this.balance,member.job).maxHp,dealt*this.balance.skill2LifestealPercent/100);
    // 窃盗中は敵への各攻撃で20％吸収し、自分が最後の一撃を与えた場合だけ武器を抽選します。FFでは吸収しません。
    if(member.job==='thief'&&this.elapsed<(member.stealUntil??0)){
      this.healMember(member,knightStats(member.level,this.balance,member.job).maxHp,dealt*this.balance.thiefStealHealPercent/100);
      if(enemy.hp===0&&this.random()<this.goodChance(this.balance.thiefStealWeaponDropPercent)/100){const weapon=rollChestWeapon([this.player.job,...this.knights.filter(k=>k.rescued).map(k=>k.job)],this.random,this.chestBalance);this.drops.push({x:enemy.x,y:enemy.y,id:++this.dropId,count:1,kind:weapon});this.comments.add('窃盗成功！ '+weaponDefinition(weapon)!.name+'を落としました',this.elapsed,'treasure');}
    }
  }
  // 円形の魔法は敵の現在位置を中心にし、同じ範囲内の味方へも当てます。
  private castMagicArea(member: Knight, target: Slime): void { const radius = this.balance.mageAreaRadiusTiles * 32, power = this.allyAttack(member) * this.balance.mageAreaMultiplier, inside = (point: Point) => Math.hypot(point.x - target.x, point.y - target.y) <= radius && lineClear(this.room, target, point); this.magicAreas.push({ x: target.x, y: target.y, radius, until: this.elapsed + 450 }); for (const enemy of this.slimes) if (enemy.hp > 0 && Math.hypot(enemy.x-target.x,enemy.y-target.y)<=radius+this.bossHitRadius(enemy)&&lineClear(this.room,target,enemy)) { this.hit(enemy, power, 0, false, 'knight'); if (this.finished) return; } if (member.id !== -1 && inside(this.player)) this.hurtPlayer(power, true, { kind: 'ally', id: member.id }); for (const other of this.knights) if (other.id !== member.id && inside(other)) { this.hurtKnight(other, power, true, { kind: 'ally', id: member.id }); if (this.finished) return; } }
  // レーザーは壁かマップ端まで進み、途中の敵味方を貫通して各人へ1回当てます。
  private castLaser(member: Knight, target: Slime): void { const angle = Math.atan2(target.y - member.y, target.x - member.x), from = { x: member.x, y: member.y }, point = { ...from }, hits = new Set<string>(), power = this.allyAttack(member) * this.balance.mageLaserMultiplier; member.angle = angle;
    // マップ内で進める間だけ走査するので、飛距離の設定や無限ループは不要です。
    while (true) { const next = { x: point.x + Math.cos(angle) * 5, y: point.y + Math.sin(angle) * 5 }; if (!canStand(this.room, next.x, next.y, 2) || !lineClear(this.room, point, next)) break; point.x = next.x; point.y = next.y; for (const enemy of this.slimes) if (enemy.hp > 0 && !hits.has('enemy:' + enemy.id) && Math.hypot(enemy.x - point.x, enemy.y - point.y) <= this.balance.mageLaserRadius + this.enemyHitRadius(enemy) && lineClear(this.room,point,enemy)) { hits.add('enemy:' + enemy.id); this.hit(enemy, power, 0, false, 'knight'); } if (member.id !== -1 && !hits.has('player') && Math.hypot(this.player.x - point.x, this.player.y - point.y) <= this.balance.mageLaserRadius + this.balance.playerRadius) { hits.add('player'); this.hurtPlayer(power, true, { kind: 'ally', id: member.id }); } for (const other of this.knights) if (other.id !== member.id && !hits.has('ally:' + other.id) && Math.hypot(other.x - point.x, other.y - point.y) <= this.balance.mageLaserRadius + this.balance.playerRadius) { hits.add('ally:' + other.id); this.hurtKnight(other, power, true, { kind: 'ally', id: member.id }); } if (this.finished) break; } this.laserBeams.push({ from, to: { ...point }, until: this.elapsed + this.balance.mageLaserVisualMs }); }
  // マルチショットとスナイプは同じ矢を使い、命中時に必ず1人で止まります。
  private advanceRangedSkills(member: Knight, target?: Slime): boolean { const b = this.balance, now = this.elapsed;
    // 魔法職の範囲攻撃とレーザーは、敵がいるときだけCDを消費します。
    if (member.job === 'offensive-mage' && target) { if (member.level >= b.firstSkillLevel && now >= member.skillReady[0]) { if (this.avoidFriendlyFire(member, target, 'area')) return true; member.skillReady[0] = now + b.mageSkill1CooldownSeconds * 1000; const center = { ...target }; this.queueAreaAttack(member.id, member, center, this.ffShape(member, 'area'), () => this.castMagicArea(member, center)); return true; } if (!this.finished && member.hp > 0 && target.hp > 0 && member.level >= b.thirdSkillLevel && now >= member.skillReady[2]) { if (this.avoidFriendlyFire(member, target, 'laser')) return true; member.skillReady[2] = now + b.mageSkill3CooldownSeconds * 1000; const center = { ...target }; this.queueAreaAttack(member.id, member, center, this.ffShape(member, 'laser'), () => this.castLaser(member, center)); return true; } }
    // 溜め中に一瞬でもホーミング効果があれば、発射が効果後でも保持します。
    if (member.job !== 'archer') return false; if (member.snipe) { if (now < member.homingUntil) member.snipe.homing = true; if (target) member.angle = Math.atan2(target.y - member.y, target.x - member.x); if ((now - member.snipe.started) / 1000 >= b.archerAutoChargeSeconds) { if (this.avoidFriendlyFire(member, target ?? { x: member.x + Math.cos(member.angle) * 320, y: member.y + Math.sin(member.angle) * 320 }, 'shot')) return true; const charge = member.snipe; member.snipe = undefined; this.fireAllyShot(member, member.angle, snipeCharge(charge.started,now,this.allyAttack(member),b).multiplier, charge.homing,undefined,undefined,true); member.skillReady[1] = now + b.archerSkill2CooldownSeconds * 1000; } return true; }
    // 扇の両端を含めて、指定本数を同時発射します。
    if (target && member.level >= b.firstSkillLevel && now >= member.skillReady[0]) { if (this.avoidFriendlyFire(member, target, 'multi')) return true; const angle = Math.atan2(target.y - member.y, target.x - member.x); const homing = now < member.homingUntil; this.queueAreaAttack(member.id, member, target, this.ffShape(member, 'multi'), () => { for (let i = 0; i < b.archerMultiCount; i++) this.fireAllyShot(member, angle + (b.archerMultiCount === 1 ? 0 : i / (b.archerMultiCount - 1) - 0.5) * b.archerMultiArcDegrees * Math.PI / 180, b.archerMultiMultiplier, homing); }); member.skillReady[0] = now + b.archerSkill1CooldownSeconds * 1000; return true; }
    // NPCは仮に設定秒数で放ちます。威力式は溜め時間に比例し、上限は設けません。
    if (target && member.level >= b.secondSkillLevel && now >= member.skillReady[1]) { member.snipe = { started: now, homing: now < member.homingUntil }; member.angle = Math.atan2(target.y - member.y, target.x - member.x); return true; } return false;
  }
  // 共通の扇攻撃を仲間の通常攻撃・二段目へ使い、FFも同じ範囲で判定します。
  private allyMelee(member: Knight, angle: number, damage: number, range = allyProfile(this.normalJob(member), this.balance).range, arc = member.job==='warrior'?this.balance.attackArc:this.balance.knightAttackArc, ailment?: AilmentKind): void {
    // 当たり判定はその瞬間の距離と壁を使い、離れた相手には命中しません。
    for (const enemy of this.slimes) if (enemy.hp > 0 && this.inFan(member, enemy, angle, range, arc,this.bossHitRadius(enemy))) { this.allyHit(member, enemy, damage,ailment); if (this.finished) return; }
    // 仲間を狙う意思はなくても、扇に重なれば主人公や他の仲間へ誤爆します。
    if (member.id !== -1 && this.inFan(member, this.player, angle, range, arc)) this.weaponAllyHit(this.player,damage,ailment,{kind:'ally',id:member.id}); for (const other of this.knights) if (other.id !== member.id && this.inFan(member, other, angle, range, arc)) { this.weaponAllyHit(other,damage,ailment,member.id===-1?{kind:'player'}:{kind:'ally',id:member.id}); if (this.finished || member.hp <= 0) return; }
  }
  // 習得済みの自己強化はCD後に自動発動し、必要時間は戦闘の時計だけで進めます。
  private advanceAllySkills(member: Knight, automatic = true): void {
    // 騎士の再生は1秒ごとに最大HPの5％。長いフレームでも回数を欠かしません。
    const b = this.balance, now = this.elapsed; if(automatic&&(member.job==='dancer'||member.job==='gambler')){for(const skill of [1,2,3] as const){if(member.level>=jobMilestones(member.job,b)[skill-1]&&now>=member.skillReady[skill-1])this.specialJobSkill(member,skill);}} while (member.regenNext > 0 && member.regenNext <= now && member.regenNext <= member.guardUntil) { /* 再生も共通の回復制限を通します。 */ this.healMember(member, knightStats(member.level, b, member.job).maxHp, knightStats(member.level, b, member.job).maxHp * b.knightRegenPercent / 100); member.regenNext += b.knightRegenIntervalMs; }
    // 魔法職の攻撃強化は全員へ付与し、複数人分を掛け合わせず期限だけ更新します。
    if (automatic && member.job === 'offensive-mage' && member.level >= b.secondSkillLevel && now >= member.skillReady[1]) { this.partyAttackUntil = Math.max(this.partyAttackUntil, now + b.mageAttackBuffDurationSeconds * 1000); member.skillReady[1] = now + b.mageSkill2CooldownSeconds * 1000; }
    // 支援の単体回復はLv.2から使い、回復が必要な1人だけを選びます。
    if (automatic && member.job === 'support-mage') { const healing = this.healingPower(member); if (member.level >= b.supportHealLevel && now >= member.skillReady[0]) { const target = this.livingParty(false).filter(item => item.point.hp < item.maxHp && Math.hypot(item.point.x - member.x, item.point.y - member.y) <= b.supportHealRangeTiles * 32 && lineClear(this.room, member, item.point)).sort((a, b) => a.point.hp / a.maxHp - b.point.hp / b.maxHp)[0]; if (target) { this.healMember(target.point, target.maxHp, healing * b.supportHealMultiplier); member.skillReady[0] = now + b.supportSkill1CooldownSeconds * 1000; member.angle = Math.atan2(target.point.y - member.y, target.point.x - member.x); member.slashUntil = now + 220; } }
      // 全体再生の回復力は付与時に固定し、後の成長で過去の効果が変わらないようにします。
      if (member.level >= b.thirdSkillLevel && now >= member.skillReady[2]) { const power = healing * b.supportRegenHealMultiplier; this.partyRegen = { until: Math.max(this.partyRegen?.until ?? 0, now + b.supportRegenDurationSeconds * 1000), next: this.partyRegen?.next ?? now + b.supportRegenIntervalMs, power: Math.max(this.partyRegen?.power ?? 0, power) }; member.skillReady[2] = now + b.supportSkill3CooldownSeconds * 1000; }
    }
    // 追尾付与は弓使い自身の効果時間を記録し、発射した矢は別にその効果を保持します。
    if (automatic && member.job === 'archer' && member.level >= b.thirdSkillLevel && now >= member.skillReady[2]) { member.homingUntil = now + b.archerHomingDurationSeconds * 1000; member.skillReady[2] = now + b.archerSkill3CooldownSeconds * 1000; }
    // 溜め中に追尾付与が始まった場合も、その権利を後の発射まで残します。
    if (member.snipe && now < member.homingUntil) member.snipe.homing = true;
    // 騎士は防御強化と挑発を5秒間、カウンターを仮に3秒間使います。
    if (automatic && member.job === 'knight') { if (member.level >= b.secondSkillLevel && now >= member.skillReady[1]) { member.guardUntil = now + b.knightGuardDurationSeconds * 1000; member.regenNext = now + b.knightRegenIntervalMs; member.skillReady[1] = now + b.knightSkill2CooldownSeconds * 1000; } if (member.level >= b.thirdSkillLevel && now >= member.skillReady[2]) { member.counterUntil = now + b.knightCounterDurationSeconds * 1000; member.skillReady[2] = now + b.knightSkill3CooldownSeconds * 1000; } }
    // 盗賊は高速行動とステルスを、習得後にそれぞれのCDで使います。
    if (automatic && member.job === 'thief') { if (member.level >= b.firstSkillLevel && now >= member.skillReady[0]) { member.hasteUntil = now + b.thiefHasteDurationSeconds * 1000; member.skillReady[0] = now + b.thiefSkill1CooldownSeconds * 1000; } if (member.level >= b.secondSkillLevel && now >= member.skillReady[1]) { member.stealthUntil = now + b.thiefStealthDurationSeconds * 1000; member.skillReady[1] = now + b.thiefSkill2CooldownSeconds * 1000; } }
    // 盗賊の二段目は少し遅れて発生し、動いた相手への命中を再判定します。
    if (member.job === 'warrior' && automatic && member.level >= b.secondSkillLevel && now >= member.skillReady[1]) { member.warriorBuffUntil = now + b.skill2DurationSeconds*1000; member.skillReady[1]=now+b.skill2CooldownSeconds*1000; }
    // 予約した二段目だけを進めます。
    if (member.doubleHit && now >= member.doubleHit.at) { const second = member.doubleHit; member.doubleHit = undefined; if (member.id !== -1 && this.avoidFriendlyFire(member, { x: member.x + Math.cos(second.angle) * allyProfile(member.job, b).range, y: member.y + Math.sin(second.angle) * allyProfile(member.job, b).range }, 'melee')) return; member.slashUntil = now + 160; this.allyMelee(member, second.angle, second.damage,undefined,undefined,second.ailment); }
  }
  // 騎士の突進は小刻みに移動し、壁を抜けず、触れた生物へ1回ずつ当てます。
  private advanceCharge(member: Knight, dt: number): void {
    // 突進方向は開始時に固定し、途中で敵へ曲がりません。
    const charge = member.charge; if (!charge) return; const travel = Math.min(charge.remaining, this.balance.knightChargeSpeed * dt / 1000), steps = Math.max(1, Math.ceil(travel / 5));
    // 攻撃者本人を除き、敵・主人公・仲間へ同じ130％の攻撃を適用します。
    for (let i = 0; i < steps && member.hp > 0 && !this.finished; i++) { const before = { x: member.x, y: member.y }; this.move(member, Math.cos(charge.angle) * travel / steps, Math.sin(charge.angle) * travel / steps, this.balance.playerRadius); charge.remaining -= travel / steps; member.walking = true; const power = this.allyAttack(member) * this.balance.knightChargeMultiplier; for (const target of [...this.slimes.filter(enemy => enemy.hp > 0).map(point => ({ key: 'enemy:' + point.id, point, kind: 'enemy' })), ...this.knights.filter(other => other.id !== member.id && other.hp > 0).map(point => ({ key: 'ally:' + point.id, point, kind: 'ally' })), ...(member.id !== -1 && this.player.hp > 0 ? [{ key: 'player', point: this.player, kind: 'player' }] : [])]) if (!charge.hits.includes(target.key) && Math.hypot(target.point.x - member.x, target.point.y - member.y) <= this.balance.playerRadius * 2 + 4+(target.kind==='enemy'?this.bossHitRadius(target.point):0) && lineClear(this.room, member, target.point)) { charge.hits.push(target.key); if (target.kind === 'enemy') this.hit(target.point as Slime, power, 0, false, 'knight'); else if (target.kind === 'ally') this.hurtKnight(target.point as Knight, power, true, { kind: 'ally', id: member.id }); else this.hurtPlayer(power, true); if (this.finished || member.hp <= 0) break; } if (Math.hypot(member.x - before.x, member.y - before.y) < 0.01) { charge.remaining = 0; break; } }
    // 壁か最大距離へ到達すると軽減も終了します。
    if (charge.remaining <= 0 || member.hp <= 0) member.charge = undefined;
  }
  // 弓聖は危険な予兆や近い敵弾を避け、回避開始時に敵へ1本だけ撃ちます。
  private advanceArcherDodge(member: Knight, dt: number): boolean {
    // 覚醒前は通常の移動を続けます。
    const b = this.balance, now = this.elapsed; if (member.job !== 'archer' || member.level < b.awakeningLevel) return false;
    // 攻撃の予兆が自分に重なるときだけ、自動回避を始めます。
    const danger = this.slimes.some(enemy => enemy.hp > 0 && enemy.phase === 'warning' && Math.hypot(enemy.blast.x - member.x, enemy.blast.y - member.y) <= (enemy.skeleton ? 36 : enemy.boss ? b.bossBlastRadius : b.slimeBlastRadius) + b.playerRadius) || this.arrows.some(arrow => Math.hypot(arrow.x - member.x, arrow.y - member.y) < 70); if (danger && now >= member.dodgeReady) { const target = this.slimes.filter(enemy => enemy.hp > 0 && lineClear(this.room, member, enemy)).sort((a, b) => Math.hypot(a.x - member.x, a.y - member.y) - Math.hypot(b.x - member.x, b.y - member.y))[0]; if (target) { member.dodgeAngle = Math.atan2(member.y - target.y, member.x - target.x); member.dodgeUntil = now + b.dodgeDurationMs; member.dodgeReady = now + b.dodgeCooldownMs; if (!this.avoidFriendlyFire(member, target, 'shot')) this.fireAllyShot(member, member.dodgeAngle + Math.PI, 1, now < member.homingUntil); } }
    // 回避中は壁判定を守って移動し、通常移動を同じフレームに重ねません。
    if (now >= member.dodgeUntil) return false; this.move(member, Math.cos(member.dodgeAngle) * b.dodgeSpeed * dt / 1000, Math.sin(member.dodgeAngle) * b.dodgeSpeed * dt / 1000, b.playerRadius); member.walking = true; return true;
  }
  // 救出と救出後の行動を、ゲーム内の時間で進めます。
  // 新しいボス予兆では、仲間も安全円へ入る／足元から離れる動きを優先します。
  private avoidFinalBossDanger(member:Knight,dt:number):boolean {if(this.room.echoBoss)return false;const boss=this.slimes.find(e=>e.hp>0&&e.finalBoss&&e.phase==='warning'&&[3,4].includes(e.finalBoss.pattern));if(!boss)return false;const sanctuary=boss.finalBoss!.pattern===4,center=boss.blast,radius=(sanctuary?this.balance.finalBossSafeRadiusTiles:this.balance.finalBossCloseRadiusTiles)*32,distance=Math.hypot(member.x-center.x,member.y-center.y),safe=sanctuary?distance<radius-16:distance>radius+this.balance.playerRadius+16;if(safe)return true;
    // 予告された範囲を基準に候補を作り、壁や他人と重なる位置を避けます。
    const candidates:Point[]=[],angle=Math.atan2(member.y-center.y,member.x-center.x);for(const r of sanctuary?[Math.max(16,radius-32),radius/2,0]:[radius+this.balance.playerRadius+32,radius+64])for(let i=0;i<12;i++){const p={x:center.x+Math.cos(angle+i*Math.PI/6)*r,y:center.y+Math.sin(angle+i*Math.PI/6)*r};if(canStand(this.room,p.x,p.y,this.balance.playerRadius)&&lineClear(this.room,member,p))candidates.push(p);}const unoccupied=candidates.filter(p=>this.livingParty().every(other=>other.point===member||Math.hypot(other.point.x-p.x,other.point.y-p.y)>this.balance.playerRadius*2)),goal=(unoccupied.length?unoccupied:candidates).sort((a,b)=>Math.hypot(a.x-member.x,a.y-member.y)-Math.hypot(b.x-member.x,b.y-member.y))[0];if(goal)moveKnight(member,goal,this.room,this.balance,this.elapsed,dt,(point,dx,dy,r)=>this.move(point,dx*this.partySpeedMultiplier,dy*this.partySpeedMultiplier,r));return true;
  }
  // NPCも通常の速度・回避時間・再使用間隔で避けます。安全な間は元の攻撃・回復へ戻ります。
  private evadeEchoDuel(member:Knight,dt:number):boolean{
    const d=this.echoDuel;if(!d||d.phase==='approach'||d.phase==='opening')return false;
    if(this.elapsed<member.dodgeUntil){this.move(member,Math.cos(member.dodgeAngle)*this.balance.dodgeSpeed*dt/1000,Math.sin(member.dodgeAngle)*this.balance.dodgeSpeed*dt/1000,this.balance.playerRadius);member.walking=true;return true;}
    const base=jobSpeed(member.job,member.level,this.elapsed,member.hasteUntil,this.balance)*this.partySpeedMultiplier,speed=base*this.stolen.multiplier(member,'speed')*(this.elapsed<(member.slowUntil??0)?1-(member.slowPercent??this.balance.spiderSlowPercent)/100:1),goal=echoEscapeGoal(d,this.room,this.elapsed,member,this.balance.playerRadius,speed);
    if(!goal)return false;
    const angle=Math.atan2(goal.y-member.y,goal.x-member.x),imminent=echoDuelDanger(d,this.elapsed+100,member,this.balance.playerRadius);
    // 危険が目前の時だけSpace相当の回避を使い、無敵を常時付けません。
    if(imminent&&this.elapsed>=member.dodgeReady){member.dodgeAngle=angle;member.dodgeUntil=this.elapsed+this.balance.dodgeDurationMs;member.dodgeReady=this.elapsed+this.balance.dodgeCooldownMs;
      // 弓聖は新しい回避でも、覚醒の反撃矢を1本だけ放ちます。
      if(member.job==='archer'&&member.level>=this.balance.awakeningLevel){const boss=this.slimes.find(e=>e.hp>0&&e.finalBoss);if(boss)this.fireAllyShot(member,Math.atan2(boss.y-member.y,boss.x-member.x),1,this.elapsed<member.homingUntil);}}
    const travel=Math.min(Math.hypot(goal.x-member.x,goal.y-member.y),(this.elapsed<member.dodgeUntil?this.balance.dodgeSpeed:base)*dt/1000),before={x:member.x,y:member.y};
    this.move(member,Math.cos(angle)*travel,Math.sin(angle)*travel,this.balance.playerRadius);member.angle=angle;member.walking=Math.hypot(member.x-before.x,member.y-before.y)>.05;return true;
  }
  // 各棺桶の担当を先に決め、後から処理するNPCまで救助へ集まるのを防ぎます。
  private assignReviveHelpers():Map<number,string>{
    // 生存して救出済みの仲間だけが担当でき、1人を複数の棺桶には割り当てません。
    const assigned=new Map<number,string>(),living=this.knights.filter(k=>k.rescued&&k.hp>0),dead=this.deadMembers().filter(m=>!m.knight||this.elapsed>=m.knight.stealthUntil);
    // 主人公が実際に付き添える最寄りの棺桶は、NPCへ重複して依頼しません。
    const playerTarget=this.player.hp>0?[...dead].sort((a,b)=>Math.hypot(a.point.x-this.player.x,a.point.y-this.player.y)-Math.hypot(b.point.x-this.player.x,b.point.y-this.player.y))[0]:undefined;
    const inside=(point:Point,target:Point)=>Math.hypot(point.x-target.x,point.y-target.y)<=this.balance.reviveRangeTiles*32&&lineClear(this.room,point,target);
    // 主人公を優先し、同じ棺桶では今いる担当者を保って蘇生ゲージを途切れにくくします。
    for(const target of [...dead].sort((a,b)=>a.key==='player'?-1:b.key==='player'?1:0)){
      if(playerTarget?.key===target.key&&inside(this.player,target.point))continue;
      const choices=living.filter(k=>!assigned.has(k.id)).sort((a,b)=>Math.hypot(a.x-target.point.x,a.y-target.point.y)-Math.hypot(b.x-target.point.x,b.y-target.point.y)||a.id-b.id),near=choices.filter(k=>inside(k,target.point)),previous=this.revivals.find(r=>r.target===target.key)?.helper;
      // 範囲内の生存者、向かっている担当、最寄りの順で選び、死亡や離脱時には代役を決めます。
      const helper=near.find(k=>'knight:'+k.id===previous)??near[0]??choices.find(k=>k.reviveTarget===target.key)??choices[0];
      if(helper)assigned.set(helper.id,target.key);
    }
    return assigned;
  }
  private advanceKnights(dt: number): void {
    // 前フレームの担当情報が消える前に、今回の救助担当を決めます。
    const reviveAssignments=this.assignReviveHelpers();
    // 敵だけを攻撃対象として選び、プレイヤーや騎士を狙うことはありません。
    for (const knight of this.knights) {
      // 死亡や勝敗確定後は移動・攻撃をしません。
      knight.walking = false; knight.targetId = undefined; knight.reviveTarget = undefined; if (this.finished) break; if (knight.hp <= 0) continue;
      // 結界への退避中は自動攻撃・回復・移動を行いません。
      if(this.echoCompanionsSheltered)continue;
      // 最初に2マスへ近づいた一度だけ救出し、その後は距離が離れても仲間状態を維持します。
      const distance = Math.hypot(knight.x - this.player.x, knight.y - this.player.y), roam = this.balance.knightRoamTiles * 32; if (!knight.rescued && distance <= this.balance.knightRescueTiles * 32 && lineClear(this.room, knight, this.player)) { knight.rescued = true; this.skillMessage = allyProfile(knight.job, this.balance).name + 'を救出！ 仲間になりました（FFあり）'; this.skillMessageUntil = this.elapsed + 3000; this.comments.add(this.skillMessage,this.elapsed); } if (!knight.rescued) continue;
      // 安全円への退避で処理を切り上げても、蘇生担当を保持します。範囲外へ離れた場合は従来どおり進捗をリセットします。
      knight.reviveTarget=reviveAssignments.get(knight.id);
      // 新しい図形から逃げる間も、僧侶の回復や防御強化と即蘇生は使います。
      if(this.evadeEchoDuel(knight,dt)){this.advanceAllySkills(knight,knight.job!=='dancer'&&knight.job!=='gambler');this.instantRevive(knight);knight.charge=undefined;knight.dance=undefined;this.attackWarnings=this.attackWarnings.filter(w=>w.ownerId!==knight.id);continue;}
      // ボスの対策技からは、攻撃中でも構えを解いて生存を優先します。
      if(this.avoidFinalBossDanger(knight,dt)){this.advanceAllySkills(knight,false);this.instantRevive(knight);knight.charge=undefined;knight.dance=undefined;this.attackWarnings=this.attackWarnings.filter(w=>w.ownerId!==knight.id);continue;}
      // 途中の再生・二段目・自己強化を進め、突進中は通常移動へ重ねません。
      this.advanceAllySkills(knight); if (this.finished || knight.hp <= 0) continue; if(knight.dance){this.advanceDance(knight,dt);continue;} if (knight.charge) { this.advanceCharge(knight, dt); continue; }
      // 即蘇生は距離に関係しないため、退避中でも先に実行できます。
      this.instantRevive(knight);
      // 範囲技を構えている本人は位置を固定し、他人の予兆内なら先に退避します。
      if (this.attackWarnings.some(warning => warning.ownerId === knight.id && warning.until >= this.elapsed)) continue;
      if (this.escapeWarnings(knight, dt)) continue;
      // 支援の即蘇生がCD中なら、従来の徒歩による蘇生を続けます。
      // 弓聖の回避・反撃は、通常移動や攻撃より先に処理します。
      if (this.advanceArcherDodge(knight, dt)) continue;
      // 救助担当だけが棺桶へ向かい、ほかの仲間は攻撃・回復・回避を続けます。
      const reviveKey=reviveAssignments.get(knight.id),revive=this.deadMembers().find(member=>member.key===reviveKey);
      if(revive){knight.reviveTarget=revive.key;knight.slashUntil=this.elapsed;if(Math.hypot(knight.x-revive.point.x,knight.y-revive.point.y)>this.balance.reviveRangeTiles*32||!lineClear(this.room,knight,revive.point))moveKnight(knight,revive.point,this.room,this.balance,this.elapsed,dt,(point,dx,dy,radius)=>this.move(point,dx*this.partySpeedMultiplier,dy*this.partySpeedMultiplier,radius));continue;}
      // 味方を巻き込む位置からは先に移動し、到着か短い待機時間の後に再確認します。
      if (knight.ffMove && this.elapsed < knight.ffMoveUntil && Math.hypot(knight.x - knight.ffMove.x, knight.y - knight.ffMove.y) > 5) { moveKnight(knight, knight.ffMove, this.room, this.balance, this.elapsed, dt, (point, dx, dy, radius) => this.move(point, dx*this.partySpeedMultiplier, dy*this.partySpeedMultiplier, radius)); continue; } knight.ffMove = undefined;
      // 10マスより離れたら敵を狙わず、プレイヤーへ戻る移動を優先します。
      if (distance > roam) { moveKnight(knight, this.player, this.room, this.balance, this.elapsed, dt, (point, dx, dy, radius) => this.move(point, dx*this.partySpeedMultiplier, dy*this.partySpeedMultiplier, radius)); continue; }
      // 回復量を使い切れるときだけ近くの薬を拾いに行き、その場で使用します。
      if(this.tryAllyPotion(knight,dt))continue;
      // 職業別の射程・行動を読み、成長後の能力も共通式から求めます。
      const profile = allyProfile(this.normalJob(knight), this.balance);
      // 見通せる索敵範囲の敵から、最も近い1体を狙います。
      const target = this.slimes.filter(enemy => enemy.hp > 0 && Math.hypot(enemy.x - knight.x, enemy.y - knight.y) <= this.balance.knightDetectionTiles * 32 && lineClear(this.room, knight, enemy)).sort((a, b) => Math.hypot(a.x - knight.x, a.y - knight.y) - Math.hypot(b.x - knight.x, b.y - knight.y))[0]; knight.targetId = target?.id;
      // 攻撃スキルは敵が見える場合だけ発動し、習得前にはCDを消費しません。
      if (target && knight.job === 'knight' && knight.level >= this.balance.firstSkillLevel && this.elapsed >= knight.skillReady[0] && Math.hypot(target.x - knight.x, target.y - knight.y) <= this.balance.knightChargeRangeTiles * 32) { if (this.avoidFriendlyFire(knight, target, 'charge')) continue; knight.angle = Math.atan2(target.y - knight.y, target.x - knight.x); const direction = knight.angle; this.queueAreaAttack(knight.id, knight, target, this.ffShape(knight, 'charge'), () => { knight.charge = { angle: direction, remaining: this.balance.knightChargeRangeTiles * 32, hits: [] }; }); knight.skillReady[0] = this.elapsed + this.balance.knightSkill1CooldownSeconds * 1000; continue; }
      // 選ばなかった戦士が仲間のときも、斬撃と必殺技を自動発動します。
      if (target && knight.job==='warrior') { const b=this.balance,now=this.elapsed,angle=Math.atan2(target.y-knight.y,target.x-knight.x);if(knight.level>=b.thirdSkillLevel&&now>=knight.skillReady[2]){const shape={...this.ffShape(knight,'melee'),range:b.skill3RangeTiles*32,arc:b.skill3ArcDegrees};knight.angle=angle;this.queueAreaAttack(knight.id,knight,target,shape,()=>this.allyMelee(knight,angle,this.allyAttack(knight)*b.skill3DamageMultiplier,shape.range,shape.arc));knight.skillReady[2]=now+b.skill3CooldownSeconds*1000;continue;}if(knight.level>=b.firstSkillLevel&&now>=knight.skillReady[0]){this.allyShots.push({x:knight.x,y:knight.y,ownerId:knight.id,angle,damage:this.allyAttack(knight)*b.skill1DamageMultiplier,remaining:b.skill1RangeTiles*32,magic:false,radius:b.skill1Radius});knight.skillReady[0]=now+b.skill1CooldownSeconds*1000;} }
      // 盗賊は敵が見えたときに窃盗を発動し、通常攻撃の各命中に効果を乗せます。
      if(target&&knight.job==='thief'&&knight.level>=this.balance.thirdSkillLevel&&this.elapsed>=knight.skillReady[2]){knight.stealUntil=this.elapsed+this.balance.thiefStealDurationSeconds*1000;knight.skillReady[2]=this.elapsed+this.balance.thiefSkill3CooldownSeconds*1000;}
      // 新3職の攻撃スキル・溜めを進め、溜め中は通常攻撃を重ねません。
      if (this.advanceRangedSkills(knight, target) || this.finished || knight.hp <= 0) continue;
      // 周囲の行き先を時々選び直し、同じ場所に立ち続けないようにします。
      if (!knight.wander || this.elapsed >= knight.wanderUntil) { const angle = this.random() * Math.PI * 2, radius = Math.min(roam - 12, Math.max(32, roam * (0.15 + this.random() * 0.65))); knight.wander = { x: this.player.x + Math.cos(angle) * radius, y: this.player.y + Math.sin(angle) * radius }; knight.wanderUntil = this.elapsed + 1300; }
      // 敵へ向かう場合もプレイヤー中心の10マス以内へ目標を収めます。
      let goal: Point = target ?? knight.wander; const gx = goal.x - this.player.x, gy = goal.y - this.player.y, length = Math.hypot(gx, gy); if (length > roam - 12) goal = { x: this.player.x + gx / length * (roam - 12), y: this.player.y + gy / length * (roam - 12) }; if (!canStand(this.room, goal.x, goal.y, this.balance.playerRadius)) goal = this.player;
      // 壁を避けながら動き、射程に入れば敵へ向けて剣を振ります。
      if (!target || Math.hypot(target.x - knight.x, target.y - knight.y) > profile.range) moveKnight(knight, goal, this.room, this.balance, this.elapsed, dt, (point, dx, dy, radius) => this.move(point, dx*this.partySpeedMultiplier, dy*this.partySpeedMultiplier, radius)); if (!target || Math.hypot(target.x - knight.x, target.y - knight.y) > profile.range || this.elapsed < knight.attackReady) continue;
      // 通常攻撃も、味方が扇や射線にいれば打たずに横へ移ります。
      if (this.avoidFriendlyFire(knight, target, profile.mode === 'ranged' ? 'shot' : 'melee')) continue;
      // 仲間の通常攻撃CDは職業別のNPC設定を使い、盗賊の高速行動だけ専用値を優先します。
      // 発動時の向き・待ち時間を固定し、1撃で同じ相手へ二重に当てません。
      knight.angle = Math.atan2(target.y - knight.y, target.x - knight.x); knight.attackReady = this.elapsed + (knight.job === 'thief' && this.elapsed < knight.hasteUntil ? this.balance.thiefHasteAttackCooldownMs : allyNormalCooldown(knight.job,this.balance)); knight.slashUntil = this.elapsed + 220;
      // 弓と魔法は敵の方向へ弾を飛ばし、途中に味方がいれば誤爆します。
      if(knight.job==='dancer'){this.danceNormal(knight,knight.angle,this.allyAttack(knight)*this.balance.dancerNormalMultiplier);this.queueNormalFollowups(knight,knight.angle);continue;}
      if (profile.mode === 'ranged') { this.fireAllyShot(knight, knight.angle, 1, knight.job === 'archer' && this.elapsed < knight.homingUntil,weaponDefinition(knight.weapon)?.ailment); this.queueNormalFollowups(knight,knight.angle); continue; }
      // 近接攻撃は共通処理へ渡し、盗賊だけ二段目を予約します。
      const damage = this.normalMeleeDamage(knight); this.allyMelee(knight, knight.angle, damage,undefined,undefined,weaponDefinition(knight.weapon)?.ailment); this.queueNormalFollowups(knight,knight.angle);
    }
  }
  // 高速の弾が壁やキャラを飛び越さないよう、6px以下に区切って命中を調べます。
  private advanceAllyShots(dt: number): void {
    // 弾ごとに動かし、最初に当たった1人へだけダメージを与えます。
    this.allyShots = this.allyShots.filter(shot => { if (this.finished) return false; if (shot.homing) { const current = this.slimes.find(enemy => enemy.id === shot.targetId && enemy.hp > 0), target = current ?? this.slimes.filter(enemy => enemy.hp > 0).sort((a, b) => Math.hypot(a.x - shot.x, a.y - shot.y) - Math.hypot(b.x - shot.x, b.y - shot.y))[0]; if (target) { shot.targetId = target.id; shot.angle = Math.atan2(target.y - shot.y, target.x - shot.x); } } const speed = shot.magic || shot.dagger ? this.balance.allyProjectileSpeed : this.balance.archerProjectileSpeed; const travel = Math.min(shot.remaining, speed * dt / 1000), steps = Math.max(1, Math.ceil(travel / 6)); for (let i = 0; i < steps; i++) {
      // 壁へ入った弾は、その場で消します。
      const before = { x: shot.x, y: shot.y }; shot.x += Math.cos(shot.angle) * travel / steps; shot.y += Math.sin(shot.angle) * travel / steps; shot.remaining -= travel / steps; if (!canStand(this.room, shot.x, shot.y, 2) || !lineClear(this.room, before, shot)) return false;
      // 撃った本人と棺桶を除外し、敵味方のうち最初に接触した相手へ当てます。
      const targets = [...this.slimes.filter(enemy => enemy.hp > 0).map(enemy => ({ point: enemy, kind: 'enemy' })), ...this.knights.filter(member => member.hp > 0 && member.id !== shot.ownerId).map(member => ({ point: member, kind: 'ally' })), ...(shot.ownerId !== -1 && this.player.hp > 0 ? [{ point: this.player, kind: 'player' }] : [])].filter(item => Math.hypot(item.point.x - shot.x, item.point.y - shot.y) <= (item.kind === 'enemy' ? this.enemyHitRadius(item.point as Slime) : this.balance.playerRadius) + (shot.radius ?? 3) && lineClear(this.room,shot,item.point)).sort((a, b) => Math.hypot(a.point.x - shot.x, a.point.y - shot.y) - Math.hypot(b.point.x - shot.x, b.point.y - shot.y)); const hit = targets[0]; if (hit) { if (hit.kind === 'enemy') this.allyHit(shot.ownerId===-1?this.player:this.knights.find(member=>member.id===shot.ownerId),hit.point as Slime,shot.damage,shot.ailment,shot.attackId); else if (hit.kind === 'ally') {this.weaponAllyHit(hit.point as Knight,shot.damage,shot.ailment,shot.ownerId===-1?{kind:'player'}:{kind:'ally',id:shot.ownerId});} else this.weaponAllyHit(this.player,shot.damage,shot.ailment,{kind:'ally',id:shot.ownerId}); return false; }
    } return shot.remaining > 0; });
  }
  // マップの点を実行中の状態へコピーし、Tiledの保存データを変更しません。
  private prepareItems(room: Room): void { this.chests = (room.chests ?? []).map(point => ({ ...point, opened: false })); this.drops = (room.potions ?? []).map(point => ({ ...point, id: ++this.dropId, count: 1, kind: 'potion' })); }
  // 旧来の鉄の剣の本数も、新しい所持品と同じ場所を読み書きします。
  get swordCount(): number {return this.weaponCounts['iron-sword']??0;}
  set swordCount(count: number){this.weaponCounts['iron-sword']=count;}
  // 操作職に合った武器だけを装備し、他職の武器も所持一覧には保持します。
  get weaponName(): string {return weaponDefinition(this.equippedWeapon)?.name??starterWeapon(this.player.job,this.balance);}
  get weaponAttackBonus(): number {return weaponBonus(this.equippedWeapon,this.balance);}
  get weaponStatus(): AilmentKind|undefined {return weaponDefinition(this.equippedWeapon)?.ailment;}
  // メニューでは、操作キャラと救出済み仲間だけを選べます。
  menuMember(key: string): Knight | undefined {return key==='player'?this.player:this.knights.find(member=>member.rescued&&'ally:'+member.id===key);}
  // 全員の顔付き一覧と能力詳細は、実際の戦闘データから作ります。
  get partyMembers(){return [{key:'player',member:this.player},...this.knights.filter(member=>member.rescued).map(member=>({key:'ally:'+member.id,member}))];}
  // 表示する攻撃力には装備と現在の強化を含め、支援職の回復力も返します。
  memberStats(key: string){const member=this.menuMember(key);if(!member)return undefined;const base=knightStats(member.level,this.balance,member.job);return {...base,healing:this.healingPower(member),attack:member===this.player?this.stats.attack:Math.floor(this.allyAttack(member)),defense:base.defense*this.stolen.multiplier(member,'armor')*this.danceDefense()*(this.elapsed<member.guardUntil?this.balance.knightGuardDefenseMultiplier:1)};}
  // 同じ1本を複数人が同時装備しないよう、他メンバーの使用数を引きます。
  equipmentFor(key='player'){const member=this.menuMember(key);if(!member)return [];const equipped=member===this.player?this.equippedWeapon:member.weapon??'starter';return [{id:'starter' as WeaponId,name:starterWeapon(member.job,this.balance),attackBonus:0,healingBonus:0,count:1,available:1,equipped:equipped==='starter',compatible:true,ailment:undefined as AilmentKind|undefined},...lootWeapons.filter(weapon=>(this.weaponCounts[weapon.id]??0)>0).map(weapon=>{const used=this.partyMembers.filter(other=>other.member!==member&&(other.member===this.player?this.equippedWeapon:other.member.weapon)===weapon.id).length;return {id:weapon.id as WeaponId,name:weapon.name,attackBonus:weaponBonus(weapon.id,this.balance),healingBonus:weaponHealingBonus(weapon.id,this.balance),count:this.weaponCounts[weapon.id]!,available:(this.weaponCounts[weapon.id]??0)-used,equipped:equipped===weapon.id,compatible:weaponCompatible(weapon.id,member.job),ailment:weapon.ailment};})];}
  // 仮装備の攻撃力を、所持数や現在の装備を書き換えずに比較します。
  equipmentComparison(key:string,id:WeaponId){
    // 所持していて使える武器だけを比較し、共有の残り本数は装備ボタン側で判断します。
    const member=this.menuMember(key),item=this.equipmentFor(key).find(gear=>gear.id===id);if(!member||!item?.compatible)return undefined;
    // レベル・覚醒・自己強化・全体強化を戦闘と同じ順番で計算します。本数は掛けません。
    const buff=member===this.player?this.buffUntil:member.warriorBuffUntil??0,current=this.memberStats(key)!.attack,next=Math.floor(this.attackForWeapon(member,id,buff));
    // 攻撃力が同じ属性装備や、二連効果による回数の違いも区別できるようにします。
    const currentHealing=this.healingPower(member),nextHealing=knightStats(member.level,this.balance,member.job).healing+weaponHealingBonus(id,this.balance);
    return {current,next,difference:next-current,currentHealing,nextHealing,healingDifference:nextHealing-currentHealing,heals:id==='legend-healing-staff',hits:(member.job==='thief'||member.job==='gambler'&&weaponDefinition(id)?.family==='dagger'?2:1)*(isLegendWeapon(id)&&id!=='legend-healing-staff'?2:1)};
  }
  // 従来のプレイヤー装備一覧も、共通処理を使います。
  get equipment(){return this.equipmentFor('player');}
  // 名前・職業・所持本数・停止状態を確認して、選んだ本人だけの武器を変更します。
  equipWeapon(id: unknown,key='player'): boolean {const member=this.menuMember(key),item=this.equipmentFor(key).find(item=>item.id===id);if(!this.paused||this.result!=='playing'||!member||member.hp<=0||!item||item.equipped||!item.compatible||item.available<=0)return false;if(member===this.player)this.equippedWeapon=item.id;else member.weapon=item.id;this.comments.add(this.memberDisplayName(key)+'が'+item.name+'を装備',this.elapsed);return true;}
  // 味方への通常攻撃でも同じ属性を通します。回避・被弾無敵では付与せず、カウンターは反射します。
  private weaponAllyHit(member: Knight,power: number,ailment?: AilmentKind,source: AttackSource={kind:'player'}): void {const eligible=member.hp>0&&this.elapsed>=member.dodgeUntil&&(this.elapsed>=member.hurtUntil||this.elapsed<member.counterUntil);if(member===this.player)this.hurtPlayer(power,true,source);else this.hurtKnight(member,power,true,source);if(eligible)this.weaponContact(member===this.player?{kind:'player'}:{kind:'ally',id:member.id},ailment,source);}
  // 属性は通常攻撃の発射時に固定し、途中の付け替えで飛んでいる弾を変えません。
  private weaponContact(target: AttackSource,ailment?: AilmentKind,source: AttackSource={kind:'player'}): void {if(!ailment||this.finished)return;if(this.random()<this.goodChance(this.balance.weaponStatusChancePercent)/100)this.applyStatus(target,ailment,source);}
  // 調べる距離以内で壁に遮られていない、最も近い未開封の宝箱を探します。
  get nearbyChest() { return this.chests.filter(chest => !chest.opened && Math.hypot(chest.x - this.player.x, chest.y - this.player.y) <= this.balance.chestInteractRange && lineClear(this.room, this.player, chest)).sort((a, b) => Math.hypot(a.x - this.player.x, a.y - this.player.y) - Math.hypot(b.x - this.player.x, b.y - this.player.y))[0]; }
  // 自分が基準以下なら自分を優先。それ以外は、救出済みで傷ついた仲間をHP割合で選びます。
  get potionTarget() {
    if (this.player.hp <= 0) return undefined;
    const members = this.livingParty();
    if (this.player.hp * 100 <= this.stats.maxHp * this.balance.potionSelfPriorityPercent) return members.find(m => m.point === this.player && m.point.hp < m.maxHp);
    return members.filter(m => m.point !== this.player && m.point.hp < m.maxHp).sort((a,b) => a.point.hp / a.maxHp - b.point.hp / b.maxHp)[0];
  }
  // Qキーと右端ボタンは同じ対象選択を使い、満タンの主人公からも仲間へ渡せます。
  private usePotion(): void {
    // HP0のキャラを薬で復活させず、敗北後の状態を守ります。
    if (this.player.hp <= 0) return;
    // 対象がいなければ消費しません。死亡者・未救出・満タンの仲間には使いません。
    const target = this.potionTarget;
    if (this.potionCount <= 0 || !target) { this.skillMessage = this.potionCount <= 0 ? 'ポーションがありません' : 'ポーションを使う対象がいません'; this.skillMessageUntil = this.elapsed + 1800; return; }
    // 受け取る人の最大HPを基準に回復し、1回につき所持品を1個だけ減らします。
    const heal = Math.min(target.maxHp - target.point.hp, target.maxHp * this.balance.potionHealPercent / 100); this.potionCount--;
    this.healMember(target.point, target.maxHp, heal);
    // 回復先の名前を出し、誰に渡したかを緑の数値と履歴から確認できるようにします。
    const name = allyDisplayName(target.point.job, target.point.level, this.balance);
    this.skillMessage = `${name}がポーションで${Number(heal.toFixed(1))}回復`; this.skillMessageUntil = this.elapsed + 1800; this.comments.add(this.skillMessage,this.elapsed);
  }
  // 仲間は回復量を無駄にしないときだけ、地面の薬を使います。
  private tryAllyPotion(member:Knight,dt:number):boolean {
    // 死亡者・未救出の人は使えず、現在のレベルの最大HPから回復量を求めます。
    if(!member.rescued||member.hp<=0)return false;const maxHp=knightStats(member.level,this.balance,member.job).maxHp,heal=maxHp*this.balance.potionHealPercent/100;
    // 例：回復量30なら不足20で見送り、不足30以上で取りに行きます。
    if(maxHp-member.hp+1e-9<heal)return false;
    // 近くて見通せる薬だけを選び、主人公の周囲の行動範囲からは出ません。
    const drop=this.drops.filter(drop=>drop.kind==='potion'&&drop.count>0&&Math.hypot(drop.x-member.x,drop.y-member.y)<=this.balance.allyPotionSearchTiles*this.room.tileSize&&Math.hypot(drop.x-this.player.x,drop.y-this.player.y)<=this.balance.knightRoamTiles*this.room.tileSize&&lineClear(this.room,member,drop)).sort((a,b)=>Math.hypot(a.x-member.x,a.y-member.y)-Math.hypot(b.x-member.x,b.y-member.y))[0];if(!drop)return false;
    // 手が届くまで既存の壁判定付き移動を使い、離れたまま薬を消費しません。
    if(Math.hypot(drop.x-member.x,drop.y-member.y)>this.balance.potionPickupRange){moveKnight(member,drop,this.room,this.balance,this.elapsed,dt,(point,dx,dy,radius)=>this.move(point,dx*this.partySpeedMultiplier,dy*this.partySpeedMultiplier,radius));return true;}
    // 1本だけ消費し、ほかの仲間が同じ薬を二重に使わないよう残数をすぐ更新します。
    drop.count--;this.healMember(member,maxHp,heal);this.drops=this.drops.filter(item=>item.count>0);member.walking=false;
    // 誰がどれだけ回復したかを緑の数値とイベント履歴で知らせます。
    this.comments.add(this.memberDisplayName('knight:'+member.id)+'がポーションで'+Number(heal.toFixed(1))+'回復',this.elapsed);return true;
  }
  // 宝箱は1度だけ開け、現在のパーティーが使う武器種から1本出します。
  private openChest(): void { const chest = this.nearbyChest; if (!chest) return; chest.opened = true; if(this.slimes.filter(e=>e.hp>0).length<this.balance.maxMonsters&&this.random()<(chest.mimicChance??this.gamblerMimicChance)/100){const mimic=this.makeSlime({...chest,kind:'mimic'});mimic.mimicReward=true;this.slimes.push(mimic);this.comments.add('ミミックが現れた！ 撃破すると装備を入手',this.elapsed);return;} this.drops.push({ x: chest.x, y: chest.y, id: ++this.dropId, count: 1, kind: rollChestWeapon([this.player.job,...this.knights.filter(member=>member.rescued).map(member=>member.job)],this.random,this.chestBalance) }); this.skillMessage = '宝箱から'+weaponDefinition(this.drops[this.drops.length-1].kind)!.name+'！ 近づくと拾えます'; this.skillMessageUntil = this.elapsed + 2200; this.comments.add(this.skillMessage,this.elapsed,'treasure'); }
  // 近くの薬や装備を自動取得し、薬の上限を超える分は残します。
  private collectPotions(): void {
    // 壁越しの取得はできず、歩いて近づいたときだけ所持数へ足します。
    for (const drop of this.drops) {
      // 薬と装備で共通の取得距離を使い、壁越しには取得しません。
      if (Math.hypot(drop.x - this.player.x, drop.y - this.player.y) > this.balance.potionPickupRange || !lineClear(this.room, this.player, drop)) continue;
      // 剣は所持本数を記録し、初回だけ初期装備から持ち替えます。
      if(drop.kind!=='potion'){const weapon=weaponDefinition(drop.kind)!;const firstCompatible=!Object.keys(this.weaponCounts).some(id=>(this.weaponCounts[id as LootWeaponId]??0)>0&&weaponCompatible(id as WeaponId,this.player.job));const acquired=drop.count;if(weapon.rarity==='legend')this.announceLegend(weapon.name,acquired);this.weaponCounts[weapon.id]=(this.weaponCounts[weapon.id]??0)+acquired;drop.count=0;const auto=firstCompatible&&weaponCompatible(weapon.id,this.player.job);if(auto)this.equippedWeapon=weapon.id;this.skillMessage=weapon.name+(auto?'を装備！':'を入手（Esc→装備）');this.skillMessageUntil=this.elapsed+2600;this.comments.add('【'+rarityLabels[weapon.rarity]+'】'+weapon.name+' ×'+acquired+' を入手'+(auto?'・自動装備':'（Esc→装備で確認）'),this.elapsed,'loot');continue;}
      // 薬は空いている個数だけ受け取り、満杯なら地面へ残します。
      const count = Math.min(this.balance.potionMaxCount - this.potionCount, drop.count); if (count > 0) { this.potionCount += count; drop.count -= count; this.skillMessage = `ポーションを${count}個拾った`; this.skillMessageUntil = this.elapsed + 1800; this.comments.add('回復ポーション ×'+count+' を入手',this.elapsed,'loot'); }
    }
    // 拾い切った物だけ消し、余った薬はあとで回収できます。
    this.drops = this.drops.filter(drop => drop.count > 0);
  }
  // 共通の敵データを作り、自然出現の抽選時にスケルトンの能力へ切り替えます。
  private makeSlime(point: EnemySpawn): Slime {
    // Tiled配置・自然湧き・召喚・像・ミミックの全経路で同じ初期化を使います。
    const profile = enemyProfile(point.kind ?? 'slime'), b = this.balance;
    // 敵の種類の基準値を取得します。中ボス・ラスボスの専用能力は既存処理を優先します。
    const base = profile.species ? newEnemyStats(profile.species, b) : { hp: enemyMaxHp(profile, b), damage: profile.beast === 'dragon' ? b.dragonDamage : profile.beast === 'golem' ? b.golemDamage : profile.skeleton ? b.skeletonDamage : b.slimeDamage, defense: 0, speed: profile.beast === 'dragon' ? b.dragonSpeed : profile.beast === 'golem' ? b.golemSpeed : profile.skeleton ? b.skeletonSpeed : b.slimeSpeed, experience: profile.beast === 'dragon' ? b.dragonExperience : profile.beast === 'golem' ? b.golemExperience : profile.skeleton ? b.skeletonExperience : b.slimeExperience };
    // 未救出の人は含めず、救出済みの戦闘不能者も含めます。死亡で敵を弱体化できないようにします。
    const levels = [this.player.level, ...(this.knights ?? []).filter(member => member.rescued).map(member => member.level)];
    const spawnStats = snapshotEnemyStats(base, this.room.analysisFloor, levels, b);
    // HPの現在値と最大値を一致させ、既存の敵の能力は変更しません。
    return { ...point, ...profile, spawnStats, id: this.slimeId++, hp: spawnStats?.hp ?? base.hp, phase: 'idle', until: 0, blast: { ...point }, flashUntil: 0 };
  }
  // 今のレベルから次へ進むための経験値を、共通設定から計算します。
  get experienceToNextLevel(): number { return experienceRequired(this.player.level, this.balance); }
  // 最大HP・攻撃・防御は常に現在のレベルから計算し、覚醒倍率の二重適用を防ぎます。
  get stats() {
    // レベル・覚醒後の攻撃力を、このゲームでの基礎攻撃力とします。
    const base = knightStats(this.player.level, this.balance, this.player.job);
    // 自己強化は基礎攻撃力そのものに掛け、通常攻撃と全スキルへ共通反映します。
    return { ...base, attack: Math.floor(this.attackForWeapon(this.player,this.equippedWeapon,this.buffUntil)) };
  }
  // 与えた実ダメージを使い、撃破経験値・吸収・クリティカルを共通処理します。
  private hit(slime: Slime, power: number, attackId: number, critical: boolean, source: 'player' | 'knight' | 'enemy' = 'player', exact = false, damageLabel?:string): void {
    // 同じ敵を倒した後に、追加の経験値や回復を発生させません。
    if (slime.hp <= 0 || this.finished) return;
    // オーバーキル分を除いた、実際に減ったHPだけを記録します。
    const ward=slime.species==='necromancer'&&this.slimes.some(other=>other.hp>0&&other.summonOwnerId===slime.id&&Math.hypot(other.x-slime.x,other.y-slime.y)<=this.balance.necromancerWardRangeTiles*32)?1-this.balance.necromancerWardReductionPercent/100:1;
    let damage = Math.min(slime.hp, exact ? Math.max(0, power) : Math.max(1, Math.floor(power*ward-(slime.finalBoss?finalBossStats(slime.finalBoss,this.balance).defense:slime.guardian?slime.guardian.defense:slime.spawnStats?slime.spawnStats.defense:slime.species?newEnemyStats(slime.species,this.balance,slime.spawnStats).defense:0))));
    // 回避戦の攻撃中は守りが強く、反撃時間には生存する仲間も通常ダメージを与えます。
    const opening=!this.room.echoBoss||!slime.finalBoss||slime.finalBoss.duel?.phase==='opening';
    damage*=opening?1:duelRules.closedDamageMultiplier;slime.hp-=damage;
    // 半分以下になった瞬間だけ変身し、HPを回復・再設定しません。
    if(!this.room.echoBoss&&slime.finalBoss?.form===1&&slime.hp<=slime.finalBoss.power.maxHp/2){slime.finalBoss.form=2;if(slime.hp>0){this.finalMonologue={line:0,elapsed:0};}slime.phase='recover';slime.until=this.elapsed+this.balance.finalBossTransformPauseMs;this.comments.add('黒い姿が砕けて……神様の本当の姿が！ 同じHPのまま、力が増しています。気を付けて！',this.elapsed,'dialogue','天使');}
    slime.flashUntil = this.elapsed + 120; if (source === 'player') this.log({ kind: 'hit', attackId, amount: damage, critical });
    // クリティカルは金色、通常ダメージは白で知らせます。
    this.combatTexts.push({ x: slime.x, y: slime.y - 48, id: ++this.textId, text: `${damageLabel?damageLabel+' ':critical?'CRITICAL ':''}${Number(damage.toFixed(1))}`, color: critical ? '#ffe39a' : '#ffffff', started: this.elapsed, until: this.elapsed + 800 });
    // 吸収は命中時点で強化が有効な場合だけで、最大HPを超えません。
    if (source === 'player' && this.elapsed < this.buffUntil && this.player.hp > 0) {
      // 吸収も共通入口を通し、影の傷と回復記録を一致させます。
      this.healMember(this.player,this.stats.maxHp,damage*this.balance.skill2LifestealPercent/100);
    }
    // 撃破した瞬間にだけ、1体分の経験値を加えます。
    if (slime.hp === 0) {
      this.recordStolenKill(slime,source);
      // ミミックの装備は撃破時に一度だけ出し、開封時の通常報酬とは重ねません。
      if(slime.mimicReward){slime.mimicReward=false;this.drops.push({x:slime.x,y:slime.y,id:++this.dropId,count:1,kind:rollChestWeapon([this.player.job,...this.knights.filter(k=>k.rescued).map(k=>k.job)],this.random,this.chestBalance)});}
      // 神様は撃破クリアを優先し、通常モンスターだけ薬のドロップを抽選します。
      if(slime.guardian){const event=this.guardianEvent;if(event&&event.phase==='fighting'){event.phase='talking';event.line=0;event.lineElapsed=0;this.attackWarnings=[];this.arrows=[];this.projectiles=[];this.gainExperience(this.balance.guardianExperience);}}
      else if (slime.boss) this.result = 'won';
      // 抽選はHPが0になった瞬間に1回だけ行い、死体への追撃で増やせません。
      else { if (source !== 'enemy'&&slime.summonOwnerId===undefined) this.gainExperience(slime.spawnStats?.experience ?? (slime.species?newEnemyStats(slime.species,this.balance,slime.spawnStats).experience:slime.beast==='dragon'?this.balance.dragonExperience:slime.beast==='golem'?this.balance.golemExperience:slime.skeleton ? this.balance.skeletonExperience : this.balance.slimeExperience)); if (slime.summonOwnerId===undefined&&this.random() < this.goodChance(this.balance.potionDropPercent) / 100) this.drops.push({ x: slime.x, y: slime.y, id: ++this.dropId, count: this.balance.potionDropCount, kind: 'potion' }); }
    }
  }
  // 前方の扇内にいて、壁に遮られていない敵だけへ命中させます。
  private hitFan(range: number, arcDegrees: number, power: number, id: number, critical: boolean, origin: Point = this.player, facing = this.player.angle, ailment?: AilmentKind): void {
    // 各敵の方向を、自分の向きからの角度差へ変換します。
    for (const slime of this.slimes) {
      // -π〜πへそろえると、左右どちら向きでも同じ範囲を使えます。
      const angle = Math.atan2(slime.y - origin.y, slime.x - origin.x), difference = Math.atan2(Math.sin(angle - facing), Math.cos(angle - facing));
      // 一つの技で各敵へ1回だけダメージを与えます。
      if (slime.hp > 0 && this.inFan(origin,slime,facing,range,arcDegrees,this.bossHitRadius(slime))) { this.hit(slime, power, id, critical); this.weaponContact({kind:'enemy',id:slime.id},ailment); }
    }
    // プレイヤーの通常攻撃・必殺斬りは、扇に入った騎士にも当たります。
    for (const knight of this.knights) if (this.inFan(origin, knight, facing, range, arcDegrees)) this.weaponAllyHit(knight,power,ailment);
  }
  // 解放レベル・CD・回避状態を確認して、押されたスキルを一度だけ発動します。
  private useSkill(skill: 1 | 2 | 3 | undefined, dodging: boolean): boolean {
    // スキル入力がないフレームでは、何も消費しません。
    if (!skill) return false;
    // 他の職業は共通の仲間スキルを手動で発動します。
    if (this.player.job !== 'warrior') return this.useJobSkill(this.player, skill, dodging);
    // 必要なレベルと、現在の待ち時間を確認します。
    const b = this.balance, level = [b.firstSkillLevel, b.secondSkillLevel, b.thirdSkillLevel][skill - 1], seconds = Math.max(0, (this.skillReady[skill - 1] - this.elapsed) / 1000);
    // 失敗理由を短く示し、失敗時にCDを消費しません。
    if (this.player.level < level || seconds > 0 || dodging) { this.skillMessage = this.player.level < level ? `スキル${skill}はLv.${level}で解放` : dodging ? '回避中はスキルを使えません' : `スキル${skill}：あと${seconds.toFixed(1)}秒`; this.skillMessageUntil = this.elapsed + 1800; return false; }
    // CDは押した時点から数え、強化の重ね掛けは行いません。
    this.skillReady[skill - 1] = this.elapsed + [b.skill1CooldownSeconds, b.skill2CooldownSeconds, b.skill3CooldownSeconds][skill - 1] * 1000;
    // 自己強化は攻撃回数として数えず、攻撃力上昇と吸収を同時に有効にします。
    if (skill === 2) { this.buffUntil = this.elapsed + b.skill2DurationSeconds * 1000; this.skillMessage = '自己強化！ 攻撃力アップ・ダメージ吸収'; this.skillMessageUntil = this.elapsed + 2200; return true; }
    // 攻撃スキルは通常攻撃と同じ記録形式を使い、命中率の集計に含めます。
    const id = ++this.attackId, critical = skill === 3 || this.random() < this.warriorCriticalChance / 100; this.log({ kind: 'attack', attackId: id });
    // 発射時の基礎攻撃力で斬撃の威力を決め、最長10マスを飛ばします。
    if (skill === 1) this.projectiles.push({ x: this.player.x, y: this.player.y, angle: this.player.angle, remaining: b.skill1RangeTiles * this.room.tileSize, damage: this.stats.attack * b.skill1DamageMultiplier * (critical ? b.criticalDamageMultiplier : 1), critical, attackId: id });
    // 第3スキルの倍率は確定クリティカル込みで、通常のクリティカル倍率を二重に掛けません。
    else { const origin = { x: this.player.x, y: this.player.y }, facing = this.player.angle, power = this.stats.attack * b.skill3DamageMultiplier, target = { x: origin.x + Math.cos(facing) * b.skill3RangeTiles * 32, y: origin.y + Math.sin(facing) * b.skill3RangeTiles * 32 }, shape: AttackShape = { kind: 'melee', range: b.skill3RangeTiles * 32, arc: b.skill3ArcDegrees, radius: 0, friendRadius: b.playerRadius, enemyRadius: b.slimeRadius, margin: b.allyFFSafetyMargin }; this.queueAreaAttack('player', origin, target, shape, () => { this.fan = { ...origin, angle: facing, until: this.elapsed + 400 }; this.hitFan(shape.range, shape.arc, power, id, true, origin, facing); }); }
    // 操作が受理されたことを、画面の案内へ渡します。
    this.skillMessage = skill === 1 ? '飛ぶ斬撃！' : '必殺斬り！ 確定クリティカル'; this.skillMessageUntil = this.elapsed + 1800; return true;
  }
  // 飛ぶ斬撃を小刻みに進め、敵や壁を通り抜けないようにします。
  private advanceProjectiles(dt: number): void {
    // 消滅しなかった斬撃だけを、次のフレームへ残します。
    this.projectiles = this.projectiles.filter(shot => {
      // 別の斬撃で勝敗が決まったら、残りの斬撃を命中させません。
      if (this.finished) return false;
      // 今回の移動を残り飛距離に収め、最大4ピクセルずつ調べます。
      let travel = Math.min(shot.remaining, this.balance.skill1SpeedTilesPerSecond * this.room.tileSize * dt / 1000);
      // 最初に当たった敵または壁で消滅します。
      while (travel > 0) {
        // 最後の移動だけ短くし、10マスの上限を越えません。
        const step = Math.min(4, travel); shot.x += Math.cos(shot.angle) * step; shot.y += Math.sin(shot.angle) * step; shot.remaining -= step; travel -= step;
        // マップ外や壁に触れたら、ここで止めます。
        if (!canStand(this.room, shot.x, shot.y, this.balance.skill1Radius)) return false;
        // 複数の敵が近い場合は、現在位置から最も近い敵を優先します。
        const enemy = this.slimes.filter(slime => slime.hp > 0 && Math.hypot(slime.x - shot.x, slime.y - shot.y) <= this.enemyHitRadius(slime) + this.balance.skill1Radius && lineClear(this.room, shot, slime)).sort((a, b) => Math.hypot(a.x - shot.x, a.y - shot.y) - Math.hypot(b.x - shot.x, b.y - shot.y))[0];
        // 騎士が手前にいる場合は、飛ぶ斬撃も味方へ当たって消えます。
        const ally = this.knights.filter(knight => knight.hp > 0 && Math.hypot(knight.x - shot.x, knight.y - shot.y) <= this.balance.playerRadius + this.balance.skill1Radius && lineClear(this.room, shot, knight)).sort((a, b) => Math.hypot(a.x - shot.x, a.y - shot.y) - Math.hypot(b.x - shot.x, b.y - shot.y))[0]; if (ally && (!enemy || Math.hypot(ally.x - shot.x, ally.y - shot.y) <= Math.hypot(enemy.x - shot.x, enemy.y - shot.y))) { this.hurtKnight(ally, shot.damage, true, { kind: 'player' }); return false; }
        // 貫通はさせず、一度命中したら斬撃を消します。
        if (enemy) { this.hit(enemy, shot.damage, shot.attackId, shot.critical); return false; }
      }
      // 最長距離に到達した斬撃は残しません。
      return shot.remaining > 0.00001;
    });
  }
  // 撃破経験値を主人公と救出済み仲間へ均等分配し、上限到達者の余りも再分配します。
  private gainExperience(amount: number): void {
    // 撃破時に生きている救出済みメンバーだけを選び、死亡中の取り分は生存者へ回します。
    const members = [this.player, ...this.knights.filter(knight => knight.rescued)].filter(member => member.hp > 0), before = members.map(member => ({ level: member.level, maxHp: member === this.player ? this.stats.maxHp : knightStats(member.level, this.balance, (member as Knight).job).maxHp }));
    // 仲間にも主人公と共通の必要経験値・最大レベルを適用します。
    distributeExperience(members, amount, this.balance);
    // 上昇した最大HP分だけ生存者を回復し、各人のレベルアップを通知します。
    members.forEach((member, index) => { const maxHp = member === this.player ? this.stats.maxHp : knightStats(member.level, this.balance, (member as Knight).job).maxHp; if (member.hp > 0) member.hp = Math.min(maxHp, member.hp + Math.max(0, maxHp - before[index].maxHp)); if (member.level > before[index].level) { this.comments.add(allyDisplayName(member.job,member.level,this.balance)+' Lv.'+before[index].level+' → Lv.'+member.level,this.elapsed,'growth'); this.combatTexts.push({ ...member, y: member.y - 80, id: ++this.textId, text: (member === this.player ? allyDisplayName(this.player.job, member.level, this.balance) : allyProfile((member as Knight).job, this.balance).name) + ' Lv.' + member.level + ' レベルアップ！', color: '#ffe39a', started: this.elapsed, until: this.elapsed + 2500 }); } });
  }
  // 出現間隔ごとに、プレイヤーとつながる安全な床から1マスを抽選します。
  private spawn(): void {
    // 倒れた敵を取り除き、長時間遊んでも敵データが増え続けないようにします。
    this.slimes = this.slimes.filter(slime => slime.hp > 0);
    // 同時出現数の上限に達していたら、今回は出現させません。
    if (this.slimes.length >= this.balance.maxMonsters) return;
    // プレイヤーの現在のマスを、つながる通路を探す出発点にします。
    const start = { x: Math.floor(this.player.x / this.room.tileSize), y: Math.floor(this.player.y / this.room.tileSize) };
    // 未探索のマスと訪問済みの印を用意し、同じマスを何度も調べません。
    const queue = [start], visited = new Set([`${start.x},${start.y}`]);
    // 候補を1件だけ保持する抽選で、広いマップでも余計な配列を作りません。
    let chosen: Point | undefined, count = 0;
    // 上下左右につながる、敵が通れる床を順に調べます。
    for (let index = 0; index < queue.length; index++) {
      // マスの中央を出現位置にします。
      const cell = queue[index], point = { x: (cell.x + 0.5) * this.room.tileSize, y: (cell.y + 0.5) * this.room.tileSize };
      // 壁の中・プレイヤーの近く・既存の敵との重なりを除外します。
      if (canStand(this.room, point.x, point.y, this.balance.slimeRadius) && this.statues.every(s=>s.phase==='awakened'||Math.hypot(s.x-point.x,s.y-point.y)>=34) && Math.hypot(point.x - this.player.x, point.y - this.player.y) >= this.balance.spawnMinDistanceTiles * this.room.tileSize && this.slimes.every(slime => Math.hypot(point.x - slime.x, point.y - slime.y) >= this.balance.slimeRadius * 2)) {
        // 候補が増えるたびに選び直すと、全候補から均等に1つを選べます。
        count++; if (this.random() < 1 / count) chosen = point;
      }
      // 壁で分断された別の部屋には出現させません。
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        // 隣のマスの番号を作ります。
        const x = cell.x + dx, y = cell.y + dy, key = `${x},${y}`;
        // 未訪問で通れるマスだけを探索へ追加します。
        if (!visited.has(key) && canStand(this.room, (x + 0.5) * this.room.tileSize, (y + 0.5) * this.room.tileSize, this.balance.slimeRadius)) { visited.add(key); queue.push({ x, y }); }
      }
    }
    // 場所がなければ次回を待ち、場所があれば地形の候補から種類を抽選します。
    if (chosen) { const skeleton=this.random()<this.balance.skeletonSpawnPercent/100,enemy=this.makeSlime({...chosen,kind:rollNaturalEnemy(this.room.roomId,this.random())??(this.random()<this.balance.hobgoblinSpawnPercent/100?'hobgoblin':rollBeast(this.random(),this.balance)??rollEnemyKind(skeleton,this.random(),this.balance))}); this.slimes.push(enemy); }
  }
  // 発射済みの敵の矢を細かく進め、高速でも壁やプレイヤーを飛び越えさせません。
  private advanceArrows(dt: number): void {
    // 消えなかった矢だけを次の更新に残します。
    this.arrows = this.arrows.filter(arrow => {
      // 他の矢で勝敗が決まった場合、後続の矢で結果を上書きしません。
      if (this.finished) return false;
      // 1回の移動を残距離以内へ収めます。
      let travel = Math.min(arrow.remaining, (arrow.speed??this.balance.skeletonArrowSpeed) * dt / 1000);
      // 最大4ピクセルずつ進めて衝突を確認します。
      while (travel > 0) {
        // 発射時の方向を保ち、後からプレイヤーを追尾しません。
        const step = Math.min(4, travel); arrow.x += Math.cos(arrow.angle) * step; arrow.y += Math.sin(arrow.angle) * step; arrow.remaining -= step; travel -= step;
        // 壁・マップ端に触れた矢は消えます。
        if (!canStand(this.room, arrow.x, arrow.y, 3)) return false;
        // 発射した本人以外の敵や騎士にも当たり、最初の接触で矢を消します。
        const enemy = this.slimes.filter(enemy => enemy.hp > 0 && enemy.id !== arrow.ownerId && Math.hypot(enemy.x - arrow.x, enemy.y - arrow.y) <= this.balance.slimeRadius + 3 && lineClear(this.room, arrow, enemy)).sort((a, b) => Math.hypot(a.x - arrow.x, a.y - arrow.y) - Math.hypot(b.x - arrow.x, b.y - arrow.y))[0]; const knight = this.knights.find(knight => knight.hp > 0 && Math.hypot(knight.x - arrow.x, knight.y - arrow.y) <= this.balance.playerRadius + 3 && lineClear(this.room, arrow, knight));
        // プレイヤーに先に触れた場合は、回避を含む共通の被弾処理へ進みます。
        const heroDistance = this.player.hp > 0 ? Math.hypot(this.player.x - arrow.x, this.player.y - arrow.y) : Infinity; if (heroDistance > this.balance.playerRadius + 3 || (enemy && Math.hypot(enemy.x - arrow.x, enemy.y - arrow.y) < heroDistance) || (knight && Math.hypot(knight.x - arrow.x, knight.y - arrow.y) < heroDistance)) { if (knight && (!enemy || Math.hypot(knight.x - arrow.x, knight.y - arrow.y) <= Math.hypot(enemy.x - arrow.x, enemy.y - arrow.y))) { this.enemyContact({kind:'ally',id:knight.id},arrow.damage??this.balance.skeletonDamage,arrow.ownerId,arrow.ailment,arrow.web); return false; } if (enemy) { this.enemyContact({kind:'enemy',id:enemy.id},arrow.damage??this.balance.skeletonDamage,arrow.ownerId,arrow.ailment,arrow.web); return false; } }
        // 回避中や被弾直後はダメージを与えず、接触した矢自体は消します。
        if (this.player.hp > 0 && Math.hypot(this.player.x - arrow.x, this.player.y - arrow.y) <= this.balance.playerRadius + 3) {
          // 防御力を引いたダメージを記録し、HPは0未満へ落としません。
          this.enemyContact({kind:'player'},arrow.damage??this.balance.skeletonDamage,arrow.ownerId,arrow.ailment,arrow.web);
          // 同じ矢の多重命中を防ぎます。
          return false;
        }
      }
      // 最大飛距離に達した矢は消します。
      return arrow.remaining > 0.00001;
    });
  }
  // 特性を先に判定し、回復・逃走・召喚・連撃を通常攻撃と二重実行しません。
  private advanceEnemyTrait(enemy:Slime,target:Point,dt:number):boolean {
    const b=this.balance,kind=enemy.species!,stats=newEnemyStats(kind,b,enemy.spawnStats),distance=Math.hypot(target.x-enemy.x,target.y-enemy.y);
    // メタルは敵から離れる安全な方向を探し、壁に当たれば斜めへ逃げます。
    if(kind==='metal-slime'){enemy.phase='chase';if(distance>b.monsterDetectionTiles*32)return true;const angle=Math.atan2(enemy.y-target.y,enemy.x-target.x);for(const offset of [0,.5,-.5,1,-1,1.57,-1.57]){const dx=Math.cos(angle+offset)*stats.speed*dt/1000,dy=Math.sin(angle+offset)*stats.speed*dt/1000;if(canStand(this.room,enemy.x+dx,enemy.y+dy,b.slimeRadius)){this.move(enemy,dx,dy,b.slimeRadius);break;}}return true;}
    // 三段構えは予兆後に近接2回、最後に一度射撃します。死亡後はAI入口で停止します。
    if(enemy.machineCombo){const combo=enemy.machineCombo;if(this.elapsed<combo.next)return true;if(combo.stage===2){this.enemyArea(enemy,stats.meleeRange,stats.damage*b.killerMachineMeleeMultiplier);combo.stage=3;combo.next=this.elapsed+b.killerMachineHitIntervalMs;}else{this.arrows.push({x:enemy.x,y:enemy.y,angle:combo.angle,remaining:stats.rangedRange,ownerId:enemy.id,damage:stats.damage*b.killerMachineArrowMultiplier,speed:stats.projectileSpeed});enemy.machineCombo=undefined;enemy.phase='recover';enemy.until=this.elapsed+stats.recovery;}return true;}
    // 詠唱中・攻撃後の休憩中は、新しい回復や召喚を割り込ませません。
    if(enemy.phase==='warning'||enemy.phase==='recover')return false;
    // 回復役はHPの低い生存敵を優先。ダークエルフは本人のHP不足を最優先にします。
    if(kind==='goblin-shaman'||kind==='dark-elf'){const elf=kind==='dark-elf',range=(elf?b.darkElfHealRangeTiles:b.goblinShamanHealRangeTiles)*32,threshold=elf?b.darkElfHealThresholdPercent:100,candidates=this.slimes.filter(e=>e.hp>0&&e.hp<enemyMaxHp(e,b)*threshold/100&&Math.hypot(e.x-enemy.x,e.y-enemy.y)<=range&&lineClear(this.room,enemy,e)).sort((a,c)=>a.hp/enemyMaxHp(a,b)-c.hp/enemyMaxHp(c,b));const patient=elf&&enemy.hp<stats.hp*threshold/100?enemy:candidates[0];if(patient&&this.elapsed>=(enemy.healReady??0)){const amount=Math.min(enemyMaxHp(patient,b)-patient.hp,enemyMaxHp(patient,b)*(elf?b.darkElfHealPercent:b.goblinShamanHealPercent)/100);patient.hp+=amount;enemy.healReady=this.elapsed+(elf?b.darkElfHealCooldownSeconds:b.goblinShamanHealCooldownSeconds)*1000;enemy.healTargetId=patient.id;enemy.healVisualUntil=this.elapsed+500;this.combatTexts.push({...patient,y:patient.y-48,id:++this.textId,text:'+'+Number(amount.toFixed(1))+' HP',color:'#9de8bd',started:this.elapsed,until:this.elapsed+900});return true;}}
    // 召喚は認知範囲・壁・自分の上限・全体上限を守り、空きがない場合もCDへ入ります。
    if((kind==='goblin-king'||kind==='necromancer')&&distance<=b.monsterDetectionTiles*32&&lineClear(this.room,enemy,target)&&this.elapsed>=(enemy.summonReady??0)){const king=kind==='goblin-king';enemy.summonReady=this.elapsed+(king?b.goblinKingSummonCooldownSeconds:b.necromancerSummonCooldownSeconds)*1000;this.summonEnemyGroup(enemy,king);}
    return false;
  }
  // 召喚位置は近傍の床だけから探し、同じ場所へ重ねません。
  private summonEnemyGroup(owner:Slime,king:boolean):void {
    const b=this.balance,alive=this.slimes.filter(e=>e.hp>0),own=alive.filter(e=>e.summonOwnerId===owner.id).length,count=Math.max(0,Math.min(king?b.goblinKingSummonCount:b.necromancerSummonCount,(king?b.goblinKingSummonLimit:b.necromancerSummonLimit)-own,b.maxMonsters-alive.length));let created=0;
    for(let radius=48;radius<=160&&created<count;radius+=32)for(let i=0;i<12&&created<count;i++){const p={x:owner.x+Math.cos(i*Math.PI/6)*radius,y:owner.y+Math.sin(i*Math.PI/6)*radius};if(!canStand(this.room,p.x,p.y,b.slimeRadius)||this.statues.some(s=>s.phase!=='awakened'&&Math.hypot(s.x-p.x,s.y-p.y)<34)||!lineClear(this.room,owner,p)||this.slimes.some(e=>e.hp>0&&Math.hypot(e.x-p.x,e.y-p.y)<34)||[this.player,...this.knights].some(e=>e.hp>0&&Math.hypot(e.x-p.x,e.y-p.y)<34))continue;const kind:EnemySpawn['kind']=king?(this.random()<b.goblinKingHobPercent/100?'hobgoblin':(['goblin','goblin-archer','goblin-shaman'] as const)[Math.min(2,Math.floor(this.random()*3))]):'skeleton',spawn=this.makeSlime({...p,kind});spawn.summonOwnerId=owner.id;this.slimes.push(spawn);created++;}
    if(created)this.comments.add((king?'ゴブリンキング':'ネクロマンサー')+'が'+created+'体を召喚',this.elapsed);
  }
  // 距離に応じた仮行動。予兆中の照準を固定し、既存のFF・壁・回避判定を使います。
  private advanceNewEnemy(enemy:Slime,target:Point,dt:number):void {
    // それぞれのHP・攻撃・防御・速度は専用のJSON項目から読みます。
    const s=newEnemyStats(enemy.species!,this.balance,enemy.spawnStats),dx=target.x-enemy.x,dy=target.y-enemy.y,distance=Math.hypot(dx,dy);
    // 固有行動は死亡・停止の共通判定を通過した敵だけが実行します。
    if(this.advanceEnemyTrait(enemy,target,dt))return;
    // 攻撃後は休憩し、同じ攻撃を毎フレーム命中させません。
    if(enemy.phase==='recover'){if(this.elapsed>=enemy.until)enemy.phase='idle';return;}
    // 予兆を終えたら近接範囲攻撃か、直進する矢／魔法を一度だけ出します。
    if(enemy.phase==='warning'){if(this.elapsed<enemy.until)return;if(enemy.species==='killer-machine'){this.enemyArea(enemy,s.meleeRange,s.damage*this.balance.killerMachineMeleeMultiplier);enemy.machineCombo={stage:2,next:this.elapsed+this.balance.killerMachineHitIntervalMs,angle:enemy.attackAngle??0};return;}if(enemy.rangedAttack)this.arrows.push({x:enemy.x,y:enemy.y,angle:enemy.attackAngle??0,remaining:s.rangedRange,ownerId:enemy.id,damage:s.damage,speed:s.projectileSpeed,magic:['demon','kraken','lava-lizard','goblin-shaman','dark-elf','necromancer'].includes(enemy.species!),web:enemy.species==='spider',ailment:enemyAilment(enemy.variant)});else this.enemyArea(enemy,s.meleeRange,s.damage);enemy.attackVisualUntil=this.elapsed+250;enemy.phase='recover';enemy.until=this.elapsed+s.recovery;return;}
    // 壁の向こうや認知距離外へは攻撃・追跡しません。
    if(distance>this.balance.monsterDetectionTiles*32||!lineClear(this.room,enemy,target)){enemy.phase='idle';return;}
    // 近距離を優先し、遠距離を使える敵だけ射程内から発射します。
    if(distance<=s.meleeRange||s.ranged&&distance<=s.rangedRange){enemy.rangedAttack=['spider','goblin-archer','goblin-shaman','necromancer'].includes(enemy.species!)||distance>s.meleeRange;enemy.blast={x:enemy.x,y:enemy.y};enemy.attackAngle=Math.atan2(dy,dx);enemy.phase='warning';enemy.until=this.elapsed+s.warning;}else{enemy.phase='chase';this.move(enemy,dx/distance*s.speed*dt/1000,dy/distance*s.speed*dt/1000,this.balance.slimeRadius);}
  }
  // 新種の攻撃は位置・向きを予兆開始時に固定し、見てから避けられるようにします。
  private advanceBeast(enemy:Slime,target:Point,dt:number):void {
    // 職業ではなく敵種ごとの設定を選び、後からJSONだけで調整できるようにします。
    const b=this.balance,dragon=enemy.beast==='dragon',range=(dragon?b.dragonRangeTiles:b.golemRangeTiles)*32,warning=dragon?b.dragonWarningMs:b.golemWarningMs,speed=enemy.spawnStats?.speed ?? (dragon?b.dragonSpeed:b.golemSpeed),dx=target.x-enemy.x,dy=target.y-enemy.y,distance=Math.hypot(dx,dy);
    // 攻撃後の休憩中には移動・再攻撃をしません。
    if(enemy.phase==='recover'){if(this.elapsed>=enemy.until)enemy.phase='idle';return;}
    // 予兆終了で一度だけ判定します。扇形は正面、叩きつけは周囲全体です。
    if(enemy.phase==='warning'){if(this.elapsed<enemy.until)return;const facing=enemy.attackAngle??0,sector=(point:Point)=>!dragon||Math.abs(Math.atan2(Math.sin(Math.atan2(point.y-enemy.blast.y,point.x-enemy.blast.x)-facing),Math.cos(Math.atan2(point.y-enemy.blast.y,point.x-enemy.blast.x)-facing)))<=b.dragonArcDegrees*Math.PI/360;this.enemyArea(enemy,range,enemy.spawnStats?.damage ?? (dragon?b.dragonDamage:b.golemDamage),sector);enemy.attackVisualUntil=this.elapsed+300;enemy.phase='recover';enemy.until=this.elapsed+(dragon?b.dragonRecoveryMs:b.golemRecoveryMs);return;}
    // 15マスの認知範囲と壁判定を共用し、見えない相手へは近づきません。
    if(distance>b.monsterDetectionTiles*32||!lineClear(this.room,enemy,target)){enemy.phase='idle';return;}
    // 射程内なら予兆開始、射程外なら地上を歩いて接近します。
    if(distance<=range){enemy.phase='warning';enemy.blast={x:enemy.x,y:enemy.y};enemy.attackAngle=Math.atan2(dy,dx);enemy.until=this.elapsed+warning;}else{enemy.phase='chase';this.move(enemy,dx/distance*speed*dt/1000,dy/distance*speed*dt/1000,b.slimeRadius);}
  }
  // 同じ陣営の負傷者を探し、低いHP割合を優先して1体だけ回復します。
  private advanceHealSlime(healer: Slime,dt: number): void {
    const b=this.balance,maxHp=(enemy:Slime)=>enemyMaxHp(enemy,b),target=this.slimes.filter(enemy=>enemy.id!==healer.id&&enemy.hp>0&&enemy.hp<maxHp(enemy)&&Math.hypot(enemy.x-healer.x,enemy.y-healer.y)<=b.monsterDetectionTiles*32&&lineClear(this.room,healer,enemy)).sort((a,c)=>a.hp/maxHp(a)-c.hp/maxHp(c))[0];healer.phase='idle';if(!target)return;
    // 射程外なら壁を守って接近します。回復のために壁抜けやプレイヤー攻撃はしません。
    const dx=target.x-healer.x,dy=target.y-healer.y,distance=Math.hypot(dx,dy);if(distance>b.healSlimeRangeTiles*32){this.move(healer,dx/distance*(healer.spawnStats?.speed ?? b.slimeSpeed)*dt/1000,dy/distance*(healer.spawnStats?.speed ?? b.slimeSpeed)*dt/1000,b.slimeRadius);return;}
    // 満タン以上には回復せず、死亡者を起こしません。自分自身も対象外です。
    if(this.elapsed<(healer.healReady??0))return;const amount=Math.min(maxHp(target)-target.hp,maxHp(target)*b.healSlimeHealPercent/100);target.hp+=amount;healer.healReady=this.elapsed+b.healSlimeCooldownSeconds*1000;healer.healTargetId=target.id;healer.healVisualUntil=this.elapsed+450;this.combatTexts.push({...target,y:target.y-48,id:++this.textId,text:'+'+Number(amount.toFixed(1))+' HP',color:'#ffa5d5',started:this.elapsed,until:this.elapsed+900});
  }
  // 敵の属性攻撃は、通常の命中・回避・カウンターを確かめてから状態を付与します。
  private enemyContact(target: AttackSource,power: number,ownerId?:number,ailment?:AilmentKind,web=false,duelHit=false): void {
    const member=this.statusMember(target);if(!member||member.hp<=0)return;
    // 連続する光線への反射も、通常被弾と同じ間隔で1回にまとめます。
    if(duelHit&&this.elapsed<(member as Knight).hurtUntil)return;
    // 裏ボスのすべての攻撃に同じ低威力上限を適用します。回避・防御・反射はその後に従来どおり判定します。
    const echoHit=this.room.echoBoss&&target.kind!=='enemy'&&this.slimes.some(e=>e.id===ownerId&&e.finalBoss);
    if(echoHit){const maxHp=target.kind==='player'?this.stats.maxHp:knightStats((member as Knight).level,this.balance,(member as Knight).job).maxHp;power=echoHitPower(power,maxHp);}
    // 回避中に敵の攻撃が実際に重なったときだけ成功を記録し、同じ回避の多段命中は一度にまとめます。
    if(member===this.player&&this.elapsed<this.player.dodgeUntil&&this.successfulDodgeUntil!==this.player.dodgeUntil){this.successfulDodgeUntil=this.player.dodgeUntil;this.log({kind:'dodge-success'});}
    const before=member.hp,actor=target.kind==='enemy'?undefined:member as Knight,source:AttackSource|undefined=ownerId===undefined?undefined:{kind:'enemy',id:ownerId},counter=actor&&this.elapsed<actor.counterUntil&&this.elapsed>=actor.dodgeUntil;
    // 傷が最大の間だけ最低ダメージの基準を設けます。通常敵・FFには適用しません。
    const hitFloor=duelHit?(target.kind==='player'?this.stats.maxHp:knightStats((member as Knight).level,this.balance,(member as Knight).job).maxHp)*duelRules.hitPercent/100:echoHit?echoWoundHitFloor(member as Knight,target.kind==='player'?this.stats.maxHp:knightStats((member as Knight).level,this.balance,(member as Knight).job).maxHp,this.elapsed):0;
    // FFで別の敵へ当たった場合も、属性耐性と同じ付与入口を使います。
    if(target.kind==='enemy')this.hit(member as Slime,power,0,false,'enemy');else if(target.kind==='player')this.hurtPlayer(power,false,source,hitFloor);else this.hurtKnight(member as Knight,power,false,source,hitFloor);
    if(duelHit&&counter)(member as Knight).hurtUntil=this.elapsed+this.balance.hurtInvincibleMs;
    // 回避・反射・被弾無敵では傷を増やさず、生存中の実被弾だけ蓄積します。
    if(echoHit&&member.hp>0&&member.hp<before){const old=(member as Knight).echoWoundStacks??0;const stacks=addEchoWound(member as Knight,this.elapsed,!!this.echoDuel);if(old===0||old!==stacks&&stacks===3)this.comments.add('影の傷で回復が弱まっています！ 少しの間、攻撃を避けましょう！',this.elapsed,'dialogue','天使');}
    if(ailment&&(member.hp<before||counter))this.applyStatus(target,ailment,source);
    // 回避・被弾無敵で防がれた糸は減速させません。
    if(web&&(member.hp<before||counter))this.applySlow(target,source);
  }
  // 敵の範囲攻撃も自分以外の全員に当たり、壁越しには当たりません。
  private enemyArea(attacker: Slime, radius: number, power: number, sector: (point:Point)=>boolean = ()=>true): void {
    // 円へ入ったかと、壁に遮られていないかを共通で調べます。
    const inside = (point: Point, size: number) => Math.hypot(point.x - attacker.blast.x, point.y - attacker.blast.y) <= radius + size && sector(point) && lineClear(this.room, attacker.blast, point);
    // プレイヤーへの攻撃には回避・防御・無敵を適用します。
    if (inside(this.player, this.balance.playerRadius)) this.enemyContact({kind:'player'},power,attacker.id,enemyAilment(attacker.variant)); if (this.finished) return;
    // 味方の騎士と、攻撃者以外の敵へも同じ円で判定します。
    for (const knight of this.knights) if (inside(knight, this.balance.playerRadius)) this.enemyContact({kind:'ally',id:knight.id},power,attacker.id,enemyAilment(attacker.variant)); if (this.finished) return; for (const enemy of this.slimes) if (enemy.id !== attacker.id && enemy.hp > 0 && inside(enemy, this.balance.slimeRadius)) { this.enemyContact({kind:'enemy',id:enemy.id},power,attacker.id,enemyAilment(attacker.variant)); if (this.finished) break; }
  }
  // 操作キャラだけが像を起動します。壁越し・死亡・敵上限・重なりを確かめます。
  private advanceStatues():void {
    if(this.player.hp<=0)return;const b=this.balance;
    for(const statue of this.statues){if(this.awakenedStatues.has(statue.key)){statue.phase='awakened';continue;}if(statue.phase==='awakened')continue;const distance=Math.hypot(this.player.x-statue.x,this.player.y-statue.y),visible=lineClear(this.room,this.player,statue);statue.phase=visible&&distance<=b.gargoyleGlowRangeTiles*32?'glowing':'dormant';
      // 実体を作れた時だけ起動済みにし、次のフレームで同じ像から増やしません。
      if(!visible||distance>b.gargoyleWakeRangeTiles*32||this.slimes.filter(e=>e.hp>0).length>=b.maxMonsters||this.slimes.some(e=>e.hp>0&&Math.hypot(e.x-statue.x,e.y-statue.y)<b.slimeRadius*2)||[this.player,...this.knights].some(e=>e.hp>0&&Math.hypot(e.x-statue.x,e.y-statue.y)<b.playerRadius+b.slimeRadius))continue;
      const enemy=this.makeSlime({x:statue.x,y:statue.y,kind:'gargoyle',renderScale:statue.renderScale});statue.phase='awakened';this.awakenedStatues.add(statue.key);this.slimes.push(enemy);this.comments.add('石像がガーゴイルになった！',this.elapsed);
    }
  }
  // 移動を小分けにし、高速の回避でも壁を突き抜けないようにします。
  private move(entity: Point, dx: number, dy: number, radius: number): void {
    // 糸の効果中だけ移動量を減らし、全陣営の地上移動へ同じ倍率を適用します。
    if(this.elapsed<((entity as Point&{slowUntil?:number}).slowUntil??0)){const ratio=1-((entity as Point&{slowPercent?:number}).slowPercent??this.balance.spiderSlowPercent)/100;dx*=ratio;dy*=ratio;}
    // 奪取の疾走は全職共通で移動量へ掛けます。
    const stolenSpeed=this.stolen.multiplier(entity as Knight,'speed');dx*=stolenSpeed;dy*=stolenSpeed;
    // 像の間だけ障害物とし、床データを書き換えず起動後に通れるようにします。
    const clearStatue=(x:number,y:number)=>this.statues.every(s=>s.phase==='awakened'||Math.hypot(s.x-x,s.y-y)>=radius+this.balance.gargoyleStatueRadius*(s.renderScale??1));
    // 一度に動かす距離は最大4ピクセルです。
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 4));
    // 専用戦場へ入った後は円外へ出ません。予兆・安全円は全て壁のない内側です。
    const arena=this.echoDuel,combatant=entity===this.player||this.knights.some(k=>k===entity),insideArena=(x:number,y:number)=>!combatant||!arena||arena.phase==='approach'||Math.hypot(x-arena.center.x,y-arena.center.y)<=arena.radius-radius||Math.hypot(entity.x-arena.center.x,entity.y-arena.center.y)>arena.radius-radius&&Math.hypot(x-arena.center.x,y-arena.center.y)<Math.hypot(entity.x-arena.center.x,entity.y-arena.center.y);
    // 横・縦を別々に判定し、壁に沿って滑れるようにします。
    for (let step = 0; step < steps; step++) { if (canStand(this.room, entity.x + dx / steps, entity.y, radius)&&insideArena(entity.x+dx/steps,entity.y)&&clearStatue(entity.x+dx/steps,entity.y)) entity.x += dx / steps; if (canStand(this.room, entity.x, entity.y + dy / steps, radius)&&insideArena(entity.x,entity.y+dy/steps)&&clearStatue(entity.x,entity.y+dy/steps)) entity.y += dy / steps; }
  }
  // イベント番号を付けて、同じ記録の二重集計を防ぎます。
  private log(event: Omit<BattleEvent, 'id'>): void { this.events.push({ ...event, id: ++this.eventId }); }
  // 1フレーム分の操作と経過時間を処理します。
  step(deltaMs: number, input: Input): void {
    // 一時停止と勝敗後は、敵も経過時間も動かしません。
    if (this.paused || this.result !== 'playing') return;
    this.prepareFinalBoss();
    // 対話を読み終えるまでは、敵・移動・毒・蘇生・CDを一切進めません。
    if(this.finalIntroPending)return;
    if(this.finalBossTalking){this.advanceFinalMonologue(deltaMs);return;}
    // 神の割り込み中は専用の会話時計だけを進め、戦闘を停止します。
    if(this.guardianTalking){this.advanceGuardianDialogue(deltaMs);return;}
    // 全員が倒れたら、そのフレームで終了します。未救出の騎士は救助役になりません。
    this.checkTeamDefeat(); if (this.finished) return;
    // タブ復帰直後の大きな時間差を捨て、連続被弾やワープを防ぎます。
    const dt = Math.min(50, Math.max(0, deltaMs)); this.elapsed += dt; this.legendAcquisitions=this.legendAcquisitions.filter(notice=>notice.until>this.elapsed); this.advanceAilments(); if(this.finished)return; this.advanceNormalFollowups(); if(this.finished)return; this.advancePartyRegen(); this.magicAreas = this.magicAreas.filter(area => area.until > this.elapsed); this.laserBeams = this.laserBeams.filter(beam => beam.until > this.elapsed);
    // 短い名前で現在のプレイヤーと設定を参照します。
    const p = this.player, b = this.balance; this.manualAim = { ...input.aim };
    this.prepareFinalBoss();
    this.triggerGuardian();
    this.advanceStatues();
    // 手動職の再生・二段目・追尾の保持だけを進め、自動発動は行いません。
    if(p.hp>0&&p.job!=='warrior')this.advanceAllySkills(p,false);
    // 主人公が棺桶の間は入力を止めますが、生存する仲間と敵の時間は進めます。
    if (p.hp <= 0) input = { x: 0, y: 0, aim: { x: p.x, y: p.y }, attack: false, dodge: false };
    // 一時停止中は経過時間が進まないため、出現の時計も止まります。
    if (this.room.randomSpawns !== false && this.elapsed >= this.nextSpawn) { this.nextSpawn = this.elapsed + b.spawnIntervalSeconds * 1000; this.spawn(); }
    // カーソルがキャラと同位置のときは、直前の方向を保ちます。
    if (Math.hypot(input.aim.x - p.x, input.aim.y - p.y) > 1) p.angle = Math.atan2(input.aim.y - p.y, input.aim.x - p.x);
    // 斜め移動を正規化し、斜めだけ速くならないようにします。
    const length = Math.hypot(input.x, input.y), mx = length ? input.x / length : 0, my = length ? input.y / length : 0;
    // 回避は移動中なら移動方向、停止中ならカーソル方向へ進みます。
    if (input.dodge && this.elapsed >= p.dodgeReady) { p.dodgeX = length ? mx : Math.cos(p.angle); p.dodgeY = length ? my : Math.sin(p.angle); p.dodgeUntil = this.elapsed + b.dodgeDurationMs; p.dodgeReady = this.elapsed + b.dodgeCooldownMs; this.log({ kind: 'dodge' }); if(p.job==='archer'&&p.level>=b.awakeningLevel){const target=this.slimes.filter(enemy=>enemy.hp>0&&lineClear(this.room,p,enemy)).sort((a,c)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(c.x-p.x,c.y-p.y))[0];if(target)this.fireAllyShot(p,Math.atan2(target.y-p.y,target.x-p.x),1,this.elapsed<p.homingUntil);} }
    // 回避中は高速移動と無敵になり、その間は通常攻撃を受け付けません。
    const dodging = p.hp > 0 && this.elapsed < p.dodgeUntil;
    // 足元の当たり判定を使って移動します。
    const positionBeforeMove={x:p.x,y:p.y};
    const casting=p.job!=='warrior'&&this.attackWarnings.some(warning=>warning.ownerId==='player');
    if(p.dance)this.advanceDance(p,dt);else if (p.charge) this.advanceCharge(p,dt); else if(!casting) this.move(p, (dodging ? p.dodgeX * b.dodgeSpeed : mx * jobSpeed(p.job,p.level,this.elapsed,p.hasteUntil,b)*this.partySpeedMultiplier) * dt / 1000, (dodging ? p.dodgeY * b.dodgeSpeed : my * jobSpeed(p.job,p.level,this.elapsed,p.hasteUntil,b)*this.partySpeedMultiplier) * dt / 1000, b.playerRadius);
    // 実際に移動したかと、生存敵との距離だけを戦闘スタイルへ記録します。
    this.recordCombatStyle(dt,positionBeforeMove);
    // 消えたダメージ文字を片付け、長時間の戦闘でも増え続けないようにします。
    this.combatTexts = this.combatTexts.filter(text => text.until > this.elapsed);
    // 押した瞬間の操作だけを受け取り、停止中・死亡後・勝利後は冒頭の判定で何も使いません。
    if (p.hp > 0) { if(input.stolenSkill)this.stolen.use(input.aim); if (input.potion) this.usePotion(); if (input.interact) this.openChest(); this.collectPotions(); }
    // 奪取の連射・突進は、停止可能な戦闘時計で進めます。
    this.stolen.advance(dt);
    if(this.finished)return;
    // スキルと通常攻撃が同時入力されたら、スキルを優先します。
    const usedSkill = p.hp>0&&!p.charge&&!casting ? this.useSkill(input.skill, dodging) : false;
    // 通常攻撃の倍率は基礎攻撃力へ掛け、1回の攻撃につき1回だけ抽選します。
    if(p.hp>0&&p.job!=='warrior'){if(p.snipe&&(input.snipeReleased||input.snipeHeld===false))this.releaseSnipe();if(input.attack&&!usedSkill&&!dodging&&!casting&&!p.charge&&!p.snipe)this.jobAttack(p);this.attackReady=p.attackReady;this.slashUntil=p.slashUntil;this.slashAngle=p.angle;this.skillReady=p.skillReady;}
    // 戦士の従来の攻撃処理は、そのまま維持します。
    if (p.job==='warrior' && input.attack && !usedSkill && !dodging && this.elapsed >= this.attackReady) {
      // 全対象へ同じ威力を使い、途中のレベルアップで威力が変わらないようにします。
      const id = ++this.attackId, critical = this.random() < this.warriorCriticalChance / 100, power = this.stats.attack * b.normalAttackMultiplier * (critical ? b.criticalDamageMultiplier : 1);
      // 連打間隔と剣の表示時間を更新します。
      this.attackReady = this.elapsed + b.attackCooldownMs; this.slashUntil = this.elapsed + b.attackVisualMs; this.slashAngle = p.angle; this.log({ kind: 'attack', attackId: id });
      // 通常攻撃も扇の距離・角度・壁を共通処理で判定します。
      this.hitFan(b.attackRange, b.attackArc, power, id, critical,this.player,p.angle,this.weaponStatus);
      this.queueNormalFollowups(p,p.angle,power,critical);
    }
    // 発射済みの斬撃は、入力がなくても最大距離まで進みます。
    this.advanceProjectiles(dt);
    // 神様を倒したフレームは敵に反撃させず、ここで勝利を確定します。
    if (this.finished) return;
    // 救出済みの仲間だけを動かし、味方攻撃による勝敗もここで止めます。
    this.advanceKnights(dt); if (this.finished) return;
    // 味方に退避する1フレーム分を与えた後で、期限の来た範囲技を発動します。
    this.advanceAreaAttacks(); if (this.finished) return;
    // 敵の行動は、学習モデルを使わず固定ルールで進めます。
    for (const slime of this.slimes) {
      // 倒した敵は予兆中でも攻撃しません。
      if (this.finished) break; if (slime.hp <= 0) continue;
      // 円全体の攻撃は認知に依存しないため、ステルス中も予告どおり進みます。
      if(this.room.echoBoss&&slime.finalBoss){this.advanceEchoDuel(slime);continue;}
      // ヒールスライムは負傷した敵だけを支援し、プレイヤーや仲間には攻撃しません。
      if(slime.variant==='heal'){this.advanceHealSlime(slime,dt);continue;}
      // 神様は専用の調整値、スライムはこれまでの調整値を使います。
      const trigger = slime.boss ? b.bossTriggerRange : b.slimeTriggerRange, warning = slime.boss ? b.bossWarningMs : b.slimeWarningMs, speed = slime.boss ? b.bossSpeed : slime.spawnStats?.speed ?? b.slimeSpeed, radius = slime.boss ? b.bossBlastRadius : b.slimeBlastRadius;
      // 生存中の主人公と救出済み仲間を候補にし、棺桶や未救出の人を狙いません。
      const candidates = [...(p.hp > 0 && this.elapsed >= p.stealthUntil ? [p] : []), ...this.knights.filter(knight => knight.rescued && knight.hp > 0 && this.elapsed >= knight.stealthUntil)].sort((a, b) => Math.hypot(a.x - slime.x, a.y - slime.y) - Math.hypot(b.x - slime.x, b.y - slime.y));
      // 壁で見えない近い人より、見えている最も近い人を優先します。予兆の照準は従来どおり固定です。
      const taunters = [p, ...this.knights].filter(member => member.job === 'knight' && member.rescued && member.hp > 0 && this.elapsed < member.guardUntil && Math.hypot(member.x - slime.x, member.y - slime.y) <= b.monsterDetectionTiles * 32 && lineClear(this.room, slime, member)).sort((a, b) => Math.hypot(a.x - slime.x, a.y - slime.y) - Math.hypot(b.x - slime.x, b.y - slime.y)); const target = taunters[0] ?? candidates.find(member => lineClear(this.room, slime, member)) ?? candidates[0]; if (!target) continue; const dx = target.x - slime.x, dy = target.y - slime.y, distance = Math.hypot(dx, dy);
      // ドラゴン・ゴーレムは専用の予兆と攻撃を使い、既存の攻撃を二重実行しません。
      // 追加5種は距離に応じて近接と遠距離を選び、専用能力で行動します。
      if(slime.finalBoss){this.advanceFinalBoss(slime,target,dt);continue;}
      if(slime.guardian){this.advanceGuardian(slime,target,dt);continue;}
      if(slime.species){this.advanceNewEnemy(slime,target,dt);continue;}
      if(slime.beast){this.advanceBeast(slime,target,dt);continue;}
      // スケルトンは射程まで接近し、弓を構えてから固定方向へ矢を撃ちます。
      if (slime.skeleton) {
        // 反応する距離と壁越しの判定は、スライムと同じ設定を使います。
        const visible = distance <= b.monsterDetectionTiles * this.room.tileSize && lineClear(this.room, slime, target);
        // 構え中の照準は固定し、発射直前の追尾をしません。
        if (slime.phase === 'warning') { if (this.elapsed >= slime.until) { this.arrows.push({ x: slime.x, y: slime.y, angle: Math.atan2(slime.blast.y - slime.y, slime.blast.x - slime.x), remaining: b.skeletonArrowRangeTiles * this.room.tileSize, ownerId: slime.id,damage:slime.spawnStats?.damage ?? b.skeletonDamage,ailment:enemyAilment(slime.variant) }); slime.phase = 'recover'; slime.until = this.elapsed + b.skeletonRecoveryMs; } }
        // 攻撃後は決めた時間だけ休みます。
        else if (slime.phase === 'recover') { if (this.elapsed >= slime.until) slime.phase = 'idle'; }
        // 射程に入り、壁がなければ選んだ主人公または仲間へ狙いを定めます。
        else if (visible && distance <= b.skeletonRangeTiles * this.room.tileSize) { slime.phase = 'warning'; slime.blast = { x: target.x, y: target.y }; slime.until = this.elapsed + b.skeletonWarningMs; }
        // 遠い場合だけ接近し、射程内では立ち止まります。
        else { slime.phase = visible ? 'chase' : 'idle'; if (visible && distance > 1) this.move(slime, dx / distance * (slime.spawnStats?.speed ?? b.skeletonSpeed) * dt / 1000, dy / distance * (slime.spawnStats?.speed ?? b.skeletonSpeed) * dt / 1000, b.slimeRadius); }
        // スライムの近接攻撃処理には進みません。
        continue;
      }
      // 待機・追跡中は、15マス以内かつ壁越しでない場合だけ反応します。
      if (slime.phase === 'idle' || slime.phase === 'chase') slime.phase = (slime.boss || distance <= b.monsterDetectionTiles * this.room.tileSize) && lineClear(this.room, slime, target) ? 'chase' : 'idle';
      // 近くて壁越しでなければ、現在位置に予兆を固定します。
      if (slime.phase === 'chase') {
        // 予兆中は追尾させず、赤い円を避けられるようにします。
        if (distance <= trigger && lineClear(this.room, slime, target)) { slime.phase = 'warning'; slime.blast = slime.boss ? { x: target.x, y: target.y } : { x: slime.x, y: slime.y }; slime.until = this.elapsed + warning; }
        // 遠ければ、壁で止まりながら選んだ相手へ向かいます。
        else if (distance > 1) this.move(slime, dx / distance * speed * dt / 1000, dy / distance * speed * dt / 1000, b.slimeRadius);
      }
      // 予兆時間が終わった瞬間だけ攻撃します。
      else if (slime.phase === 'warning' && this.elapsed >= slime.until) {
        // 円の中・壁のない位置で、回避と被弾後の無敵がないときだけHPを減らします。
        this.enemyArea(slime, radius, slime.boss ? b.bossDamage : slime.spawnStats?.damage ?? b.slimeDamage);
        // 同じ予兆で繰り返し攻撃しないよう、休み状態へ必ず移ります。
        slime.phase = 'recover'; slime.until = this.elapsed + (slime.boss ? b.bossRecoveryMs : b.slimeRecoveryMs);
      }
      // 攻撃後の休みが終われば、再び接近します。
      else if (slime.phase === 'recover' && this.elapsed >= slime.until) slime.phase = 'chase';
    }
    // すべての敵の行動後に矢を進め、一時停止や勝利後には処理しません。
    if (!this.finished) this.advanceArrows(dt);
    // 仲間の弾も戦闘時刻で進め、メニュー中や勝敗確定後には動かしません。
    if (!this.finished) this.advanceAllyShots(dt);
    // 敵がいなくても探索を続け、主人公と救出済み仲間の全滅だけで敗北します。
    this.checkTeamDefeat(); this.advanceRevivals(dt);
  }
}
