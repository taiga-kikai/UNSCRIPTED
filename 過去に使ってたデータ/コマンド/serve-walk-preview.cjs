// このサーバーは素材確認専用です。外部の端末へは公開しません。
const http = require('node:http');
// ファイルの読み込みと安全なパスの確認に、Node.js標準機能だけを使います。
const fs = require('node:fs'), path = require('node:path');
// 公開対象を、キャラ素材のフォルダーだけに限定します。
const root = path.resolve(__dirname, '../public/assets/characters');
// URLごとの要求へ、HTML・コード・画像を返します。
const server = http.createServer((req, res) => {
  // 不正なURLやファイルがあってもサーバー全体を落とさないようにします。
  try {
    // 入口を実際のHTMLへ移し、画像やコードの相対パスを正しく解決します。
    if (req.url === '/') { res.writeHead(302, { Location: '/walk-preview/index.html' }); res.end(); return; }
    // ディレクトリーをまたぐパスは拒否し、このフォルダーのファイルだけを開きます。
    const name = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname).replace(/^\/+/, '') || 'walk-preview/index.html';
    // URLから絶対パスを作り、対象フォルダーから出ていないか調べます。
    const target = path.resolve(root, name);
    // 他のフォルダーや、対応しない要求にはアクセスさせません。
    if (!target.startsWith(root + path.sep) || !['GET','HEAD'].includes(req.method)) { res.writeHead(403); res.end(); return; }
    // 画像とコードの種類を明示し、ブラウザーの読み間違いを防ぎます。
    const types = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.png':'image/png', '.gif':'image/gif', '.json':'application/json' };
    // ファイルを読み込み、編集後の確認が古い内容にならないようキャッシュを切ります。
    const data = fs.readFileSync(target); res.writeHead(200, { 'Content-Type':types[path.extname(target)] || 'application/octet-stream', 'Cache-Control':'no-store' }); res.end(req.method === 'HEAD' ? undefined : data);
  // 存在しないファイルや読めないファイルは、404として扱います。
  } catch { res.writeHead(404); res.end('Not found'); }
});
// このパソコンだけから接続できるアドレスで起動します。
server.listen(4174, '127.0.0.1', () => console.log('Walk preview: http://127.0.0.1:4174'));
