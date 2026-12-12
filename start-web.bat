@echo off
title Qora web - localhost:3100
cd /d "%~dp0"
if not exist node_modules (
  echo Installing dependencies, first run only...
  call npm install --no-audit --no-fund
)
call npm run dev:web
pause
