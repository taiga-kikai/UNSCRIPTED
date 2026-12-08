@echo off
chcp 65001 >nul
rem マップの中身を変えず、Tiledで編集できる状態に開きます。
cd /d "%~dp0"
rem 保存データから階段の登録が消えていれば、配置を変えずに補います。
node tools\ensure-common-stairs.cjs
if errorlevel 1 (
  pause
  exit /b 1
)
rem 新モンスターの画像パレットを追加し、床・壁・出現位置は維持します。
node tools\ensure-monster-palette.cjs
if errorlevel 1 (
  pause
  exit /b 1
)
if exist "C:\Program Files\Tiled\tiled.exe" (
 rem プロジェクトも開き、床・壁のチェック機能を読み込みます。
 start "" "C:\Program Files\Tiled\tiled.exe" "%~dp0training-room.tiled-project" "%~dp0public\maps\training-room.tmj"
) else (
  echo Open public\maps\training-room.tmj with Tiled.
  pause
)
