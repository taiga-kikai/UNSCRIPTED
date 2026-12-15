// ファイルの役割：ボス戦を省略して、本番と同じエンディング画面を確認します。公開用ビルドの入口には含めません。
import { playEnding } from '../ゲーム本体/エンディングの会話画面.ts';
import '../ゲーム本体/style.css';
// 確認画面の指定だけを抽選値へ変換します。本番は既定のMath.randomを使います。
const choice = document.getElementById('ending-choice') as HTMLSelectElement, button = document.getElementById('preview-ending') as HTMLButtonElement, notice = document.getElementById('preview-notice')!;
button.onclick = () => { button.disabled = true; notice.textContent = ''; void playEnding(() => { button.disabled = false; button.focus(); notice.textContent = '確認が終わりました。別の結末も選べます。'; }, () => choice.value === 'adventure' ? 0 : 0.999999); };
