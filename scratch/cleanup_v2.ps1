# PowerShell script to clean up second batch of documentation

$docsDir = "d:\Document\SOURCE\email-automator-candidate-flow\docs"
$archiveDir = "$docsDir\archive"

# Ensure archive directories exist
$subDirs = @("skills", "design", "architecture", "debug_tools", "reference")
foreach ($dir in $subDirs) {
    if (!(Test-Path -Path "$archiveDir\$dir")) {
        New-Item -ItemType Directory -Force -Path "$archiveDir\$dir" | Out-Null
    }
}

# Move directories to archive
if (Test-Path -Path "$docsDir\skill") {
    Write-Host "Archiving skill folder..."
    Copy-Item -Path "$docsDir\skill\*" -Destination "$archiveDir\skills" -Recurse -Force
    Remove-Item -Path "$docsDir\skill" -Recurse -Force
}

if (Test-Path -Path "$docsDir\design") {
    Write-Host "Archiving design folder..."
    Copy-Item -Path "$docsDir\design\*" -Destination "$archiveDir\design" -Recurse -Force
    Remove-Item -Path "$docsDir\design" -Recurse -Force
}

if (Test-Path -Path "$docsDir\architecture") {
    Write-Host "Archiving architecture folder..."
    Copy-Item -Path "$docsDir\architecture\*" -Destination "$archiveDir\architecture" -Recurse -Force
    Remove-Item -Path "$docsDir\architecture" -Recurse -Force
}

if (Test-Path -Path "$docsDir\debug_tools") {
    Write-Host "Archiving debug_tools folder..."
    Copy-Item -Path "$docsDir\debug_tools\*" -Destination "$archiveDir\debug_tools" -Recurse -Force
    Remove-Item -Path "$docsDir\debug_tools" -Recurse -Force
}

if (Test-Path -Path "$docsDir\reference") {
    Write-Host "Archiving reference folder..."
    Copy-Item -Path "$docsDir\reference\*" -Destination "$archiveDir\reference" -Recurse -Force
    Remove-Item -Path "$docsDir\reference" -Recurse -Force
}

# Files to move to archive
$filesToArchive = @(
    "AI_AUTO_MODE_GUIDE.md",
    "AI_CONFIG_SOURCES_DIAGRAM.md",
    "AI_MAPPING_CONFIG_DEEP_ANALYSIS.md",
    "AI_MULTI_PROVIDER_SYSTEM.md",
    "AI_PRODUCTION_DEPLOYMENT.md",
    "AI_PROMPT_EXTRACTION_AND_DATABASE_FLOW.md",
    "AI_SOLUTIONS_COMPARISON.md",
    "AI_VS_OCR_DYNAMIC_ANALYSIS.md",
    "API_MasterData_Documentation.md",
    "CANDIDATES_TABLE_COLUMNS_COMPARISON.md",
    "CLEANUP_AUTOMATION_GUIDE.md",
    "CURRENT_FILE_DETECTION_FLOW.md",
    "CV_IMPORT_STATUS_SUMMARY.md",
    "DEPLOYMENT_GUIDE.md",
    "DOCS_RESTRUCTURE_PLAN.md",
    "DYNAMIC_FIELD_MAPPING_GUIDE.md",
    "EMAIL_AUTOMATION_SYSTEM.md",
    "EVALUATION_INTEGRATION_GUIDE.md",
    "FINAL_COMPLETION_REPORT.md",
    "GITHUB_ACTIONS_CLEANUP_GUIDE.md",
    "GMAIL_SMTP_SETUP.md",
    "HR_Email_Rules_KTT.md",
    "HR_Email_Templates_KTT.md",
    "HUONG_DAN_XOA_WORKFLOW_RUNS.md",
    "IMAGE_BASED_PDF_HANDLING.md",
    "IMPLEMENTATION_STATUS.md",
    "IMPORT_CONFIG_SYSTEM.md",
    "IMPORT_INTEGRATION_EXAMPLE.tsx",
    "INTERVIEW_EMAIL_TEMPLATES.md",
    "IT-papersize-fix.md",
    "MIGRATION_CLEANUP_PLAN_2025-11-01.md",
    "MISA_AMIS_KETOAN_API.md",
    "OCR_AI_UX_IMPROVEMENTS.md",
    "OCR_DYNAMIC_SYSTEM_EXPLANATION.md",
    "OCR_MIGRATION_GUIDE.md",
    "OPTIMIZATION_RECOMMENDATION.md",
    "PROVIDER_CONFIG_ARCHITECTURE_ANALYSIS.md",
    "RESIZABLE_COLUMNS_GUIDE.md",
    "REVIEW_CV_IMPORT_AI_OCR_2025-11-01.md",
    "SECURITY_STATUS.md",
    "SYSTEM_REVIEW_CV_IMPORT_OCR_AI.md",
    "TaiLieu_KyThuat_NganSach_IT.docx",
    "UI_FONT_STANDARDS.md",
    "UNIFIED_AI_EXTRACTION_INTEGRATION.md",
    "UNIVERSAL_AI_ARCHITECTURE.md",
    "qr_merge_solution.md",
    "root_assets",
    "root_notes",
    "root_scripts",
    "root_sql",
    "sale_order_Product_Template.xlsx",
    "software_license_flow.md",
    "technical_specs_user_permission.md",
    "user_resources_ui_checklist.md"
)

foreach ($file in $filesToArchive) {
    $srcPath = "$docsDir\$file"
    if (Test-Path -Path $srcPath) {
        Write-Host "Moving $file to archive..."
        Move-Item -Path $srcPath -Destination $archiveDir -Force
    }
}

Write-Host "Second batch cleanup completed successfully!"
