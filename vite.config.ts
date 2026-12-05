// Viteの設定関数を読み込みます。
import { defineConfig } from 'vite';
// 開発画面のアドレスを固定し、公開用の参照は相対パスにします。
export default defineConfig({ base: './', server: { host: '127.0.0.1', port: 5173, strictPort: true }, preview: { host: '127.0.0.1', port: 4173, strictPort: true } });
