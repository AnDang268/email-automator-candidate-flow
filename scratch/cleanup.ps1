# PowerShell script to clean up documentation

$docsDir = "d:\Document\SOURCE\email-automator-candidate-flow\docs"
$archiveDir = "$docsDir\archive"

# 1. Create archive directory if not exists
if (!(Test-Path -Path $archiveDir)) {
    New-Item -ItemType Directory -Force -Path $archiveDir | Out-Null
}

# 2. Files to move to archive
$filesToArchive = @(
    "BATCH_CV_IMPORT_SOLUTION.md",
    "ENHANCED_MULTI_FILE_IMPORT_GUIDE.md",
    "EVALUATION_SYSTEM_DESIGN.md",
    "INTERVIEW_ROUTING_SYSTEM.md",
    "INTERVIEW_ROUTING_IMPLEMENTATION.md",
    "docsign_wiki_integration.md",
    "WIKI_VIEW_TRACKING.md",
    "design_scanner_v2.md",
    "ASSET_SYSTEM_REBUILD_SUMMARY.md",
    "MISA_INTEGRATION_LESSONS.md",
    "Plan 2026 IT(An)_Duyet.xlsx",
    "BudgetIT.xlsx",
    "BOD_Design_Spec_v1.1.docx",
    "KTT-P.NSHC-QT01-F06 - BB BAN GIAO TAI SAN - KHO.docx",
    "InThongbao.pdf",
    "MOCKUP_NganSach_IT.html",
    "esign_composer_demo (1).html",
    "quan_ly_ngan_sach_IT_2026.html",
    "universal_signing.html",
    "read_excel.py",
    "read_pdf.py",
    "layout_guidelines_complete.md",
    "layout_guidelines_v2_1_complete.md"
)

foreach ($file in $filesToArchive) {
    $srcPath = "$docsDir\$file"
    if (Test-Path -Path $srcPath) {
        Write-Host "Moving $file to archive..."
        Move-Item -Path $srcPath -Destination $archiveDir -Force
    }
}

# 3. Files to delete (obsolete/incorrect/large/backup)
$filesToDelete = @(
    "it-asset-management.jsx",
    "it-asset-complete.jsx",
    "it-asset-complete_Fixbug.jsx",
    "it-asset-complete_Update.jsx",
    "FIX_AI_PROMPTS_DETAILED.sql",
    "FIX_AI_PROMPTS_DETAILED_PART2.sql",
    "FIX_ALL_MEDIUM_PROMPTS_FINAL.sql",
    "FIX_LAST_PROMPT_DATE_OF_BIRTH.sql",
    "QUICK_FIX_ADD_MISSING_PROMPTS.sql",
    "MANUAL_MIGRATION_20251026.sql",
    "database_schema_template.sql",
    "excel_output.txt",
    "extracted_pdf.txt",
    "misa.vn-Tài liệu Open API tích hợp MISA AMIS KETOAN.pdf",
    "walkthrough.md",
    "API.md",
    "UI_DESIGN.md",
    "CORS_FIX_GUIDE.md",
    "FIX_AI_PROVIDER_LOADING_2025-11-01.md",
    "FIX_USER_LOCK_DELETE_ERROR.md",
    "OCR_DEFAULT_PROVIDER_FIX.md",
    "OCR_DELETE_COMPLETE_FIX.md",
    "OCR_DELETE_TOGGLE_FIX.md",
    "OCR_PROXY_DEPLOYMENT.md",
    "VERCEL_PRODUCTION_FIX.md",
    "TROUBLESHOOTING_400_ERRORS.md",
    "PROJECT_STRUCTURE.md",
    "WIKI_ANALYTICS_GUIDE.md",
    "UI-TITLE-FIXES-GUIDE.md"
)

foreach ($file in $filesToDelete) {
    $srcPath = "$docsDir\$file"
    if (Test-Path -Path $srcPath) {
        Write-Host "Deleting $file..."
        Remove-Item -Path $srcPath -Force
    }
}

# 4. Clean up root temp files if they exist
$rootFilesToDelete = @(
    "misa_diff.txt",
    "improved_diff.txt",
    "src_grep.txt"
)

$rootDir = "d:\Document\SOURCE\email-automator-candidate-flow"
foreach ($file in $rootFilesToDelete) {
    $srcPath = "$rootDir\$file"
    if (Test-Path -Path $srcPath) {
        Write-Host "Deleting root temp file $file..."
        Remove-Item -Path $srcPath -Force
    }
}

Write-Host "Cleanup completed successfully!"
