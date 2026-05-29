<#
.SYNOPSIS
    Advanced Find Standalone Launcher with automatic Node.js installation

.DESCRIPTION
    This script automatically:
    1. Checks if Node.js is installed
    2. Downloads and installs Node.js if missing
    3. Installs application dependencies
    4. Builds and launches the application

.NOTES
    Requires PowerShell 5.1 or higher (included in Windows 10+)
#>

param()

$ErrorActionPreference = "Stop"

# Configuration
$NODE_VERSION = "20.11.0"
$NODE_DOWNLOAD_URL = "https://nodejs.org/dist/v$NODE_VERSION/node-v$NODE_VERSION-x64.msi"
$APP_URL = "http://localhost:4173"
$REQUIRED_NODE_MAJOR = 16

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Advanced Find Standalone Launcher" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Function to check if Node.js is installed and get version
function Get-NodeVersion {
    try {
        $nodeVersion = node --version 2>$null
        if ($nodeVersion) {
            return $nodeVersion.TrimStart('v')
        }
    } catch {
        return $null
    }
    return $null
}

# Function to compare versions
function Test-NodeVersionValid {
    param([string]$version)
    
    if (-not $version) { return $false }
    
    $parts = $version.Split('.')
    if ($parts.Count -lt 1) { return $false }
    
    $major = [int]$parts[0]
    return $major -ge $REQUIRED_NODE_MAJOR
}

# Function to download Node.js installer
function Get-NodeInstaller {
    param([string]$url, [string]$outputPath)
    
    Write-Host "Downloading Node.js installer..." -ForegroundColor Yellow
    Write-Host "URL: $url" -ForegroundColor Gray
    
    try {
        # Use .NET WebClient for better progress
        $webClient = New-Object System.Net.WebClient
        $webClient.DownloadFile($url, $outputPath)
        Write-Host "Download completed ✓" -ForegroundColor Green
        return $true
    } catch {
        Write-Host "Download failed: $_" -ForegroundColor Red
        return $false
    }
}

# Function to install Node.js
function Install-NodeJS {
    param([string]$installerPath)
    
    Write-Host "Installing Node.js..." -ForegroundColor Yellow
    Write-Host "This may take a few minutes..." -ForegroundColor Gray
    
    try {
        # Run MSI installer silently
        $process = Start-Process -FilePath "msiexec.exe" -ArgumentList "/i `"$installerPath`" /quiet /norestart" -Wait -PassThru
        
        if ($process.ExitCode -eq 0) {
            Write-Host "Node.js installed successfully ✓" -ForegroundColor Green
            
            # Refresh environment variables
            $env:Path = [System.Environment]::GetEnvironmentVariable("Path", "Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path", "User")
            
            return $true
        } else {
            Write-Host "Installation failed with exit code: $($process.ExitCode)" -ForegroundColor Red
            return $false
        }
    } catch {
        Write-Host "Installation error: $_" -ForegroundColor Red
        return $false
    }
}

# Step 1: Check Node.js installation
Write-Host "[1/5] Checking Node.js installation..." -ForegroundColor Cyan
$nodeVersion = Get-NodeVersion

if ($nodeVersion -and (Test-NodeVersionValid $nodeVersion)) {
    Write-Host "Node.js v$nodeVersion is installed ✓" -ForegroundColor Green
} else {
    if ($nodeVersion) {
        Write-Host "Node.js v$nodeVersion is installed but version $REQUIRED_NODE_MAJOR+ is required" -ForegroundColor Yellow
    } else {
        Write-Host "Node.js is not installed" -ForegroundColor Yellow
    }
    
    Write-Host ""
    Write-Host "Node.js is required to run this application." -ForegroundColor Yellow
    Write-Host "Would you like to download and install Node.js v$NODE_VERSION now?" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Options:" -ForegroundColor Cyan
    Write-Host "  [Y] Yes - Download and install automatically (recommended)" -ForegroundColor White
    Write-Host "  [M] Manual - Open Node.js website for manual download" -ForegroundColor White
    Write-Host "  [N] No - Exit" -ForegroundColor White
    Write-Host ""
    
    $choice = Read-Host "Enter your choice (Y/M/N)"
    
    switch ($choice.ToUpper()) {
        "Y" {
            Write-Host ""
            Write-Host "Preparing to install Node.js..." -ForegroundColor Cyan
            
            # Create temp directory for installer
            $tempDir = Join-Path $env:TEMP "nodejs-installer"
            if (-not (Test-Path $tempDir)) {
                New-Item -ItemType Directory -Path $tempDir -Force | Out-Null
            }
            
            $installerPath = Join-Path $tempDir "nodejs-installer.msi"
            
            # Download installer
            if (Get-NodeInstaller -url $NODE_DOWNLOAD_URL -outputPath $installerPath) {
                # Install Node.js
                if (Install-NodeJS -installerPath $installerPath) {
                    Write-Host ""
                    Write-Host "Verifying installation..." -ForegroundColor Cyan
                    Start-Sleep -Seconds 2
                    
                    $nodeVersion = Get-NodeVersion
                    if ($nodeVersion) {
                        Write-Host "Node.js v$nodeVersion is now available ✓" -ForegroundColor Green
                    } else {
                        Write-Host "Warning: Node.js was installed but not detected in PATH" -ForegroundColor Yellow
                        Write-Host "You may need to restart your terminal or computer" -ForegroundColor Yellow
                        Write-Host ""
                        Read-Host "Press Enter to exit"
                        exit 1
                    }
                } else {
                    Write-Host ""
                    Write-Host "Installation failed. Please try manual installation." -ForegroundColor Red
                    Write-Host "Download from: https://nodejs.org/" -ForegroundColor Cyan
                    Read-Host "Press Enter to exit"
                    exit 1
                }
                
                # Clean up installer
                Remove-Item -Path $installerPath -Force -ErrorAction SilentlyContinue
            } else {
                Write-Host ""
                Write-Host "Download failed. Please try manual installation." -ForegroundColor Red
                Write-Host "Download from: https://nodejs.org/" -ForegroundColor Cyan
                Read-Host "Press Enter to exit"
                exit 1
            }
        }
        "M" {
            Write-Host ""
            Write-Host "Opening Node.js download page..." -ForegroundColor Cyan
            Start-Process "https://nodejs.org/en/download/"
            Write-Host ""
            Write-Host "Please download and install Node.js, then run this script again." -ForegroundColor Yellow
            Read-Host "Press Enter to exit"
            exit 0
        }
        default {
            Write-Host ""
            Write-Host "Installation cancelled." -ForegroundColor Yellow
            Read-Host "Press Enter to exit"
            exit 0
        }
    }
}

Write-Host ""

# Step 2: Check dependencies
Write-Host "[2/5] Checking application dependencies..." -ForegroundColor Cyan
$nodeModulesPath = Join-Path $PSScriptRoot "node_modules"

if (-not (Test-Path $nodeModulesPath)) {
    Write-Host "Installing dependencies (this may take a few minutes)..." -ForegroundColor Yellow
    try {
        & npm install --prefix $PSScriptRoot
        Write-Host "Dependencies installed ✓" -ForegroundColor Green
    } catch {
        Write-Host "Failed to install dependencies: $_" -ForegroundColor Red
        Read-Host "Press Enter to exit"
        exit 1
    }
} else {
    Write-Host "Dependencies already installed ✓" -ForegroundColor Green
}

Write-Host ""

# Step 3: Build application
Write-Host "[3/5] Building application..." -ForegroundColor Cyan
try {
    & npm run build --prefix $PSScriptRoot
    Write-Host "Build completed ✓" -ForegroundColor Green
} catch {
    Write-Host "Build failed: $_" -ForegroundColor Red
    Read-Host "Press Enter to exit"
    exit 1
}

Write-Host ""

# Step 4: Start server
Write-Host "[4/5] Starting preview server..." -ForegroundColor Cyan
Write-Host "Server will run at: $APP_URL" -ForegroundColor Gray

# Start the server in background
$serverJob = Start-Job -ScriptBlock {
    param($scriptRoot)
    Set-Location $scriptRoot
    & npm run preview
} -ArgumentList $PSScriptRoot

# Wait for server to be ready
Write-Host "Waiting for server to start..." -ForegroundColor Yellow
Start-Sleep -Seconds 3

# Step 5: Open browser
Write-Host ""
Write-Host "[5/5] Opening browser..." -ForegroundColor Cyan
try {
    Start-Process $APP_URL
    Write-Host "Browser opened ✓" -ForegroundColor Green
} catch {
    Write-Host "Could not open browser automatically" -ForegroundColor Yellow
    Write-Host "Please navigate to: $APP_URL" -ForegroundColor Cyan
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "Application launched successfully!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "✓ Running at: $APP_URL" -ForegroundColor Cyan
Write-Host ""
Write-Host "Press Ctrl+C or close this window to stop the server" -ForegroundColor Yellow
Write-Host ""

# Keep script running and monitor server
try {
    while ($true) {
        Start-Sleep -Seconds 1
        
        # Check if job is still running
        if ($serverJob.State -ne "Running") {
            Write-Host ""
            Write-Host "Server stopped unexpectedly" -ForegroundColor Red
            break
        }
    }
} finally {
    # Clean up
    Write-Host ""
    Write-Host "Shutting down server..." -ForegroundColor Yellow
    Stop-Job -Job $serverJob -ErrorAction SilentlyContinue
    Remove-Job -Job $serverJob -Force -ErrorAction SilentlyContinue
    Write-Host "Server stopped ✓" -ForegroundColor Green
}

# Made with Bob