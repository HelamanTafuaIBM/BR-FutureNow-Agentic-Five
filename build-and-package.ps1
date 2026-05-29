<#
.SYNOPSIS
    Build and package the Advanced Find PCF control solution for manual import to Dynamics 365.

.DESCRIPTION
    This script:
    1. Adds MSBuild to PATH
    2. Builds the PCF control
    3. Builds the solution project
    4. Creates both managed and unmanaged solution ZIP files
    5. Copies the ZIP files to an easy-to-find location

.PARAMETER OutputPath
    Optional. Directory where the solution ZIP files will be copied. 
    Defaults to .\DeploymentPackages

.PARAMETER PackageType
    Optional. Type of package to create: "Unmanaged", "Managed", or "Both".
    Defaults to "Both"

.EXAMPLE
    .\build-and-package.ps1
    Creates both managed and unmanaged packages in .\DeploymentPackages

.EXAMPLE
    .\build-and-package.ps1 -OutputPath "C:\Deployments" -PackageType "Managed"
    Creates only managed package in C:\Deployments
#>

param(
    [string]$OutputPath = ".\DeploymentPackages",
    [ValidateSet("Unmanaged", "Managed", "Both")]
    [string]$PackageType = "Both"
)

# Script configuration
$ErrorActionPreference = "Stop"
$MSBuildPath = "C:\Program Files\Microsoft Visual Studio\18\Community\MSBuild\Current\Bin"
$SolutionDir = "AdvancedFindSolution"
$PCFDir = "qa-web-app"

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Advanced Find PCF Solution Builder" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Step 1: Add MSBuild to PATH
Write-Host "[1/6] Adding MSBuild to PATH..." -ForegroundColor Yellow
if (Test-Path $MSBuildPath) {
    $env:PATH += ";$MSBuildPath"
    Write-Host "  [OK] MSBuild added to PATH" -ForegroundColor Green
} else {
    Write-Host "  [ERROR] MSBuild not found at $MSBuildPath" -ForegroundColor Red
    Write-Host "  Please install Visual Studio 2022 or Build Tools" -ForegroundColor Red
    exit 1
}

# Step 2: Verify MSBuild is accessible
Write-Host "[2/6] Verifying MSBuild..." -ForegroundColor Yellow
try {
    $msbuildVersion = & msbuild -version 2>&1 | Select-Object -First 2
    Write-Host "  [OK] MSBuild found: $($msbuildVersion[1])" -ForegroundColor Green
} catch {
    Write-Host "  [ERROR] Cannot execute MSBuild" -ForegroundColor Red
    exit 1
}

# Step 3: Clean previous builds
Write-Host "[3/6] Cleaning previous builds..." -ForegroundColor Yellow
if (Test-Path "$SolutionDir\bin") {
    Remove-Item "$SolutionDir\bin" -Recurse -Force
    Write-Host "  [OK] Cleaned solution bin directory" -ForegroundColor Green
}
if (Test-Path "$SolutionDir\obj") {
    Remove-Item "$SolutionDir\obj" -Recurse -Force
    Write-Host "  [OK] Cleaned solution obj directory" -ForegroundColor Green
}
if (Test-Path "$PCFDir\out") {
    Remove-Item "$PCFDir\out" -Recurse -Force
    Write-Host "  [OK] Cleaned PCF output directory" -ForegroundColor Green
}

# Step 4: Build the solution with MSBuild
Write-Host "[4/6] Building solution with MSBuild..." -ForegroundColor Yellow
Write-Host "  This may take 20-30 seconds..." -ForegroundColor Gray
try {
    Push-Location $SolutionDir
    $buildOutput = & msbuild AdvancedFindSolution.cdsproj /t:Build /restore /p:Configuration=Release 2>&1
    Pop-Location
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "  [OK] Solution built successfully" -ForegroundColor Green
    } else {
        Write-Host "  [ERROR] Build failed with exit code $LASTEXITCODE" -ForegroundColor Red
        Write-Host $buildOutput -ForegroundColor Red
        exit 1
    }
} catch {
    Pop-Location
    Write-Host "  [ERROR] Build error: $_" -ForegroundColor Red
    exit 1
}

# Step 5: Verify package files exist
Write-Host "[5/6] Verifying package files..." -ForegroundColor Yellow
$unmanagedZip = "$SolutionDir\bin\Release\AdvancedFindSolution.zip"
$managedZip = "$SolutionDir\bin\Release\AdvancedFindSolution_managed.zip"

$packagesFound = @()
if (Test-Path $unmanagedZip) {
    $size = (Get-Item $unmanagedZip).Length
    $sizeKB = [math]::Round($size/1KB, 2)
    Write-Host "  [OK] Unmanaged package created ($sizeKB KB)" -ForegroundColor Green
    $packagesFound += "Unmanaged"
}
if (Test-Path $managedZip) {
    $size = (Get-Item $managedZip).Length
    $sizeKB = [math]::Round($size/1KB, 2)
    Write-Host "  [OK] Managed package created ($sizeKB KB)" -ForegroundColor Green
    $packagesFound += "Managed"
}

if ($packagesFound.Count -eq 0) {
    Write-Host "  [ERROR] No package files were created" -ForegroundColor Red
    exit 1
}

# Step 6: Copy packages to output directory
Write-Host "[6/6] Copying packages to output directory..." -ForegroundColor Yellow
if (-not (Test-Path $OutputPath)) {
    New-Item -ItemType Directory -Path $OutputPath -Force | Out-Null
    Write-Host "  [OK] Created output directory: $OutputPath" -ForegroundColor Green
}

$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$copiedFiles = @()

if ((Test-Path $unmanagedZip) -and ($PackageType -in "Unmanaged", "Both")) {
    $destFile = Join-Path $OutputPath "AdvancedFindSolution_Unmanaged_$timestamp.zip"
    Copy-Item $unmanagedZip $destFile -Force
    $copiedFiles += $destFile
    Write-Host "  [OK] Copied unmanaged package" -ForegroundColor Green
}

if ((Test-Path $managedZip) -and ($PackageType -in "Managed", "Both")) {
    $destFile = Join-Path $OutputPath "AdvancedFindSolution_Managed_$timestamp.zip"
    Copy-Item $managedZip $destFile -Force
    $copiedFiles += $destFile
    Write-Host "  [OK] Copied managed package" -ForegroundColor Green
}

# Summary
Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "BUILD COMPLETE!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Package files ready for import:" -ForegroundColor White
foreach ($file in $copiedFiles) {
    Write-Host "  [PACKAGE] $file" -ForegroundColor Cyan
}
Write-Host ""
Write-Host "Next Steps:" -ForegroundColor Yellow
Write-Host "  1. Go to https://make.powerapps.com" -ForegroundColor White
Write-Host "  2. Select your environment" -ForegroundColor White
Write-Host "  3. Go to Solutions" -ForegroundColor White
Write-Host "  4. Click 'Import solution'" -ForegroundColor White
Write-Host "  5. Browse and select one of the ZIP files above" -ForegroundColor White
Write-Host "  6. Follow the import wizard" -ForegroundColor White
Write-Host ""
Write-Host "Recommendation:" -ForegroundColor Yellow
Write-Host "  - Use UNMANAGED for development/testing environments" -ForegroundColor White
Write-Host "  - Use MANAGED for production environments" -ForegroundColor White
Write-Host ""
