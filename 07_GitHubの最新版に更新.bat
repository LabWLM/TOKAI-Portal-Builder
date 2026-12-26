@echo off
setlocal
pushd "%~dp0" || exit /b 1
for /f "tokens=2 delims=:" %%C in ('chcp') do set "TPB_CP=%%C"
if defined TPB_CP chcp 65001 >nul
node.exe "92_ビルドツール\update.cjs" %*
set "RESULT=%ERRORLEVEL%"
if defined TPB_CP chcp %TPB_CP% >nul
popd
if /i not "%~1"=="--no-pause" pause
exit /b %RESULT%
