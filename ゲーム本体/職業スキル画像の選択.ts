// 職業技の画像の場所を一元管理し、戦闘・説明画面で同じ絵を使います。
import type { AllyJob } from './職業ごとの仲間の基本設定.ts';
// indexはスキルの順番（0～2）。表示キーの1～3へ合わせてファイル名に変換します。
export function jobSkillArt(job: AllyJob, index: number): string {
  return import.meta.env.BASE_URL + '素材/画面とスキルアイコン/job-skills-v2/' + job + '-' + (index + 1) + '.svg';
}
