# Documentation Restructure Plan

## Current Status: 95 .md files (Too many!)

Đề xuất gom lại thành **10 file chính** theo chức năng:

---

## 📚 NEW STRUCTURE (10 Core Docs)

### 1. **README.md** (Root - Entry Point)
**Gom từ:**
- docs/README.md
- docs/PROJECT_STRUCTURE.md
- Quick start guide

**Nội dung:**
- Project overview
- Quick start (5 phút setup)
- Technology stack
- Folder structure
- Link to other docs

---

### 2. **SETUP.md** (Setup & Installation)
**Gom từ:**
- docs/DATABASE_SETUP_GUIDE.md
- docs/development/DATABASE_SETUP.md
- docs/GMAIL_SMTP_SETUP.md
- docs/GMAIL_SETUP_GUIDE.md
- docs/EMAIL_CONFIG_SETUP.md
- docs/VERCEL_DEPLOYMENT.md
- docs/PRODUCTION_DEPLOYMENT.md
- docs/setup/*.md

**Nội dung:**
- Local development setup
- Database setup
- Email configuration
- Environment variables
- Deployment (Vercel)

---

### 3. **ARCHITECTURE.md** (System Architecture)
**Gom từ:**
- docs/architecture/system-overview.md
- docs/SERVICE_ARCHITECTURE.md
- docs/SYSTEM_FLOWS.md
- docs/UI_SUPABASE_MAPPING.md
- docs/EMAIL_AUTOMATION_SYSTEM.md
- docs/EMAIL_FLOW_REVIEW.md

**Nội dung:**
- System overview diagram
- Email automation flow
- Database schema
- Service architecture
- UI-Database mapping

---

### 4. **API.md** (API & Integration)
**Gom từ:**
- docs/API_REFERENCE.md
- docs/INTEGRATION_SUMMARY.md
- docs/GPT_CRAWLER_INTEGRATION.md
- docs/SHARELINK_READER_MODULE.md
- docs/AI_MULTI_PROVIDER_SYSTEM.md
- docs/setup/n8n-webhook-setup-guide.md

**Nội dung:**
- REST API endpoints
- Supabase functions
- Webhooks (n8n)
- AI integrations
- External services

---

### 5. **DATABASE.md** (Database & Data)
**Gom từ:**
- docs/TEMPLATE_DATABASE_MAPPING.md
- docs/IMPORT_EXPORT_COMPLETE.md
- docs/IMPORT_GUIDE.md
- docs/GOOGLE_SHEET_TEMPLATE.md
- docs/analysis/*.md (4 files)
- docs/import-data/PROJECT_STATUS_SUMMARY.md
- scripts/MIGRATION_README.md
- QUICK_MIGRATION.md

**Nội dung:**
- Database schema
- Table relationships
- Import/Export system
- CSV templates (16 templates)
- Migration guide
- Data classification

---

### 6. **EMAIL_SYSTEM.md** (Email Templates & Rules)
**Gom từ:**
- docs/HR_Email_Templates_KTT.md
- docs/HR_Email_Rules_KTT.md
- docs/EMAIL_TEMPLATE_SCHEMA_KNOWLEDGE.md
- docs/hr_email_rules_updated.md
- docs/hr_email_rules_updated (1).md
- docs/EMAIL_PROCESSING_CENTRALIZED.md
- docs/REAL_EMAIL_TESTING.md
- docs/AUTH_EMAIL_USAGE.md

**Nội dung:**
- Email template system
- Template variables
- HR workflow rules
- Status triggers
- Testing guide

---

### 7. **UI_DESIGN.md** (UI & Design System)
**Gom từ:**
- docs/DESIGN_SYSTEM.md
- docs/DESIGN_SYSTEM_README.md
- docs/UI_STANDARDIZATION_SUMMARY.md
- docs/UI_MIGRATION_GUIDE.md
- docs/UI_MIGRATION_COMPLETE.md
- docs/UI_FINAL_STATUS.md
- docs/DIALOG_STANDARDS.md
- docs/UI-TITLE-FIXES-GUIDE.md

**Nội dung:**
- Design tokens
- Component library
- UI patterns
- Dialog standards
- Color system
- Typography

---

### 8. **DEVELOPMENT.md** (Developer Guide)
**Gom từ:**
- docs/CODE_CONVENTIONS.md
- docs/CLAUDE_CODE_RULES.md
- docs/development/CLAUDE_RULES_QUICK_REF.md
- docs/CODEBASE_REVIEW.md
- docs/batch-import-guide.md
- docs/import-workflow.md
- docs/DYNAMIC_IMPORT_SYSTEM.md
- docs/HARDCODE_VS_CONFIG_DEMO.md

**Nội dung:**
- Coding standards
- Best practices
- Component patterns
- Config-driven development
- Import systems
- Claude Code workflows

---

### 9. **ADMIN.md** (System Administration)
**Gom từ:**
- docs/SYSTEM_ADMIN_MODULE.md
- docs/POSITIONS_SYSTEM_KNOWLEDGE.md
- docs/COMPANY_INFO_KNOWLEDGE.md
- docs/CONFIGURATION_MAPPING_KNOWLEDGE.md
- docs/CONFIG_RULES_FINAL.md
- docs/MASTER_DATA_FIX.md
- docs/USER_GUIDE.md

**Nội dung:**
- Admin panel usage
- Master data management
- Position management
- Company settings
- User permissions

---

### 10. **SECURITY.md** (Security & Compliance)
**Gom từ:**
- docs/SECURITY.md
- docs/snyk-code-security-rules.md
- docs/legacy/*SECURITY*.md (5 files)
- docs/legacy/*FIX*.md
- docs/development/SECURITY_FIXES_SUMMARY.md
- docs/development/RLS_FIX_INSTRUCTIONS.md

**Nội dung:**
- Security policies
- RLS (Row Level Security)
- Authentication
- Data protection
- Security fixes log

---

## 🗑️ FILES TO ARCHIVE (Move to `/docs/archive/`)

**Legacy files (20+ files):**
- docs/legacy/* (tất cả - đã outdated)
- docs/development/TACH_BANG_ANALYSIS.md
- docs/development/FINAL_TODO_LIST.md
- docs/development/fix-architecture-final.md
- docs/deployment/README.md
- docs/enhanced-workflow-deployment-guide.md
- docs/template-verification-report.md
- docs/IMPORT_PHASE1_SUMMARY.md
- docs/IMPORT_STATUS.md

**Duplicate files:**
- docs/hr_email_rules_updated.md (duplicate)
- docs/hr_email_rules_updated (1).md (duplicate)

---

## 🎯 BENEFITS

**Before:** 95 files → Confused, hard to find info
**After:** 10 files → Clear, easy navigation

**Reading time:**
- Before: Phải mở 5-10 files để hiểu 1 topic
- After: Mở 1 file, đọc section cần thiết

**Maintenance:**
- Before: Update ở nhiều nơi, dễ miss
- After: Update 1 chỗ, consistent

---

## 📋 IMPLEMENTATION PLAN

1. ✅ Create DOCS_RESTRUCTURE_PLAN.md (this file)
2. ⏳ Create 10 new consolidated files
3. ⏳ Move legacy files to /docs/archive/
4. ⏳ Update root README.md with new structure
5. ⏳ Delete old scattered files
6. ⏳ Commit with message: "📚 Docs: Consolidate 95 files → 10 core docs"

---

## 🔗 NEW NAVIGATION (README.md)

```markdown
## 📖 Documentation

### Core Guides
- [Setup & Installation](docs/SETUP.md) - Get started in 5 minutes
- [Architecture](docs/ARCHITECTURE.md) - System design & flows
- [Database](docs/DATABASE.md) - Schema, imports, migrations

### Features
- [Email System](docs/EMAIL_SYSTEM.md) - Templates & automation
- [API Reference](docs/API.md) - Endpoints & integrations
- [Admin Guide](docs/ADMIN.md) - System administration

### Development
- [Developer Guide](docs/DEVELOPMENT.md) - Code standards & patterns
- [UI Design](docs/UI_DESIGN.md) - Component library & design tokens
- [Security](docs/SECURITY.md) - Security policies & RLS

### Archive
- [Legacy Docs](docs/archive/) - Historical documentation
```
