@echo off
cd /d "%~dp0"
title Xayxana Hotel - Uninstaller

echo ==============================================================
echo   Xayxana Hotel (xayxana-hotel-sonelay-ltd)
echo   Uninstall Desktop App ^& Local Cache (Cloud Data Stays Safe)
echo ==============================================================
echo.

set "NODE_EXE="
where node >nul 2>nul
if not errorlevel 1 (
  set "NODE_EXE=node"
) else if exist "%ProgramFiles%\nodejs\node.exe" (
  set "PATH=%ProgramFiles%\nodejs;%APPDATA%\npm;%PATH%"
  set "NODE_EXE=%ProgramFiles%\nodejs\node.exe"
) else if exist "%ProgramFiles(x86)%\nodejs\node.exe" (
  set "PATH=%ProgramFiles(x86)%\nodejs;%APPDATA%\npm;%PATH%"
  set "NODE_EXE=%ProgramFiles(x86)%\nodejs\node.exe"
) else if exist "%LocalAppData%\Programs\nodejs\node.exe" (
  set "PATH=%LocalAppData%\Programs\nodejs;%APPDATA%\npm;%PATH%"
  set "NODE_EXE=%LocalAppData%\Programs\nodejs\node.exe"
)

if "%NODE_EXE%"=="" (
  echo [!] Node.js was not found on this computer.
  echo Please install Node.js LTS from https://nodejs.org/ and run this file again.
  pause
  exit /b 1
)

echo [OK] Found Node.js:
"%NODE_EXE%" -v
echo.

chcp 65001 >nul
"%NODE_EXE%" "%~dp0uninstall-app.mjs" --target=xayxana
if errorlevel 1 (
  echo.
  echo [!] Uninstall failed. Please check the error message above.
  pause
  exit /b 1
)

echo.
pause
