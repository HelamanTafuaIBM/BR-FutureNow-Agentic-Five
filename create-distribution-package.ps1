<#
.SYNOPSIS
    Creates a distributable ZIP package of the standalone web app.

.DESCRIPTION
    This script packages the standalone web app with all necessary files
    into a ZIP file that can be shared with coworkers. The package includes:
    - All source files
    - Launcher scripts
    - Documentation
    - Excludes node_modules and build artifacts (will be generated on first run)

.EXAMPLE
    .\create-distribution-package.ps1

.NOTES
    The generated ZIP file will be created in the root directory.
    Recipients just need to extract and double-click launch-standalone.bat
#>

param()

$ErrorActionPreference = "Stop"

$PackageName = "AdvancedFind-Standalone-Package"
$Timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
$ZipFileName = "$PackageName-$Timestamp.zip"
$TempDir = Join-Path $env:TEMP $PackageName

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Creating Distribution Package" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Clean up temp directory if it exists
if (Test-Path $TempDir) {
    Write-Host "Cleaning up temporary directory..." -ForegroundColor Yellow
    Remove-Item -Path $TempDir -Recurse -Force
}

# Create temp directory
Write-Host "Creating package structure..." -ForegroundColor Yellow
New-Item -ItemType Directory -Path $TempDir -Force | Out-Null

# Copy standalone-web-app directory
Write-Host "Copying standalone web app files..." -ForegroundColor Yellow
$SourceDir = Join-Path $PSScriptRoot "standalone-web-app"
$DestDir = Join-Path $TempDir "standalone-web-app"

# Copy all files except node_modules, dist, and other build artifacts
$ExcludeDirs = @('node_modules', 'dist', '.vite', 'coverage')
Copy-Item -Path $SourceDir -Destination $DestDir -Recurse -Force -Exclude $ExcludeDirs

# Remove excluded directories if they were copied
foreach ($dir in $ExcludeDirs) {
    $excludePath = Join-Path $DestDir $dir
    if (Test-Path $excludePath) {
        Remove-Item -Path $excludePath -Recurse -Force
    }
}

# Copy root launchers
Write-Host "Copying launcher files..." -ForegroundColor Yellow
Copy-Item -Path (Join-Path $PSScriptRoot "launch-standalone.bat") -Destination $TempDir -Force
Copy-Item -Path (Join-Path $PSScriptRoot "launch-standalone-auto.bat") -Destination $TempDir -Force
Copy-Item -Path (Join-Path $PSScriptRoot "launch-standalone.sh") -Destination $TempDir -Force

# Copy documentation
Write-Host "Copying documentation..." -ForegroundColor Yellow
Copy-Item -Path (Join-Path $PSScriptRoot "README.md") -Destination $TempDir -Force
Copy-Item -Path (Join-Path $PSScriptRoot "TEAM-QUICK-START.md") -Destination $TempDir -Force

# Create a DISTRIBUTION-README.txt with instructions
$DistributionReadme = @"
Advanced Find Standalone Web App - Distribution Package
========================================================

QUICK START (RECOMMENDED)
-------------------------

Windows - Automatic Setup:
  1. Extract this ZIP file to any location on your computer
  2. Double-click 'launch-standalone-auto.bat'
  3. The launcher will automatically:
     - Check if Node.js is installed
     - Download and install Node.js if needed (you'll be prompted)
     - Install application dependencies
     - Build the application
     - Start the server
     - Open in your browser at http://localhost:4173

Windows - Manual Setup (if Node.js already installed):
  1. Extract this ZIP file to any location
  2. Double-click 'launch-standalone.bat'
  3. Application will start (requires Node.js 16+)

Linux/macOS:
  1. Extract this ZIP file to any location
  2. Open terminal in the extracted directory
  3. Make the launcher executable: chmod +x launch-standalone.sh
  4. Run: ./launch-standalone.sh
  5. Note: You must install Node.js manually from https://nodejs.org/

AUTOMATIC NODE.JS INSTALLATION
-------------------------------
The 'launch-standalone-auto.bat' launcher includes automatic Node.js setup:
- Detects if Node.js is installed
- Offers to download and install Node.js v20.11.0 if missing
- Provides options for automatic or manual installation
- No manual downloads required!

REQUIREMENTS
------------
- Windows 10 or higher (for auto-installer)
- PowerShell 5.1+ (included in Windows 10+)
- Internet connection (for first-time setup)

FIRST RUN
---------
The first time you run the launcher, it will:
- Check/install Node.js (if using auto launcher)
- Install npm dependencies (~50MB download)
- Build the application
- This may take 3-5 minutes

Subsequent runs will be much faster (5-10 seconds).

TROUBLESHOOTING
---------------
If you encounter issues:
1. Use 'launch-standalone-auto.bat' for automatic Node.js setup
2. Check that no other application is using port 4173
3. Ensure you have internet connection for first-time setup
4. Try running PowerShell as Administrator if installation fails
5. Manual fallback: Install Node.js from https://nodejs.org/ then use launch-standalone.bat

PACKAGE CONTENTS
----------------
- launch-standalone-auto.bat    - Windows launcher with auto Node.js install (RECOMMENDED)
- launch-standalone.bat         - Windows launcher (requires Node.js pre-installed)
- launch-standalone.sh          - Linux/macOS launcher
- standalone-web-app/           - Application source code
  - LAUNCH-HERE.bat             - Alternative launcher from app directory
  - setup-and-launch.ps1        - PowerShell setup script
- README.md                     - Project documentation

For more information, see README.md

Generated: $Timestamp
"@

Set-Content -Path (Join-Path $TempDir "DISTRIBUTION-README.txt") -Value $DistributionReadme

# Create the ZIP file
Write-Host "Creating ZIP archive..." -ForegroundColor Yellow
$ZipPath = Join-Path $PSScriptRoot $ZipFileName

if (Test-Path $ZipPath) {
    Remove-Item -Path $ZipPath -Force
}

# Use .NET compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
[System.IO.Compression.ZipFile]::CreateFromDirectory($TempDir, $ZipPath)

# Clean up temp directory
Write-Host "Cleaning up..." -ForegroundColor Yellow
Remove-Item -Path $TempDir -Recurse -Force

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "Package created successfully!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "Package location: $ZipPath" -ForegroundColor Cyan
Write-Host "Package size: $([math]::Round((Get-Item $ZipPath).Length / 1MB, 2)) MB" -ForegroundColor Cyan
Write-Host ""
Write-Host "To distribute:" -ForegroundColor Yellow
Write-Host "1. Send the ZIP file to your team members" -ForegroundColor White
Write-Host "2. They extract it to any location" -ForegroundColor White
Write-Host "3. They double-click 'launch-standalone-auto.bat' (Windows - RECOMMENDED)" -ForegroundColor White
Write-Host "   - Automatically downloads/installs Node.js if needed" -ForegroundColor White
Write-Host "   - No manual setup required!" -ForegroundColor White
Write-Host ""
Write-Host "Alternative launchers:" -ForegroundColor Gray
Write-Host "  - launch-standalone.bat (Windows, requires Node.js pre-installed)" -ForegroundColor Gray
Write-Host "  - launch-standalone.sh (Linux/macOS, requires Node.js pre-installed)" -ForegroundColor Gray
Write-Host ""

# Made with Bob