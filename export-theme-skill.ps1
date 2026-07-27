# Script to export dynamic-theme-engine skill to Windows Downloads folder
$sourcePath = Join-Path $PSScriptRoot ".agents\skills\dynamic-theme-engine"
$destPath = Join-Path ([System.IO.Path]::Combine($env:USERPROFILE, "Downloads")) "dynamic-theme-engine"

if (Test-Path $sourcePath) {
    if (!(Test-Path $destPath)) {
        New-Item -ItemType Directory -Path $destPath -Force | Out-Null
    }
    Copy-Item -Path "$sourcePath\*" -Destination $destPath -Force
    Write-Host "Success: Copied 'dynamic-theme-engine' skill to $destPath" -ForegroundColor Green
    Write-Host "You can now copy it from your Downloads folder to another project's '.agents/skills/' directory." -ForegroundColor Cyan
} else {
    Write-Error "Source path not found: $sourcePath"
}
