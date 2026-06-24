@echo off
REM Double-click or run from any prompt. Bypasses execution policy for THIS call
REM only (no admin rights and no permanent policy change required).
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0stop-demo.ps1" %*
pause
