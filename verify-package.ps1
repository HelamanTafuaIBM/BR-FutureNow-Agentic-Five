# Quick script to verify package contents
$zipFile = Get-ChildItem "AdvancedFind-Standalone-Package-*.zip" | Sort-Object LastWriteTime -Descending | Select-Object -First 1

if ($zipFile) {
    Write-Host "Verifying package: $($zipFile.Name)" -ForegroundColor Cyan
    Write-Host ""
    
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $zip = [System.IO.Compression.ZipFile]::OpenRead($zipFile.FullName)
    
    Write-Host "Package Contents:" -ForegroundColor Yellow
    $zip.Entries | Where-Object { $_.FullName -notlike "*/" } | ForEach-Object {
        Write-Host "  $($_.FullName)"
    }
    
    $zip.Dispose()
    
    Write-Host ""
    Write-Host "Key files to verify:" -ForegroundColor Yellow
    $keyFiles = @(
        "launch-standalone-auto.bat",
        "launch-standalone.bat",
        "TEAM-QUICK-START.md",
        "DISTRIBUTION-README.txt",
        "standalone-web-app/setup-and-launch.ps1",
        "standalone-web-app/LAUNCH-HERE.bat"
    )
    
    $zip = [System.IO.Compression.ZipFile]::OpenRead($zipFile.FullName)
    foreach ($file in $keyFiles) {
        $entry = $zip.Entries | Where-Object { $_.FullName -eq $file }
        if ($entry) {
            Write-Host "  ✓ $file" -ForegroundColor Green
        } else {
            Write-Host "  ✗ $file (MISSING)" -ForegroundColor Red
        }
    }
    $zip.Dispose()
} else {
    Write-Host "No package found!" -ForegroundColor Red
}

# Made with Bob
