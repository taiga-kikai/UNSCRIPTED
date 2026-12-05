@echo off
chcp 65001 >nul
rem マップの中身を変えず、Tiledで編集できる状態に開きます。
cd /d "%~dp0"
if exist "C:\Program Files\Tiled\tiled.exe" (
 rem プロジェクトも開き、床・壁のチェック機能を読み込みます。
 start "" "C:\Program Files\Tiled\tiled.exe" "%~dp0training-room.tiled-project" "%~dp0public\maps\training-room.tmj"
) else (
  echo Open public\maps\training-room.tmj with Tiled.
  pause
)
