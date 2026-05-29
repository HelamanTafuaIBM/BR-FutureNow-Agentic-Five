# Setup Prerequisites for PCF Control Packaging

## Overview

This guide helps you install all required tools for packaging the Advanced Find PCF control.

## Required Tools

### 1. Node.js (Required)

**Version:** 18.x or higher

**Download:** https://nodejs.org/

**Installation:**
1. Download LTS version
2. Run installer
3. Accept defaults
4. Verify installation:
```powershell
node --version
npm --version
```

### 2. Power Platform CLI (Required)

**Download:** https://aka.ms/PowerAppsCLI

**Installation:**
1. Download MSI installer
2. Run installer
3. Restart terminal
4. Verify installation:
```powershell
pac --version
```

**Alternative Installation (via dotnet):**
```powershell
dotnet tool install --global Microsoft.PowerApps.CLI.Tool
```

### 3. MSBuild (Required for Solution Packaging)

MSBuild is part of Visual Studio or Build Tools. You have three options:

#### Option A: Visual Studio 2022 (Recommended if you have it)

**Download:** https://visualstudio.microsoft.com/downloads/

**Installation:**
1. Download Community Edition (free)
2. Run installer
3. Select workload: ".NET desktop development"
4. Install

**Add to PATH:**
```powershell
# Add to your PowerShell profile or run before packaging
$env:PATH += ";C:\Program Files\Microsoft Visual Studio\2022\Community\MSBuild\Current\Bin"
```

#### Option B: Build Tools for Visual Studio 2022 (Lighter Weight)

**Download:** https://visualstudio.microsoft.com/downloads/#build-tools-for-visual-studio-2022

**Installation:**
1. Download Build Tools installer
2. Run installer
3. Select workload: ".NET desktop build tools"
4. Install (much smaller than full Visual Studio)

**Add to PATH:**
```powershell
# Add to your PowerShell profile
$env:PATH += ";C:\Program Files (x86)\Microsoft Visual Studio\2022\BuildTools\MSBuild\Current\Bin"
```

#### Option C: MSBuild via Visual Studio 2019

**Add to PATH:**
```powershell
$env:PATH += ";C:\Program Files (x86)\Microsoft Visual Studio\2019\BuildTools\MSBuild\Current\Bin"
```

### 4. .NET SDK (Usually included with Visual Studio/Build Tools)

**Download:** https://dotnet.microsoft.com/download

**Verify:**
```powershell
dotnet --version
```

## Quick Setup Script

Save this as `setup-environment.ps1` and run it:

```powershell
# Setup Environment for PCF Packaging
Write-Host "Checking prerequisites..." -ForegroundColor Cyan

# Check Node.js
try {
    $nodeVersion = node --version
    Write-Host "✓ Node.js: $nodeVersion" -ForegroundColor Green
} catch {
    Write-Host "✗ Node.js not found. Install from https://nodejs.org/" -ForegroundColor Red
}

# Check npm
try {
    $npmVersion = npm --version
    Write-Host "✓ npm: $npmVersion" -ForegroundColor Green
} catch {
    Write-Host "✗ npm not found" -ForegroundColor Red
}

# Check PAC CLI
try {
    $pacVersion = pac --version
    Write-Host "✓ Power Platform CLI: $pacVersion" -ForegroundColor Green
} catch {
    Write-Host "✗ Power Platform CLI not found. Install from https://aka.ms/PowerAppsCLI" -ForegroundColor Red
}

# Check MSBuild
$msbuildPaths = @(
    "C:\Program Files\Microsoft Visual Studio\2022\Community\MSBuild\Current\Bin\MSBuild.exe",
    "C:\Program Files\Microsoft Visual Studio\2022\Professional\MSBuild\Current\Bin\MSBuild.exe",
    "C:\Program Files\Microsoft Visual Studio\2022\Enterprise\MSBuild\Current\Bin\MSBuild.exe",
    "C:\Program Files (x86)\Microsoft Visual Studio\2022\BuildTools\MSBuild\Current\Bin\MSBuild.exe",
    "C:\Program Files (x86)\Microsoft Visual Studio\2019\BuildTools\MSBuild\Current\Bin\MSBuild.exe"
)

$msbuildFound = $false
foreach ($path in $msbuildPaths) {
    if (Test-Path $path) {
        Write-Host "✓ MSBuild found: $path" -ForegroundColor Green
        $msbuildFound = $true
        
        # Add to PATH for current session
        $msbuildDir = Split-Path $path
        if ($env:PATH -notlike "*$msbuildDir*") {
            $env:PATH += ";$msbuildDir"
            Write-Host "  Added to PATH for current session" -ForegroundColor Gray
        }
        break
    }
}

if (-not $msbuildFound) {
    Write-Host "✗ MSBuild not found. Install Visual Studio Build Tools:" -ForegroundColor Red
    Write-Host "  https://visualstudio.microsoft.com/downloads/#build-tools-for-visual-studio-2022" -ForegroundColor Yellow
}

# Check .NET SDK
try {
    $dotnetVersion = dotnet --version
    Write-Host "✓ .NET SDK: $dotnetVersion" -ForegroundColor Green
} catch {
    Write-Host "✗ .NET SDK not found. Install from https://dotnet.microsoft.com/download" -ForegroundColor Red
}

Write-Host ""
Write-Host "Setup check complete!" -ForegroundColor Cyan
```

## Alternative: Packaging Without MSBuild

If you can't install MSBuild, you can use the direct PCF push method:

```powershell
# Build PCF control
cd qa-web-app
npm run clean
npm run build

# Push directly to environment (no solution packaging needed)
pac auth create --url https://yourorg.crm.dynamics.com
pac pcf push --publisher-prefix brcicls
```

This method:
- ✅ No MSBuild required
- ✅ Faster for testing
- ✅ Works immediately
- ❌ No managed solution
- ❌ Harder to distribute

## Permanent PATH Configuration

To permanently add MSBuild to your PATH:

### Method 1: PowerShell Profile

1. Open PowerShell profile:
```powershell
notepad $PROFILE
```

2. Add this line (adjust path to your MSBuild location):
```powershell
$env:PATH += ";C:\Program Files (x86)\Microsoft Visual Studio\2022\BuildTools\MSBuild\Current\Bin"
```

3. Save and reload:
```powershell
. $PROFILE
```

### Method 2: System Environment Variables

1. Open System Properties
2. Click "Environment Variables"
3. Under "System variables", select "Path"
4. Click "Edit"
5. Click "New"
6. Add: `C:\Program Files (x86)\Microsoft Visual Studio\2022\BuildTools\MSBuild\Current\Bin`
7. Click OK
8. Restart PowerShell

## Verification

After setup, verify all tools:

```powershell
# Run verification
node --version
npm --version
pac --version
msbuild -version
dotnet --version
```

Expected output:
```
v18.x.x
9.x.x
Microsoft PowerPlatform CLI Version: 1.x.x
Microsoft (R) Build Engine version x.x.x
7.x.x
```

## Troubleshooting

### Issue: "msbuild is not recognized"

**Solutions:**

1. **Find MSBuild location:**
```powershell
Get-ChildItem "C:\Program Files" -Recurse -Filter "MSBuild.exe" -ErrorAction SilentlyContinue | Select-Object FullName
Get-ChildItem "C:\Program Files (x86)" -Recurse -Filter "MSBuild.exe" -ErrorAction SilentlyContinue | Select-Object FullName
```

2. **Add to PATH temporarily:**
```powershell
$env:PATH += ";C:\Path\To\MSBuild\Directory"
```

3. **Or use full path in commands:**
```powershell
& "C:\Program Files (x86)\Microsoft Visual Studio\2022\BuildTools\MSBuild\Current\Bin\MSBuild.exe" /t:build /restore
```

### Issue: "pac is not recognized"

**Solution:** Restart PowerShell after installing PAC CLI

### Issue: Visual Studio Build Tools installation fails

**Solution:** 
1. Ensure you have admin rights
2. Free up disk space (needs ~5GB)
3. Try Visual Studio Community instead

### Issue: Can't install Visual Studio (no admin rights)

**Solution:** Use the direct PCF push method (no MSBuild needed)

## Minimum Requirements Summary

**For Full Solution Packaging:**
- ✅ Node.js 18+
- ✅ npm (comes with Node.js)
- ✅ Power Platform CLI
- ✅ MSBuild (Visual Studio or Build Tools)
- ✅ .NET SDK

**For Direct Push (No MSBuild):**
- ✅ Node.js 18+
- ✅ npm (comes with Node.js)
- ✅ Power Platform CLI

## Next Steps

After installing prerequisites:

1. **Verify installation:**
   ```powershell
   .\setup-environment.ps1
   ```

2. **Package solution:**
   ```powershell
   .\package-solution.ps1
   ```

3. **Or use direct push:**
   ```powershell
   cd qa-web-app
   npm run build
   pac auth create --url https://yourorg.crm.dynamics.com
   pac pcf push --publisher-prefix brcicls
   ```

## Support Links

- **Node.js:** https://nodejs.org/
- **Power Platform CLI:** https://aka.ms/PowerAppsCLI
- **Visual Studio Build Tools:** https://visualstudio.microsoft.com/downloads/#build-tools-for-visual-studio-2022
- **Visual Studio Community:** https://visualstudio.microsoft.com/vs/community/
- **.NET SDK:** https://dotnet.microsoft.com/download

---

**Last Updated:** 2026-05-26  
**For:** Advanced Find PCF Control Packaging
