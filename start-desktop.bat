@echo off
title Qora desktop - localhost:3102
cd /d "%~dp0"
echo Checking dependencies...
call npm install --no-audit --no-fund
call npm run dev:desktop
pause
