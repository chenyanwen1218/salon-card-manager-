@echo off
chcp 65001 >nul
title 青木造型 · 顾客办卡管理系统

cd /d "%~dp0"

if not exist "dist\index.html" (
  echo 正在首次构建前端资源，请稍候...
  call npm run build
  if errorlevel 1 (
    echo 构建失败，请检查是否已安装 Node.js。
    pause
    exit /b 1
  )
)

echo 正在启动青木造型顾客办卡管理系统...
start "" "http://127.0.0.1:3001"
node server\index.mjs
pause
