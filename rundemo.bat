@echo off
chcp 65001 >nul
title Pindexio - chay thu (repo site)
cd /d "%~dp0"
for /f %%b in ('git branch --show-current') do set BR=%%b
echo ========================================================
echo   Pindexio chay thu - nhanh git: %BR%  (cong 8856)
echo   Doi nhanh: git switch main / git switch v7
echo ========================================================
for /f "tokens=5" %%p in ('netstat -ano ^| findstr ":8856 " ^| findstr LISTENING') do taskkill /PID %%p /F >nul 2>&1
start /b python tools/serve.py . 8856
timeout /t 2 /nobreak >nul
set URL=http://localhost:8856/#pcblab
if exist "C:\Program Files\Google\Chrome\Application\chrome.exe" (
    start "" "C:\Program Files\Google\Chrome\Application\chrome.exe" --app="%URL%" --start-maximized
    goto END
)
if exist "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" (
    start "" "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" --app="%URL%" --start-maximized
    goto END
)
start "" "%URL%"
:END
