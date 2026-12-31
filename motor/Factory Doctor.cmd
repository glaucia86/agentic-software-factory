@echo off
setlocal DisableDelayedExpansion
title Agentic Software Factory - Doctor 0.4.0
where.exe node.exe >nul 2>&1
if errorlevel 1 (
 echo Instale o Node.js 24 ou superior e abra novamente.
 pause
 exit /b 1
)
where.exe git.exe >nul 2>&1
if errorlevel 1 (
 echo Instale o Git e abra novamente.
 pause
 exit /b 1
)
node.exe "%~dp0fabrica.mjs" assistente "%~1"
set "rc=%errorlevel%"
echo.
pause
exit /b %rc%
