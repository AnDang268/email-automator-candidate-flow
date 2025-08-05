# ============================================================================
# 🗑️ VERCEL DEPLOYMENT CLEANUP SCRIPT
# ============================================================================
# Purpose: Xóa các deployments cũ trên Vercel < 31/7/2025
# Author: Backend Developer
# Version: 1.0
# Usage: .\Cleanup-VercelDeployments.ps1 -ProjectName "your-project" -DryRun $true
# ============================================================================

param(
    [Parameter(Mandatory=$true)]
    [string]$ProjectName,
    
    [Parameter(Mandatory=$false)]
    [datetime]$CutoffDate = (Get-Date "2025-07-31"),
    
    [Parameter(Mandatory=$false)]
    [bool]$DryRun = $true,
    
    [Parameter(Mandatory=$false)]
    [int]$BatchSize = 10,
    
    [Parameter(Mandatory=$false)]
    [bool]$VerboseOutput = $true
)

# ============================================================================
# 📊 CONFIGURATION & INITIALIZATION
# ============================================================================

$ErrorActionPreference = "Stop"
$ProgressPreference = "Continue"

# Logging configuration
$LogFile = "vercel-cleanup-$(Get-Date -Format 'yyyyMMdd-HHmmss').log"
$ScriptStartTime = Get-Date

# Color coding for output
$Colors = @{
    Success = "Green"
    Warning = "Yellow" 
    Error = "Red"
    Info = "Cyan"
    Debug = "Gray"
}

# ============================================================================
# 🔧 HELPER FUNCTIONS
# ============================================================================

function Write-Log {
    param(
        [string]$Message,
        [string]$Level = "INFO",
        [string]$Color = "White"
    )
    
    $timestamp = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
    $logEntry = "[$timestamp] [$Level] $Message"
    
    # Console output với màu
    Write-Host $logEntry -ForegroundColor $Color
    
    # File output
    Add-Content -Path $LogFile -Value $logEntry
}

function Test-VercelCLI {
    Write-Log "🔍 Kiểm tra Vercel CLI..." -Level "INFO" -Color $Colors.Info
    
    try {
        $vercelVersion = & vercel --version 2>$null
        if ($vercelVersion) {
            Write-Log "✅ Vercel CLI đã sẵn sàng: $vercelVersion" -Level "SUCCESS" -Color $Colors.Success
            return $true
        }
        else {
            Write-Log "❌ Vercel CLI không được tìm thấy. Vui lòng cài đặt: npm install -g vercel" -Level "ERROR" -Color $Colors.Error
            return $false
        }
    }
    catch {
        Write-Log "❌ Vercel CLI không được tìm thấy. Vui lòng cài đặt: npm install -g vercel" -Level "ERROR" -Color $Colors.Error
        return $false
    }
}

function Test-VercelAuth {
    Write-Log "🔐 Kiểm tra Vercel authentication..." -Level "INFO" -Color $Colors.Info
    
    try {
        $authCheck = & vercel whoami 2>$null
        if ($authCheck) {
            Write-Log "✅ Đã đăng nhập Vercel: $authCheck" -Level "SUCCESS" -Color $Colors.Success
            return $true
        }
        else {
            Write-Log "❌ Chưa đăng nhập Vercel. Vui lòng chạy: vercel login" -Level "ERROR" -Color $Colors.Error
            return $false
        }
    }
    catch {
        Write-Log "❌ Chưa đăng nhập Vercel. Vui lòng chạy: vercel login" -Level "ERROR" -Color $Colors.Error
        return $false
    }
}

function Get-VercelDeployments {
    param(
        [string]$Project,
        [int]$Limit = 100
    )
    
    Write-Log "📋 Lấy danh sách deployments cho project: $Project" -Level "INFO" -Color $Colors.Info
      try {
        # Gọi Vercel CLI để lấy deployments JSON format
        $deploymentsJson = & vercel list $Project --format json 2>$null
        
        if ([string]::IsNullOrEmpty($deploymentsJson)) {
            Write-Log "⚠️ Không có deployments nào được tìm thấy cho project: $Project" -Level "WARNING" -Color $Colors.Warning
            return @()
        }
        
        # Parse JSON
        $deployments = $deploymentsJson | ConvertFrom-Json
        
        Write-Log "📊 Tìm thấy $($deployments.Count) deployments" -Level "INFO" -Color $Colors.Info
        return $deployments
    }
    catch {
        Write-Log "❌ Lỗi khi lấy deployments: $($_.Exception.Message)" -Level "ERROR" -Color $Colors.Error
        throw
    }
}

function Filter-OldDeployments {
    param(
        [array]$Deployments,
        [datetime]$CutoffDate
    )
    
    Write-Log "🔍 Lọc deployments cũ hơn: $($CutoffDate.ToString('yyyy-MM-dd'))" -Level "INFO" -Color $Colors.Info
    
    $oldDeployments = @()
    
    foreach ($deployment in $Deployments) {
        try {
            # Convert Unix timestamp hoặc ISO string thành DateTime
            $deploymentDate = $null
            
            if ($deployment.created) {
                # Unix timestamp (milliseconds)
                if ($deployment.created -is [long] -or $deployment.created -match '^\d+$') {
                    $deploymentDate = [DateTimeOffset]::FromUnixTimeMilliseconds([long]$deployment.created).DateTime
                }
                # ISO string
                else {
                    $deploymentDate = [DateTime]::Parse($deployment.created)
                }
            }
            elseif ($deployment.createdAt) {
                $deploymentDate = [DateTime]::Parse($deployment.createdAt)
            }
            
            if ($deploymentDate -and $deploymentDate -lt $CutoffDate) {
                $oldDeployments += [PSCustomObject]@{
                    Id = $deployment.uid
                    Url = $deployment.url
                    Created = $deploymentDate
                    State = $deployment.state
                    Name = $deployment.name
                }
            }
        }
        catch {
            Write-Log "⚠️ Không thể parse date cho deployment: $($deployment.uid)" -Level "WARNING" -Color $Colors.Warning
        }
    }
    
    Write-Log "🎯 Tìm thấy $($oldDeployments.Count) deployments cũ cần xóa" -Level "INFO" -Color $Colors.Info
    return $oldDeployments
}

function Remove-VercelDeployment {
    param(
        [string]$DeploymentId,
        [bool]$DryRun = $true
    )
    
    if ($DryRun) {
        Write-Log "🔍 [DRY RUN] Sẽ xóa deployment: $DeploymentId" -Level "INFO" -Color $Colors.Debug
        return $true
    }
    
    try {
        Write-Log "🗑️ Đang xóa deployment: $DeploymentId" -Level "INFO" -Color $Colors.Info
          # Gọi Vercel CLI để xóa deployment
        $result = & vercel remove $DeploymentId --yes 2>&1
        
        if ($LASTEXITCODE -eq 0) {
            Write-Log "✅ Đã xóa thành công deployment: $DeploymentId" -Level "SUCCESS" -Color $Colors.Success
            return $true
        }
        else {
            Write-Log "❌ Lỗi khi xóa deployment $DeploymentId : $result" -Level "ERROR" -Color $Colors.Error
            return $false
        }
    }
    catch {
        Write-Log "❌ Exception khi xóa deployment $DeploymentId : $($_.Exception.Message)" -Level "ERROR" -Color $Colors.Error
        return $false
    }
}

function Show-DeploymentSummary {
    param(
        [array]$OldDeployments,
        [datetime]$CutoffDate,
        [bool]$DryRun
    )
    
    Write-Log "📊 ================================" -Level "INFO" -Color $Colors.Info
    Write-Log "📊 VERCEL CLEANUP SUMMARY" -Level "INFO" -Color $Colors.Info
    Write-Log "📊 ================================" -Level "INFO" -Color $Colors.Info
    Write-Log "📅 Cutoff Date: $($CutoffDate.ToString('yyyy-MM-dd HH:mm:ss'))" -Level "INFO" -Color $Colors.Info
    Write-Log "🎯 Deployments to delete: $($OldDeployments.Count)" -Level "INFO" -Color $Colors.Info
    Write-Log "🔧 Dry Run Mode: $DryRun" -Level "INFO" -Color $Colors.Info
    Write-Log "📊 ================================" -Level "INFO" -Color $Colors.Info
      if ($OldDeployments.Count -gt 0) {
        Write-Log "📋 Deployment List:" -Level "INFO" -Color $Colors.Info
        foreach ($deployment in $OldDeployments | Sort-Object Created) {
            $ageInDays = [math]::Round(((Get-Date) - $deployment.Created).TotalDays, 1)
            Write-Log "  🔸 $($deployment.Id) | $($deployment.Created.ToString('yyyy-MM-dd')) | $ageInDays days old | $($deployment.State)" -Level "INFO" -Color $Colors.Debug
        }
    }
}

# ============================================================================
# 🚀 MAIN EXECUTION LOGIC
# ============================================================================

function Start-VercelCleanup {
    Write-Log "🚀 ================================" -Level "INFO" -Color $Colors.Success
    Write-Log "🚀 VERCEL DEPLOYMENT CLEANUP STARTED" -Level "INFO" -Color $Colors.Success
    Write-Log "🚀 ================================" -Level "INFO" -Color $Colors.Success
    Write-Log "📁 Project: $ProjectName" -Level "INFO" -Color $Colors.Info
    Write-Log "📅 Cutoff Date: $($CutoffDate.ToString('yyyy-MM-dd HH:mm:ss'))" -Level "INFO" -Color $Colors.Info
    Write-Log "🔧 Dry Run: $DryRun" -Level "INFO" -Color $Colors.Info
    Write-Log "📊 Batch Size: $BatchSize" -Level "INFO" -Color $Colors.Info
    
    try {
        # 1. Kiểm tra prerequisites
        if (!(Test-VercelCLI)) { 
            throw "Vercel CLI không khả dụng" 
        }
        
        if (!(Test-VercelAuth)) { 
            throw "Vercel authentication thất bại" 
        }
        
        # 2. Lấy danh sách deployments
        $allDeployments = Get-VercelDeployments -Project $ProjectName
        
        if ($allDeployments.Count -eq 0) {
            Write-Log "✅ Không có deployments nào để xử lý" -Level "SUCCESS" -Color $Colors.Success
            return
        }
        
        # 3. Lọc deployments cũ
        $oldDeployments = Filter-OldDeployments -Deployments $allDeployments -CutoffDate $CutoffDate
        
        # 4. Hiển thị summary
        Show-DeploymentSummary -OldDeployments $oldDeployments -CutoffDate $CutoffDate -DryRun $DryRun
        
        if ($oldDeployments.Count -eq 0) {
            Write-Log "✅ Không có deployments cũ nào để xóa" -Level "SUCCESS" -Color $Colors.Success
            return
        }
        
        # 5. Xác nhận từ user (nếu không phải dry run)
        if (!$DryRun) {
            $confirmation = Read-Host "⚠️ Bạn có chắc chắn muốn xóa $($oldDeployments.Count) deployments? (y/N)"
            if ($confirmation -ne 'y' -and $confirmation -ne 'Y') {
                Write-Log "❌ Hủy bỏ quá trình cleanup" -Level "WARNING" -Color $Colors.Warning
                return
            }
        }
        
        # 6. Xóa deployments theo batch
        $successCount = 0
        $errorCount = 0
        $currentBatch = 0
        
        for ($i = 0; $i -lt $oldDeployments.Count; $i += $BatchSize) {
            $currentBatch++
            $batch = $oldDeployments[$i..([math]::Min($i + $BatchSize - 1, $oldDeployments.Count - 1))]
            
            Write-Log "📦 Xử lý batch $currentBatch - $($batch.Count) deployments" -Level "INFO" -Color $Colors.Info
            
            foreach ($deployment in $batch) {
                $success = Remove-VercelDeployment -DeploymentId $deployment.Id -DryRun $DryRun
                
                if ($success) {
                    $successCount++
                }
                else {
                    $errorCount++
                }
                
                # Delay nhỏ để tránh rate limiting
                Start-Sleep -Milliseconds 500
            }
            
            # Progress update
            $progress = [math]::Round(($successCount + $errorCount) / $oldDeployments.Count * 100, 1)
            Write-Progress -Activity "Cleanup Progress" -Status "$progress% Complete" -PercentComplete $progress
            
            # Delay giữa các batch
            if ($currentBatch -lt [math]::Ceiling($oldDeployments.Count / $BatchSize)) {
                Write-Log "⏳ Chờ 2 giây trước batch tiếp theo..." -Level "INFO" -Color $Colors.Debug
                Start-Sleep -Seconds 2
            }
        }
        
        # 7. Final summary
        $executionTime = (Get-Date) - $ScriptStartTime
        
        Write-Log "🎉 ================================" -Level "INFO" -Color $Colors.Success
        Write-Log "🎉 VERCEL CLEANUP COMPLETED" -Level "INFO" -Color $Colors.Success
        Write-Log "🎉 ================================" -Level "INFO" -Color $Colors.Success
        Write-Log "✅ Success: $successCount deployments" -Level "SUCCESS" -Color $Colors.Success
        Write-Log "❌ Errors: $errorCount deployments" -Level $(if($errorCount -gt 0){"ERROR"}else{"INFO"}) -Color $(if($errorCount -gt 0){$Colors.Error}else{$Colors.Info})
        Write-Log "⏱️ Execution Time: $($executionTime.ToString('hh\:mm\:ss'))" -Level "INFO" -Color $Colors.Info
        Write-Log "📄 Log File: $LogFile" -Level "INFO" -Color $Colors.Info
        
        if ($DryRun) {
            Write-Log "💡 Đây là DRY RUN. Để thực sự xóa, chạy lại với -DryRun `$false" -Level "WARNING" -Color $Colors.Warning
        }
        
    }
    catch {
        Write-Log "💥 CRITICAL ERROR: $($_.Exception.Message)" -Level "ERROR" -Color $Colors.Error
        Write-Log "📄 Chi tiết lỗi được ghi trong: $LogFile" -Level "ERROR" -Color $Colors.Error
        throw
    }
}

# ============================================================================
# 🎯 SCRIPT EXECUTION
# ============================================================================

try {
    Start-VercelCleanup
}
catch {
    Write-Host "💥 Script failed: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}
