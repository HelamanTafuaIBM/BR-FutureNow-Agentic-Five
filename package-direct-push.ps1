# Direct PCF Push Script - NO MSBUILD, NO SOLUTION PACKAGING
# This pushes the PCF control directly to your environment

param(
    [Parameter(Mandatory=$true)]
    [string]$EnvironmentUrl,
    
    [Parameter(Mandatory=$false)]
    [switch]$SkipBuild,
    
    [Parameter(Mandatory=$false)]
    [switch]$SkipTests
)

$ErrorActionPreference = "Stop"

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Direct PCF Push (No MSBuild Required!)" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Target Environment: $EnvironmentUrl" -ForegroundColor White
Write-Host ""

# Get script directory
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$PCFDir = Join-Path $ScriptDir "qa-web-app"

# Step 1: Build PCF Control
if (-not $SkipBuild) {
    Write-Host "[1/3] Building PCF Control..." -ForegroundColor Yellow
    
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
    Write-Host "[1/3] Skipping PCF build (using existing build)" -ForegroundColor Yellow
    
    # Still verify build exists
    $BundlePath = Join-Path $PCFDir "out\controls\AdvancedFind\bundle.js"
    if (-not (Test-Path $BundlePath)) {
        Write-Error "No existing build found. Run without -SkipBuild first."
        exit 1
    }
}

Write-Host ""

# Step 2: Authenticate
Write-Host "[2/3] Authenticating to environment..." -ForegroundColor Yellow
Write-Host "  Environment: $EnvironmentUrl" -ForegroundColor Gray

pac auth create --url $EnvironmentUrl

if ($LASTEXITCODE -ne 0) {
    Write-Error "Authentication failed. Please check your URL and credentials."
    exit 1
}

Write-Host "  Authentication successful" -ForegroundColor Green
Write-Host ""

# Step 3: Push PCF Control
Write-Host "[3/3] Pushing PCF control to environment..." -ForegroundColor Yellow
Write-Host "  This will register the control directly in your environment" -ForegroundColor Gray
Write-Host ""

Push-Location $PCFDir

pac pcf push --publisher-prefix brcicls

if ($LASTEXITCODE -eq 0) {
    Pop-Location
    
    Write-Host ""
    Write-Host "========================================" -ForegroundColor Cyan
    Write-Host "Success!" -ForegroundColor Green
    Write-Host "========================================" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "The PCF control has been pushed to your environment!" -ForegroundColor Green
    Write-Host ""
    Write-Host "Control Details:" -ForegroundColor Cyan
    Write-Host "  Namespace: BRCICLSControls" -ForegroundColor White
    Write-Host "  Name: AdvancedFind" -ForegroundColor White
    Write-Host "  Publisher Prefix: brcicls" -ForegroundColor White
    Write-Host ""
    Write-Host "Next Steps:" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "1. Add to Canvas App:" -ForegroundColor White
    Write-Host "   a. Go to https://make.powerapps.com" -ForegroundColor Gray
    Write-Host "   b. Open or create a Canvas App" -ForegroundColor Gray
    Write-Host "   c. Insert then Get more components then Code tab" -ForegroundColor Gray
    Write-Host "   d. Find and import BRCICLSControls.AdvancedFind" -ForegroundColor Gray
    Write-Host "   e. Add to screen (recommended full screen)" -ForegroundColor Gray
    Write-Host ""
    Write-Host "2. Add to Model-Driven App:" -ForegroundColor White
    Write-Host "   a. Edit your Model-Driven App" -ForegroundColor Gray
    Write-Host "   b. Add page then Custom page" -ForegroundColor Gray
    Write-Host "   c. Add BRCICLSControls.AdvancedFind control" -ForegroundColor Gray
    Write-Host "   d. Add to navigation" -ForegroundColor Gray
    Write-Host ""
    Write-Host "3. See CANVAS-APP-PACKAGING-GUIDE.md for detailed instructions" -ForegroundColor White
    Write-Host ""
    Write-Host "Note: This method does NOT create a solution package." -ForegroundColor Yellow
    Write-Host "The control is registered directly in your environment." -ForegroundColor Yellow
    Write-Host "To create a solution package, you need MSBuild installed." -ForegroundColor Yellow
    Write-Host ""
} else {
    Pop-Location
    Write-Error "Failed to push PCF control. Check the error messages above."
    exit 1
}

# Made with Bob
