@echo off
title Making Before Knowing - WebXR Live Stage (Local Offline)
cd /d "%~dp0"
start "" cmd /c "timeout /t 2 /nobreak >nul && start https://localhost:8443/"
node server.mjs
pause
