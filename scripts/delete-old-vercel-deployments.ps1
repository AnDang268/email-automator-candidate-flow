# Auto-delete Vercel deployments older than October 15, 2025
# This script will delete all deployments before the cutoff date

$ErrorActionPreference = "Continue"
$cutoffDate = Get-Date "2025-10-15"

Write-Host "🗑️  Starting Vercel Deployment Cleanup..." -ForegroundColor Cyan
Write-Host "Cutoff Date: October 15, 2025" -ForegroundColor Yellow
Write-Host ""

# Get project name
$projectName = "email-automator-candidate-flow"

# Function to parse deployment age to datetime
function Get-DeploymentDate {
    param($ageString)
    
    $now = Get-Date
    
    if ($ageString -match '(\d+)m') {
        return $now.AddMinutes(-[int]$matches[1])
    }
    elseif ($ageString -match '(\d+)h') {
        return $now.AddHours(-[int]$matches[1])
    }
    elseif ($ageString -match '(\d+)d') {
        return $now.AddDays(-[int]$matches[1])
    }
    else {
        return $now
    }
}

# Get all deployments and parse
Write-Host "📊 Fetching deployments..." -ForegroundColor Cyan
$deploymentsOutput = vercel ls 2>&1 | Out-String

# Extract deployment URLs from output
$deploymentLines = $deploymentsOutput -split "`n" | Where-Object { 
    $_ -match 'https://email-automator-candidate-flow-' 
}

Write-Host "Found $($deploymentLines.Count) deployments in first page" -ForegroundColor Green
Write-Host ""

$deletedCount = 0
$skippedCount = 0
$errorCount = 0

foreach ($line in $deploymentLines) {
    # Extract age and URL
    if ($line -match '(\S+)\s+(https://\S+)') {
        $age = $matches[1]
        $url = $matches[2]
        
        # Parse deployment date
        $deployDate = Get-DeploymentDate $age
        
        # Check if older than cutoff
        if ($deployDate -lt $cutoffDate) {
            # Extract deployment ID from URL
            if ($url -match 'email-automator-candidate-flow-(\w+)-') {
                $deployId = $matches[1]
                
                Write-Host "🗑️  Deleting: $age old deployment..." -ForegroundColor Yellow -NoNewline
                
                try {
                    # Delete deployment
                    $result = vercel rm $deployId --yes 2>&1
                    
                    if ($LASTEXITCODE -eq 0) {
                        Write-Host " ✅ Deleted" -ForegroundColor Green
                        $deletedCount++
                    }
                    else {
                        Write-Host " ⚠️  Failed: $result" -ForegroundColor Red
                        $errorCount++
                    }
                }
                catch {
                    Write-Host " ❌ Error: $_" -ForegroundColor Red
                    $errorCount++
                }
                
                # Rate limiting - wait between deletions
                Start-Sleep -Milliseconds 500
            }
        }
        else {
            $skippedCount++
        }
    }
}

# Process next pages if exist
$nextToken = $null
if ($deploymentsOutput -match 'vercel ls --next (\d+)') {
    $nextToken = $matches[1]
}

$page = 2
while ($nextToken) {
    Write-Host ""
    Write-Host "📄 Fetching page $page..." -ForegroundColor Cyan
    
    $deploymentsOutput = vercel ls --next $nextToken 2>&1 | Out-String
    $deploymentLines = $deploymentsOutput -split "`n" | Where-Object { 
        $_ -match 'https://email-automator-candidate-flow-' 
    }
    
    Write-Host "Found $($deploymentLines.Count) deployments in page $page" -ForegroundColor Green
    
    foreach ($line in $deploymentLines) {
        if ($line -match '(\S+)\s+(https://\S+)') {
            $age = $matches[1]
            $url = $matches[2]
            
            $deployDate = Get-DeploymentDate $age
            
            if ($deployDate -lt $cutoffDate) {
                if ($url -match 'email-automator-candidate-flow-(\w+)-') {
                    $deployId = $matches[1]
                    
                    Write-Host "🗑️  Deleting: $age old deployment..." -ForegroundColor Yellow -NoNewline
                    
                    try {
                        $result = vercel rm $deployId --yes 2>&1
                        
                        if ($LASTEXITCODE -eq 0) {
                            Write-Host " ✅ Deleted" -ForegroundColor Green
                            $deletedCount++
                        }
                        else {
                            Write-Host " ⚠️  Failed" -ForegroundColor Red
                            $errorCount++
                        }
                    }
                    catch {
                        Write-Host " ❌ Error" -ForegroundColor Red
                        $errorCount++
                    }
                    
                    Start-Sleep -Milliseconds 500
                }
            }
            else {
                $skippedCount++
            }
        }
    }
    
    # Check for next page
    if ($deploymentsOutput -match 'vercel ls --next (\d+)') {
        $nextToken = $matches[1]
        $page++
    }
    else {
        $nextToken = $null
    }
}

Write-Host ""
Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor Cyan
Write-Host "✨ Cleanup Summary:" -ForegroundColor Green
Write-Host "  ✅ Deleted: $deletedCount deployments" -ForegroundColor Green
Write-Host "  ⏭️  Skipped: $skippedCount deployments (newer than cutoff)" -ForegroundColor Yellow
Write-Host "  ❌ Errors: $errorCount deployments" -ForegroundColor Red
Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor Cyan
Write-Host ""

if ($deletedCount -gt 0) {
    Write-Host "🎉 Successfully cleaned up $deletedCount old deployments!" -ForegroundColor Green
}
else {
    Write-Host "ℹ️  No old deployments found to delete." -ForegroundColor Cyan
}
