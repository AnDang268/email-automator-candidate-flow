# 📁 KTT HR MANAGEMENT - PROJECT STRUCTURE

**Last Updated:** 2025-10-01
**Version:** 2.0.0

---

## 🎯 PROJECT OVERVIEW

**Tên dự án:** KTT HR Management System
**Mục đích:** Hệ thống quản lý tuyển dụng, tài sản IT và hợp đồng toàn diện

### Core Modules
1. **HR Management** - Quản lý ứng viên và quy trình tuyển dụng
2. **Asset Management** - Quản lý tài sản IT (máy tính, thiết bị, phần mềm)
3. **Contract Management** - Quản lý hợp đồng và dịch vụ
4. **Email Automation** - Tự động hóa email với AI
5. **Voting System** - Hệ thống đánh giá và bình chọn
6. **User Management** - Quản lý người dùng và phân quyền

---

## 📂 FOLDER STRUCTURE

```
email-automator-candidate-flow/
├── 📁 public/                    # Static assets
├── 📁 src/                       # Source code
│   ├── 📁 components/           # React components
│   │   ├── 📁 ui/              # shadcn/ui base components
│   │   ├── 📁 email-config/    # Email configuration components
│   │   ├── 📁 ai-config/       # AI provider management
│   │   └── *.tsx               # Feature components
│   ├── 📁 pages/               # Page components (routes)
│   │   ├── 📁 Admin/           # Admin pages
│   │   ├── 📁 Email/           # Email pages
│   │   ├── 📁 Voting/          # Voting system pages
│   │   └── *.tsx               # Other pages
│   ├── 📁 services/            # Business logic & API calls
│   │   ├── 📁 core/            # Core services
│   │   ├── 📁 voting/          # Voting services
│   │   └── *.ts                # Service files
│   ├── 📁 hooks/               # Custom React hooks
│   ├── 📁 types/               # TypeScript type definitions
│   ├── 📁 utils/               # Utility functions
│   ├── 📁 integrations/        # External integrations
│   └── 📁 styles/              # Global styles
├── 📁 supabase/                 # Supabase configuration
│   └── 📁 migrations/          # Database migrations
├── 📁 docs/                     # Documentation
│   ├── 📁 analysis/            # Analysis files
│   ├── 📁 architecture/        # Architecture docs
│   ├── 📁 development/         # Development guides
│   ├── 📁 import-data/         # Import data files
│   ├── 📁 legacy/              # Legacy documentation
│   └── 📁 setup/               # Setup guides
└── 📄 Configuration files       # package.json, tsconfig.json, etc.
```

---

## 📄 KEY FILES

### Root Files
```
package.json              # Dependencies & scripts
tsconfig.json            # TypeScript configuration
tailwind.config.ts       # Tailwind CSS configuration
vite.config.ts           # Vite build configuration
.env.example             # Environment variables example
```

### Configuration Files
```
src/index.css            # Global CSS & design tokens
src/App.tsx              # Main app component
src/main.tsx             # App entry point
src/integrations/supabase/client.ts  # Supabase client setup
```

---

## 🗂️ DETAILED STRUCTURE

### 1. Components (`src/components/`)

#### UI Components (`src/components/ui/`)
**Purpose:** Base UI components from shadcn/ui

**Key Files:**
- `button.tsx` - Button component with variants (✅ Red outline variant)
- `card.tsx` - Card container component
- `input.tsx` - Input field component
- `dialog.tsx` - Modal dialog component
- `table.tsx` - Data table component
- `select.tsx`, `tabs.tsx`, `badge.tsx` - Other UI components
- `responsive-layout.tsx` - Responsive layout components

#### Feature Components

**HR Management:**
- `CandidatesManager.tsx` - Quản lý ứng viên
- `AddCandidateDialog.tsx` - Thêm ứng viên mới
- `EditCandidateDialog.tsx` - Sửa thông tin ứng viên
- `CandidateDetailDialog.tsx` - Xem chi tiết ứng viên
- `DeleteCandidateDialog.tsx` - Xóa ứng viên
- `StatusUpdateDialog.tsx` - Cập nhật trạng thái
- `ImportCandidatesDialog.tsx` - Import ứng viên từ CSV
- `ExportCandidatesDialog.tsx` - Export ứng viên ra CSV
- `BatchImportDialog.tsx` - Import hàng loạt
- `EnhancedBatchImportDialog.tsx` - Import nâng cao

**Asset Management:**
- `BasicAssetsManager.tsx` - Quản lý tài sản cơ bản
- `NetworkDevicesManager.tsx` - Quản lý thiết bị mạng
- `AssetImportWizard.tsx` - Import tài sản từ Excel
- `ContractAssetIntegration.tsx` - Tích hợp hợp đồng-tài sản

**Contract Management:**
- `ContractsManager.tsx` - Quản lý hợp đồng (✅ Has Import/Export/Print)

**Email System:**
- `SmartEmailComposer.tsx` - Soạn email thông minh với AI
- `SmartEmailComposerOptimized.tsx` - Phiên bản tối ưu
- `EmailTemplateManager.tsx` - Quản lý template email
- `EmailSendDialog.tsx` - Dialog gửi email
- `BulkEmailDialog.tsx` - Gửi email hàng loạt
- `TemplateEmailSender.tsx` - Gửi email theo template
- `EmailQueueMonitor.tsx` - Monitor hàng đợi email
- `EmailLogsTable.tsx` - Bảng logs email

**Email Configuration:**
- `email-config/EmailConfigForm.tsx` - Form cấu hình email
- `email-config/SenderConfigForm.tsx` - Cấu hình người gửi
- `email-config/EmailConfigTestDialog.tsx` - Test cấu hình email
- `email-config/EmailProviderGuide.tsx` - Hướng dẫn provider

**AI Configuration:**
- `ai-config/AIProviderManagement.tsx` - Quản lý AI providers
- `ai-config/AIProviderCard.tsx` - Card hiển thị AI provider
- `ai-config/AIProviderSelector.tsx` - Chọn AI provider
- `ai-config/AIUsageDashboard.tsx` - Dashboard usage AI
- `AIConfigDialog.tsx` - Dialog cấu hình AI
- `SimpleAIConfig.tsx` - Cấu hình AI đơn giản
- `StableAIConfig.tsx` - Cấu hình AI ổn định
- `EnhancedAIProviderManager.tsx` - Quản lý AI nâng cao

**Share Link Processor:**
- `ShareLinkProcessor.tsx` - Xử lý AI share links
- `ShareLinkHistory.tsx` - Lịch sử share links
- `ShareLinkErrorBoundary.tsx` - Error boundary
- `ShareLinkFallback.tsx` - Fallback component
- `AIDocumentProcessor.tsx` - Xử lý document từ AI
- `AIContentReviewDialog.tsx` - Review nội dung AI

**User Management:**
- `AddUserDialog.tsx` - Thêm người dùng
- `EditUserDialog.tsx` - Sửa người dùng
- `EnhancedPermissionManagement.tsx` - Quản lý phân quyền nâng cao

**System Management:**
- `AppConfigManager.tsx` - Quản lý cấu hình app
- `DatabaseSetupHelper.tsx` - Trợ giúp setup database
- `DataMigrationManager.tsx` - Quản lý migration data
- `ConfigMonitoringDashboard.tsx` - Dashboard monitoring config
- `GoogleSheetsConfigManager.tsx` - Quản lý Google Sheets config

**Navigation:**
- `AppSidebar.tsx` - Sidebar chính
- `ImprovedAppSidebar.tsx` - Sidebar cải tiến
- `OperaStyleSidebar.tsx` - Sidebar style Opera

**Other:**
- `CandidateSourcesManager.tsx` - Quản lý nguồn ứng viên
- `CandidateSourcesStatus.tsx` - Trạng thái nguồn
- `PositionsManagement.tsx` - Quản lý vị trí tuyển dụng
- `ProtectedRoute.tsx` - Route bảo vệ với auth
- `ErrorBoundary.tsx` - Error boundary
- `ErrorBoundaryWrapper.tsx` - Error boundary wrapper

### 2. Pages (`src/pages/`)

#### Main Pages
- `Dashboard.tsx` - **Trang chủ HR Dashboard** (Quản lý ứng viên)
- `ImprovedDashboard.tsx` - Dashboard cải tiến
- `Index.tsx` - Landing page

#### Asset Management Pages
- `AssetManagement.tsx` - **Quản lý tài sản IT**
- `ContractManagement.tsx` - **Quản lý hợp đồng** (✅ Import/Export/Print)
- `UserResourceManagement.tsx` - **Quản lý tài nguyên user** (email, license, SIM)
- `NetworkInfrastructureManagement.tsx` - **Quản lý hạ tầng mạng**
- `ExcelImport.tsx` - **Import Excel** (15 sheets → 4 tables)

#### Email Pages
- `Email/SmartEmailComposerPage.tsx` - Trang soạn email thông minh
- `Email/ShareLinkProcessorPage.tsx` - Trang xử lý share link
- `EmailConfig.tsx` - Cấu hình email
- `EmailConfiguration.tsx` - Email configuration
- `EmailConfigPlaceholder.tsx` - Placeholder
- `TestEmail.tsx` - Test email (có auth)
- `TestEmailNoAuth.tsx` - Test email (không auth)
- `TestTemplates.tsx` - Test templates

#### Voting System Pages
- `Voting/VotingDashboard.tsx` - Dashboard voting
- `Voting/ImprovedVotingDashboard.tsx` - Voting dashboard cải tiến
- `Voting/JudgeScoring.tsx` - Chấm điểm của giám khảo
- `Voting/VotingAdmin.tsx` - Admin voting
- `Voting/VotingResults.tsx` - Kết quả voting
- `Voting/VotingSettings.tsx` - Cài đặt voting
- `Voting/VotingAnalytics.tsx` - Phân tích voting

#### Admin Pages
- `Admin/AppConfigPage.tsx` - Quản lý cấu hình app
- `SystemAdmin.tsx` - Quản trị hệ thống
- `PermissionManagement.tsx` - Quản lý phân quyền

#### User Management
- `UserManagement.tsx` - Quản lý người dùng
- `IntegratedUserManagement.tsx` - Quản lý user tích hợp
- `TalentPool.tsx` - Kho ứng viên tiềm năng

#### Master Data
- `MasterDataManagement.tsx` - Quản lý dữ liệu master
- `ImprovedMasterDataManagement.tsx` - Master data cải tiến

#### Other
- `Auth.tsx` - Trang đăng nhập/đăng ký
- `GoogleSheetsConfig.tsx` - Cấu hình Google Sheets
- `NotFound.tsx` - 404 page
- `CompanyInfoMigration.tsx` - Migration thông tin công ty
- `DatabaseFix.tsx` - Fix database
- `DirectSupabaseTest.tsx` - Test Supabase trực tiếp
- `FixInterviewersTest.tsx` - Test fix interviewers

### 3. Services (`src/services/`)

#### Core Services
```typescript
services/
├── core/
│   ├── BaseService.ts              # Base service class
│   └── ErrorHandler.ts             # Error handling
├── candidateService.ts             # ✅ Candidate CRUD operations
├── dashboardStatsService.ts        # Dashboard statistics
├── userService.ts                  # User management
├── authService.ts                  # Authentication
├── emailService.ts                 # Email operations
├── enhancedEmailTemplateService.ts # Enhanced email templates
├── emailFlowConfigService.ts       # Email flow configuration
├── aiEmailContentGenerator.ts      # AI email content generation
├── templateService.ts              # Template management
├── configService.ts                # ✅ Unified config management
├── positionService.ts              # Position management
├── permissionService.ts            # Permission management
├── candidateSourceService.ts       # Candidate source tracking
├── googleSheetsService.ts          # Google Sheets integration
├── aiProviderService.ts            # AI provider management
├── shareLinkProcessorService.ts    # Share link processing
└── voting/
    ├── votingService.ts            # Voting operations
    ├── judgeService.ts             # Judge scoring
    └── votingAnalyticsService.ts   # Voting analytics
```

**Key Services:**

**candidateService.ts**
```typescript
// Main candidate operations
- getCandidatesWithApplications()   # Get all candidates
- getTalentPoolCandidates()         # Get talent pool
- createCandidate()                 # Create new
- updateCandidate()                 # Update existing
- deleteCandidate()                 # Soft delete
- updateCandidateStatus()           # Update status
- importCandidates()                # Import from CSV
- exportCandidates()                # Export to CSV
```

**configService.ts**
```typescript
// ⚠️ CRITICAL: Single source of truth for all configs
- getEmailConfig()                  # Get email configuration
- getAIConfig()                     # Get AI configuration
- updateConfig()                    # Update config
- validateConfig()                  # Validate config
```

**emailService.ts**
```typescript
// Email operations
- sendEmail()                       # Send single email
- sendBulkEmails()                  # Send bulk emails
- sendTemplateEmail()               # Send via template
- getEmailLogs()                    # Get email logs
- getEmailQueue()                   # Get queue status
```

**aiEmailContentGenerator.ts**
```typescript
// AI-powered email generation
- generateFromShareLink()           # Generate from ChatGPT/AI link
- extractContentFromUrl()           # Extract content
- generateEmailContent()            # Generate email
- supportedPlatforms               # ChatGPT, Notion, GitHub, etc.
```

### 4. Hooks (`src/hooks/`)

```typescript
hooks/
├── useAuth.tsx                     # ✅ Authentication hook
├── usePermissions.tsx              # ✅ Permission checking
├── useToast.tsx                    # Toast notifications
├── use-toast.ts                    # Toast hook (shadcn)
├── use-mobile.tsx                  # Mobile detection
└── useCandidates.tsx               # Candidate operations
```

**useAuth.tsx**
```typescript
// Provides authentication context
- user                              # Current user
- profile                           # User profile
- loading                           # Loading state
- signIn()                          # Sign in
- signOut()                         # Sign out
```

**usePermissions.tsx**
```typescript
// Provides permission checking
- can(action, resource)             # Check permission
- hasRole(role)                     # Check role
- isAdmin()                         # Check if admin
```

### 5. Types (`src/types/`)

```typescript
types/
├── database.ts                     # ✅ Supabase database types
├── email.ts                        # Email types
├── candidate.ts                    # Candidate types
├── voting.ts                       # Voting types
└── common.ts                       # Common types
```

**database.ts**
```typescript
// Generated from Supabase schema
- Database                          # Main database type
- Tables                            # All table types
- Enums                             # All enum types
- Functions                         # Database functions

// Main tables
- candidates
- applications
- contracts
- basic_assets
- user_resources
- network_devices
- email_templates
- notification_queue
```

### 6. Utilities (`src/utils/`)

```typescript
utils/
├── encryption.ts                   # ✅ Password encryption
├── errorHandler.ts                 # Error handling
├── validators.ts                   # Data validation
├── formatters.ts                   # Data formatting
├── dateUtils.ts                    # Date utilities
└── csvParser.ts                    # CSV parsing
```

---

## 🗄️ DATABASE STRUCTURE

### Core Tables

#### HR Management
```sql
candidates                          # Ứng viên
applications                        # Đơn ứng tuyển
positions                           # Vị trí tuyển dụng
interviewers                        # Người phỏng vấn
interview_schedule                  # Lịch phỏng vấn
```

#### Asset Management
```sql
contracts                           # Hợp đồng (✅ Enhanced with notifications)
basic_assets                        # Tài sản cơ bản (✅ 9 categories)
user_resources                      # Tài nguyên user (✅ email, license, SIM)
network_devices                     # Thiết bị mạng (✅ WiFi, ISP)
```

#### Email System
```sql
email_templates                     # Template email (✅ With category)
email_logs                          # Logs email đã gửi
email_queue                         # Hàng đợi email
notification_queue                  # Hàng đợi thông báo (✅ Scheduled)
notification_logs                   # Logs thông báo (✅ Audit trail)
```

#### Configuration
```sql
app_config                          # ✅ Cấu hình app (single source)
ai_providers                        # AI providers
sender_configs                      # Cấu hình người gửi
email_flow_config                   # Cấu hình email flow
```

#### User Management
```sql
profiles                            # Profile người dùng
permission_groups                   # Nhóm quyền
user_permissions                    # Phân quyền user
roles                               # Vai trò
```

#### Voting System
```sql
voting_sessions                     # Phiên voting
voting_candidates                   # Ứng viên voting
votes                               # Phiếu bầu
judge_scores                        # Điểm giám khảo
voting_results                      # Kết quả
```

---

## 🔄 DATA FLOW

### 1. Candidate Management Flow
```
User Input → Dashboard → CandidateService → Supabase → Database
                ↓
         Update UI ← Service Response ← Query Result
```

### 2. Email Flow
```
Template Selection → SmartEmailComposer → emailFlowConfigService
        ↓
Check Config → use_n8n_flow?
        ↓                    ↓
    N8n Webhook    OR    Supabase Email
        ↓                    ↓
    Send Email ← ← ← ← Log Result
```

### 3. Asset Import Flow
```
Excel File → ExcelImport.tsx → Browser Parse (xlsx)
        ↓
Sheet Detection → Map to Tables
        ↓
Transform Data → Validate
        ↓
Batch Insert → Supabase → Database
        ↓
Show Results (success/errors)
```

---

## 🚀 KEY FEATURES BY MODULE

### HR Management
- ✅ CRUD ứng viên
- ✅ Import/Export CSV
- ✅ Batch import
- ✅ Status tracking
- ✅ Email automation
- ✅ Talent pool
- ✅ Dashboard statistics

### Asset Management
- ✅ 4 table types (contracts, assets, resources, network)
- ✅ 9 asset categories
- ✅ Warranty tracking & alerts
- ✅ Import from Excel (15 sheets)
- ✅ Import/Export/Print (ContractsManager)
- ⏳ Import/Export/Print (other managers)

### Contract Management
- ✅ Contract lifecycle tracking
- ✅ Auto-calculated expiry days
- ✅ Alert system (NONE, WARNING, CRITICAL, EXPIRED)
- ✅ Notification ownership
- ✅ Email templates with attachments
- ✅ Scheduled notifications

### Email System
- ✅ AI-powered email generation
- ✅ Template management (from database)
- ✅ Dual sending (n8n + Supabase)
- ✅ Share link processing (ChatGPT, Notion, etc.)
- ✅ Bulk email sending
- ✅ Email queue & logs
- ✅ Vietnamese templates

### Voting System
- ✅ Multi-session voting
- ✅ Judge scoring
- ✅ Real-time results
- ✅ Analytics dashboard
- ✅ Settings management

---

## 📚 DOCUMENTATION FILES

```
docs/
├── CLAUDE_CODE_RULES.md           # ✅ Development rules + project memory
├── CODE_CONVENTIONS.md            # ✅ Coding standards
├── DESIGN_SYSTEM.md               # ✅ UI/UX design system (NEW)
├── PROJECT_STRUCTURE.md           # ✅ This file (NEW)
├── EMAIL_AUTOMATION_SYSTEM.md     # Email system architecture
├── EMAIL_TEMPLATE_SCHEMA_KNOWLEDGE.md # Email template schema
├── CONFIGURATION_MAPPING_KNOWLEDGE.md # Config mapping rules
├── API_REFERENCE.md               # API documentation
├── SERVICE_ARCHITECTURE.md        # Service layer patterns
├── DATABASE_SETUP_GUIDE.md        # Database setup
├── SECURITY.md                    # Security guidelines
├── USER_GUIDE.md                  # User documentation
└── import-data/
    └── PROJECT_STATUS_SUMMARY.md  # Import status
```

---

## 🔧 ENVIRONMENT VARIABLES

```env
# Supabase
VITE_SUPABASE_URL=https://xxx.supabase.co
VITE_SUPABASE_ANON_KEY=xxx

# Email
VITE_EMAIL_API_URL=http://localhost:3001

# N8n (optional)
VITE_N8N_WEBHOOK_URL=https://n8n.xxx.com/webhook
VITE_N8N_API_KEY=xxx

# AI
VITE_GEMINI_API_KEY=xxx
VITE_OPENAI_API_KEY=xxx

# Google Sheets (optional)
VITE_GOOGLE_SHEETS_API_KEY=xxx
```

---

## 🎯 UPCOMING FEATURES

### Pending Implementation
1. ⏳ Import/Export/Print cho Asset, Resource, Network managers
2. ⏳ Re-import 6 failed Excel sheets
3. ⏳ Complete notification system testing
4. ⏳ Encryption for sensitive fields on import
5. ⏳ RLS policy verification
6. ⏳ Audit logging implementation

### Planned Enhancements
1. Dashboard analytics improvements
2. Advanced search & filtering
3. Bulk operations for assets
4. Contract renewal workflows
5. Asset depreciation tracking
6. Mobile app version

---

**Maintained by:** Development Team
**Last Review:** 2025-10-01
**Next Review:** 2025-11-01
