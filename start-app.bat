@echo off
title Qora app - localhost:3101
cd /d "%~dp0"
echo Checking dependencies...
call npm install --no-audit --no-fund
call npm run dev:app
pause
