# Cleanup script for unnecessary files in the email-automator project
# This script removes test files, debug files, and outdated documentation

Write-Host "Starting cleanup of unnecessary files..." -ForegroundColor Green

# Test files and debug files (untracked)
$untracked_files = @(
    "test-complete-garbled-text-solution.js",
    "test-edge-function.js", 
    "test-pdf-extraction.js",
    "test-pdf-metadata-detection.js",
    "debug-db.js"
)

# Outdated fix documentation files (tracked)
$fix_docs = @(
    "BATCH_IMPORT_PDF_FIX_COMPLETE.md",
    "ENHANCED_PDF_EXTRACTION_INTEGRATION_COMPLETE.md",
    "PDF_EXTRACTION_FIX_COMPLETE.md",
    "PDF_GARBLED_TEXT_FIX_COMPLETE.md", 
    "PDF_IMPORT_FIXES_COMPLETE.md",
    "PDF_IMPORT_FIX_SUMMARY.md",
    "PDF_PARSER_VIETNAMESE_CV_FIX.md",
    "PDF_TEXT_EXTRACTION_FIX.md",
    "SECURITY_FIXES.md",
    "UNICODE_SANITIZATION_FIX.md",
    "UNICODE_TEST_RESULTS.md",
    "VIETNAMESE_CV_PARSER_COMPLETE_FIX.md",
    "EDGE_FUNCTION_GARBLED_TEXT_FIX.md"
)

# Legacy documentation
$legacy_docs = @(
    "docs/legacy",
    "docs/fixes"
)

# Remove untracked test and debug files
Write-Host "`nRemoving untracked test and debug files..." -ForegroundColor Yellow
foreach ($file in $untracked_files) {
    if (Test-Path $file) {
        Remove-Item $file -Force
        Write-Host "Removed: $file" -ForegroundColor Red
    }
}

# Remove fix documentation files
Write-Host "`nRemoving outdated fix documentation..." -ForegroundColor Yellow
foreach ($file in $fix_docs) {
    if (Test-Path $file) {
        Remove-Item $file -Force
        Write-Host "Removed: $file" -ForegroundColor Red
    }
}

# Remove legacy documentation directories
Write-Host "`nRemoving legacy documentation..." -ForegroundColor Yellow
foreach ($dir in $legacy_docs) {
    if (Test-Path $dir) {
        Remove-Item $dir -Recurse -Force
        Write-Host "Removed directory: $dir" -ForegroundColor Red
    }
}

# Clean up migrations_backup (keep only migrations)
Write-Host "`nCleaning up backup migrations..." -ForegroundColor Yellow
if (Test-Path "supabase/migrations_backup") {
    Remove-Item "supabase/migrations_backup" -Recurse -Force
    Write-Host "Removed: supabase/migrations_backup" -ForegroundColor Red
}

# Clean up migrations_core if it exists
if (Test-Path "supabase/migrations_core") {
    Remove-Item "supabase/migrations_core" -Recurse -Force
    Write-Host "Removed: supabase/migrations_core" -ForegroundColor Red
}

# Remove other temporary/unnecessary files
$temp_files = @(
    "COMPLETE_WORKFLOW_WITH_BATCH.json",
    "cleanup-project.ps1",
    "FINAL_RLS_POLICY_FIX.sql",
    "fix_rls_priority_issues.sql"
)

Write-Host "`nRemoving temporary files..." -ForegroundColor Yellow
foreach ($file in $temp_files) {
    if (Test-Path $file) {
        Remove-Item $file -Force
        Write-Host "Removed: $file" -ForegroundColor Red
    }
}

# Remove test scripts in scripts folder if they exist
Write-Host "`nCleaning test scripts..." -ForegroundColor Yellow
$test_scripts = Get-ChildItem "scripts" -Filter "test-*" -ErrorAction SilentlyContinue
foreach ($script in $test_scripts) {
    Remove-Item $script.FullName -Force
    Write-Host "Removed: $($script.FullName)" -ForegroundColor Red
}

Write-Host "`nCleanup completed!" -ForegroundColor Green
Write-Host "Files removed from file system. Run 'git status' to see what needs to be committed." -ForegroundColor Cyan
