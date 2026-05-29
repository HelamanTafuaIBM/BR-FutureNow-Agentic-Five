<#
.SYNOPSIS
    Builds and runs the standalone Advanced Find web application.

.DESCRIPTION
    This script:
    1. Verifies the standalone app folder exists
    2. Installs npm dependencies if needed
    3. Builds the standalone web app
    4. Starts the Vite preview server

.EXAMPLE
    .\build-and-run-standalone.ps1

.NOTES
    Run from the repository root. The preview server defaults to http://localhost:4173
#>

param()

$ErrorActionPreference = "Stop"

$AppDir = Join-Path $PSScriptRoot "standalone-web-app"

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Advanced Find Standalone Builder/Runner" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

if (-not (Test-Path $AppDir)) {
    Write-Host "  [ERROR] Standalone app directory not found: $AppDir" -ForegroundColor Red
    exit 1
}

Push-Location $AppDir

try {
    Write-Host "[1/3] Installing dependencies..." -ForegroundColor Yellow
    npm install
    if ($LASTEXITCODE -ne 0) {
        throw "npm install failed."
    }

    Write-Host "[2/3] Building standalone app..." -ForegroundColor Yellow
    npm run build
    if ($LASTEXITCODE -ne 0) {
        throw "npm run build failed."
    }

    Write-Host "[3/3] Starting preview server..." -ForegroundColor Yellow
    Write-Host "  Preview URL: http://localhost:4173" -ForegroundColor Green
    npm run preview
}
finally {
    Pop-Location
}

# Made with Bob
