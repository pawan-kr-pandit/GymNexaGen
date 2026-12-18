@echo off
cd /d "%~dp0"
node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 24 ? 0 : 1)" >nul 2>&1
if errorlevel 1 (
 echo Please install Node.js 24 LTS from https://nodejs.org and try again.
 pause
 exit /b 1
)
set PORT=3000
set HOST=127.0.0.1
echo Keep this window open while using GymNexaGen. Press Ctrl+C to stop.
start "" /b powershell.exe -NoProfile -Command "Start-Sleep -Seconds 3; Start-Process 'http://127.0.0.1:3000'"
node server.cjs
pause
