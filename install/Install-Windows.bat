@echo off
title FV Guilloche Studio v1.5 - Installer

set "DEST=%APPDATA%\Adobe\CEP\extensions\FVGuillocheStudio"

REM Find the extension folder: it can sit around this file in several ways.
set "SRC="
if exist "%~dp0..\CSXS\manifest.xml" set "SRC=%~dp0.."
if not defined SRC if exist "%~dp0CSXS\manifest.xml" set "SRC=%~dp0."
if not defined SRC if exist "%~dp0FVGuillocheStudio\CSXS\manifest.xml" set "SRC=%~dp0FVGuillocheStudio"
if not defined SRC if exist "%~dp0..\FVGuillocheStudio\CSXS\manifest.xml" set "SRC=%~dp0..\FVGuillocheStudio"
if not defined SRC if exist "%~dp0..\..\FVGuillocheStudio\CSXS\manifest.xml" set "SRC=%~dp0..\..\FVGuillocheStudio"
if not defined SRC if exist "%~dp0..\..\..\FVGuillocheStudio\CSXS\manifest.xml" set "SRC=%~dp0..\..\..\FVGuillocheStudio"

if not defined SRC goto NOSRC

echo Installing FV Guilloche Studio from %SRC%
if exist "%DEST%" rmdir /S /Q "%DEST%"
xcopy /E /I /Y "%SRC%" "%DEST%" >nul

powershell -NoProfile -Command "Get-ChildItem -Recurse -File '%DEST%' | Where-Object { $_.Name -match '\.(js|jsx)\.txt$' } | Rename-Item -NewName { $_.Name -replace '\.txt$','' }" >nul 2>&1

if not exist "%DEST%\CSXS\manifest.xml" goto FAIL
if not exist "%DEST%\index.html" goto FAIL
if not exist "%DEST%\js\panel.js" goto FAIL
if not exist "%DEST%\jsx\main.jsx" goto FAIL

for %%v in (5 6 7 8 9 10 11 12 13) do reg add "HKCU\Software\Adobe\CSXS.%%v" /v PlayerDebugMode /t REG_SZ /d 1 /f >nul

echo.
echo  [OK] Installed to %DEST%
echo  Close Illustrator completely and reopen it, then:
echo  Window - Extensions - FV Guilloche Studio
echo.
pause
exit /b 0

:NOSRC
echo  [X] Extension folder FVGuillocheStudio not found near this installer.
echo      Unzip the whole archive first, keep this file where it is, then run it.
echo      Manual way: open Win+R, type %APPDATA%\Adobe\CEP\extensions
echo      and copy the FVGuillocheStudio folder there, then restart Illustrator.
pause
exit /b 1

:FAIL
echo  [X] Copy failed or files are missing in %DEST%
echo      Manual way: open Win+R, type %APPDATA%\Adobe\CEP\extensions
echo      and copy the FVGuillocheStudio folder there, then restart Illustrator.
pause
exit /b 1
