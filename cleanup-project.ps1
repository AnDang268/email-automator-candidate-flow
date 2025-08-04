# ============================================================================
# Project Cleanup Script - Remove Obsolete and Redundant Files
# ============================================================================
# This script safely removes files that are no longer needed:
# - Backup files from July 2025
# - Test scripts that are no longer relevant
# - Temporary migration analysis files
# - Redundant documentation files
# - Legacy migration backup files

Write-Host "🧹 Starting Project Cleanup..." -ForegroundColor Green

# Files to remove - Backup and temporary files
$filesToRemove = @(
    # Backup files from July 2025 (outdated)
    "backup_2025-07-31.sql",
    "BACKUP_COMPLETE_2025-07-31.md",
    "backup_database_snapshot_2025-07-31.sql",
    
    # Test and temporary files
    "test-candidate.txt",
    "test-unicode-sanitization.js",
    "document-insert-fix.js",
    "handle-existing-document-text.js",
    "restore-original-file-logic.js",
    "self-hosted-pdf-fix.js",
    "fast-pdf-extraction.js",
    
    # Redundant configuration and guide files
    "fast-ai-prompt.json",
    "fast-duplicate-check.sql",
    "enhance_documents_table.sql",
    "FIXED-workflows-config-guide.md",
    "verify-gemini-ai-active.md",
    
    # Legacy analysis files
    "AI_IMPORT_COMPLETE_WORKFLOW_FIX.md",
    "N8N_DATABASE_SCHEMA_ALIGNMENT_FIX.md",
    "FRONTEND_DATABASE_INSERTION_REVIEW_COMPLETE.md",
    "INTEGRATION_GUIDE.md",
    
    # Redundant SQL fixes (now in migrations)
    "FINAL_RLS_POLICY_FIX.sql",
    "fix_rls_priority_issues.sql"
)

# Directories to clean up
$directoriesToClean = @(
    "supabase\migrations_backup",
    "docs\legacy"
)

# Remove individual files
Write-Host "📂 Removing obsolete files..." -ForegroundColor Yellow
foreach ($file in $filesToRemove) {
    if (Test-Path $file) {
        Remove-Item $file -Force
        Write-Host "✅ Removed: $file" -ForegroundColor Green
    } else {
        Write-Host "⚠️ Not found: $file" -ForegroundColor Yellow
    }
}

# Remove backup migration directories
Write-Host "📁 Cleaning up backup directories..." -ForegroundColor Yellow
foreach ($dir in $directoriesToClean) {
    if (Test-Path $dir) {
        Remove-Item $dir -Recurse -Force
        Write-Host "✅ Removed directory: $dir" -ForegroundColor Green
    } else {
        Write-Host "⚠️ Directory not found: $dir" -ForegroundColor Yellow
    }
}

# Clean up old scripts directory if it contains only test files
if (Test-Path "scripts") {
    $scriptFiles = Get-ChildItem "scripts" -Filter "test-*.sql"
    if ($scriptFiles.Count -gt 0) {
        Write-Host "📜 Removing test scripts..." -ForegroundColor Yellow
        Remove-Item "scripts\test-*.sql" -Force
        Write-Host "✅ Removed test scripts from scripts directory" -ForegroundColor Green
    }
}

Write-Host ""
Write-Host "🎯 Files to KEEP (Core project files):" -ForegroundColor Cyan
Write-Host "✅ src/ - All source code"
Write-Host "✅ supabase/migrations/ - Current migrations only"
Write-Host "✅ docs/setup/ - Setup documentation"
Write-Host "✅ docs/deployment/ - Deployment guides"
Write-Host "✅ docs/fixes/ - Current fix documentation"
Write-Host "✅ COMPLETE_WORKFLOW_WITH_BATCH.json - Main N8N workflow"
Write-Host "✅ UNICODE_SANITIZATION_FIX.md - Recent important fix"
Write-Host "✅ UNICODE_TEST_RESULTS.md - Recent test results"
Write-Host "✅ SECURITY_FIXES.md - Security documentation"
Write-Host "✅ package.json, tsconfig.*, etc. - Configuration files"

Write-Host ""
Write-Host "🚀 Cleanup completed!" -ForegroundColor Green
Write-Host "📊 Project is now cleaner and more maintainable" -ForegroundColor Green

# Optional: Show remaining important files
Write-Host ""
Write-Host "📋 Remaining project structure:" -ForegroundColor Cyan
tree /f /a | Select-String -Pattern "\.(md|json|sql|ts|tsx|js)$" | Select-Object -First 20
