# AI Coding Agent Instructions - Email Automator Candidate Flow

## 🎯 Project Overview

This is an **AI-powered HR automation system** built with React + TypeScript + Vite + Supabase that manages candidates, assets, and email workflows with intelligent AI features including CV parsing, email generation, and multi-provider AI support.

## 🏗️ Architecture Essentials

### The "Big Picture" - 3-Layer Architecture

```
Frontend (React/TS) → Service Layer (BaseService pattern) → Supabase (PostgreSQL + RLS)
                   ↘ AI Providers (Gemini/OpenAI/Claude) ↗
```

**Critical architectural decisions:**

- **BaseService Pattern**: ALL services extend `src/services/core/BaseService.ts` for standardized error handling, logging, and result wrapping
- **Multi-Provider AI**: System supports switching between AI providers (Gemini, OpenAI, Claude) via `app_config` table
- **Config-Driven**: Nearly everything is configuration-driven through `app_config` table - never hardcode settings
- **Dual Email System**: Supports both n8n webhook automation AND direct Supabase email sending (configurable)

### Core Data Model (Post-Migration)

**3 Main Tables:**

1. `basic_assets` - Physical assets (laptops, servers, network devices) - 8 categories, ~57 records
2. `user_resources` - User-assigned resources (emails, SIMs, software licenses) - 3 types, ~84 records
3. `contracts` - Service contracts (software subscriptions, domains) - 2 types, ~16 records

**Important**: `network_devices` and `assets` tables were **consolidated into `basic_assets`** - never reference old tables.

## 🚨 Critical Rules - Read FIRST

### 1. Research Before Action (NON-NEGOTIABLE)

```
❌ NEVER assume code/database/features don't exist
✅ ALWAYS read docs/, check migrations/, grep codebase FIRST
✅ ALWAYS verify assumptions with file reads and searches
```

**Why**: This project has extensive documentation and existing implementations. Assuming something doesn't exist leads to duplicate code and broken features.

### 2. Backward Compatibility (CRITICAL)

```
❌ NEVER break existing system functionality
❌ NEVER change working features without user consent
✅ ALWAYS ensure old workflows continue working
✅ ASK USER when functionality is unclear before changing
```

### 3. Service Layer Pattern

```typescript
// ALL new services MUST extend BaseService
export class MyNewService extends BaseService {
  constructor() {
    super("MyNewService");
  }

  async myOperation(params: MyParams): Promise<ServiceResult<MyData>> {
    return this.execute(
      async () => {
        // Your logic here
        const { data, error } = await supabase.from("table").select();
        if (error) throw error;
        return data;
      },
      "myOperation",
      { params },
    );
  }
}
```

**Why**: Provides consistent error handling, logging, and result format across all services.

### 4. Configuration Management

```typescript
// ✅ ALWAYS use configService for unified config access
import { configService } from "@/services/configService";
const emailConfig = await configService.getConfig("email.smtp.host");

// ❌ NEVER hardcode or duplicate config patterns
const emailHost = "smtp.gmail.com"; // WRONG
```

**Critical config keys:**

- `ai.active_provider` - Current AI provider (gemini/openai/claude)
- `email.use_n8n_flow` - Enable n8n email workflow
- `email.use_supabase` - Enable direct Supabase email
- `ocr.active_provider` - OCR service selection

### 5. Security & RLS

```
❌ NEVER use service_role key in frontend
❌ NEVER bypass RLS policies in application code
❌ NEVER expose API keys in logs or client code
✅ Frontend ONLY uses anon key from VITE_SUPABASE_ANON_KEY
✅ Use DOMPurify.sanitize() for ANY user-generated HTML
```

### 6. UI Standards - Vercel Design Compliance (MANDATORY)

```
❌ NEVER create list views without filter & bulk operations
❌ NEVER skip protection rules (active/default items cannot be deleted)
✅ ALWAYS implement Pattern 8 from docs/design/UI_DESIGN_SYSTEM_VERCEL_STANDARD.md
✅ ALWAYS add: Filters (All/Active/Inactive) + Checkboxes + Bulk Actions
✅ ALWAYS include confirmation dialogs for destructive operations
```

**Required UI Components for ALL List Views:**

1. **Filter Buttons** (Top of list):

   ```tsx
   // 3-state filter: All / Active / Inactive
   <Button variant={filterType === 'all' ? 'default' : 'outline'}>
     All ({totalCount})
   </Button>
   <Button variant={filterType === 'active' ? 'default' : 'outline'}>
     Active ({activeCount})
   </Button>
   <Button variant={filterType === 'inactive' ? 'default' : 'outline'}>
     Inactive ({inactiveCount})
   </Button>
   ```

2. **Bulk Selection Toolbar**:

   ```tsx
   // Select all checkbox with status
   <input
     type="checkbox"
     checked={selectedIds.size === filteredItems.length}
     onChange={handleSelectAll}
     aria-label="Chọn tất cả"
   />
   <span>
     {selectedIds.size > 0
       ? `Đã chọn ${selectedIds.size} / ${filteredItems.length}`
       : 'Chọn tất cả'}
   </span>
   ```

3. **Bulk Action Buttons** (Only show when items selected):

   ```tsx
   {
     selectedIds.size > 0 && (
       <>
         <Button onClick={() => handleBulkEnable(true)}>
           <CheckCircle className="h-4 w-4 mr-2" />
           Bật {selectedIds.size} mục
         </Button>
         <Button onClick={() => handleBulkEnable(false)}>
           <XCircle className="h-4 w-4 mr-2" />
           Tắt {selectedIds.size} mục
         </Button>
         <Button onClick={handleBulkDelete} variant="destructive">
           <Trash2 className="h-4 w-4 mr-2" />
           Xóa {selectedIds.size} mục
         </Button>
       </>
     );
   }
   ```

4. **Individual Item Checkboxes** (Each list item):

   ```tsx
   <input
     type="checkbox"
     checked={selectedIds.has(item.id)}
     onChange={() => handleSelectToggle(item.id)}
     disabled={isProtected(item)} // Active/default items
     className={isProtected(item) ? "opacity-50 cursor-not-allowed" : ""}
     aria-label={`Select ${item.name}`}
   />
   ```

5. **Protection Logic** (MANDATORY):

   ```typescript
   // Disable checkbox for protected items
   const isProtected = (item) => item.isActive || item.isDefault;

   // Block deletion of protected items
   const handleBulkDelete = async () => {
     const hasProtected = Array.from(selectedIds).some((id) => isProtected(id));
     if (hasProtected) {
       toast.error("Không thể xóa items được bảo vệ");
       return;
     }
     // ... proceed with deletion
   };
   ```

6. **Batch Error Handling** (REQUIRED):

   ```typescript
   let successCount = 0;
   let errorCount = 0;

   for (const id of selectedIds) {
     try {
       await deleteItem(id);
       successCount++;
     } catch (error) {
       errorCount++;
       console.error(`Failed to delete ${id}:`, error);
     }
   }

   if (successCount > 0) toast.success(`Đã xóa ${successCount} item(s)`);
   if (errorCount > 0) toast.error(`Lỗi khi xóa ${errorCount} item(s)`);
   ```

7. **Touch-Friendly Sizing**:
   ```tsx
   // Minimum touch target: 44px mobile / 40px desktop
   className = "min-h-[44px] md:min-h-[40px]";
   ```

**Examples to Reference:**

- ✅ `src/components/ai-config/AIProviderStatusInline.tsx` - Full implementation
- ✅ `src/components/ocr-config/OCRProviderStatusInline.tsx` - Full implementation
- ✅ `src/components/OCRProviderList.tsx` - Bulk operations reference
- 📖 `docs/design/UI_DESIGN_SYSTEM_VERCEL_STANDARD.md` - Complete pattern spec

**Checklist for New List Views:**

- [ ] Filter buttons (All/Active/Inactive) with counts
- [ ] Select All checkbox + status text
- [ ] Individual checkboxes per item
- [ ] Bulk action buttons (show only when selected)
- [ ] Protected items disabled (active/default)
- [ ] Confirmation dialog for destructive actions
- [ ] Detailed success/error feedback
- [ ] Clear selection after bulk operation
- [ ] Empty state for filtered results
- [ ] Touch-friendly button sizes (44px/40px)

## 🛠️ Developer Workflows

### Essential Commands (PowerShell)

```powershell
# Frontend development
npm run dev                    # Start dev server (localhost:8080 per vite.config.ts)

# Backend email server
cd server; npm run dev         # Start Nodemailer server (localhost:3001)

# Database operations
npx supabase db push           # Push migrations to remote
npx supabase db pull           # Pull latest schema
npx supabase db reset          # Reset database (CAUTION)

# Code quality
npm run lint                   # ESLint check
npm run typecheck             # TypeScript check
npm run build                 # Production build (vite build --mode production)
npm run build:dev             # Development build

# Cleanup automation (NEW - see docs/CLEANUP_AUTOMATION_GUIDE.md)
gh workflow run cleanup-before-oct15.yml    # Delete old GitHub Actions runs
gh run watch                                # Monitor workflow progress
vercel ls                                   # List Vercel deployments
vercel rm <deployment-id> --yes             # Delete Vercel deployment
```

### Database Migration Pattern

```powershell
# Create new migration
npx supabase migration new descriptive_name

# Structure your migration with comments
-- Migration: descriptive_name
-- Purpose: What and why
-- Tables affected: list_tables

-- Step 1: Create/modify table
CREATE TABLE IF NOT EXISTS ...

-- Step 2: Add RLS policies
ALTER TABLE ... ENABLE ROW LEVEL SECURITY;

-- Step 3: Create indexes
CREATE INDEX IF NOT EXISTS ...
```

**Migration conventions:**

- Always use `IF NOT EXISTS` / `IF EXISTS` for idempotency
- Include rollback comments at bottom
- Test migrations on dev before pushing to prod
- Migrations are in `supabase/migrations/` with timestamp prefix

### Testing Real Email System

```powershell
# 1. Setup Gmail App Password (https://myaccount.google.com/apppasswords)
# 2. Update .env in root with GMAIL_APP_PASSWORD
# 3. Start both servers:
#    Terminal 1: npm run dev (frontend on localhost:8080)
#    Terminal 2: cd server; npm run dev (backend on localhost:3001)
# 4. Navigate to /email-demo route
# 5. Configure DIRECT SMTP in Email Settings
# Note: API routes auto-proxy from /api/* to localhost:3001 (see vite.config.ts)
```

## 📁 Project-Specific Patterns

### Import Order Convention

```typescript
// 1. External libraries
import React from "react";
import { useQuery } from "@tanstack/react-query";

// 2. Internal aliases (@/*)
import { Button } from "@/components/ui/button";
import { candidateService } from "@/services/candidateService";

// 3. Relative imports
import "./styles.css";
```

### Component Structure Pattern

```tsx
export default function MyComponent({ prop1, prop2 }: MyProps) {
  // 1. Hooks at top (useState, useQuery, custom hooks)
  const [state, setState] = useState();
  const { data } = useQuery(...);

  // 2. Event handlers (with error handling)
  const handleAction = async () => {
    try {
      const result = await service.operation();
      if (!result.success) {
        toast({ title: "Error", description: result.error });
        return;
      }
      // Handle success
    } catch (error) {
      logger.error('Operation failed', { error });
    }
  };

  // 3. Early returns for loading/error states
  if (isLoading) return <LoadingSpinner />;

  // 4. Main render
  return <div>...</div>;
}
```

### Error Handling Pattern

```typescript
// Services return ServiceResult<T>
interface ServiceResult<T> {
  success: boolean;
  data?: T;
  error?: string;
  metadata?: { duration: number; timestamp: string };
}

// ALWAYS check success before using data
const result = await myService.operation();
if (!result.success) {
  toast({
    title: "Operation Failed",
    description: result.error || "Unknown error",
    variant: "destructive",
  });
  return;
}
// Now safely use result.data
```

### Email Template Safety (HR CRITICAL)

```
❌ NEVER change default interview/accept/reject plaintext templates
❌ NEVER alter HR email wording without explicit permission
✅ ONLY produce HTML variations through explicit edit flow
✅ Changes must be opt-in and reversible
```

**Why**: HR email templates are legally sensitive and user-tested. Breaking them affects real hiring processes.

## 🔌 Integration Points

### AI Provider System

- **Service**: `src/services/aiProviderService.ts`
- **Config UI**: `/system-admin` → AI/ML tab
- **Usage**: Services auto-use active provider from `app_config.ai.active_provider`
- **Fallback**: System degrades gracefully if AI unavailable

### Email Automation Flow

```
Status Change → Check auto-send config → Load template from DB →
Merge variables → (Optional: AI enhance) → Send via configured method (n8n/Supabase) →
Log to email_logs
```

**Key files:**

- `src/services/emailFlowConfigService.ts` - Email routing config
- `src/services/enhancedEmailTemplateService.ts` - Template processing
- `src/services/aiEmailContentGenerator.ts` - AI content generation

### Import/Export System

- **Generic Engine**: `src/services/genericImportEngine.ts`
- **16 CSV Templates**: Map to 3 tables via `category`/`resource_type`/`contract_type` fields
- **UI Components**: `src/components/ImportExport/`
- **Pattern**: Always validate → preview → confirm → batch insert (100 records/chunk)

### CV Import System (Critical for Bug Fixes)

**File**: `src/components/ImportCandidatesDialog.tsx` (1653 lines)
**Extraction Chain** (lines 500-800):

```typescript
if (aiMode && isAIAvailable) {
  // 1. AI Prompt-Based Extractor (NEW - uses database prompts)
  const extractor = getAIPromptExtractor();
  await extractor.initialize(); // Loads prompts from app_config
  aiExtractedData = await extractor.extractCandidateDataCompat(rawText);

  // FALLBACK 1: Old AIDocumentService
  // FALLBACK 2: Smart regex (name detection logic)
} else {
  // 2. LanguageSpecificCVExtractor (Basic OCR, no AI)
  const result = await LanguageSpecificCVExtractor.extractCV(rawText, fileName);

  // FALLBACK: Smart regex with name detection (2-5 capitalized words)
}
```

**Key Services:**

- `aiPromptBasedExtractor.ts` - Database-driven AI extraction
- `aiDocumentService.ts` - Legacy AI extraction (Gemini)
- `languageSpecificCVExtractor.ts` - Non-AI OCR parsing
- `vietnameseCVExtractor.ts` - Vietnamese-specific patterns (1400+ lines)
- `pdfImportFix.ts` - PDF validation and sanitization

**Common Issues:**

- **Wrong data extracted**: Check extraction priority (AI > OCR > Regex)
- **Missing fields**: AI prompts may be outdated in `app_config` table
- **Name detection fails**: Smart regex looks for 2-5 capitalized words < 50 chars
- **Language mismatch**: Uses `languageDetectionService.ts` for VN/EN detection

## 📚 Documentation Structure

**Must-read for specific tasks:**

- `docs/CLAUDE_CODE_RULES.md` - Comprehensive development rules (read first!)
- `docs/CODE_CONVENTIONS.md` - Naming, TypeScript, React patterns
- `docs/ARCHITECTURE.md` - System architecture deep-dive
- `docs/DATABASE.md` - Complete database schema + 16 CSV template mappings
- `docs/EMAIL_AUTOMATION_SYSTEM.md` - Email system architecture
- `docs/AI_MULTI_PROVIDER_SYSTEM.md` - AI provider configuration
- `docs/CLEANUP_AUTOMATION_GUIDE.md` - ✨ **NEW**: Repository cleanup automation (Vercel, GitHub Actions, builds)

## 🔍 Quick Discovery Patterns

### Finding Existing Implementations

```typescript
// Before creating new service/component:
// 1. Semantic search
"search for candidate CRUD operations"

// 2. Grep for patterns
grep "extends BaseService" in src/services/**/*.ts

// 3. Check docs
read docs/CODEBASE_REVIEW.md
```

### Project File Organization

- **50+ services** in `src/services/` - check before creating new ones
- **100+ migrations** in `supabase/migrations/` - timestamped, chronological order
- **Component groups**: `ui/` (shadcn base), `dashboard/`, `candidates/`, `ImportExport/`, `email/`, `voting/`
- **Multiple service categories**: `core/`, `voting/`, `refactored/` subdirectories + 40+ root-level services

### Understanding Data Flow

```
UI Component → Service (extends BaseService) →
Supabase Client (RLS enforced) → PostgreSQL
```

**Example**: Candidate creation

1. `CandidateManagement.tsx` calls `candidateService.create()`
2. `candidateService.ts` extends BaseService, wraps operation
3. Service uses `supabase.from('candidates').insert()`
4. RLS policies check user permissions
5. Trigger `fn_candidate_status_webhook()` may fire
6. Result wrapped in ServiceResult format

## ⚡ Performance Guidelines

### React Optimization

- Use `memo()` for expensive list components
- Use `useCallback()` for event handlers passed to children
- Avoid inline object/array creation in render

### Database Optimization

- Use selective queries (only needed columns)
- Paginate large result sets (`.limit(50)`)
- Existing indexes on frequently queried fields (email, status, created_at)

## 🧪 Testing Strategy

- **Manual testing**: Start both servers, test workflows end-to-end
- **Database testing**: Use `supabase db reset` to start clean (caution: deletes data)
- **Email testing**: Use `/email-demo` route with real Gmail SMTP
- **AI testing**: System Admin → AI/ML tab → Test button per provider

## 💡 Common Pitfalls to Avoid

1. **Don't create duplicate services** - Grep first, 50+ services already exist (aiDocumentService, candidateService, emailTemplateService, etc.)
2. **Don't ignore existing docs** - `docs/` has extensive guides (20+ markdown files)
3. **Don't hardcode configs** - Use `configService` or `app_config` table
4. **Don't break email templates** - HR-critical, changes require approval
5. **Don't assume database schema** - Check `supabase/migrations/` for truth (100+ migration files)
6. **Don't bypass BaseService** - All services must extend it (13 services already do)
7. **Don't log sensitive data** - Never log API keys, passwords, or PII
8. **Don't use service_role in frontend** - Only `anon` key from `VITE_SUPABASE_ANON_KEY`
9. **Don't skip validation** - Use `BaseService.validateRequired()` and `validateSchema()`
10. **Port conflicts** - Frontend on 8080 (not 5173), backend on 3001, proxy configured in vite.config.ts

## 🎓 Learning Resources

### Code Examples to Study

- **BaseService implementation**: `src/services/core/BaseService.ts` - error handling, logging, validation patterns
- **Multi-provider AI**: `src/services/aiProviderService.ts` - provider switching, fallback logic
- **Config-driven import**: `src/services/genericImportEngine.ts` + `importConfigService.ts` - zero hardcoding pattern
- **Email automation**: `src/components/SmartEmailComposer.tsx` + `enhancedEmailTemplateService.ts` - dual sending system
- **Service with BaseService**: `src/services/appConfigService.ts` - full CRUD with execute() pattern

### Architecture Patterns

- **Service Layer**: Every database operation goes through a service (no direct supabase calls in components)
- **Config Table**: `app_config` stores: AI settings, email configs, import mappings, OCR settings (hierarchical keys)
- **Result Pattern**: All service methods return `ServiceResult<T>` with `success`, `data`, `error`, `metadata`
- **Singleton Services**: Export single instance per service (`export const serviceName = new ServiceClass()`)
- **RLS Policies**: Every table has granular policies (view/insert/update/delete) for authenticated/admin roles

## 🆘 When Stuck

1. **Check docs first**: `docs/CLAUDE_CODE_RULES.md` has detailed troubleshooting
2. **Search codebase**: Likely solved elsewhere already
3. **Verify migrations**: Database state may differ from assumptions
4. **Ask user**: If requirements unclear, ASK before implementing
5. **Read error logs**: BaseService provides detailed error context

---

**Last Updated**: 2025-10-16  
**Project Version**: 1.0.1  
**Node Version**: 20.x required
