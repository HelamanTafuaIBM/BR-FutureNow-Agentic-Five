# Advanced Find PCF Control - Solution Packaging Script
# This script automates the packaging process for deployment to Power Platform

param(
    [Parameter(Mandatory=$false)]
    [string]$Version = "1.0.0.0",
    
    [Parameter(Mandatory=$false)]
    [ValidateSet("Managed", "Unmanaged", "Both")]
    [string]$PackageType = "Both",
    
    [Parameter(Mandatory=$false)]
    [switch]$SkipBuild,
    
    [Parameter(Mandatory=$false)]
    [switch]$SkipTests,
    
    [Parameter(Mandatory=$false)]
    [switch]$DirectPush,
    
    [Parameter(Mandatory=$false)]
    [string]$EnvironmentUrl
)

$ErrorActionPreference = "Stop"

# Function to find MSBuild
function Find-MSBuild {
    $msbuildPaths = @(
        "C:\Program Files\Microsoft Visual Studio\2022\Community\MSBuild\Current\Bin\MSBuild.exe",
        "C:\Program Files\Microsoft Visual Studio\2022\Professional\MSBuild\Current\Bin\MSBuild.exe",
        "C:\Program Files\Microsoft Visual Studio\2022\Enterprise\MSBuild\Current\Bin\MSBuild.exe",
        "C:\Program Files (x86)\Microsoft Visual Studio\2022\BuildTools\MSBuild\Current\Bin\MSBuild.exe",
        "C:\Program Files (x86)\Microsoft Visual Studio\2019\BuildTools\MSBuild\Current\Bin\MSBuild.exe",
        "C:\Program Files (x86)\Microsoft Visual Studio\2019\Community\MSBuild\Current\Bin\MSBuild.exe",
        "C:\Program Files (x86)\Microsoft Visual Studio\2019\Professional\MSBuild\Current\Bin\MSBuild.exe",
        "C:\Program Files (x86)\Microsoft Visual Studio\2019\Enterprise\MSBuild\Current\Bin\MSBuild.exe"
    )
    
    foreach ($path in $msbuildPaths) {
        if (Test-Path $path) {
            return $path
        }
    }
    
    # Try to find via command
    try {
        $msbuildCmd = Get-Command msbuild -ErrorAction SilentlyContinue
        if ($msbuildCmd) {
            return $msbuildCmd.Source
        }
    } catch {}
    
    return $null
}

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Advanced Find PCF Control Packager" -ForegroundColor Cyan
Write-Host "Version: $Version" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Get script directory
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$PCFDir = Join-Path $ScriptDir "qa-web-app"
$SolutionDir = Join-Path $ScriptDir "AdvancedFindSolution"
$OutputDir = Join-Path $ScriptDir "PackagedSolutions"

# Step 1: Build PCF Control
if (-not $SkipBuild) {
    Write-Host "[1/6] Building PCF Control..." -ForegroundColor Yellow
    
    if (-not (Test-Path $PCFDir)) {
        Write-Error "PCF directory not found: $PCFDir"
        exit 1
    }
    
    Push-Location $PCFDir
    
    Write-Host "  - Cleaning previous builds..." -ForegroundColor Gray
    npm run clean
    
    Write-Host "  - Installing dependencies..." -ForegroundColor Gray
    npm install
    
    if (-not $SkipTests) {
        Write-Host "  - Running tests..." -ForegroundColor Gray
        npm run test
    }
    
    Write-Host "  - Running linter..." -ForegroundColor Gray
    npm run lint
    
    Write-Host "  - Building production bundle..." -ForegroundColor Gray
    npm run build
    
    Pop-Location
    
    # Verify build output
    $BundlePath = Join-Path $PCFDir "out\controls\AdvancedFind\bundle.js"
    if (-not (Test-Path $BundlePath)) {
        Write-Error "Build failed: bundle.js not found at $BundlePath"
        exit 1
    }
    
    $BundleSize = (Get-Item $BundlePath).Length / 1MB
    Write-Host "  ✓ Build successful! Bundle size: $([math]::Round($BundleSize, 2)) MB" -ForegroundColor Green
} else {
    Write-Host "[1/6] Skipping PCF build (using existing build)" -ForegroundColor Yellow
}

Write-Host ""

# Step 2: Create Solution Directory
Write-Host "[2/6] Preparing solution directory..." -ForegroundColor Yellow

if (Test-Path $SolutionDir) {
    Write-Host "  - Cleaning existing solution directory..." -ForegroundColor Gray
    Remove-Item $SolutionDir -Recurse -Force
}

New-Item -ItemType Directory -Path $SolutionDir -Force | Out-Null
Write-Host "  ✓ Solution directory ready" -ForegroundColor Green
Write-Host ""

# Step 3: Initialize Solution
Write-Host "[3/6] Initializing Dataverse solution..." -ForegroundColor Yellow

Push-Location $SolutionDir

Write-Host "  - Running pac solution init..." -ForegroundColor Gray
pac solution init --publisher-name BRCICLS --publisher-prefix brcicls

if ($LASTEXITCODE -ne 0) {
    Write-Error "Failed to initialize solution"
    Pop-Location
    exit 1
}

Write-Host "  ✓ Solution initialized" -ForegroundColor Green
Write-Host ""

# Step 4: Add PCF Reference
Write-Host "[4/6] Adding PCF control reference..." -ForegroundColor Yellow

$RelativePCFPath = "..\qa-web-app"
Write-Host "  - Adding reference to $RelativePCFPath..." -ForegroundColor Gray
pac solution add-reference --path $RelativePCFPath

if ($LASTEXITCODE -ne 0) {
    Write-Error "Failed to add PCF reference"
    Pop-Location
    exit 1
}

Write-Host "  ✓ PCF reference added" -ForegroundColor Green
Write-Host ""

# Step 5: Build Solution
Write-Host "[5/6] Building solution..." -ForegroundColor Yellow

Write-Host "  - Running MSBuild..." -ForegroundColor Gray
& $msbuildPath /t:build /restore /p:Configuration=Release

if ($LASTEXITCODE -ne 0) {
    Write-Error "MSBuild failed"
    Pop-Location
    exit 1
}

Write-Host "  ✓ Solution built successfully" -ForegroundColor Green
Write-Host ""

# Step 6: Pack Solution
Write-Host "[6/6] Creating solution packages..." -ForegroundColor Yellow

# Create output directory
if (-not (Test-Path $OutputDir)) {
    New-Item -ItemType Directory -Path $OutputDir -Force | Out-Null
}

$VersionString = $Version.Replace(".", "_")
$Timestamp = Get-Date -Format "yyyyMMdd_HHmmss"

if ($PackageType -eq "Managed" -or $PackageType -eq "Both") {
    $ManagedZip = Join-Path $OutputDir "AdvancedFind_managed_${VersionString}_${Timestamp}.zip"
    Write-Host "  - Creating managed package..." -ForegroundColor Gray
    pac solution pack --zipfile $ManagedZip --packagetype Managed
    
    if ($LASTEXITCODE -eq 0) {
        $ManagedSize = (Get-Item $ManagedZip).Length / 1MB
        Write-Host "  ✓ Managed package created: $([math]::Round($ManagedSize, 2)) MB" -ForegroundColor Green
        Write-Host "    Location: $ManagedZip" -ForegroundColor Gray
    } else {
        Write-Error "Failed to create managed package"
    }
}

if ($PackageType -eq "Unmanaged" -or $PackageType -eq "Both") {
    $UnmanagedZip = Join-Path $OutputDir "AdvancedFind_unmanaged_${VersionString}_${Timestamp}.zip"
    Write-Host "  - Creating unmanaged package..." -ForegroundColor Gray
    pac solution pack --zipfile $UnmanagedZip --packagetype Unmanaged
    
    if ($LASTEXITCODE -eq 0) {
        $UnmanagedSize = (Get-Item $UnmanagedZip).Length / 1MB
        Write-Host "  ✓ Unmanaged package created: $([math]::Round($UnmanagedSize, 2)) MB" -ForegroundColor Green
        Write-Host "    Location: $UnmanagedZip" -ForegroundColor Gray
    } else {
        Write-Error "Failed to create unmanaged package"
    }
}

Pop-Location

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Packaging Complete!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Next Steps:" -ForegroundColor Yellow
Write-Host "1. Import solution to Power Platform:" -ForegroundColor White
Write-Host "   pac auth create --url https://yourorg.crm.dynamics.com" -ForegroundColor Gray
Write-Host "   pac solution import --path `"$OutputDir\AdvancedFind_managed_*.zip`" --async" -ForegroundColor Gray
Write-Host ""
Write-Host "2. Add to Canvas App:" -ForegroundColor White
Write-Host "   - Open Canvas App in Power Apps" -ForegroundColor Gray
Write-Host "   - Insert > Get more components > Code" -ForegroundColor Gray
Write-Host "   - Import BRCICLSControls.AdvancedFind" -ForegroundColor Gray
Write-Host ""
Write-Host "3. See CANVAS-APP-PACKAGING-GUIDE.md for detailed instructions" -ForegroundColor White
Write-Host ""

# Summary
Write-Host "Package Summary:" -ForegroundColor Cyan
Write-Host "  Version: $Version" -ForegroundColor White
Write-Host "  Output Directory: $OutputDir" -ForegroundColor White
if (Test-Path (Join-Path $OutputDir "AdvancedFind_managed_*.zip")) {
    Write-Host "  Managed Package: ✓" -ForegroundColor Green
}
if (Test-Path (Join-Path $OutputDir "AdvancedFind_unmanaged_*.zip")) {
    Write-Host "  Unmanaged Package: ✓" -ForegroundColor Green
}
Write-Host ""

# Made with Bob
