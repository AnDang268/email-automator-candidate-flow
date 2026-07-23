# 🤖 AI Agent Development Rules

**Version:** 1.0.0
**Date:** 2025-10-30
**Scope:** All AI Agents (Claude Code, GitHub Copilot, Cursor, etc.)

---

## 📐 Core Principles

### 1. **Structure First, Code Second**

- ✅ ALWAYS check project structure before creating new files
- ✅ Follow existing organizational patterns
- ❌ NEVER create files in root directory unless absolutely necessary
- ❌ NEVER create duplicate files in different locations

### 2. **Clean As You Go**

- ✅ Delete temporary/debug files after use
- ✅ Move scripts to appropriate directories
- ✅ Update documentation when structure changes
- ❌ NEVER leave orphaned test files

### 3. **Documentation Over Comments**

- ✅ Create/update README files for new directories
- ✅ Document why files exist, not just what they do
- ✅ Maintain architecture decision records (ADRs)
- ❌ NEVER rely solely on code comments

---

## 🗂️ File Organization Rules

### Rule 1: Root Directory is Sacred

**Only these file types allowed in root:**

```
✅ Essential config files:
   - package.json, tsconfig.json
   - .env, .env.example
   - eslint.config.js, postcss.config.js
   - vite.config.ts, tailwind.config.js

✅ Essential documentation:
   - README.md
   - LICENSE
   - CHANGELOG.md

❌ FORBIDDEN in root:
   - Debug scripts (debug-*.js)
   - Test scripts (test-*.js)
   - Check scripts (check-*.js)
   - Migration scripts (*.sql)
   - Temporary files (temp-*.*, fix-*.js)
```

**Exception:** New files can temporarily exist in root during development, but MUST be moved before commit.

---

### Rule 2: Script Organization Hierarchy

```
scripts/
├── database/
│   ├── setup/          # One-time initialization scripts
│   ├── check/          # Diagnostic/verification scripts
│   ├── fix/            # Repair/migration helper scripts
│   └── migration/      # Migration support utilities
│
├── build/              # Build-related scripts
├── test/               # Test utilities
├── deploy/             # Deployment scripts
└── archive/            # Deprecated scripts (keep for reference)
    └── [year-month]/   # Organize by date archived
```

**Naming Convention:**

```
setup-[feature].js      # scripts/database/setup/
check-[feature].js      # scripts/database/check/
fix-[issue].js          # scripts/database/fix/
migrate-[what]-[when].js # scripts/database/migration/
```

---

### Rule 3: SQL Files Organization

```
supabase/
├── migrations/         # ACTIVE Supabase migrations
│   ├── [timestamp]_[description].sql
│   └── archive/        # Old migrations (organized by date)
│       ├── 2025-01-jan/
│       ├── 2025-02-feb/
│       └── ...
│
├── scripts/            # SQL utility scripts (NOT migrations)
│   ├── setup/          # Initial data population
│   ├── check/          # Verification queries
│   ├── fix/            # Manual fix scripts
│   └── migration/      # Migration helpers
│
└── backups/            # SQL backups
    └── [date]/
```

**Naming Convention:**

```
Migrations:
  20250130000000_initial_schema.sql
  20250131050000_add_missing_fields.sql

Scripts:
  init-[feature].sql        # scripts/setup/
  check-[feature].sql       # scripts/check/
  fix-[issue].sql          # scripts/fix/
  migrate-[what].sql       # scripts/migration/
```

---

### Rule 4: Backup and Archive Strategy

```
backups/
├── old-cjs-scripts/        # Legacy CommonJS scripts
│   └── README.md           # Explain why deprecated
│
├── database/               # Database dumps
│   └── [YYYY-MM-DD]/
│
├── migrations/             # Old migration backups
│   └── [YYYY-MM]/
│
└── configs/                # Old configuration files
    └── [YYYY-MM-DD]/
```

**Archiving Rules:**

- ✅ Add README explaining why archived
- ✅ Include date in directory name
- ✅ Keep organized by type
- ❌ NEVER delete backups without team approval

---

## 🔧 Development Workflow Rules

### Rule 5: Before Creating ANY File

**Checklist:**

```
☑️ 1. Check if similar file already exists
     → Use: find . -name "*keyword*" -not -path "*/node_modules/*"

☑️ 2. Verify correct directory exists
     → Create if needed: mkdir -p scripts/database/check/

☑️ 3. Follow naming convention
     → Pattern: [action]-[subject]-[detail].{js,ts,sql}

☑️ 4. Check .gitignore
     → Ensure not accidentally ignored

☑️ 5. Plan for cleanup
     → Temporary? Add to cleanup list
     → Permanent? Update documentation
```

---

### Rule 6: File Lifecycle Management

#### New File Creation

```javascript
// ✅ GOOD: Create in appropriate directory with clear purpose
// File: scripts/database/check/check-ai-providers.js
/**
 * Purpose: Verify AI provider configurations in database
 * Created: 2025-10-30
 * Usage: node scripts/database/check/check-ai-providers.js
 */
```

```javascript
// ❌ BAD: Create in root with unclear purpose
// File: check.js
// No documentation, unclear purpose
```

#### Temporary Files

```javascript
// If creating temporary debug file:
// 1. Prefix with "temp-" or "debug-"
const fileName = "temp-debug-ai-config.js"; // ✅

// 2. Add to .gitignore immediately
// .gitignore:
// temp-*.js
// debug-*.js

// 3. Delete after debugging session
```

#### File Evolution

```
New script (temp-check-feature.js in root)
   ↓ (works, keep it)
Clean up → Move to proper location
   ↓
Permanent script (scripts/database/check/check-feature.js)
   ↓ (becomes obsolete)
Archive → Move to archive with README
   ↓
Backup (backups/scripts/2025-10/check-feature.js)
```

---

### Rule 7: Documentation Requirements

**Every new directory MUST have README.md:**

```markdown
# [Directory Name]

## Purpose

Brief description of what this directory contains.

## File Naming Convention

- `pattern-*.js` - Description of this pattern
- `other-*.sql` - Description of this pattern

## Usage

\`\`\`bash

# How to run scripts in this directory

node scripts/database/check/[script-name].js
\`\`\`

## Important Notes

- Any special considerations
- Dependencies
- When to use these scripts

## Last Updated

2025-10-30
```

---

## 🚨 Common Anti-Patterns to AVOID

### ❌ Anti-Pattern 1: Root Directory Dumping

```
# BAD - Don't do this:
project-root/
├── check-this.js
├── test-that.js
├── debug-something.js
├── fix-issue-123.js
├── temp.js
├── old-fix.js
└── backup.sql
```

**Solution:** Move to appropriate directories immediately.

---

### ❌ Anti-Pattern 2: Multiple Backup Locations

```
# BAD - Don't do this:
supabase/
├── migrations_backup/
├── migrations_old/
├── migrations_archive/
└── old_migrations/
```

**Solution:** Single `backups/` directory with date-organized subdirectories.

---

### ❌ Anti-Pattern 3: Unclear File Names

```
# BAD - Don't do this:
check.js           # Check what?
fix.sql            # Fix what?
script.js          # What does it do?
util.ts            # Too generic
```

**Solution:** Use descriptive names:

```
check-ai-provider-config.js
fix-duplicate-email-triggers.sql
migrate-ocr-config-to-db.js
format-candidate-data-util.ts
```

---

### ❌ Anti-Pattern 4: Abandoned Debug Files

```
# BAD - Leftover after debugging:
debug-1.js
debug-2.js
debug-final.js
debug-final-real.js
test-api-temp.js
```

**Solution:**

1. Use proper naming: `temp-debug-api-[date].js`
2. Add to .gitignore
3. **DELETE after debugging session**

---

### ❌ Anti-Pattern 5: Duplicate Functionality

```
# BAD - Same functionality in multiple files:
check-ai-config.js
verify-ai-setup.js
test-ai-providers.js
debug-ai-system.js
```

**Solution:**

1. Search for existing scripts before creating new ones
2. Consolidate similar functionality
3. Use single source of truth

---

## 🔍 Code Review Checklist (For AI Agents)

Before committing ANY changes:

```
☑️ File Location
   - Is file in correct directory?
   - Does directory have README?
   - Is naming convention followed?

☑️ Cleanup
   - Are temporary files deleted?
   - Are debug files removed?
   - Is root directory clean?

☑️ Documentation
   - Is file purpose documented?
   - Are usage examples provided?
   - Are dependencies listed?

☑️ Git Hygiene
   - Is .gitignore updated if needed?
   - Are backup files excluded from git?
   - Are no large files committed?

☑️ Project Structure
   - Does it match the organizational rules?
   - Are related files grouped together?
   - Is technical debt minimized?
```

---

## 🎯 Quick Reference Commands

### Find Files

```bash
# Find all JS files in root (should be minimal)
find . -maxdepth 1 -name "*.js" -o -name "*.cjs"

# Find all SQL files not in migrations
find . -name "*.sql" -not -path "*/migrations/*" -not -path "*/node_modules/*"

# Find temporary/debug files
find . -name "temp-*" -o -name "debug-*" -o -name "test-*" | grep -v node_modules
```

### Cleanup Commands

```bash
# Move script to correct location
mv check-something.js scripts/database/check/

# Create required directory
mkdir -p scripts/database/{setup,check,fix,migration}

# Archive old script
mv old-script.js scripts/archive/$(date +%Y-%m)/
```

### Verification Commands

```bash
# Check root directory cleanliness
ls *.{js,cjs,sql} 2>/dev/null | wc -l  # Should be < 5

# List all custom scripts
find scripts/ -name "*.js" -o -name "*.ts"

# Check for undocumented directories
find scripts/ -type d -exec test ! -e "{}/README.md" \; -print
```

---

## 🤝 Working with Other AI Agents

### Inter-Agent Communication

When one AI agent creates files, leave breadcrumbs for others:

```javascript
/**
 * 🤖 AI AGENT METADATA
 *
 * Created by: Claude Code
 * Date: 2025-10-30
 * Purpose: Check AI provider configurations
 * Status: Permanent script
 * Location: Correctly placed in scripts/database/check/
 *
 * Dependencies:
 * - @supabase/supabase-js
 * - dotenv
 *
 * Related files:
 * - scripts/database/setup/init-ai-providers.js
 * - docs/AI_MULTI_PROVIDER_SYSTEM.md
 *
 * Usage:
 * node scripts/database/check/check-ai-providers.js
 */
```

---

## 📋 Rule Violation Severity

### 🔴 CRITICAL (Must Fix Immediately)

- Files with credentials in root
- Duplicate database migration files
- Uncommitted temporary files with sensitive data

### 🟡 HIGH (Fix Before Commit)

- Scripts in wrong directory
- Missing README documentation
- Unclear file naming

### 🟢 MEDIUM (Fix When Convenient)

- Missing file header comments
- Non-standard naming convention
- Unorganized archive directory

### ⚪ LOW (Nice to Have)

- Extra documentation
- Better code comments
- Additional examples

---

## 🎓 Learning Resources

### For AI Agents

- Read: [docs/SERVICE_ARCHITECTURE.md](../../docs/SERVICE_ARCHITECTURE.md)
- Read: [CLEANUP_ANALYSIS.md](../../CLEANUP_ANALYSIS.md)
- Follow: [.claude/CLAUDE.md](./CLAUDE.md)

### For Developers

- Project Structure: `tree -L 3 -I node_modules`
- Script Inventory: `find scripts/ -name "*.js"`
- Documentation Status: `find . -name README.md`

---

## 📝 Version History

- **v1.0.0** (2025-10-30): Initial rules based on project cleanup analysis
- **v1.1.0** (Future): Add rules for test file organization
- **v1.2.0** (Future): Add rules for documentation structure

---

## ✅ Compliance Statement

**I, as an AI Agent, commit to:**

1. ✅ Always check project structure before creating files
2. ✅ Follow the directory organization rules
3. ✅ Clean up temporary files immediately
4. ✅ Document all non-trivial scripts
5. ✅ Ask for clarification before breaking rules

**Signed:** Claude Code Agent
**Date:** 2025-10-30

---

## 🔗 Related Documentation

- [Project Structure](../../docs/SERVICE_ARCHITECTURE.md)
- [Database Architecture](../../docs/DATABASE.md)
- [Cleanup Analysis](../../CLEANUP_ANALYSIS.md)
- [Claude Project Rules](./CLAUDE.md)
