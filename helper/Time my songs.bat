@echo off
rem Times the words of your own songs for Big lyrics. Drop a folder of songs on this file, or open it and choose one.
setlocal
title Big lyrics timing helper
chcp 65001 >nul
set "PYTHONUTF8=1"
set "UV=%USERPROFILE%\.local\bin\uv.exe"
if exist "%UV%" goto run
where uv >nul 2>nul && set "UV=uv" && goto run
echo First time here, so this fetches uv, the tool that sets up Python and everything else it needs.
echo That and the listening itself are about 5 GB to download, once.
powershell -NoProfile -ExecutionPolicy Bypass -Command "irm https://astral.sh/uv/install.ps1 | iex"
if exist "%UV%" goto run
echo.
echo uv could not be installed. Check your connection and try again.
pause
exit /b 1
:run
"%UV%" run --python 3.12 https://frenchtard.github.io/random/helper/timing.py "%~1"
echo.
pause
