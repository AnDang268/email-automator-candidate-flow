# CV Import and AI Provider Management Fixes

## Overview
This document describes the fixes implemented to address CV import data accuracy issues and the addition of CRUD functionality for AI provider management.

## Issues Addressed

### 1. CV Import Data Accuracy (FIXED)
**Problem**: CV import was storing data incorrectly, with candidate details missing or wrong.

**Root Cause**: 
- Schema mismatch between code and database
- Fields like `linkedin_url`, `gender`, `source` were being inserted into wrong tables
- Profile fields like `address`, `extraction_method`, `data_quality_score` didn't exist in database
- Education and language skills data types were incorrect (string vs JSONB)

**Solution Implemented**:
- Fixed `enhancedCVSolution.ts` `storeEnhancedCV()` method to correctly map fields:
  - **candidates table**: `full_name`, `email`, `phone`, `cv_url`, `linkedin_url`, `gender`, `source`
  - **candidate_profiles table**: `experience_years`, `skills` (TEXT), `education` (JSONB array), `language_skills` (JSONB object)
- Added `getDefaultImportSource()` helper to get default source from candidate_sources table
- Fixed education data conversion from string to JSONB array format
- Removed non-existent fields from database insert operations

**Files Modified**:
- `src/services/enhancedCVSolution.ts`

### 2. AI Provider CRUD Management (NEW FEATURE)
**Problem**: No user interface to manage AI providers (add, edit, delete AI configurations).

**Solution Implemented**:
- Added complete CRUD methods to `AIConfigService`:
  - `saveProvidersList()` - Save entire provider list
  - `setActiveProvider()` - Set which provider is currently active
  - `addProvider()` - Add new AI provider
  - `updateProvider()` - Update existing provider
  - `deleteProvider()` - Remove provider (also clears active if deleting active provider)

- Created `AIProviderManagement` component with full UI:
  - Table view showing all providers with status
  - Add new provider dialog with validation
  - Edit provider dialog
  - Delete confirmation dialog
  - Set active provider button
  - Support for Google Gemini, OpenAI, and Anthropic providers

- Integrated into `AppConfigPage`:
  - Button appears when AI category is selected
  - Opens provider management dialog
  - Seamless integration with existing configuration management

**Files Modified**:
- `src/services/aiConfigService.ts` - Added CRUD methods
- `src/components/AIProviderManagement.tsx` - New component
- `src/pages/Admin/AppConfigPage.tsx` - Integration

### 3. Candidate Detail Display (ENHANCED)
**Problem**: Skills information from imported CVs was not displayed in candidate detail dialog.

**Solution**:
- Added skills section to `CandidateDetailDialog` to display imported skills text
- Section appears after language skills and before end of profile tab
- Displays skills in formatted card with proper whitespace handling

**Files Modified**:
- `src/components/CandidateDetailDialog.tsx`

## Database Schema Reference

### candidates table
```sql
- id UUID (PK)
- full_name TEXT
- email TEXT (UNIQUE)
- phone TEXT
- cv_url TEXT
- linkedin_url TEXT
- gender TEXT
- source TEXT
- created_at TIMESTAMP
- updated_at TIMESTAMP
```

### candidate_profiles table
```sql
- candidate_id UUID (PK, FK to candidates)
- birthday DATE
- marital_status VARCHAR
- nationality VARCHAR
- salary_expectation_low NUMERIC
- salary_expectation_high NUMERIC
- experience_years INTEGER
- career_level VARCHAR
- job_type VARCHAR
- preferred_location VARCHAR
- preferred_industries TEXT
- career_objectives TEXT
- language_skills JSONB
- certs JSONB
- education JSONB
- skills TEXT (from migration 20250201000004)
- cv_summary TEXT
- current_position TEXT
- current_company TEXT
- availability_date DATE
- work_history JSONB
- technical_skills JSONB
- soft_skills JSONB
- achievements TEXT
- professional_references JSONB
- created_at TIMESTAMP
- updated_at TIMESTAMP
```

## Usage

### Using Fixed CV Import
The `IntegratedCVService` now correctly stores CV data:

```typescript
import { IntegratedCVService } from '@/services/integratedCVService';

// Import single CV
const result = await IntegratedCVService.importSingleCV(file);
if (result.success) {
  console.log('CV imported:', result.candidateId);
}

// Import multiple CVs
const batchResult = await IntegratedCVService.importBatchCVs(files);
console.log(`Success: ${batchResult.success}, Failed: ${batchResult.failed}`);
```

### Managing AI Providers
Navigate to **System Admin → Application Configuration → AI/ML Providers** and click **"Quản lý AI Providers"** button.

Or use programmatically:

```typescript
import { AIConfigService } from '@/services/aiConfigService';

// Add new provider
await AIConfigService.addProvider({
  id: 'openai-gpt4',
  name: 'OpenAI GPT-4',
  provider: 'openai',
  model: 'gpt-4',
  apiKey: 'sk-...',
  enabled: true
});

// Update provider
await AIConfigService.updateProvider('openai-gpt4', {
  model: 'gpt-4-turbo'
});

// Set as active
await AIConfigService.setActiveProvider('openai-gpt4');

// Delete provider
await AIConfigService.deleteProvider('old-provider');
```

## Testing Checklist

### CV Import
- [ ] Import a Vietnamese CV with full details
- [ ] Verify candidate basic info (name, email, phone) is stored correctly
- [ ] Verify linkedin_url, gender, source are in candidates table
- [ ] Check candidate_profiles has experience_years and skills
- [ ] Verify education data is stored as JSONB array
- [ ] Check language_skills is stored as JSONB object
- [ ] Open candidate detail dialog and verify all fields display correctly
- [ ] Confirm skills section appears and shows imported skills

### AI Provider Management
- [ ] Open AI Provider Management from AppConfigPage
- [ ] Add a new AI provider (test validation)
- [ ] Edit an existing provider
- [ ] Set a provider as active (verify badge updates)
- [ ] Delete a provider (test confirmation dialog)
- [ ] Verify deletion of active provider clears active status

## Known Limitations

1. **ImportCandidatesDialog Not Updated**: The `ImportCandidatesDialog` component still uses its own import logic instead of `IntegratedCVService`. This should be unified in a future update for consistency.

2. **Education Data Format**: Currently stores education as simple JSONB array with `description` field. Could be enhanced to support structured education entries with degree, major, university, and date fields.

3. **Skills Parsing**: Skills are stored as TEXT field. Consider migrating to JSONB for better querying and filtering capabilities.

## Future Enhancements

1. **Unified Import Path**: Update `ImportCandidatesDialog` to use `IntegratedCVService` for all CV imports
2. **Advanced Skills Management**: Support structured skills with proficiency levels
3. **AI Provider Testing**: Add "Test Connection" button to verify API keys before saving
4. **Provider Analytics**: Track usage statistics per AI provider
5. **Batch Provider Operations**: Support importing/exporting provider configurations

## Rollback Instructions

If these changes cause issues, you can rollback by:

1. Revert the commits:
   ```bash
   git revert <commit-hash>
   ```

2. The database schema is unchanged, so no database rollback needed.

3. Old import logic in `ImportCandidatesDialog` still works independently.

## Support

For issues or questions about these fixes:
1. Check database schema matches migrations
2. Verify RLS policies allow authenticated users to insert candidates and profiles
3. Check browser console for detailed error messages
4. Review commit history for detailed changes

---
**Last Updated**: 2025-10-15
**Author**: GitHub Copilot Agent
**Version**: 1.0.0
