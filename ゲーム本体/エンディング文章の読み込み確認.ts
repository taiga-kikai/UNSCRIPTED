// ファイルの役割：エンディングの文章・背景・確率分岐を検証し、一度だけ結末を選びます。
// sceneは背景名です。本文と画像を分けて、JSONだけで会話の流れを編集できます。
export type EndingLine = { speaker: string; text: string; scene?: string };
export type EndingBranch = { id: string; title: string; weight: number; lines: EndingLine[] };
export type EndingStory = { title: string; lines: EndingLine[]; scenes?: Record<string, string>; branches?: EndingBranch[] };
// ファイルから読む値は未信頼なので、配列やnullを辞書として受け入れません。
function record(value: unknown): value is Record<string, unknown> { return value !== null && typeof value === 'object' && !Array.isArray(value); }
// 長すぎる文章と空の本文を拒否し、存在しない背景名を参照しないよう確認します。
function validLines(value: unknown, scenes: Record<string, string>): value is EndingLine[] {
  return Array.isArray(value) && value.length > 0 && value.length <= 50 && value.every(line => record(line) && typeof line.speaker === 'string' && line.speaker.length <= 80 && typeof line.text === 'string' && line.text.trim().length > 0 && line.text.length <= 2000 && (line.scene === undefined || typeof line.scene === 'string' && Object.hasOwn(scenes, line.scene)));
}
// 旧版の文章のみの形式も受け入れます。画像はプロジェクト内のstory画像に限定します。
export function parseEnding(input: unknown): EndingStory {
  if (!record(input) || typeof input.title !== 'string' || !input.title.trim() || input.title.length > 100) throw Error('エンディングの会話と分岐.jsonのタイトルを確認してください。');
  const scenes: Record<string, string> = {};
  if (input.scenes !== undefined) {
    if (!record(input.scenes) || Object.keys(input.scenes).length > 20) throw Error('エンディングの背景一覧を確認してください。');
    for (const [key, file] of Object.entries(input.scenes)) {
      // 外部URLや上位フォルダーへ抜けるパスは、背景の指定として受け入れません。
      if (!/^[a-z][a-z0-9-]{0,39}$/.test(key) || typeof file !== 'string' || !/^素材\/会話シーン\/(?:[a-z0-9-]+\/)*[\p{L}\p{N}-]+\.png$/u.test(file)) throw Error('エンディングの背景パスを確認してください。');
      scenes[key] = file;
    }
  }
  if (!validLines(input.lines, scenes)) throw Error('エンディングの会話と分岐.jsonの文章と背景名を確認してください。');
  let branches: EndingBranch[] | undefined;
  if (input.branches !== undefined) {
    if (!Array.isArray(input.branches) || !input.branches.length || input.branches.length > 8) throw Error('エンディングの分岐を確認してください。');
    const ids = new Set<string>(); branches = [];
    for (const branch of input.branches) {
      // weightは抽選の重みです。50と50なら半々、100と0なら前者だけになります。
      if (!record(branch) || typeof branch.id !== 'string' || !/^[a-z][a-z0-9-]{0,39}$/.test(branch.id) || ids.has(branch.id) || typeof branch.title !== 'string' || !branch.title.trim() || branch.title.length > 100 || typeof branch.weight !== 'number' || !Number.isFinite(branch.weight) || branch.weight < 0 || branch.weight > 100000 || !validLines(branch.lines, scenes)) throw Error('エンディングの分岐名・確率・文章を確認してください。');
      ids.add(branch.id); branches.push({ id: branch.id, title: branch.title, weight: branch.weight, lines: branch.lines });
    }
    if (!branches.some(branch => branch.weight > 0)) throw Error('エンディングの分岐確率を一つ以上有効にしてください。');
  }
  return { title: input.title, lines: input.lines, scenes, branches };
}
// 開始時に一度だけ抽選し、会話送りや再描画で結末が変わらない完成済みの並びを作ります。
export function selectEnding(story: EndingStory, random: () => number = Math.random): { title: string; branchId?: string; branchTitle?: string; lines: EndingLine[] } {
  const active = story.branches?.filter(branch => branch.weight > 0);
  if (!active?.length) return { title: story.title, lines: [...story.lines] };
  const roll = random();
  if (!Number.isFinite(roll) || roll < 0 || roll >= 1) throw Error('エンディングの抽選値を確認してください。');
  let remaining = roll * active.reduce((sum, branch) => sum + branch.weight, 0), selected = active[active.length - 1];
  for (const branch of active) { remaining -= branch.weight; if (remaining < 0) { selected = branch; break; } }
  return { title: story.title, branchId: selected.id, branchTitle: selected.title, lines: [...story.lines, ...selected.lines] };
}
