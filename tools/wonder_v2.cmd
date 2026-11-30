@echo off
rem ==========================================================================
rem  WONDER v2 - launch Muse Code (Wonder) JUDGED, from any folder.
rem
rem    wonder                  (inside any DPS game folder, any shell)
rem    wonder "prompt..."      extra muse args pass through
rem    wonder exec ...         subcommand: judged flags are injected after it
rem
rem  v1 problem (measured 2026-10-14): D: is exFAT. Beyond the sandbox,
rem  Muse 1.4.7 cannot read an exFAT folder's identity at all, so
rem  --trust-workspace failed with "workspace trust target is unavailable
rem  or changed", sessions fell back untrusted, and MCP died with "MCP
rem  configuration error in project folder ... its details could not be
rem  read (I/O error); MCP is disabled for this runtime" - every sitting.
rem
rem  v2 fix: doorway.ps1 (next to this file) keeps a real NTFS folder at
rem  %USERPROFILE%\DPS\<game> whose contents junction/symlink into the game
rem  on D:. Wonder cds through the doorway, so trust, project rules
rem  (AGENTS.md) and the user-settings MCP servers all load persistently.
rem  Game bytes stay on D:. It is still NOT --yolo: approvals ON, the LLM
rem  approval judge ON (--approval-mode untrusted --approval-judge on),
rem  sandbox off only because it cannot run on exFAT anyway.
rem
rem  Reachable by bare name from any folder via shims in the muse install
rem  dir + %USERPROFILE%\.local\bin, and D:\DPS Phaser Projects on PATH.
rem  Measure the asks after a sitting:  python tools\muse_session_report.py
rem ==========================================================================
setlocal
set "MUSE=%LOCALAPPDATA%\Programs\muse\muse.cmd"
if not exist "%MUSE%" for /f "delims=" %%i in ('where muse.cmd 2^>nul') do if not defined FOUND set "MUSE=%%i" & set FOUND=1

if /i "%~1"=="--version" goto direct
if /i "%~1"=="-V" goto direct
if /i "%~1"=="--help" goto direct

set "DOOR="
for /f "delims=" %%i in ('powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0doorway.ps1" -Resolve "%CD%"') do set "DOOR=%%i"
if defined DOOR cd /d "%DOOR%"

echo Wonder, judged (approvals ON, judge ON, not --yolo). Folder: %CD%
if defined DOOR echo  - via NTFS doorway (trust + MCP load here; game bytes stay on D:).
echo  - On the first card for  bash.exe _out/wonder/go.sh  choose Always allow (once per project).
echo  - Ships ask once:  tools/ship.sh ^<ver^>.   After a sitting:  python tools\muse_session_report.py

if /i "%~1"=="exec" goto subcommand
call "%MUSE%" --trust-workspace --disable-sandbox --approval-mode untrusted --approval-judge on %*
exit /b %ERRORLEVEL%

:subcommand
for /f "tokens=1,*" %%a in ("%*") do set "REST=%%b"
call "%MUSE%" exec --trust-workspace --disable-sandbox --approval-mode untrusted --approval-judge on %REST%
exit /b %ERRORLEVEL%

:direct
call "%MUSE%" %*
exit /b %ERRORLEVEL%
