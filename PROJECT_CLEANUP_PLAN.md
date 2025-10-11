# 🧹 Project Cleanup Plan

## 📊 Current Issues

### 1. Root Directory - TOO MANY FILES (60+ files)
Should only have essential config files.

### 2. Documentation Scattered
Many docs in root that should be in `docs/` folder.

### 3. Test/Debug Files Not Cleaned
Old test files, debug scripts still present.

### 4. Data Folder Misuse
Contains non-data files (tsconfig, vercel.json, components.json).

---

## ✅ CLEANUP PLAN

### Phase 1: Root Directory Cleanup

#### FILES TO KEEP (Essential configs only)
```
✅ package.json, package-lock.json
✅ tsconfig.json, tsconfig.app.json, tsconfig.node.json
✅ vite.config.ts, tailwind.config.ts
✅ vercel.json
✅ components.json
✅ eslint.config.js, postcss.config.js
✅ .env* files (.env.example, .env.local.example)
✅ .gitignore, .nvmrc, .snyk
✅ .cursorrules
✅ README.md (main project readme)
✅ index.html
```

#### FILES TO MOVE → `docs/`
```
📁 BUG_FIX_SUMMARY.md → docs/fixes/
📁 BUG_FIXES_2025-10-09.md → docs/fixes/
📁 CURRENT_STATUS.md → docs/
📁 DEBUG_PRODUCTION_ERROR.md → docs/fixes/
📁 DEPLOY_NOW.md → docs/deployment/
📁 DEPLOYMENT_TEST.md → docs/deployment/
📁 DESIGN_SYSTEM_STANDARDS.md → docs/design/
📁 FIX_NOTIFICATION_BUG.md → docs/fixes/
📁 FIX_PRODUCTION_ERRORS.md → docs/fixes/
📁 FIX_RLS_ERRORS.md → docs/fixes/
📁 PRODUCTION_DEPLOYMENT_SECURITY.md → docs/deployment/
📁 PROJECT_STRUCTURE.md → docs/
📁 QUICK_MIGRATION.md → docs/deployment/
📁 RLS_SECURITY_EXPLAINED.md → docs/security/
📁 SCHEMA_REVIEW_SENIOR_MANAGER.md → docs/analysis/
📁 SECURITY_AUDIT_PRODUCTION.md → docs/security/
```

#### FILES TO DELETE (Debug/Test/Obsolete)
```
❌ debug-interviewers.js
❌ api-server.js (if not used)
❌ check-data-status.ts
❌ check-db-connection.ts
❌ check-db-data.sql
❌ check-db-real.sql
❌ clean-and-reimport.sql
❌ create-sample-data.ts
❌ excel-analysis.json
❌ fix-all-permissions.js
❌ setup-database.bat
❌ setup-database.sh
❌ typecheck.log
❌ KTT-IT-Works Management.xlsx (move to data/ if needed)
❌ logo KTT đỏ.png (move to public/assets/ if needed)
❌ logo-base64.txt (move to public/assets/ if needed)
❌ bun.lockb (using npm, not bun)
```

---

### Phase 2: Scripts Folder Cleanup

#### SCRIPTS TO DELETE (Old/Obsolete)
```
❌ scripts/apply-template-fixes.js
❌ scripts/complete-template-fix.cjs
❌ scripts/comprehensive-template-fix.cjs
❌ scripts/emergency-template-fix.cjs
❌ scripts/fix-interview-template.cjs
❌ scripts/force-clean-all-templates.cjs
❌ scripts/test-enhanced-webhook-queue.sql
❌ scripts/toggle-rls-temp.sql
❌ scripts/analyze-all-sheets.js
❌ scripts/db-review.js
❌ scripts/detailed-db-analysis.js
❌ scripts/direct-id-fix.cjs
❌ scripts/final-contact-removal.cjs
❌ scripts/import-real-data.js
❌ scripts/parse-and-import-excel.js
❌ scripts/remove-contact-sections.cjs
❌ scripts/run-master-data-fix.cjs
❌ scripts/run-migration.js
❌ scripts/run-migrations.js
❌ scripts/setup-email-config.js
❌ scripts/setup-gmail-smtp.js
❌ scripts/validate-migration.js
```

#### SCRIPTS TO KEEP (Active/Used)
```
✅ scripts/run-database-migration.ts
✅ scripts/migrate-simple.ts
✅ scripts/rollback-migration.ts
✅ scripts/setup-env.ts
✅ scripts/fix-rls-policies.ts
✅ scripts/create-contract-notifications.ts
✅ scripts/verify-contract-notifications.ts
✅ scripts/check-email-templates.ts
✅ scripts/test-basic-assets.ts
```

#### SQL FILES → Move to `supabase/migrations/archive/`
```
📁 scripts/create-basic-tables.sql → supabase/migrations/archive/
📁 scripts/check-database-data.sql → supabase/migrations/archive/
📁 scripts/fix-master-data-tables.sql → supabase/migrations/archive/
```

---

### Phase 3: Data Folder Cleanup

#### FILES TO DELETE (Wrong location)
```
❌ data/components.json (duplicate)
❌ data/tsconfig.app.json (wrong location)
❌ data/tsconfig.json (wrong location)
❌ data/tsconfig.node.json (wrong location)
❌ data/vercel.json (wrong location)
❌ data/test_import.csv
❌ data/test-import-fresh.csv
```

#### FILES TO KEEP
```
✅ data/email_templates_rows.json (if used)
```

---

### Phase 4: Docs Folder Organization

#### CREATE NEW FOLDERS
```
📁 docs/fixes/ (for bug fix docs)
📁 docs/security/ (for security docs)
📁 docs/design/ (for design system docs)
📁 docs/deployment/ (consolidate deployment docs)
```

#### CONSOLIDATE DUPLICATE DOCS
```
⚠️  Multiple email docs - keep latest, archive rest:
  - HR_Email_Templates_KTT.md (KEEP)
  - HR_Email_Rules_KTT.md (KEEP)
  - hr_email_rules_updated.md (DELETE)
  - hr_email_rules_updated (1).md (DELETE)

⚠️  Multiple config docs - consolidate:
  - CONFIG_RULES_FINAL.md (KEEP)
  - CONFIGURATION_MAPPING_KNOWLEDGE.md (KEEP)
  - HARDCODE_VS_CONFIG_DEMO.md (ARCHIVE)
```

---

### Phase 5: .claude Folder

#### FILES TO KEEP
```
✅ .claude/CLAUDE.md (project rules)
✅ .claude/SYSTEM_FEATURES_LIST.md
```

#### FILES TO DELETE (Stale)
```
❌ .claude/ASSET_MANAGEMENT_ISSUES.md (if resolved)
❌ .claude/COMPLETE_TODOLIST.md (stale)
❌ .claude/email-templates-data.md (if not needed)
```

---

## 📋 EXECUTION ORDER

### Step 1: Create Archive Folders
```bash
mkdir -p supabase/migrations/archive
mkdir -p docs/fixes
mkdir -p docs/security
mkdir -p docs/design
mkdir -p scripts/archive
```

### Step 2: Move Documentation
```bash
# Move bug fix docs
git mv BUG_FIX_SUMMARY.md docs/fixes/
git mv BUG_FIXES_2025-10-09.md docs/fixes/
git mv DEBUG_PRODUCTION_ERROR.md docs/fixes/
git mv FIX_NOTIFICATION_BUG.md docs/fixes/
git mv FIX_PRODUCTION_ERRORS.md docs/fixes/
git mv FIX_RLS_ERRORS.md docs/fixes/

# Move deployment docs
git mv DEPLOY_NOW.md docs/deployment/
git mv DEPLOYMENT_TEST.md docs/deployment/
git mv PRODUCTION_DEPLOYMENT_SECURITY.md docs/deployment/
git mv QUICK_MIGRATION.md docs/deployment/

# Move security docs
git mv RLS_SECURITY_EXPLAINED.md docs/security/
git mv SECURITY_AUDIT_PRODUCTION.md docs/security/

# Move design docs
git mv DESIGN_SYSTEM_STANDARDS.md docs/design/

# Move analysis docs
git mv SCHEMA_REVIEW_SENIOR_MANAGER.md docs/analysis/

# Move general docs
git mv CURRENT_STATUS.md docs/
git mv PROJECT_STRUCTURE.md docs/
```

### Step 3: Delete Debug/Test Files
```bash
# Root directory
rm -f debug-interviewers.js
rm -f check-data-status.ts
rm -f check-db-connection.ts
rm -f check-db-data.sql
rm -f check-db-real.sql
rm -f clean-and-reimport.sql
rm -f create-sample-data.ts
rm -f excel-analysis.json
rm -f fix-all-permissions.js
rm -f setup-database.bat
rm -f setup-database.sh
rm -f typecheck.log
rm -f bun.lockb

# Scripts folder
rm -f scripts/apply-template-fixes.js
rm -f scripts/complete-template-fix.cjs
rm -f scripts/comprehensive-template-fix.cjs
rm -f scripts/emergency-template-fix.cjs
rm -f scripts/fix-interview-template.cjs
rm -f scripts/force-clean-all-templates.cjs
rm -f scripts/test-enhanced-webhook-queue.sql
rm -f scripts/toggle-rls-temp.sql
rm -f scripts/analyze-all-sheets.js
rm -f scripts/db-review.js
rm -f scripts/detailed-db-analysis.js
rm -f scripts/direct-id-fix.cjs
rm -f scripts/final-contact-removal.cjs
rm -f scripts/import-real-data.js
rm -f scripts/parse-and-import-excel.js
rm -f scripts/remove-contact-sections.cjs
rm -f scripts/run-master-data-fix.cjs
rm -f scripts/run-migration.js
rm -f scripts/run-migrations.js
rm -f scripts/setup-email-config.js
rm -f scripts/setup-gmail-smtp.js
rm -f scripts/validate-migration.js

# Data folder
rm -f data/components.json
rm -f data/tsconfig*.json
rm -f data/vercel.json
rm -f data/test*.csv
```

### Step 4: Archive Old SQL
```bash
git mv scripts/create-basic-tables.sql supabase/migrations/archive/
git mv scripts/check-database-data.sql supabase/migrations/archive/
git mv scripts/fix-master-data-tables.sql supabase/migrations/archive/
```

### Step 5: Clean Docs Duplicates
```bash
rm -f docs/hr_email_rules_updated.md
rm -f docs/hr_email_rules_updated\ \(1\).md
```

---

## ✅ FINAL STRUCTURE

```
project-root/
├── .claude/
│   ├── CLAUDE.md
│   └── SYSTEM_FEATURES_LIST.md
├── docs/
│   ├── fixes/           # Bug fix documentation
│   ├── security/        # Security docs
│   ├── design/          # Design system
│   ├── deployment/      # Deployment guides
│   ├── analysis/        # Data analysis
│   ├── architecture/    # System architecture
│   ├── development/     # Dev guides
│   ├── setup/           # Setup guides
│   ├── DATABASE.md
│   ├── README.md
│   └── ...
├── scripts/
│   ├── archive/         # Old scripts
│   ├── deployment/      # Deployment scripts
│   ├── run-database-migration.ts
│   ├── migrate-simple.ts
│   └── ...
├── supabase/
│   └── migrations/
│       ├── archive/     # Old migrations
│       └── *.sql        # Active migrations
├── src/                 # Source code
├── public/              # Static assets
├── data/                # Data files only
├── package.json
├── tsconfig.json
├── vite.config.ts
├── README.md
└── ... (essential configs only)
```

---

## 📊 METRICS

### Before Cleanup
- Root directory: 60+ files
- Scripts folder: 30+ files
- Docs: Scattered

### After Cleanup
- Root directory: ~20 files (essential configs)
- Scripts folder: ~10 active files
- Docs: Organized in subfolders

---

**Ready to execute cleanup? Y/N**
