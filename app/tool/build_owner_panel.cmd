@echo off
rem Builds the owner panel (Telegram Mini App) for the web into build\owner_panel,
rem against the project in env\dev.json, and adds Telegram's Mini App script to
rem that build only (the shared web\index.html does not load it).
rem Serve it with: node ..\supabase\scripts\serve-panel.mjs
set PATH=D:\lab\flutter\bin;%PATH%
cd /d "%~dp0.."
if not exist "env\dev.json" (
  echo ERROR: %CD%\env\dev.json is missing. Run: node supabase\scripts\deploy.mjs app 1>&2
  exit /b 1
)
call flutter build web -t lib/main_owner_bot.dart --release --dart-define-from-file=env/dev.json --output "%CD%\build\owner_panel"
if errorlevel 1 exit /b 1
node tool\inject_telegram_script.mjs "build\owner_panel\index.html"
if errorlevel 1 exit /b 1
rem Mirror the build into the repo's panel\ folder, which is committed so the
rem VPS can get it with git pull. robocopy exit codes below 8 mean success.
robocopy "build\owner_panel" "..\panel" /MIR /NFL /NDL /NJH /NJS /NP >nul
if errorlevel 8 exit /b 1
echo.
echo Owner panel: %CD%\build\owner_panel
echo Copied to:   %CD%\..\panel  (commit and push it, then git pull on the VPS)
