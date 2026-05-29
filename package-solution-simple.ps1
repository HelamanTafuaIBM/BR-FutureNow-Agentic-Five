# Simple PCF Control Packaging Script (NO MSBUILD REQUIRED!)
# This script packages the PCF control using only PAC CLI commands

param(
    [Parameter(Mandatory=$false)]
    [string]$Version = "1.0.0.0",
    
    [Parameter(Mandatory=$false)]
    [ValidateSet("Managed", "Unmanaged", "Both")]
    [string]$PackageType = "Both",
    
    [Parameter(Mandatory=$false)]
    [switch]$SkipBuild,
    
    [Parameter(Mandatory=$false)]
    [switch]$SkipTests
)

$ErrorActionPreference = "Stop"

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Simple PCF Packager (No MSBuild!)" -ForegroundColor Cyan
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
    Write-Host "[1/4] Building PCF Control..." -ForegroundColor Yellow
    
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
    $BundleSizeRounded = [math]::Round($BundleSize, 2)
    Write-Host "  Success! Bundle size: $BundleSizeRounded MB" -ForegroundColor Green
} else {
    Write-Host "[1/4] Skipping PCF build (using existing build)" -ForegroundColor Yellow
}

Write-Host ""

# Step 2: Create Solution Directory
Write-Host "[2/4] Preparing solution directory..." -ForegroundColor Yellow

if (Test-Path $SolutionDir) {
    Write-Host "  - Cleaning existing solution directory..." -ForegroundColor Gray
    Remove-Item $SolutionDir -Recurse -Force
}

New-Item -ItemType Directory -Path $SolutionDir -Force | Out-Null
Write-Host "  Solution directory ready" -ForegroundColor Green
Write-Host ""

# Step 3: Initialize Solution
Write-Host "[3/4] Initializing solution..." -ForegroundColor Yellow

Push-Location $SolutionDir

Write-Host "  - Running pac solution init..." -ForegroundColor Gray
pac solution init --publisher-name BRCICLS --publisher-prefix brcicls

if ($LASTEXITCODE -ne 0) {
    Write-Error "Failed to initialize solution"
    Pop-Location
    exit 1
}

Write-Host "  - Adding PCF control reference..." -ForegroundColor Gray
$RelativePCFPath = "..\qa-web-app"
pac solution add-reference --path $RelativePCFPath

if ($LASTEXITCODE -ne 0) {
    Write-Error "Failed to add PCF reference"
    Pop-Location
    exit 1
}

Write-Host "  Solution initialized with PCF control" -ForegroundColor Green
Write-Host ""

# Step 4: Pack Solution (NO MSBUILD!)
Write-Host "[4/4] Creating solution packages..." -ForegroundColor Yellow
Write-Host "  (Using pac solution pack - no MSBuild required!)" -ForegroundColor Gray
Write-Host ""

# Create output directory
if (-not (Test-Path $OutputDir)) {
    New-Item -ItemType Directory -Path $OutputDir -Force | Out-Null
}

$VersionString = $Version.Replace(".", "_")
$Timestamp = Get-Date -Format "yyyyMMdd_HHmmss"

if (($PackageType -eq "Managed") -or ($PackageType -eq "Both")) {
    $ManagedZip = Join-Path $OutputDir "AdvancedFind_managed_$VersionString`_$Timestamp.zip"
    Write-Host "  - Creating managed package..." -ForegroundColor Gray
    pac solution pack --zipfile $ManagedZip --packagetype Managed
    
    if ($LASTEXITCODE -eq 0) {
        $ManagedSize = (Get-Item $ManagedZip).Length / 1MB
        $ManagedSizeRounded = [math]::Round($ManagedSize, 2)
        Write-Host "  Managed package created: $ManagedSizeRounded MB" -ForegroundColor Green
        Write-Host "    Location: $ManagedZip" -ForegroundColor Gray
    } else {
        Write-Warning "Failed to create managed package"
    }
}

if (($PackageType -eq "Unmanaged") -or ($PackageType -eq "Both")) {
    $UnmanagedZip = Join-Path $OutputDir "AdvancedFind_unmanaged_$VersionString`_$Timestamp.zip"
    Write-Host "  - Creating unmanaged package..." -ForegroundColor Gray
    pac solution pack --zipfile $UnmanagedZip --packagetype Unmanaged
    
    if ($LASTEXITCODE -eq 0) {
        $UnmanagedSize = (Get-Item $UnmanagedZip).Length / 1MB
        $UnmanagedSizeRounded = [math]::Round($UnmanagedSize, 2)
        Write-Host "  Unmanaged package created: $UnmanagedSizeRounded MB" -ForegroundColor Green
        Write-Host "    Location: $UnmanagedZip" -ForegroundColor Gray
    } else {
        Write-Warning "Failed to create unmanaged package"
    }
}

Pop-Location

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Packaging Complete!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "No MSBuild required!" -ForegroundColor Green
Write-Host "Solution packages ready for import" -ForegroundColor Green
Write-Host ""
Write-Host "Next Steps:" -ForegroundColor Yellow
Write-Host ""
Write-Host "1. Import to Dynamics 365:" -ForegroundColor White
Write-Host "   Option A - Via Portal:" -ForegroundColor Cyan
Write-Host "     - Go to https://make.powerapps.com" -ForegroundColor Gray
Write-Host "     - Solutions then Import solution" -ForegroundColor Gray
Write-Host "     - Upload the ZIP file from PackagedSolutions/" -ForegroundColor Gray
Write-Host ""
Write-Host "   Option B - Via PAC CLI:" -ForegroundColor Cyan
Write-Host "     pac auth create --url https://yourorg.crm.dynamics.com" -ForegroundColor Gray
Write-Host "     pac solution import --path PackagedSolutions\AdvancedFind_*.zip --async" -ForegroundColor Gray
Write-Host ""
Write-Host "2. Add to Canvas App:" -ForegroundColor White
Write-Host "   - Open Canvas App in Power Apps" -ForegroundColor Gray
Write-Host "   - Insert then Get more components then Code" -ForegroundColor Gray
Write-Host "   - Import BRCICLSControls.AdvancedFind" -ForegroundColor Gray
Write-Host "   - Add to screen and configure" -ForegroundColor Gray
Write-Host ""
Write-Host "3. See CANVAS-APP-PACKAGING-GUIDE.md for detailed instructions" -ForegroundColor White
Write-Host ""

# Summary
Write-Host "Package Summary:" -ForegroundColor Cyan
Write-Host "  Version: $Version" -ForegroundColor White
Write-Host "  Output Directory: $OutputDir" -ForegroundColor White
Write-Host "  MSBuild Required: NO" -ForegroundColor Green

$managedFiles = Get-ChildItem -Path $OutputDir -Filter "AdvancedFind_managed_*.zip" -ErrorAction SilentlyContinue
$unmanagedFiles = Get-ChildItem -Path $OutputDir -Filter "AdvancedFind_unmanaged_*.zip" -ErrorAction SilentlyContinue

if ($managedFiles) {
    $managedCount = $managedFiles.Count
    Write-Host "  Managed Package: $managedCount file(s)" -ForegroundColor Green
}
if ($unmanagedFiles) {
    $unmanagedCount = $unmanagedFiles.Count
    Write-Host "  Unmanaged Package: $unmanagedCount file(s)" -ForegroundColor Green
}

Write-Host ""
Write-Host "Ready to import into Dynamics 365!" -ForegroundColor Green
Write-Host ""

# Made with Bob
