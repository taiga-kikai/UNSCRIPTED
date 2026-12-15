// ファイルの役割：起動済みのゲームサーバーを確認する開発補助ツールです。
// 同じゲームが起動済みなら、二重起動せず既存の画面を使うために調べます。
async function check() {
  // 応答が遅い場合も、起動ボタンを長時間待たせません。
  try {
    // ゲームの起動先にだけ接続し、外部へ情報は送りません。
    const response = await fetch('http://127.0.0.1:5173/', { signal: AbortSignal.timeout(3000) });
    // 起動済みページの見出しと読み込み先を確認します。
    const html = await response.text();
    // 別のサービスなら終了番号2で知らせ、勝手に停止させません。
    process.exitCode = response.ok && html.includes('RULEBOUND') && html.includes('/ゲーム本体/ゲームの起動入力画面表示.ts') ? 0 : 2;
  } catch {
    // 接続できなければ終了番号1とし、通常の起動処理へ進みます。
    process.exitCode = 1;
  }
}
// 確認結果は、呼び出した起動ファイルが受け取ります。
check();
