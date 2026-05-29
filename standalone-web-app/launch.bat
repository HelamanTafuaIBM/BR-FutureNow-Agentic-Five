@echo off
REM Advanced Find Standalone Launcher for Windows
REM Double-click this file to start the application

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

REM Run the launcher script
node "%~dp0launcher.js"

REM Keep window open if there was an error
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo An error occurred. Press any key to exit...
    pause >nul
)

@REM Made with Bob
