// 文字送りと全文表示後の待ち時間が、戦闘停止・再開でもずれないことを確認します。
import test from 'node:test';
import assert from 'node:assert/strict';
import { transmissionFrame, cueTotalMs, dialogueTiming, validDialogueCue } from '../ゲーム本体/セリフの表示速度と間.ts';
import { Battle } from '../ゲーム本体/戦闘移動回復の中心処理.ts';
import { defaultBalance } from '../ゲーム本体/ゲーム設定の読み込み確認.ts';
import { createLiveSave } from '../ゲーム本体/自動保存3枠と読み込み.ts';
import { guardianStory } from '../ゲーム本体/中ボスの出現と討伐イベント.ts';
test('沈黙→1文字ずつ→全文の順で、日本語と絵文字を途中で壊さず表示する', () => {
  const line = { text: '神😊だ。', delayMs: 100, characterMs: 20 };
  assert.deepEqual(transmissionFrame(line, 99), { text: '', pending: true, complete: false });
  assert.equal(transmissionFrame(line, 119).text, '');
  assert.equal(transmissionFrame(line, 120).text, '神');
  assert.equal(transmissionFrame(line, 140).text, '神😊');
  assert.deepEqual(transmissionFrame(line, 180), { text: '神😊だ。', pending: false, complete: true });
  assert.equal(cueTotalMs({ ...line, durationMs: 9999 }), 100 + 80 + 1500);
});
test('文字数が増えても、全文表示後は指定した1.5秒を確保する', () => {
  for (const text of ['あ', '神の筋書き'.repeat(30)]) {
    const line = { text, durationMs: 500, delayMs: 450 }, finish = 450 + Array.from(text).length * dialogueTiming.characterMs;
    assert.equal(transmissionFrame(line, finish - 1).complete, false);
    assert.equal(transmissionFrame(line, finish).complete, true);
    assert.equal(cueTotalMs(line) - finish, 1500);
  }
  for (const invalid of [{characterMs:0},{characterMs:Infinity},{holdMs:999},{holdMs:5001}]) assert.equal(validDialogueCue(invalid), false);
  assert.equal(validDialogueCue({characterMs:15,holdMs:2000}), true);
});
test('中ボスの会話は全文＋待ち時間まで次へ進まず、一時停止と途中保存も保持する', () => {
  const room = { roomId:'typing-test',stairGuardian:true,width:40,height:30,tileSize:32,walls:new Set<string>(),player:{x:400,y:400},slimes:[],stairs:[{x:700,y:400}],randomSpawns:false }, input = { x:0,y:0,aim:{x:700,y:400},attack:false,dodge:false }, game = new Battle(room,defaultBalance,()=>.5);
  game.configureParty({player:'warrior',companions:[]});game.step(16,input);const boss=game.slimes.find(e=>e.guardian)!;(game as any).hit(boss,boss.hp+100,0,false);
  const line=guardianStory.lines[0], finish=cueTotalMs(line);game.guardianEvent!.lineElapsed=finish-1;game.paused=true;game.step(50,input);assert.equal(game.guardianEvent!.lineElapsed,finish-1);
  const save=createLiveSave(1,game.checkpointProgress(),game.liveState(),defaultBalance),restored=new Battle(room,defaultBalance);restored.restoreCheckpoint(save.progress);restored.restoreLiveState(save.live!);
  assert.equal(restored.guardianLine!.elapsedMs,finish-1);assert.equal(restored.guardianEvent!.line,0);
  restored.step(1,input);assert.equal(restored.guardianEvent!.line,1);assert.equal(restored.elapsed,game.elapsed);
});
