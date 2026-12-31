@echo off
setlocal DisableDelayedExpansion
node.exe "%~dp0fabrica.mjs" %*
exit /b %errorlevel%
