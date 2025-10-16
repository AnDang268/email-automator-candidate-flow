# 🤖 Multi-Provider AI System

## Tổng quan

Hệ thống AI đã được nâng cấp từ single-provider (chỉ Gemini) lên multi-provider system hỗ trợ nhiều nhà cung cấp AI khác nhau như **Gemini**, **OpenAI**, và **Claude**.

## 🏗️ Kiến trúc hệ thống

### Database Schema

```sql
-- Cấu hình AI được lưu trong bảng app_config
app_config:
  - ai.active_provider: 'gemini' | 'openai' | 'claude'
  - ai.fallback_enabled: boolean
  
  -- Cấu hình từng provider
  - ai.{provider}.enabled: boolean
  - ai.{provider}.api_key: encrypted_string
  - ai.{provider}.endpoint: string
  - ai.{provider}.model: string
  - ai.{provider}.temperature: number
  - ai.{provider}.max_tokens: number
  - ai.{provider}.timeout_ms: number

-- Theo dõi usage
ai_usage_log:
  - provider, feature, user_id
  - tokens_used, cost_usd, request_duration_ms
  - success, error_message, metadata
```

### Services

1. **AIProviderService** (`/src/services/aiProviderService.ts`)
   - Quản lý multi-provider configurations
   - Provider switching và testing
   - Usage logging và analytics

2. **Legacy AIConfigService** (deprecated)
   - Vẫn hoạt động để backward compatibility
   - Sẽ được migration tự động

## 🎛️ UI Components

### System Admin Interface

**Vị trí**: `/system-admin` → Tab "AI/ML"

**Tính năng**:
- Multi-provider configuration cards
- Provider enable/disable switches  
- API key management với encryption
- Advanced settings (temperature, tokens, timeout)
- Provider testing và switching
- Usage analytics dashboard

### AI Provider Selector

**Component**: `AIProviderSelector`

**Sử dụng**: Header/toolbar để switch nhanh giữa các providers

```tsx
<AIProviderSelector 
  showLabel={true}
  variant="outline"
  onConfigureClick={() => navigate('/system-admin?tab=ai')}
/>
```

### AI Usage Dashboard  

**Component**: `AIUsageDashboard`

**Tính năng**:
- Real-time usage metrics
- Cost tracking per provider
- Performance analytics
- Export usage data to CSV

## 🔧 Migration System

### Automatic Migration

Khi app khởi động, hệ thống tự động:

1. Kiểm tra có legacy config (localStorage)
2. Nếu có và chưa có provider nào enabled → auto-migrate
3. Chuyển legacy Gemini config → database
4. Set Gemini làm active provider

### Manual Migration

```typescript
import { AIMigrationHelper } from '@/utils/aiMigration';

// Check if migration needed
const needsMigration = await AIMigrationHelper.needsMigration();

// Run migration
const result = await AIMigrationHelper.migrateLegacyConfig();

// Get migration status
const status = await AIMigrationHelper.getMigrationStatus();
```

## 📊 Usage Tracking

### Automatic Logging

```typescript
import { useAIProvider } from '@/hooks/useAIProvider';

const { logUsage } = useAIProvider();

// Log AI usage
await logUsage({
  feature: 'smart_composer',
  tokensUsed: 150,
  costUsd: 0.003,
  durationMs: 2500,
  success: true,
  metadata: { model: 'gemini-1.5-flash' }
});
```

### Analytics Dashboard

- **Total requests** và **cost tracking**
- **Success rate** monitoring  
- **Performance metrics** (avg duration)
- **Provider comparison**
- **Feature usage breakdown**

## 🛠️ Cấu hình Providers

### Gemini (Google AI)

```typescript
{
  provider: 'gemini',
  enabled: true,
  apiKey: 'your-gemini-api-key',
  endpoint: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent',
  model: 'gemini-1.5-flash-latest',
  temperature: 0.1,
  maxTokens: 8192,
  timeoutMs: 30000
}
```

**API Key**: [Get from Google AI Studio](https://aistudio.google.com/app/apikey)

### OpenAI  

```typescript
{
  provider: 'openai', 
  enabled: true,
  apiKey: 'sk-your-openai-api-key',
  endpoint: 'https://api.openai.com/v1/chat/completions',
  model: 'gpt-3.5-turbo',
  temperature: 0.1, 
  maxTokens: 4096,
  timeoutMs: 30000
}
```

**API Key**: [Get from OpenAI Platform](https://platform.openai.com/api-keys)

### Claude (Anthropic)

```typescript  
{
  provider: 'claude',
  enabled: true,
  apiKey: 'your-claude-api-key',
  endpoint: 'https://api.anthropic.com/v1/messages', 
  model: 'claude-3-sonnet-20240229',
  temperature: 0.1,
  maxTokens: 4096, 
  timeoutMs: 30000
}
```

**API Key**: [Get from Anthropic Console](https://console.anthropic.com/)

## 🔌 Integration với Features

### Smart Email Composer

- Tự động sử dụng active AI provider
- Fallback to basic mode nếu AI failed
- Usage logging automatic

### ShareLink Processor  

- Multi-provider support for content extraction
- Enhanced processing với AI analysis
- Cost optimization theo provider

### CV Parser

- AI-enhanced field extraction  
- Provider-specific optimization
- Accuracy improvements

### Email Templates

- Dynamic template generation
- Context-aware customization
- Multi-language support

## 🚀 Deployment

### Database Migration

```bash
# Chạy migration 
npm run migration:up 20250831050000_add_ai_provider_configurations

# Verify migration
npm run migration:status
```

### Environment Variables

```env
# Optional: Force specific AI provider
FORCE_AI_PROVIDER=gemini

# Optional: Disable auto-migration  
DISABLE_AI_AUTO_MIGRATION=false

# Optional: AI usage logging
ENABLE_AI_USAGE_LOGGING=true
```

## 🧪 Testing

### Provider Testing

System Admin → AI/ML tab → Test button cho mỗi provider

### Integration Testing

```typescript
import { AIProviderService } from '@/services/aiProviderService';

// Test active provider
const activeConfig = await AIProviderService.getActiveProviderConfig();
const testResult = await AIProviderService.testProvider(activeConfig.provider);

// Test switching
await AIProviderService.switchActiveProvider('openai');
```

## 🔒 Security

### API Key Storage

- **Encrypted storage** trong database column `encrypted_value`
- **Never log** actual API keys - chỉ masked version
- **RLS policies** để restrict access

### Access Control

- **System Admin role** required để manage providers
- **Authenticated users** có thể read non-sensitive configs
- **Public configs** cho UI settings

## 📈 Monitoring

### Usage Metrics

- **Request volume** per provider
- **Cost tracking** và budgeting  
- **Error rates** monitoring
- **Performance benchmarks**

### Alerts

- High error rates từ specific provider
- Budget thresholds exceeded
- Unusual usage patterns

## 🐛 Troubleshooting

### Common Issues

1. **"No AI providers enabled"**
   - Check provider configurations
   - Verify API keys are correct
   - Enable at least one provider

2. **"Provider test failed"**  
   - Validate API key format
   - Check network connectivity
   - Verify endpoint URLs

3. **"Migration failed"**
   - Check database permissions
   - Verify legacy config exists
   - Review migration logs

### Debug Tools

```typescript
// Enable debug logging
localStorage.setItem('DEBUG', 'ai:*');

// Check migration status
const status = await AIMigrationHelper.getMigrationStatus();
console.log('Migration Status:', status);

// Test provider connection
const result = await AIProviderService.testProvider('gemini');
console.log('Test Result:', result);
```

## 🔄 Rollback Plan

Nếu cần rollback về legacy system:

1. Disable tất cả providers trong new system
2. Ensure legacy localStorage config exists  
3. Restart application
4. System sẽ fallback to legacy mode

```typescript
// Emergency rollback
await AIMigrationHelper.rollbackMigration();
```

## 📞 Support

- **System Admin Interface**: `/system-admin?tab=ai`
- **Legacy Config**: Vẫn available for emergency fallback
- **Migration Helper**: Auto-runs on app startup
- **Usage Analytics**: Built-in monitoring và reporting

---

**Next Steps**:
- Monitor usage patterns
- Add more AI providers (Azure OpenAI, etc.)
- Implement cost optimization algorithms
- Add A/B testing framework for providers