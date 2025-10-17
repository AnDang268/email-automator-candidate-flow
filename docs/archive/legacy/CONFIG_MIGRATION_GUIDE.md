# 📊 Configuration Migration Guide

## 🎯 Overview

Migration từ các bảng config riêng biệt (`email_configs`, `webhook_config`) sang hệ thống thống nhất `app_config` để:

- ✅ Quản lý tập trung tất cả configurations
- ✅ Hỗ trợ encryption cho sensitive data  
- ✅ Phân loại theo category
- ✅ Backward compatibility
- ✅ Zero downtime migration

## 📋 Migration Process

### BƯỚC 1: Chạy Migration Script

```sql
-- Copy content từ file supabase/complete_config_migration.sql
-- Paste vào Supabase Dashboard > SQL Editor
-- Click Execute
```

**Script này sẽ:**
- Tạo backup tables tự động
- Migrate dữ liệu từ `email_configs` → `app_config`
- Migrate dữ liệu từ `webhook_config` → `app_config`  
- Thêm Supabase configurations
- Tạo helper functions cho backward compatibility
- Tạo views cho compatibility

### BƯỚC 2: Verification

Chạy script kiểm tra:

```javascript
node check_db.js
```

**Kết quả mong đợi:**
```
Email configs: 1+
Webhook configs: 1+ 
Supabase configs: 3+
UI configs: 2+
Excel configs: 1+
```

### BƯỚC 3: Update Application Code

Replace existing services với unified `configService`:

```typescript
// OLD - Multiple services
import { emailConfigService } from '@/services/emailConfigService';
import { webhookConfig } from '@/services/webhookService';

// NEW - Unified service  
import { configService } from '@/services/configService';

// Usage examples:
const emailConfig = await configService.getEmailConfig('N8N Webhook (Default)');
const webhookConfig = await configService.getWebhookConfig('n8n_hr_automation');
const supabaseUrl = await configService.getConfig('supabase.url');
```

### BƯỚC 4: Testing

Test các functionalities quan trọng:

1. **Email sending** - Verify email configs hoạt động
2. **Webhook calls** - Verify webhook configs hoạt động  
3. **Supabase connection** - Verify database connection
4. **UI settings** - Verify sidebar, excel configs

### BƯỚC 5: Cleanup (Sau 30 ngày)

```sql
-- Chạy trong Supabase SQL Editor sau khi test đầy đủ
-- Copy content từ supabase/cleanup_old_tables.sql
```

## 🗃️ New Table Structure

### `app_config` Table

```sql
CREATE TABLE public.app_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key VARCHAR(255) NOT NULL UNIQUE,           -- 'email.smtp.host', 'webhook.n8n.url'
  value TEXT,                                 -- Plain text values
  encrypted_value TEXT,                       -- Sensitive values (passwords, keys)
  description TEXT,                           -- Human readable description
  category VARCHAR(100) DEFAULT 'general',    -- ui, email, webhook, supabase, etc.
  data_type VARCHAR(50) DEFAULT 'string',     -- string, number, boolean, json
  is_encrypted BOOLEAN DEFAULT false,         -- Is value encrypted?
  is_public BOOLEAN DEFAULT false,            -- Can be read client-side?
  is_active BOOLEAN DEFAULT true,             -- Is configuration active?
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  created_by UUID REFERENCES auth.users(id),
  updated_by UUID REFERENCES auth.users(id)
);
```

### Configuration Categories

| Category | Description | Examples |
|----------|-------------|----------|
| `ui` | User interface settings | sidebar.width, theme |
| `email` | Email configurations | SMTP settings, credentials |
| `webhook` | Webhook endpoints | URLs, secret keys |  
| `supabase` | Database settings | URLs, keys, connection params |
| `excel` | Excel processing | auto_size_columns, formats |
| `security` | Security settings | encryption keys, tokens |

## 🔧 Helper Functions

### Database Functions (Auto-created)

```sql
-- Get email config as JSON
SELECT public.get_email_config('N8N Webhook (Default)');

-- Get webhook config as JSON  
SELECT public.get_webhook_config('n8n_hr_automation');

-- Get any config value
SELECT public.get_config('supabase.url', 'default_value');
```

### Application Service

```typescript
import { configService } from '@/services/configService';

// Basic config access
const value = await configService.getConfig('key', 'default');

// Category-based access
const emailConfigs = await configService.getConfigsByCategory('email');

// Specialized getters (backward compatible)
const emailConfig = await configService.getEmailConfig('configName');
const webhookConfig = await configService.getWebhookConfig('webhookName');

// Public configs (for client-side)
const publicConfigs = await configService.getPublicConfigs();

// Set configuration
await configService.setConfig('new.key', 'value', {
  category: 'general',
  description: 'New configuration',
  is_public: false
});
```

## 📊 Migration Mapping

### Email Configs → app_config

| Old Field | New Key | Category | Encrypted |
|-----------|---------|----------|-----------|
| `config_name` | `email.config.{name}` | `email` | No |
| `smtp_password` | `email.config.{name}.password` | `email` | Yes |
| Other fields | Stored as JSON in value field | `email` | No |

### Webhook Config → app_config  

| Old Field | New Key | Category | Encrypted |
|-----------|---------|----------|-----------|
| `url` | `webhook.{name}.url` | `webhook` | No |
| `secret_key` | `webhook.{name}.secret_key` | `webhook` | Yes |

### Supabase Config (New)

| Key | Description | Public |
|-----|-------------|---------|
| `supabase.url` | Project URL | Yes |
| `supabase.anon_key` | Anonymous key | Yes |  
| `supabase.project_ref` | Project reference | Yes |

## 🛡️ Security Features

### Encryption Support
- Sensitive values stored in `encrypted_value` field
- Marked with `is_encrypted = true`
- Passwords, API keys, secrets are encrypted

### Access Control
- `is_public = false` → Server-side only
- `is_public = true` → Can be accessed client-side
- Row Level Security (RLS) policies apply

## 🔄 Backward Compatibility

### Existing Code Support
- Helper functions maintain old API
- Views provide old table structure
- Gradual migration possible
- No breaking changes

### Migration Safety
- Automatic backups created
- Rollback functions available
- Tables renamed, not dropped
- 30-day grace period

## 🧪 Testing Checklist

- [ ] Migration script executes without errors
- [ ] All old configs migrated successfully  
- [ ] Email sending functionality works
- [ ] Webhook calls work correctly
- [ ] Supabase connection stable
- [ ] UI settings preserved
- [ ] No application errors in logs
- [ ] Performance unchanged

## 🚨 Rollback Plan

Nếu có vấn đề:

```sql
-- Emergency rollback email configs
SELECT public.rollback_email_configs();

-- Emergency rollback webhook configs  
SELECT public.rollback_webhook_configs();
```

## 📚 API Reference

### ConfigService Methods

```typescript
// Get single value
getConfig(key: string, defaultValue?: string): Promise<string | null>

// Get by category
getConfigsByCategory(category: string): Promise<ConfigValue[]>

// Get public configs
getPublicConfigs(): Promise<Record<string, string>>

// Set config
setConfig(key: string, value: string, options?: ConfigOptions): Promise<boolean>

// Specialized getters
getEmailConfig(name: string): Promise<EmailConfig | null>
getWebhookConfig(name: string): Promise<WebhookConfig | null>
getSupabaseConfig(): Promise<SupabaseConfig>

// Management
deleteConfig(key: string): Promise<boolean>
needsMigration(): Promise<boolean>
```

## 📞 Support

Nếu gặp vấn đề trong quá trình migration:

1. Check logs trong Supabase Dashboard
2. Verify backup tables exist
3. Use rollback functions if needed
4. Test step by step

**Migration hoàn tất khi:**
- ✅ All configs accessible via new service
- ✅ All functionalities working normally  
- ✅ No errors in application logs
- ✅ Performance remains stable
- ✅ Tests pass completely