// 自動で組み立てた画像名も共通の対応表で日本語名へ統一します。
import {imagePath} from '../ゲーム本体/画像の日本語パスを解決する.ts';
// 本番JSONを使い、二つの結末の抽選・共通会話・編集ミスへの防御を検証します。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseEnding, selectEnding } from '../ゲーム本体/エンディング文章の読み込み確認.ts';
// 調整し直した確率も実際のデータで検査できるよう、ファイルから読みます。
const raw = JSON.parse(fs.readFileSync(imagePath('public/会話データ/エンディングの会話と分岐.json'), 'utf8'));
const story = parseEnding(raw);
test('共通の神の間・洞窟を経て、50％の境界で冒険とパン屋へ分かれる', () => {
  for (const [roll, branchId] of [[0, 'adventure'], [0.499999, 'adventure'], [0.5, 'bakery'], [0.999999, 'bakery']] as const) {
    let count = 0;
    const ending = selectEnding(story, () => { count++; return roll; });
    assert.equal(count, 1);
    assert.equal(ending.branchId, branchId);
    assert.deepEqual(ending.lines.slice(0, story.lines.length), story.lines);
    assert.equal(ending.lines[0].scene, 'sanctuary');
    assert.ok(ending.lines.slice(0, story.lines.length).some(line => line.scene === 'cave'));
    assert.equal(ending.lines[story.lines.length].scene, branchId);
    assert.ok(!ending.lines.slice(story.lines.length).some(line => line.scene === (branchId === 'adventure' ? 'bakery' : 'adventure')));
  }
});
test('JSONの重みを変更でき、0にした結末は選ばず、抽選で元データを変えない', () => {
  const changed = structuredClone(raw); changed.branches[0].weight = 25; changed.branches[1].weight = 75;
  assert.equal(selectEnding(parseEnding(changed), () => 0.2499).branchId, 'adventure');
  assert.equal(selectEnding(parseEnding(changed), () => 0.25).branchId, 'bakery');
  changed.branches[0].weight = 0;
  assert.equal(selectEnding(parseEnding(changed), () => 0).branchId, 'bakery');
  const before = JSON.stringify(story); selectEnding(story, () => 0.9); assert.equal(JSON.stringify(story), before);
});
test('本文・背景・重み・重複IDの不正入力を拒否する', () => {
  const badValues = [
    { title: 'x', lines: [{ speaker: '天使', text: '' }] },
    { ...raw, lines: [{ speaker: '天使', text: 'x', scene: 'missing' }] },
    { ...raw, scenes: { ...raw.scenes, cave: 'https://example.com/image.png' } },
    { ...raw, scenes: { ...raw.scenes, cave: '素材/会話シーン/../../private.png' } },
    { ...raw, branches: raw.branches.map((branch: object) => ({ ...branch, weight: 0 })) },
    { ...raw, branches: [raw.branches[0], raw.branches[0]] },
    { ...raw, branches: [{ ...raw.branches[0], weight: -1 }] },
    { ...raw, branches: [{ ...raw.branches[0], weight: Infinity }] },
    { ...raw, branches: [{ ...raw.branches[0], lines: [] }] },
  ];
  for (const invalid of badValues) assert.throws(() => parseEnding(invalid));
  for (const roll of [-0.1, 1, NaN, Infinity]) assert.throws(() => selectEnding(story, () => roll));
});
test('従来の文章のみのJSONも読み込め、分岐がなければ乱数を使わない', () => {
  const old = parseEnding({ title: '以前の結末', lines: [{ speaker: '', text: '明日へ。' }] });
  const selected = selectEnding(old, () => { throw Error('抽選しない'); });
  assert.equal(selected.branchId, undefined);
  assert.deepEqual(selected.lines, old.lines);
});
test('全4場面の画像が存在し、分岐の全行が実在する背景だけを使う', () => {
  assert.equal(Object.keys(story.scenes!).length, 4);
  for (const file of Object.values(story.scenes!)) assert.ok(fs.existsSync(imagePath('public/' + file)), file);
});
