@echo off
REM Root-level launcher for Advanced Find Standalone
REM Redirects to the standalone-web-app launcher

echo ========================================
echo Advanced Find Standalone Launcher
echo ========================================
echo.

REM Check if Node.js is installed
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: Node.js is not installed or not in PATH
    echo Please install Node.js from https://nodejs.org/
    pause
    exit /b 1
)

REM Navigate to standalone-web-app and run launcher
cd /d "%~dp0standalone-web-app"
if not exist "launcher.js" (
    echo ERROR: launcher.js not found in standalone-web-app directory
    pause
    exit /b 1
)

node launcher.js

REM Keep window open if there was an error
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo An error occurred. Press any key to exit...
    pause >nul
)

@REM Made with Bob
