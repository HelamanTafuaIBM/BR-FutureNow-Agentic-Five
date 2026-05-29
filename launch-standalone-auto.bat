@echo off
REM Advanced Find Standalone - Root Launcher with Auto Node.js Installation
REM Double-click this file to start the application with automatic setup

echo ========================================
echo Advanced Find Standalone Launcher
echo ========================================
echo.

REM Change to standalone-web-app directory
cd /d "%~dp0standalone-web-app"

REM Run the PowerShell setup script
powershell -ExecutionPolicy Bypass -File "%~dp0standalone-web-app\setup-and-launch.ps1"

REM If PowerShell script exits with error, pause
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo An error occurred. Press any key to exit...
    pause >nul
)

@REM Made with Bob