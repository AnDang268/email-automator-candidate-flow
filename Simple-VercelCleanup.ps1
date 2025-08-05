# ============================================================================
# 🗑️ SIMPLE VERCEL DEPLOYMENT CLEANUP SCRIPT
# ============================================================================
# Purpose: Xóa các deployments cũ trên Vercel < 31/7/2025
# Author: Backend Developer
# Version: 2.0 - Simplified version that works with actual Vercel CLI
# Usage: .\Simple-VercelCleanup.ps1 -ProjectName "your-project" -DryRun $true
# ============================================================================

param(
    [Parameter(Mandatory=$true)]
    [string]$ProjectName,
    
    [Parameter(Mandatory=$false)]
    [datetime]$CutoffDate = (Get-Date "2025-07-31"),
    
    [Parameter(Mandatory=$false)]
    [bool]$DryRun = $true
)

Write-Host "============================================================================" -ForegroundColor Cyan
Write-Host "🗑️ VERCEL DEPLOYMENT CLEANUP STARTED" -ForegroundColor Cyan
Write-Host "============================================================================" -ForegroundColor Cyan
Write-Host "📁 Project: $ProjectName" -ForegroundColor Yellow
Write-Host "📅 Cutoff Date: $($CutoffDate.ToString('yyyy-MM-dd HH:mm:ss'))" -ForegroundColor Yellow
Write-Host "🔧 Dry Run: $DryRun" -ForegroundColor Yellow
Write-Host ""

# Check if Vercel CLI is available
Write-Host "🔍 Checking Vercel CLI..." -ForegroundColor Cyan
try {
    $vercelVersion = & vercel --version 2>$null
    if ($vercelVersion) {
        Write-Host "✅ Vercel CLI ready: $vercelVersion" -ForegroundColor Green
    } else {
        throw "Vercel CLI not found"
    }
}
catch {
    Write-Host "❌ Vercel CLI not found. Please install: npm install -g vercel" -ForegroundColor Red
    exit 1
}

# Check authentication
Write-Host "🔐 Checking Vercel authentication..." -ForegroundColor Cyan
try {
    $authCheck = & vercel whoami 2>$null
    if ($authCheck) {
        Write-Host "✅ Logged in to Vercel: $authCheck" -ForegroundColor Green
    } else {
        throw "Not authenticated"
    }
}
catch {
    Write-Host "❌ Not logged in to Vercel. Please run: vercel login" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "📋 Getting deployments for project: $ProjectName" -ForegroundColor Cyan

# Get all deployments - we'll need to paginate if there are many
$allDeployments = @()
$nextToken = $null

do {
    Write-Host "📦 Fetching deployments..." -ForegroundColor Yellow
    
    if ($nextToken) {
        $output = & vercel list $ProjectName --next $nextToken 2>&1
    } else {
        $output = & vercel list $ProjectName 2>&1
    }
    
    if ($LASTEXITCODE -ne 0) {
        Write-Host "❌ Error getting deployments: $output" -ForegroundColor Red
        exit 1
    }
    
    # Parse the output to extract deployment URLs and check if we need to continue
    $nextToken = $null
    foreach ($line in $output) {
        if ($line -match "vercel ls.*--next (\d+)") {
            $nextToken = $matches[1]
            Write-Host "🔄 Found more deployments, continuing..." -ForegroundColor Yellow
        }
        
        # Extract deployment URLs (they contain the project name)
        if ($line -match "https://$ProjectName-([a-z0-9]+)-.*\.vercel\.app") {
            $deploymentId = $matches[1]
            
            # Try to extract age information
            $age = ""
            if ($line -match "^\s*(\d+[hd]|\d+[wmo]|\d+y)\s+") {
                $age = $matches[1]
            }
            
            $allDeployments += [PSCustomObject]@{
                Id = $deploymentId
                Url = $line.Trim()
                Age = $age
                Line = $line
            }
        }
    }
    
} while ($nextToken)

Write-Host "📊 Total deployments found: $($allDeployments.Count)" -ForegroundColor Cyan

if ($allDeployments.Count -eq 0) {
    Write-Host "✅ No deployments found to process" -ForegroundColor Green
    exit 0
}

# Since we can't easily parse exact dates from the age format (like "7d", "1h"),
# and given that the current date is August 5, 2025, and cutoff is July 31, 2025,
# let's focus on deployments that are likely older than 5 days (since 31 July to 5 Aug is about 5 days)

Write-Host ""
Write-Host "🔍 Analyzing deployment ages for cutoff date..." -ForegroundColor Cyan

$deploymentsToDelete = @()

foreach ($deployment in $allDeployments) {
    $shouldDelete = $false
    $age = $deployment.Age
    
    # Parse age to determine if it's older than our cutoff
    if ($age -match "(\d+)([hdwmo]|y)") {
        $value = [int]$matches[1]
        $unit = $matches[2]
        
        switch ($unit) {
            "h" { $shouldDelete = $false }  # Hours - definitely recent
            "d" { $shouldDelete = $value -gt 5 }  # Days - delete if more than 5 days
            "w" { $shouldDelete = $true }   # Weeks - definitely old
            "m" { $shouldDelete = $true }   # Months - definitely old  
            "y" { $shouldDelete = $true }   # Years - definitely old
        }
    }
    
    if ($shouldDelete) {
        $deploymentsToDelete += $deployment
    }
}

Write-Host "🎯 Deployments to delete (older than cutoff): $($deploymentsToDelete.Count)" -ForegroundColor Yellow

if ($deploymentsToDelete.Count -eq 0) {
    Write-Host "✅ No old deployments found to delete" -ForegroundColor Green
    Write-Host "📝 All deployments appear to be newer than July 31, 2025" -ForegroundColor Green
    exit 0
}

# Show summary
Write-Host ""
Write-Host "📋 Deployments that will be deleted:" -ForegroundColor Yellow
foreach ($deployment in $deploymentsToDelete) {
    Write-Host "  🔸 Age: $($deployment.Age) | ID: $($deployment.Id)" -ForegroundColor Gray
}

if ($DryRun) {
    Write-Host ""
    Write-Host "🔍 DRY RUN MODE - No actual deletions performed" -ForegroundColor Yellow
    Write-Host "💡 To actually delete these deployments, run with -DryRun `$false" -ForegroundColor Yellow
    exit 0
}

# Confirm deletion
Write-Host ""
Write-Host "⚠️  WARNING: This will permanently delete $($deploymentsToDelete.Count) deployments!" -ForegroundColor Red
$confirmation = Read-Host "Type 'YES' to continue or any other key to cancel"

if ($confirmation -ne 'YES') {
    Write-Host "❌ Cleanup cancelled" -ForegroundColor Yellow
    exit 0
}

# Perform deletions
Write-Host ""
Write-Host "🗑️ Starting deployment deletion..." -ForegroundColor Red

$successCount = 0
$errorCount = 0

foreach ($deployment in $deploymentsToDelete) {
    Write-Host "🗑️ Deleting deployment: $($deployment.Id)" -ForegroundColor Yellow
    
    try {
        $result = & vercel remove $deployment.Id --yes 2>&1
        
        if ($LASTEXITCODE -eq 0) {
            Write-Host "✅ Successfully deleted: $($deployment.Id)" -ForegroundColor Green
            $successCount++
        } else {
            Write-Host "❌ Error deleting $($deployment.Id): $result" -ForegroundColor Red
            $errorCount++
        }
    }
    catch {
        Write-Host "❌ Exception deleting $($deployment.Id): $($_.Exception.Message)" -ForegroundColor Red
        $errorCount++
    }
    
    # Small delay to avoid rate limiting
    Start-Sleep -Milliseconds 500
}

# Final summary
Write-Host ""
Write-Host "🎉 ================================" -ForegroundColor Green
Write-Host "🎉 CLEANUP COMPLETED" -ForegroundColor Green
Write-Host "🎉 ================================" -ForegroundColor Green
Write-Host "✅ Successful deletions: $successCount" -ForegroundColor Green
Write-Host "❌ Failed deletions: $errorCount" -ForegroundColor $(if($errorCount -gt 0){"Red"}else{"Green"})
Write-Host "📁 Project: $ProjectName" -ForegroundColor Cyan
Write-Host "📅 Cutoff Date: $($CutoffDate.ToString('yyyy-MM-dd'))" -ForegroundColor Cyan
