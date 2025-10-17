# 📚 DOCS CLEANUP PLAN - Execution Strategy

**Date:** October 17, 2025
**Action:** Consolidate 150+ markdown files → Keep essential docs

---

## 🎯 STRATEGY

### Keep in Root (Essential Production Docs)
1. ✅ **README.md** - Main entry point
2. ✅ **RECENT_FIXES_SUMMARY.md** - Latest session summary (Oct 17)
3. ✅ **GIT_CLEANUP_REPORT.md** - Git cleanup documentation
4. ✅ **SECURITY_STATUS.md** - Security audit status

### Keep in .claude/ (AI Assistant Knowledge)
1. ✅ **CLAUDE.md** - Project rules
2. ✅ **PROJECT_KNOWLEDGE_BASE.md** - Comprehensive knowledge base (NEW)
3. ✅ **alltable** - Database schema
4. ✅ **ASSET_MANAGEMENT_ISSUES.md** - Known issues
5. ✅ **COMPLETE_TODOLIST.md** - Task tracking
6. ✅ **SYSTEM_FEATURES_LIST.md** - Feature inventory
7. ✅ **email-templates-data.md** - Email data

### Keep in docs/ (10 Core Docs - Consolidated)
1. ✅ **DATABASE.md** - Already consolidated
2. ✅ **EMAIL_SYSTEM.md** - Already exists
3. ✅ **ARCHITECTURE.md** - Already exists
4. ✅ **API.md** - Already exists
5. ✅ **SETUP.md** - Already exists
6. ✅ **DEVELOPMENT.md** - Already exists
7. ✅ **SECURITY.md** - Already exists
8. ✅ **UI_DESIGN.md** - Already exists
9. ✅ **ADMIN.md** - Already exists
10. **DOCS_RESTRUCTURE_PLAN.md** - Keep for reference

### Keep Subdirectories (Important)
- ✅ **docs/architecture/** - System architecture diagrams
- ✅ **docs/design/** - Design system specs (4 files)
- ✅ **docs/google-sheet-templates/** - CSV templates
- ⚠️ **docs/legacy/** - Move to archive
- ⚠️ **docs/fixes/** - Move to archive
- ⚠️ **docs/analysis/** - Move to archive (7 files)
- ⚠️ **docs/deployment/** - Move to archive
- ⚠️ **docs/development/** - Move to archive (7 files)
- ⚠️ **docs/setup/** - Move to archive (3 files)
- ⚠️ **docs/security/** - Move to archive (2 files)
- ⚠️ **docs/import-data/** - Move to archive

---

## 🗑️ FILES TO DELETE (Root Level - 25 files)

### Duplicate/Outdated Session Summaries
- ADD_OCR_API_KEY.md
- AI_MAPPING_CONFIG_COMPLETE.md
- BATCH_IMPORT_FEATURE.md
- CHAU_VAN_LEN_AC_ANALYSIS.md
- COMMIT_MESSAGE.md
- CV_IMPORT_AI_PROVIDER_FIXES.md (covered in RECENT_FIXES_SUMMARY.md)
- ERROR_FIX_RLS_POLICY.md
- FINAL_SUMMARY_AI_PROMPTS.md
- FIX_AUTHENTICATED_406_400_FINAL.md
- FIX_INFINITE_LOOP_ISSUE.md
- FIX_UNICODE_NORMALIZATION.md
- HUONG_DAN_FIX_406.md
- LOGIC_REVIEW_DEBUG_PLAN.md
- MIGRATION_INSTRUCTIONS.md
- PRODUCTION_ERROR_FIX_INSTRUCTIONS.md
- PROJECT_CLEANUP_PLAN.md
- QUICK_FIX_406_400.md
- QUICK_START.md (duplicate of README.md)
- SESSION_COMPLETE_PDF_IMPORT_FIX.md
- SESSION_SUMMARY_OCR_FIX.md
- SOLUTION_COMPLETE_UNICODE_FIX.md
- TEST_AI_PROMPTS.md
- VERCEL_DEPLOYMENT_GUIDE.md (duplicate)
- VERIFICATION_SUMMARY_VN.md

---

## 📦 MOVE TO ARCHIVE (90+ files)

### docs/legacy/ → docs/archive/legacy/ (Already legacy - 15 files)
All files in legacy/ folder

### docs/fixes/ → docs/archive/fixes/ (Historical bug fixes - 10 files)
All files in fixes/ folder

### docs/analysis/ → docs/archive/analysis/ (7 files)
- COMPLETE_COLUMN_MAPPING.md
- CSV_TO_DATABASE_MAPPING.md
- DATA_ANALYSIS_NORMALIZED_SCHEMA.md
- DATA_CLASSIFICATION_FINAL.md
- IMPORT_SETUP_COMPLETE.md
- SCHEMA_REVIEW_SENIOR_MANAGER.md
- TABLE_STRUCTURE_ANALYSIS.md

### docs/deployment/ → docs/archive/deployment/ (5 files)
- DEPLOY_NOW.md
- DEPLOYMENT_TEST.md
- PRODUCTION_DEPLOYMENT_SECURITY.md
- QUICK_MIGRATION.md
- README.md

### docs/development/ → docs/archive/development/ (7 files)
- CLAUDE_RULES_QUICK_REF.md
- DATABASE_SETUP.md
- FINAL_TODO_LIST.md
- fix-architecture-final.md
- RLS_FIX_INSTRUCTIONS.md
- SECURITY_FIXES_SUMMARY.md
- TACH_BANG_ANALYSIS.md

### docs/setup/ → docs/archive/setup/ (3 files)
- github-actions-setup.md
- INSERT_SECRETS.md
- n8n-webhook-setup-guide.md

### docs/security/ → docs/archive/security/ (2 files)
- RLS_SECURITY_EXPLAINED.md
- SECURITY_AUDIT_PRODUCTION.md

### docs/import-data/ → docs/archive/import-data/ (1 file)
- PROJECT_STATUS_SUMMARY.md

### Duplicate/Outdated in docs/ (40+ files to archive)
- AI_FIELD_MAPPING_ARCHITECTURE.md
- AI_MAPPING_DEPLOYMENT_SUMMARY.md
- AI_MAPPING_MIGRATION_FIXED.md
- AI_PROMPT_MANAGEMENT_SYSTEM.md
- AI_SETUP_GUIDE.md
- AUTH_EMAIL_USAGE.md
- AUTO_CLEANUP_WORKFLOW.md
- batch-import-guide.md
- CLAUDE_CODE_RULES.md (duplicate of .claude/CLAUDE.md)
- CODE_CONVENTIONS.md
- CODEBASE_REVIEW.md
- COMPANY_INFO_KNOWLEDGE.md
- CONFIG_RULES_FINAL.md
- CONFIGURATION_MAPPING_KNOWLEDGE.md
- CURRENT_STATUS.md
- CV_IMPORT_ANALYSIS_AI_ON_OFF.md
- DATABASE_SETUP_GUIDE.md (duplicate)
- DATABASE_TABLES_COMPLETE.md
- DEPLOYMENT_SUMMARY.md
- DESIGN_SYSTEM.md (superseded by design/)
- DESIGN_SYSTEM_README.md (superseded by design/)
- DIALOG_STANDARDS.md
- DYNAMIC_IMPORT_SYSTEM.md
- DYNAMIC_OCR_SERVICE_COMPLETE.md
- EMAIL_CONFIG_SETUP.md
- EMAIL_FLOW_REVIEW.md
- EMAIL_PROCESSING_CENTRALIZED.md
- EMAIL_TEMPLATE_SCHEMA_KNOWLEDGE.md
- enhanced-workflow-deployment-guide.md
- GEMINI_CONFIG_STATUS.md
- GEMINI_TEST_RESULTS.md
- GMAIL_SETUP_GUIDE.md (duplicate)
- GOOGLE_SHEET_TEMPLATE.md
- GPT_CRAWLER_INTEGRATION.md
- HARDCODE_VS_CONFIG_DEMO.md
- HR_Email_Rules_Updated_7Templates.md (duplicate)
- IMPORT_EXPORT_COMPLETE.md
- IMPORT_GUIDE.md
- IMPORT_PHASE1_SUMMARY.md
- IMPORT_STATUS.md
- import-workflow.md
- INTEGRATION_SUMMARY.md
- MASTER_DATA_FIX.md
- OCR_AI_MAPPING_COMPLETE_GUIDE.md
- POSITIONS_SYSTEM_KNOWLEDGE.md
- PRODUCTION_DEPLOYMENT.md (duplicate)
- PROJECT_STRUCTURE.md
- REAL_EMAIL_TESTING.md
- SERVICE_ARCHITECTURE.md
- SHARELINK_READER_MODULE.md
- snyk-code-security-rules.md
- SYSTEM_ADMIN_MODULE.md
- SYSTEM_FLOWS.md
- TEMPLATE_DATABASE_MAPPING.md
- template-verification-report.md
- UI_FINAL_STATUS.md
- UI_MIGRATION_COMPLETE.md
- UI_MIGRATION_GUIDE.md
- UI_STANDARDIZATION_SUMMARY.md
- UI_SUPABASE_MAPPING.md
- UI-TITLE-FIXES-GUIDE.md
- USER_GUIDE.md
- VERCEL_DEPLOYMENT.md
- WEEKLY_CLEANUP_AUTOMATION.md

---

## ✅ FINAL STRUCTURE

```
Root/
├── README.md                           ✅ Keep
├── RECENT_FIXES_SUMMARY.md             ✅ Keep
├── GIT_CLEANUP_REPORT.md               ✅ Keep
├── SECURITY_STATUS.md                  ✅ Keep
│
├── .claude/                            ✅ All files keep (7 files)
│   ├── CLAUDE.md
│   ├── PROJECT_KNOWLEDGE_BASE.md       ← NEW comprehensive guide
│   ├── alltable
│   ├── ASSET_MANAGEMENT_ISSUES.md
│   ├── COMPLETE_TODOLIST.md
│   ├── SYSTEM_FEATURES_LIST.md
│   └── email-templates-data.md
│
└── docs/
    ├── DATABASE.md                     ✅ Keep - Consolidated
    ├── EMAIL_SYSTEM.md                 ✅ Keep
    ├── ARCHITECTURE.md                 ✅ Keep
    ├── API.md                          ✅ Keep
    ├── SETUP.md                        ✅ Keep
    ├── DEVELOPMENT.md                  ✅ Keep
    ├── SECURITY.md                     ✅ Keep
    ├── UI_DESIGN.md                    ✅ Keep
    ├── ADMIN.md                        ✅ Keep
    ├── DOCS_RESTRUCTURE_PLAN.md        ✅ Keep
    ├── README.md                       ✅ Keep
    ├── API_REFERENCE.md                ✅ Keep (detailed API)
    ├── AI_MULTI_PROVIDER_SYSTEM.md     ✅ Keep (important)
    ├── EMAIL_AUTOMATION_SYSTEM.md      ✅ Keep (detailed)
    ├── GMAIL_SMTP_SETUP.md             ✅ Keep (setup guide)
    ├── HR_Email_Rules_KTT.md           ✅ Keep (business rules)
    ├── HR_Email_Templates_KTT.md       ✅ Keep (templates)
    │
    ├── architecture/                   ✅ Keep
    │   └── system-overview.md
    │
    ├── design/                         ✅ Keep (4 files)
    │   ├── DESIGN_SYSTEM_STANDARDS.md
    │   ├── IMPLEMENTATION_GUIDE.md
    │   ├── UI_DESIGN_SYSTEM_VERCEL_STANDARD.md
    │   └── VERCEL_UI_IMPLEMENTATION_SUMMARY.md
    │
    ├── google-sheet-templates/         ✅ Keep
    │   ├── IMPORT_TO_GOOGLE_SHEETS.md
    │   └── *.csv templates
    │
    └── archive/                        📦 NEW - Archive folder
        ├── legacy/         (15 files)
        ├── fixes/          (10 files)
        ├── analysis/       (7 files)
        ├── deployment/     (5 files)
        ├── development/    (7 files)
        ├── setup/          (3 files)
        ├── security/       (2 files)
        ├── import-data/    (1 file)
        └── misc/           (40+ deprecated files)
```

---

## 📊 SUMMARY

### Before Cleanup:
- Root: ~30 markdown files
- docs/: ~140 markdown files
- **Total: ~170 files**

### After Cleanup:
- Root: 4 essential files
- .claude/: 7 files
- docs/: ~22 core files + 2 subfolders (architecture, design, google-sheet-templates)
- docs/archive/: ~140 archived files
- **Total visible: ~35 files** (140 archived)

### Benefits:
- ✅ Clear structure for developers
- ✅ Easy to find current documentation
- ✅ Historical docs preserved in archive
- ✅ Reduced confusion (no duplicates)
- ✅ Better maintenance

---

## 🚀 EXECUTION ORDER

1. Create archive folder structure
2. Move subdirectories to archive
3. Move duplicate docs to archive
4. Delete root-level session summaries
5. Verify essential docs remain
6. Update README.md with new structure
7. Commit changes

**Ready to execute?**
