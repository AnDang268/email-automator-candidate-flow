# Auto-delete Vercel deployments older than October 15, 2025
$ErrorActionPreference = "Continue"
$cutoffDate = Get-Date "2025-10-15"

Write-Host "Starting Vercel Deployment Cleanup..." -ForegroundColor Cyan
Write-Host "Cutoff Date: October 15, 2025" -ForegroundColor Yellow
Write-Host ""

# Function to parse deployment age
function Get-DeploymentDate {
    param($ageString)
    $now = Get-Date
    
    if ($ageString -match '(\d+)m$') {
        return $now.AddMinutes(-[int]$matches[1])
    }
    elseif ($ageString -match '(\d+)h$') {
        return $now.AddHours(-[int]$matches[1])
    }
    elseif ($ageString -match '(\d+)d$') {
        return $now.AddDays(-[int]$matches[1])
    }
    return $now
}

# Get deployments
Write-Host "Fetching deployments..." -ForegroundColor Cyan
$output = vercel ls 2>&1 | Out-String
$lines = $output -split "`n"

$deletedCount = 0
$skippedCount = 0

foreach ($line in $lines) {
    if ($line -match '(\d+[mhd])\s+(https://email-automator-candidate-flow-\w+-\w+\.vercel\.app)') {
        $age = $matches[1]
        $url = $matches[2]
        
        $deployDate = Get-DeploymentDate $age
        
        if ($deployDate -lt $cutoffDate) {
            if ($url -match 'email-automator-candidate-flow-(\w+)-') {
                $deployId = $matches[1]
                
                Write-Host "Deleting: $age old ($deployId)..." -ForegroundColor Yellow -NoNewline
                
                $result = vercel rm $deployId --yes 2>&1
                
                if ($LASTEXITCODE -eq 0) {
                    Write-Host " OK" -ForegroundColor Green
                    $deletedCount++
                } else {
                    Write-Host " FAILED" -ForegroundColor Red
                }
                
                Start-Sleep -Milliseconds 500
            }
        } else {
            $skippedCount++
        }
    }
}

Write-Host ""
Write-Host "Summary:" -ForegroundColor Green
Write-Host "  Deleted: $deletedCount" -ForegroundColor Green  
Write-Host "  Skipped: $skippedCount" -ForegroundColor Yellow
Write-Host ""
Write-Host "Done!" -ForegroundColor Green
