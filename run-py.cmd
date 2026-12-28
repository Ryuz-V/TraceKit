@echo off
setlocal
set "SRC=%~dp0src"
if defined PYTHONPATH (
    set "PYTHONPATH=%SRC%;%PYTHONPATH%"
) else (
    set "PYTHONPATH=%SRC%"
)
set "PY=%~dp0.venv\Scripts\python.exe"
if not exist "%PY%" set "PY=python"
"%PY%" %*
exit /b %ERRORLEVEL%
