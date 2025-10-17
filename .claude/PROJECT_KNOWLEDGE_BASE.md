# 📚 PROJECT KNOWLEDGE BASE - Email Automator System

**Last Updated:** October 17, 2025
**Version:** 2.0
**Purpose:** Comprehensive knowledge base for Claude AI Assistant

---

## 🎯 I. PROJECT OVERVIEW

### System Name
**Email Automator - Candidate Flow & Asset Management System**

### Primary Functions
1. **HR Candidate Management** - Recruitment workflow automation
2. **Email Automation** - AI-powered email composition & sending
3. **Asset Management** - IT assets, contracts, user resources tracking
4. **Voting System** - Event voting and scoring management
5. **System Administration** - Master data, configurations, user management

### Technology Stack
- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, shadcn/ui
- **Backend:** Supabase (PostgreSQL, Auth, Edge Functions)
- **Email:** Nodemailer (SMTP) + Gmail App Password
- **AI:** Gemini API, OpenAI, Claude (multi-provider)
- **Deployment:** Vercel (auto-deploy from GitHub)
- **PDF Processing:** pdf-parse (primary), pdfjs-dist (fallback)

### URLs
- **Production:** https://hrflow.kienthanhtin.com
- **GitHub:** https://github.com/AnDang268/email-automator-candidate-flow
- **Supabase:** https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf

---

## 🗄️ II. DATABASE ARCHITECTURE

### Core Tables (3 Main Tables - Migrated from 5)

#### 1. `basic_assets` - Physical Assets
**Purpose:** All IT physical assets (consolidated table)

**Categories (8 types):**
- `COMPUTER` - Laptops, PCs (17 records)
- `MOBILE` - Smartphones (11 records)
- `PRINTER` - Printers (7 records)
- `SERVER` - Servers (5 records)
- `CAMERA` - Security cameras (5 records)
- `MEETING_EQUIPMENT` - Projectors, TVs (6 records)
- `NETWORK_DEVICE` - Routers, Switches, APs (4 records) ← Migrated from network_devices
- `OTHER` - Miscellaneous, Purchase plans (7 records)

**Key Fields:**
```typescript
{
  asset_code: string,          // Auto-generated: LAPTOP-001, RTR-001
  asset_name: string,
  category: AssetCategory,
  subcategory: string,
  manufacturer: string,
  model: string,
  serial_number: string,
  assigned_to: string,
  department: string,
  location: string,
  status: AssetStatus,         // ACTIVE, MAINTENANCE, RETIRED...
  condition: AssetCondition,   // NEW, EXCELLENT, GOOD, FAIR, POOR, BROKEN
  purchase_date: date,
  purchase_price: decimal,
  // Hardware specs
  cpu: string,
  ram: string,
  storage: string,
  gpu: string,
  // Network
  ip_address: string,
  mac_address: string,
  hostname: string,
  // Security
  admin_password: string,
  pin_code: string,
  // Warranty
  warranty_start_date: date,
  warranty_end_date: date,
  // Financial
  monthly_cost: decimal,
  annual_cost: decimal
}
```

**Total Records:** ~62 records

---

#### 2. `user_resources` - User-Assigned Resources
**Purpose:** Track resources assigned to employees

**Resource Types (3 types):**
- `EMAIL_ACCOUNT` - Corporate emails (39 total)
  - Email Accounts (12)
  - Email Tflexvn (5)
  - Email KTT (22)
- `SIM_CARD` - Mobile SIM cards (15 records)
- `SOFTWARE_LICENSE` - Software licenses (32 records)

**Key Fields:**
```typescript
{
  id: uuid,
  employee_id: string,
  employee_name: string,
  department: string,
  resource_type: ResourceType,
  resource_name: string,
  // Email fields
  username: string,
  password: string,
  email_assigned: string,
  recovery_email: string,
  // SIM fields
  phone_number: string,
  imei: string,
  carrier: string,
  data_plan: string,
  // License fields
  license_key: string,
  software_version: string,
  module_permissions: string,
  // Common
  allocated_date: date,
  expiry_date: date,
  status: ResourceStatus,
  monthly_cost: decimal,
  annual_cost: decimal
}
```

**Total Records:** ~84 records

---

#### 3. `contracts` - Service Contracts
**Purpose:** Manage service contracts and subscriptions

**Contract Types (7 types):**
- `SERVICE` - Software subscriptions (14 records) - Microsoft 365, Zoom, etc.
- `DOMAIN` - Domain registrations (2 records)
- `HOSTING` - Hosting services
- `PURCHASE` - Purchase contracts
- `MAINTENANCE` - Maintenance contracts
- `LEASE` - Lease agreements
- `SUPPORT` - Support contracts

**Key Fields (Comprehensive - 50+ fields):**
```typescript
{
  id: uuid,
  contract_number: string,
  contract_title: string,
  contract_type: ContractType,
  counterparty_name: string,

  // Financial
  contract_value: decimal,
  payment_schedule: PaymentSchedule, // MONTHLY, QUARTERLY, YEARLY
  start_date: date,
  end_date: date,

  // Access Management
  admin_url: string,
  admin_username: string,
  admin_password: string,
  ftp_url: string,
  ftp_username: string,
  ftp_password: string,

  // Network/Domain
  ip_addresses: text,
  dns_config: text,
  nameservers: text,
  dns_servers: text,
  domain_registrar: string,
  ssl_certificate_expiry: date,
  wifi_ssid: string,
  wifi_password: string,
  router_model: string,
  router_admin_url: string,

  // Notifications
  notification_recipients: text[],
  cc_recipients: text[],
  escalation_recipients: text[],
  notify_before_days: integer,
  notification_frequency: string,
  email_template_id: uuid,
  custom_notification_message: text,

  // Renewal/Approval
  renewal_approver: string,
  renewal_approver_email: string,
  requires_approval: boolean,
  approval_status: string,
  contract_owner: string,
  contract_owner_email: string,
  primary_contact_person: string,

  // Auto-calculated
  days_until_expiry: integer,
  alert_status: string,

  // License info
  module_permissions: text,
  concurrent_users_limit: integer,
  license_seats: integer,

  // Status
  status: ContractStatus, // ACTIVE, EXPIRED, CANCELLED, PENDING_RENEWAL
  auto_renewal: boolean,
  renewal_notice_days: integer
}
```

**Total Records:** ~16 records

**⚠️ KNOWN ISSUE:** ContractsManager UI chỉ hiển thị ~10 fields, thiếu ~40 fields cần update

---

### Supporting Tables

#### 4. `email_templates` - Email Template System
**Purpose:** Store all email templates (database-driven, NOT hardcoded)

**Fields:**
```typescript
{
  id: uuid,
  template_code: string,        // Unique identifier
  template_name: string,
  subject: string,
  html_body: text,
  plain_body: text,
  variables: jsonb,             // Required variables
  category: string,
  status: string,
  created_at: timestamp,
  updated_at: timestamp
}
```

**Rule:** ❌ NEVER hardcode email templates in code, ALWAYS fetch from database

---

#### 5. Other Tables
- `candidates` - Candidate profiles
- `applications` - Application records
- `profiles` - User profiles
- `departments` - Department master data
- `positions` - Position master data
- `webhook_queue` - Email automation queue
- `email_logs` - Email sending history
- `app_config` - Application configurations

---

## 📥 III. IMPORT/EXPORT SYSTEM

### 16 CSV Templates Mapping

| # | Template Name | Table | Type/Category | Records |
|---|---------------|-------|---------------|---------|
| 02 | Laptops | basic_assets | COMPUTER | 17 |
| 03 | Mobiles | basic_assets | MOBILE | 11 |
| 04 | Printers | basic_assets | PRINTER | 7 |
| 05 | SIM Cards | user_resources | SIM_CARD | 15 |
| 06 | Email Accounts | user_resources | EMAIL_ACCOUNT | 12 |
| 07 | Software Licenses | user_resources | SOFTWARE_LICENSE | 32 |
| 08 | Software Contracts | contracts | SERVICE | 14 |
| 09 | Domain Contracts | contracts | DOMAIN | 2 |
| 10 | Network Devices | basic_assets | NETWORK_DEVICE | 4 |
| 11 | Email Tflexvn | user_resources | EMAIL_ACCOUNT | 5 |
| 12 | Server | basic_assets | SERVER | 5 |
| 13 | Email KTT | user_resources | EMAIL_ACCOUNT | 22 |
| 14 | Meeting Room Equipment | basic_assets | MEETING_EQUIPMENT | 6 |
| 15 | Camera System | basic_assets | CAMERA | 5 |
| 16 | Purchase Plan | basic_assets | OTHER | 7 |

**Total:** 15 templates → 162 records across 3 tables

### Import Config Location
- **File:** `src/config/importConfigs.ts`
- **Configs Available:** 9 configs (laptopImportConfig, mobileImportConfig, etc.)

### Import/Export Components
- **ImportButton:** `src/components/ImportExport/ImportButton.tsx`
- **ExportButton:** `src/components/ImportExport/ExportButton.tsx`
- **CSV Utils:** `src/components/ImportExport/csvUtils.ts`

### Google Sheets Integration
- **Sheet URL:** https://docs.google.com/spreadsheets/d/1HbIT2XE1G0CqYowNwEmCvUjYLY-QK6wtweIu3-agWJM/edit
- **Tabs:** 16 tabs (README + 15 data tabs)
- **Templates Location:** `docs/google-sheet-templates/`

---

## 📧 IV. EMAIL SYSTEM

### Email Flow Architecture
1. **Template Storage:** Database (`email_templates` table) ← NEVER hardcode
2. **Template Retrieval:** Fetch by `template_code`
3. **Variable Replacement:** Replace {{placeholders}} with actual data
4. **Sending Method:** DIRECT SMTP (Nodemailer) or N8N Webhook
5. **Logging:** Record in `email_logs` table

### Email Sending Methods

#### Method 1: DIRECT SMTP (Primary)
- **Server:** Express.js server on localhost:3001
- **Service:** Nodemailer with Gmail SMTP
- **Auth:** Gmail App Password
- **Formats:** HTML + Plaintext dual format
- **Route:** `/email-demo` for testing

#### Method 2: N8N Webhook (Legacy)
- **URL:** Configured in `app_config` table
- **Trigger:** Database status change → Edge Function → N8N
- **Flow:** Automated email based on candidate status

### Email Templates (Database-Driven)
**Available Templates:**
- Welcome Email
- Interview Invitation
- Job Offer
- Status Change Notifications
- Custom templates (admin-configurable)

**Template Variables:**
- `{{candidate_name}}`
- `{{position_title}}`
- `{{interview_date}}`
- `{{interview_time}}`
- `{{interview_location}}`
- `{{company_name}}`
- etc.

### AI Email Generation
- **Providers:** Gemini API (primary), OpenAI, Claude
- **Service:** `src/services/aiConfigService.ts`
- **UI:** AI Provider Management in System Admin
- **Features:**
  - Auto-generate email content
  - Tone customization
  - Language selection
  - Template-based generation

---

## 🎨 V. UI/UX DESIGN SYSTEM

### Vercel Design Standards (Implemented Oct 12, 2025)

#### Container & Layout
- **Max Width:** 1170px (`.container-main` class)
- **Mobile-first:** Responsive design approach

#### Breakpoints
```css
sm: 480px   /* Small phones */
md: 768px   /* Tablets */
lg: 1024px  /* Small laptops */
xl: 1280px  /* Desktops */
2xl: 1440px /* Large screens */
```

#### Touch Targets
- **Mobile:** Minimum 44px (iOS standard)
- **Desktop:** Minimum 40px

#### Form Layouts
- **Desktop:** Two-column layout
- **Mobile:** Single column layout
- **Dialogs:** Responsive width with mobile optimization

#### Components
- **Library:** shadcn/ui
- **Styling:** Tailwind CSS
- **Dialog Styles:** `src/styles/dialog-responsive.css`

---

## 🔧 VI. DEVELOPMENT RULES

### Code Style
- **Language:** TypeScript strict mode
- **Components:** React functional components only
- **UI Library:** shadcn/ui components
- **Styling:** Tailwind CSS (Vercel standards)

### Database Rules
1. **Client:** Always use Supabase client (`src/integrations/supabase/client.ts`)
2. **RLS:** Row Level Security policies enabled
3. **Queries:** Type-safe queries using generated types
4. **Migrations:** Script location: `database/migrations/`

### Email Rules (CRITICAL)
1. ❌ **NEVER** hardcode email templates in components
2. ✅ **ALWAYS** fetch templates from `email_templates` table
3. ✅ Validate variables before replacement
4. ✅ Log all email sends to `email_logs`

### Import/Export Rules
1. Use config-driven approach (`importConfigs.ts`)
2. Validate data before import
3. Support UTF-8 BOM encoding
4. Provide error reporting by row & field

---

## 🚀 VII. RECENT UPDATES (October 17, 2025)

### Major Changes in Last Session

#### 1. TypeScript Error Fixes
- **36 errors → 0 errors** (100% fixed)
- **Files affected:**
  - `src/services/pdfImportFix.ts` (24 errors)
  - `src/components/ImportCandidatesDialog.tsx` (6 errors)
  - `src/services/aiPromptBasedExtractor.ts` (2 errors)
  - `src/services/aiDocumentService.ts` (4 errors)

#### 2. Security Improvements
- **npm vulnerabilities:** 5 → 3 (2 fixed)
- **Added npm overrides** in package.json
- **Security scripts added:**
  - `npm run security:check`
  - `npm run security:report`
  - `npm run audit:fix`

#### 3. PDF Extraction Migration
- **Primary method:** Changed from pdfjs-dist → pdf-parse
- **Confidence score:** 0.75 → 0.85
- **New file:** `src/services/pdfParseExtractor.ts`
- **Reason:** Better Vietnamese character handling

#### 4. AI Provider Management UI
- **New component:** `src/components/AIProviderManagement.tsx` (426 lines)
- **Features:** Full CRUD for AI providers (Gemini/OpenAI/Claude)
- **Location:** System Admin → AI/ML Tab

#### 5. CV Import Bug Fixes
- **Issue:** CV data stored in wrong tables/fields
- **Fix:** Corrected schema mapping in `enhancedCVSolution.ts`
- **Correct mapping:**
  - `candidates` table: basic info (name, email, phone, linkedin)
  - `candidate_profiles` table: detailed info (skills, education, languages)

#### 6. Repository Cleanup
- **Git history:** Rewritten (hundreds of commits → 1 clean commit)
- **Branches deleted:** 64 stale branches
- **Vercel deployments:** 100+ → 40 deployments cleaned
- **Backup:** Branch `backup-full-history` created

---

## ⚠️ VIII. KNOWN ISSUES & TODO

### Critical Issues (High Priority)

#### 1. Contract Interface Incomplete
- **Status:** 🔴 IN PROGRESS
- **Problem:** ContractsManager UI missing ~40 fields
- **Missing fields:** admin_url, dns_servers, notification settings, approval fields
- **Solution:** Update form with Tabs to group fields
- **Files:**
  - ✅ Created: `src/types/contract.ts` (comprehensive types)
  - 🔄 Need update: `src/components/ContractsManager.tsx`

#### 2. Network Infrastructure Verification
- **Status:** ⚠️ TO CHECK
- **Problem:** Need to verify NetworkInfrastructureManagement queries correct table
- **Expected:** Should query `basic_assets` with category='NETWORK_DEVICE'
- **Note:** `network_devices` table was merged into `basic_assets` (migration completed)

#### 3. User Resources Manager
- **Status:** ✅ COMPONENT EXISTS (need verification)
- **Component:** Should have full CRUD for user_resources table
- **Requirements:**
  - Support 3 resource types (EMAIL, SIM, LICENSE)
  - Import/Export functionality
  - Expiry date monitoring

#### 4. Import/Export UI
- **Status:** ⚠️ TO ADD
- **Problem:** Some manager pages missing Import/Export buttons
- **Check list:**
  - ✅ BasicAssetsManager - HAS
  - ❓ ContractsManager - TO VERIFY
  - ❓ NetworkInfrastructure - TO VERIFY
  - ❓ UserResourcesManager - TO VERIFY

#### 5. Sample Data
- **Status:** ⚠️ TODO
- **Problem:** basic_assets table empty (RLS blocking inserts)
- **Solution:** Fix RLS policies, insert 162 records from Google Sheet

---

## 📊 IX. FEATURE INVENTORY (28 Main Features)

### Production Features (22 features)

#### Core Modules (3)
1. User Management (`/users`) - CRUD users, role management
2. Email Config (`/email-config`) - Template management, SMTP config
3. Master Data Management (`/master-data-management`) - Candidates, applications, departments, positions

#### Voting System (6)
4. Voting Dashboard (`/voting`)
5. Voting Admin (`/voting/admin`)
6. Judge Scoring (`/voting/judge/:token`)
7. Voting Results (`/voting/results`)
8. Voting Analytics (`/voting/analytics`)
9. Voting Settings (`/voting/settings`)

#### Asset Management (4)
10. Basic Assets Manager (`/assets`) - 8 categories, 62 records
11. Contracts Manager (`/contracts`) - 2 types, 16 records
12. Network Infrastructure (`/network`) - 4 devices
13. User Resources Manager (`/user-resources`) - 3 types, 84 records

#### Import/Export (2)
14. Excel Import Tool (`/excel-import`) - Bulk import with validation
15. Import Config Setup (`/import-config-setup`) - Mapping configuration

#### Email Automation (2)
16. Smart Email Composer (`/email/composer`) - AI-powered composition
17. ShareLink Processor (`/email/sharelink`) - Link content extraction

#### System Admin (3)
18. System Admin Panel (`/system-admin`) - AI config, app config, health check
19. Database Fix Tool (`/database-fix`) - Emergency repairs
20. Google Sheets Config (`/google-sheets-config`) - Sheet integration

#### Dashboards & Auth (2)
21. Main Dashboard (`/` or `/dashboard`) - System overview
22. Login/Register (`/auth`) - Authentication

---

### Development/Testing Features (6 features)
23. Test Email (`/test-email`)
24. Emergency Email Test (`/test-email-emergency`)
25. Test Templates Service (`/test-templates`)
26. Direct Supabase Test (`/test-supabase`)
27. Fix Interviewers Test (`/fix-interviewers`)
28. Company Info Migration (`/company-migration`)

---

## 📁 X. FILE STRUCTURE & KEY LOCATIONS

### Configuration Files
```
.env                              # Backend email server config
.env.local                        # Frontend environment variables
.claude/CLAUDE.md                 # Project rules for Claude
.claude/PROJECT_KNOWLEDGE_BASE.md # This file (knowledge base)
.claude/alltable                  # Complete database schema
```

### Source Code
```
src/
├── components/
│   ├── BasicAssetsManager.tsx      # ✅ Complete
│   ├── ContractsManager.tsx        # ⚠️ Needs update
│   ├── UserResourcesManager.tsx    # ✅ Exists (verify)
│   ├── AIProviderManagement.tsx    # ✅ NEW (Oct 17)
│   └── ImportExport/
│       ├── ImportButton.tsx
│       ├── ExportButton.tsx
│       └── csvUtils.ts
│
├── services/
│   ├── pdfParseExtractor.ts        # ✅ NEW (Oct 17)
│   ├── aiConfigService.ts          # ✅ Refactored
│   ├── enhancedCVSolution.ts       # ✅ Fixed schema
│   └── contractImportService.ts
│
├── config/
│   └── importConfigs.ts            # 16 CSV configs
│
├── types/
│   └── contract.ts                 # ✅ NEW (Oct 10)
│
└── integrations/supabase/
    └── client.ts                   # Supabase client
```

### Documentation
```
docs/
├── DATABASE.md                  # ✅ Primary database doc
├── DOCS_RESTRUCTURE_PLAN.md     # Plan to consolidate 95 → 10 files
├── HR_Email_Templates_KTT.md    # Email template guide
├── HR_Email_Rules_KTT.md        # Email workflow rules
├── architecture/
│   └── system-overview.md
├── design/
│   └── UI_DESIGN_SYSTEM_VERCEL_STANDARD.md
└── fixes/                       # Bug fix documentation
```

### Root Files
```
RECENT_FIXES_SUMMARY.md          # ✅ Latest session summary (Oct 17)
GIT_CLEANUP_REPORT.md            # Git history cleanup report
SECURITY_STATUS.md               # Security audit report
CV_IMPORT_AI_PROVIDER_FIXES.md   # CV import fixes
```

---

## 🎯 XI. QUICK REFERENCE

### Database Connection
```typescript
// Supabase client
import { supabase } from '@/integrations/supabase/client';

// Query example
const { data, error } = await supabase
  .from('basic_assets')
  .select('*')
  .eq('category', 'COMPUTER');
```

### Email Template Fetch (CORRECT METHOD)
```typescript
// ✅ CORRECT - Fetch from database
const { data: template } = await supabase
  .from('email_templates')
  .select('*')
  .eq('template_code', 'welcome_email')
  .single();

// ❌ WRONG - Do NOT hardcode
const template = {
  subject: "Welcome!",
  body: "Hardcoded content..."
};
```

### Import/Export Usage
```typescript
// Import button
import { ImportButton } from '@/components/ImportExport';

<ImportButton
  config={laptopImportConfig}
  onSuccess={handleImportSuccess}
/>

// Export button
import { ExportButton } from '@/components/ImportExport';

<ExportButton
  data={assets}
  config={laptopImportConfig}
  filename="laptops.csv"
/>
```

### Migration Commands
```bash
# Run migration
DB_PASSWORD="password" npm run db:migrate:simple

# Rollback
DB_PASSWORD="password" npm run db:rollback

# Check data
psql -d database -f database/migrations/check-database-data.sql
```

---

## 🔗 XII. IMPORTANT LINKS

### Production
- **App:** https://hrflow.kienthanhtin.com
- **Supabase Dashboard:** https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf
- **Vercel Dashboard:** https://vercel.com/khoi-dangs-projects/email-automator-candidate-flow

### Development
- **GitHub Repo:** https://github.com/AnDang268/email-automator-candidate-flow
- **Google Sheet Templates:** https://docs.google.com/spreadsheets/d/1HbIT2XE1G0CqYowNwEmCvUjYLY-QK6wtweIu3-agWJM/edit

### Documentation
- **Primary Docs:** `/docs/` folder
- **Database Schema:** `.claude/alltable`
- **Project Rules:** `.claude/CLAUDE.md`

---

## 📞 XIII. SUPPORT & TROUBLESHOOTING

### Common Issues

#### TypeScript Errors
```bash
# Check errors
npm run typecheck

# Build (will show errors)
npm run build
```

#### Database Connection Issues
1. Check `.env.local` for correct Supabase URL & keys
2. Verify RLS policies allow current user
3. Check network connectivity

#### Email Not Sending
1. Verify Gmail App Password is correct
2. Check backend server is running (localhost:3001)
3. Review email_logs table for errors
4. Test with `/email-demo` route

#### Import Failures
1. Check CSV encoding (must be UTF-8 BOM)
2. Verify column headers match config
3. Check required fields are present
4. Review validation errors in dialog

### Log Locations
- **Frontend Console:** Browser DevTools
- **Backend Logs:** Terminal running `server/npm run dev`
- **Supabase Logs:** Supabase Dashboard → Logs
- **Build Logs:** Vercel Dashboard → Deployments

---

## 📝 XIV. MAINTENANCE TASKS

### Regular Tasks
- **Weekly:** Run `npm run security:check`
- **Monthly (15th):** Run `scripts/cleanup-vercel.ps1` to clean old deployments
- **Quarterly:** Review and update npm packages
- **After 30 days:** Delete `backup-full-history` git branch (created Oct 17)

### Backup Strategy
- **Database:** Supabase automatic backups (daily)
- **Code:** GitHub repository (version control)
- **Git History:** `backup-full-history` branch (temporary, until Nov 17)
- **Deployments:** Vercel keeps recent deployments (~40)

---

## ✅ XV. CHECKLIST FOR NEW FEATURES

When adding new features, ensure:

- [ ] TypeScript types defined
- [ ] Database table/columns created with migration script
- [ ] RLS policies configured
- [ ] UI component created with responsive design
- [ ] Import/Export support added (if applicable)
- [ ] CRUD operations tested
- [ ] Error handling implemented
- [ ] Documentation updated
- [ ] Email templates stored in database (if applicable)
- [ ] Security review completed

---

## 🎓 XVI. LEARNING RESOURCES

### Architecture Understanding
1. Read `docs/architecture/system-overview.md`
2. Read `docs/DATABASE.md`
3. Review `src/integrations/supabase/client.ts`

### Email System
1. Read `docs/HR_Email_Templates_KTT.md`
2. Read `docs/HR_Email_Rules_KTT.md`
3. Review `src/services/emailService.ts`

### Asset Management
1. Read `.claude/ASSET_MANAGEMENT_ISSUES.md`
2. Read `.claude/COMPLETE_TODOLIST.md`
3. Review `src/components/BasicAssetsManager.tsx`

### Import/Export
1. Read `docs/DATABASE.md` (section: Import/Export System)
2. Review `src/config/importConfigs.ts`
3. Review `src/components/ImportExport/csvUtils.ts`

---

## 🏆 XVII. SUCCESS METRICS

### Code Quality
- ✅ **TypeScript Errors:** 0 (down from 36)
- ✅ **Build Status:** Passing
- ✅ **Security Vulnerabilities:** 3 (2 accepted risks, 1 dev-only)

### Database Health
- ✅ **Tables:** 3 core tables (consolidated from 5)
- ⚠️ **Records:** 0 of 162 imported (TODO)
- ✅ **Migrations:** Up to date

### Repository Health
- ✅ **Git Commits:** Clean history (1 squash commit)
- ✅ **Branches:** 4 (cleaned from 70+)
- ✅ **Deployments:** 40 active (cleaned from 100+)

### Feature Completeness
- ✅ **Core Features:** 22 production features
- ✅ **Voting System:** 100% complete
- ⚠️ **Asset Management:** 85% complete (contracts UI needs update)
- ✅ **Email Automation:** 100% complete

---

## 🔮 XVIII. FUTURE ENHANCEMENTS

### Planned Features
1. Advanced reporting & analytics
2. Mobile app (React Native)
3. Advanced AI features (resume parsing improvements)
4. Integration with more email providers
5. Advanced workflow automation

### Technical Debt
1. Complete Contract UI (add missing 40 fields)
2. Insert sample data (162 records)
3. Refine RLS policies for production
4. Add comprehensive test coverage
5. Performance optimization

---

**End of Knowledge Base**

---

## 📌 Quick Navigation

Jump to sections:
- [Project Overview](#i-project-overview)
- [Database Architecture](#ii-database-architecture)
- [Import/Export System](#iii-importexport-system)
- [Email System](#iv-email-system)
- [UI/UX Design](#v-uiux-design-system)
- [Development Rules](#vi-development-rules)
- [Recent Updates](#vii-recent-updates-october-17-2025)
- [Known Issues](#viii-known-issues--todo)
- [Feature Inventory](#ix-feature-inventory-28-main-features)
- [File Structure](#x-file-structure--key-locations)
- [Quick Reference](#xi-quick-reference)

**For Claude AI Assistant:** This knowledge base should be referenced whenever working on this project. Always check this file first before making assumptions about the system architecture, database schema, or development rules.
