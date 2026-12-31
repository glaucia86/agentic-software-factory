@echo off
setlocal DisableDelayedExpansion
title Agentic Software Factory - Instalacao
where.exe node.exe >nul 2>&1 || goto requisitos
where.exe git.exe >nul 2>&1 || goto requisitos
node.exe -e "if(Number(process.versions.node.split('.')[0])<24)process.exit(1);require('node:sqlite')"
if errorlevel 1 goto requisitos
if not exist "%~dp0motor\arquivos.json" goto incompleto
if not exist "%~dp0canal\pacote.json" goto incompleto
if not exist "%~dp0canal\instalar.mjs" goto incompleto
where.exe gh.exe >nul 2>&1 || echo GitHub CLI ausente. A instalacao local funciona. Para atualizacoes, configure gh.
node.exe "%~dp0canal\instalar.mjs"
set "resultado=%errorlevel%"
pause
exit /b %resultado%
:incompleto
echo Extraia o ZIP inteiro em uma pasta separada antes de iniciar.
pause
exit /b 1
:requisitos
echo Use Node.js 24 ou superior com SQLite e Git disponiveis no PATH.
pause
exit /b 1
