@echo off
REM Advanced Find Standalone - Auto-Setup Launcher
REM This launcher will automatically download and install Node.js if needed

echo ========================================
echo Advanced Find Standalone Launcher
echo ========================================
echo.
echo Starting setup and launch process...
echo.

REM Run the PowerShell setup script
powershell -ExecutionPolicy Bypass -File "%~dp0setup-and-launch.ps1"

REM If PowerShell script exits with error, pause
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo An error occurred. Press any key to exit...
    pause >nul
)

@REM Made with Bob