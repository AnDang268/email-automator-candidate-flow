# 🔄 OCR System Migration Guide

## Overview

This guide documents the migration from the old `app_config` based OCR system to the new dedicated OCR tables system, providing backward compatibility and enhanced features.

## Migration Summary

### What Changed

**OLD SYSTEM (app_config):**
- OCR providers stored in single `app_config` table with key `'ocr'`
- Limited configuration options
- Manual credential management
- Basic statistics tracking
- Single instance per provider

**NEW SYSTEM (dedicated tables):**
- Two dedicated tables: `ocr_provider_configs` and `ocr_instance_configs`
- UI-driven provider and instance management
- Secure credential storage (separated from config)
- Advanced statistics and monitoring
- Multiple instances per provider
- AI integration support
- Registry pattern (no hardcoded switch-case)

### Backward Compatibility

The system maintains **100% backward compatibility** through `OCRConfigCompatibilityService`:

- Existing components continue to work without changes
- Automatically detects which system to use (new → old fallback)
- Provides seamless transition during migration period
- Old API interfaces remain unchanged

## Migration Steps

### 1. Database Migration

Run the migration to create new tables and transfer existing data:

```bash
# Create new OCR tables
npx supabase db push
```

This will:
- Create `ocr_provider_configs` table with 4 default providers
- Create `ocr_instance_configs` table for user instances  
- Migrate existing `app_config.ocr` data to new tables
- Backup original config as `ocr_backup_YYYY_MM_DD_HH24_MI_SS`
- Disable original config by renaming to `ocr_legacy_disabled`

### 2. Verify Migration

1. Visit `/ocr-providers` → Migration Status tab
2. Check that instances appear in "New System"
3. Verify providers are migrated correctly
4. Test OCR functionality with `/ocr-test`

### 3. Optional: Configure New Features

After migration, you can:
- Add multiple instances per provider
- Configure AI analysis settings per instance
- Set different credentials for different environments
- Monitor usage statistics

## Files Modified

### New Files Created

| File | Purpose |
|------|---------|
| `src/services/dynamicOCRConfigService.ts` | New database-driven OCR config management |
| `src/services/enhancedDynamicOCRService.ts` | Enhanced OCR service with AI integration |
| `src/services/ocrConfigCompatibilityService.ts` | Backward compatibility bridge |
| `src/services/core/OCRHandlerRegistry.ts` | Registry pattern for OCR handlers |
| `src/services/ocr/handlers/OCRProviderHandlers.ts` | Individual OCR provider handlers |
| `src/components/OCRProviderManagement.tsx` | Full UI for OCR management |
| `src/components/OCRTestComponent.tsx` | OCR testing interface |
| `src/components/OCRMigrationStatus.tsx` | Migration status and instructions |
| `supabase/migrations/20251028000000_create_ocr_provider_config_system.sql` | Database schema |
| `supabase/migrations/20251028000001_seed_default_ocr_providers.sql` | Default provider data |
| `supabase/migrations/20251028000002_migrate_ocr_from_app_config.sql` | Data migration |

### Files Modified

| File | Changes Made |
|------|-------------|
| `src/services/dynamicOCRService.ts` | Updated to use compatibility service |
| `src/components/OCRConfigManagerSimple.tsx` | Updated to use compatibility service |
| `src/components/OCRProviderList.tsx` | Updated to use compatibility service |
| `src/components/OperaStyleSidebar.tsx` | Added OCR management menu items |
| `src/App.tsx` | Added routes for OCR management and testing |

## Database Schema

### New Tables

#### `ocr_provider_configs`
```sql
- id (uuid, primary key)
- provider_id (text, unique) -- 'tesseract', 'compdf', etc.
- display_name (text) -- "Tesseract OCR (Free)"
- description (text)
- handler_class (text) -- "TesseractHandler"
- required_fields (text[]) -- ["api_key"]
- config_schema (jsonb) -- JSON schema for validation
- default_config (jsonb) -- Default configuration
- enabled (boolean)
- is_default (boolean)
- priority (integer)
- supported_formats (text[])
- max_file_size_mb (integer)
- pricing_model (text) -- 'free', 'paid', 'freemium'
- supports_ai_analysis (boolean)
- Statistics: total_requests, successful_requests, etc.
```

#### `ocr_instance_configs`
```sql
- id (uuid, primary key)
- provider_config_id (uuid, foreign key)
- instance_name (text) -- "CompDF Production"
- instance_description (text)
- config_data (jsonb) -- Provider-specific config
- credentials (jsonb) -- API keys, secrets (encrypted)
- enabled (boolean)
- is_default (boolean)
- priority (integer)
- AI settings: use_ai_analysis, ai_provider, ai_model
- Statistics: total_requests, successful_requests, etc.
```

## API Compatibility

### Existing Code Works Unchanged

```typescript
// This continues to work exactly the same
import { ocrAppConfigService } from '@/services/ocrAppConfigService';

const providers = await ocrAppConfigService.getProviders();
await ocrAppConfigService.toggleProvider('tesseract', true);
await ocrAppConfigService.setDefaultProvider('compdf');
```

### New Enhanced API Available

```typescript
// New enhanced API for advanced features
import { DynamicOCRConfigService } from '@/services/dynamicOCRConfigService';
import { EnhancedDynamicOCRService } from '@/services/enhancedDynamicOCRService';

// Get user's OCR instances
const instances = await DynamicOCRConfigService.getUserInstanceConfigs();

// Perform OCR with AI analysis
const result = await EnhancedDynamicOCRService.performOCR(file, true);
```

## Registry Pattern Benefits

The new system uses a **Registry Pattern** instead of hardcoded switch-case statements:

### OLD (Hardcoded)
```typescript
switch (provider.id) {
  case 'tesseract':
    return await useTesseract(file, config);
  case 'compdf': 
    return await useCompDF(file, config);
  // ... hardcoded cases
}
```

### NEW (Dynamic Registry)
```typescript
// Handlers auto-register on import
import './ocr/handlers/OCRProviderHandlers';

// Dynamic execution
return await OCRHandlerRegistry.execute(providerId, file, config);
```

**Benefits:**
- No hardcoding required
- Easy to add new providers
- Clean separation of concerns
- Automatic handler registration

## Pre-configured Providers

The migration includes these ready-to-use providers:

1. **Tesseract.js** (Free, client-side)
   - No API keys required
   - Good for basic OCR needs
   - Supports multiple languages

2. **CompDF API** (Paid, high quality)
   - Pre-configured with provided credentials
   - High accuracy for documents
   - Professional features

3. **OCR.space API** (Freemium)
   - Free tier available (25k requests/month)
   - Good Vietnamese support
   - Requires API key

4. **Google Cloud Vision** (Paid, premium)
   - Highest accuracy
   - Advanced features
   - Requires Google API key

## Testing Your Migration

### Manual Testing Steps

1. **Visit OCR Management**: http://localhost:8081/ocr-providers
   - Check Migration Status tab
   - Verify instances are migrated
   - Review provider configurations

2. **Test OCR Processing**: http://localhost:8081/ocr-test
   - Upload a test document
   - Try "Test Full OCR Workflow"
   - Test individual instances

3. **Verify Backward Compatibility**
   - Check existing CV import still works
   - Verify document processing features
   - Test OCR config components

### Automated Tests

The system includes built-in testing:
- Instance connectivity tests
- Provider capability validation
- AI integration verification
- Statistics tracking validation

## Troubleshooting

### Common Issues

**1. Migration Not Working**
- Check database connection
- Verify Supabase permissions
- Run: `npx supabase db reset` (CAUTION: deletes data)

**2. OCR Processing Fails**
- Check provider credentials
- Verify API key validity
- Test individual instances
- Check error logs in Migration Status

**3. Old System Still Active**
- Migration may not have completed
- Check `app_config` table for `ocr_legacy_disabled` key
- Manually run migration SQL if needed

**4. Performance Issues**
- Check file sizes (max 10MB recommended)
- Verify provider rate limits
- Monitor processing statistics

### Debug Information

Check the Migration Status tab for:
- System status (Old vs New)
- Instance counts
- Provider availability
- Error messages
- Recommended actions

## Rollback Plan

If needed, you can rollback to the old system:

1. **Restore app_config entry:**
```sql
UPDATE app_config 
SET config_key = 'ocr', 
    description = 'OCR provider configurations (restored)'
WHERE config_key = 'ocr_legacy_disabled';
```

2. **Disable new system** (temporarily):
```sql
UPDATE ocr_instance_configs SET enabled = false;
```

3. **Update code** to use `OCRConfigAppService` directly again

## Future Enhancements

The new system enables future features:
- Provider marketplace
- Custom OCR handlers
- Advanced AI integrations
- Usage analytics dashboard
- Multi-tenant configurations
- Automated failover systems

## Support

For issues:
1. Check Migration Status tab first
2. Review server logs for errors
3. Test individual components
4. Verify database migrations completed
5. Check API key validity

---

**Migration Date**: 2025-10-28  
**Compatibility**: Backward compatible  
**Status**: Production ready  
**Rollback**: Available if needed