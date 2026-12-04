@echo off
rem Pixel Engine pre Windows: dvojklik spusti aplikaciu a otvori prehliadac.
chcp 65001 >nul
cd /d "%~dp0"
title Pixel Engine
set "NODE=node"
if exist "%~dp0runtime\win-x64\node.exe" set "NODE=%~dp0runtime\win-x64\node.exe"
"%NODE%" -v >nul 2>&1
if errorlevel 1 (
  echo Chyba Node.js. Pouzi balik pre Windows s priecinkom runtime, alebo nainstaluj Node.js LTS z https://nodejs.org
  pause
  exit /b 1
)
start "" cmd /c "timeout /t 2 >nul & start http://localhost:8080"
"%NODE%" server.js
echo.
echo Pixel Engine skoncil.
pause
