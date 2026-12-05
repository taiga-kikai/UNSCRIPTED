@echo off
chcp 65001 >nul
rem ダブルクリックでも、必ずこのゲームのフォルダーで動かします。
cd /d "%~dp0"
rem 初回だけ、ゲームに必要なライブラリーを導入します。
if not exist "node_modules\vite\bin\vite.js" call npm.cmd ci
rem 導入に失敗したら、エラーを読める状態で止めます。
if not exist "node_modules\vite\bin\vite.js" (
  pause
  exit /b 1
)
rem Tiledのマップを検証してからブラウザーを開きます。
call npm.cmd run check:map
if errorlevel 1 (
  pause
  exit /b 1
)
rem 起動済みならサーバーを増やさず、同じゲーム画面を開きます。
node tools\check-running-game.cjs
if errorlevel 2 (
  echo Port 5173 is used by another application. Close it and try again.
  pause
  exit /b 1
)
if errorlevel 1 goto startGame
start "" "http://127.0.0.1:5173/"
exit /b 0
:startGame
rem この黒いウィンドウを開いている間、プレイと編集ができます。
call npm.cmd run dev -- --open
pause
