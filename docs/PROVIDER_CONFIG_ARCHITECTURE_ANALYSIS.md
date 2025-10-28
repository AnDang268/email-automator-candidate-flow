# 🎯 Phân tích vấn đề Hardcode vs Dynamic Configuration

## ❌ VẤN ĐỀ HIỆN TẠI

### 1. **OCR System có hardcode case statement:**
```typescript
// src/services/dynamicOCRService.ts:145
switch (provider.id) {
  case 'tesseract':           // ❌ HARDCODE
    return await this.useTesseract(file);
  case 'ocrspace':            // ❌ HARDCODE
  case 'ocr_space':           // ❌ HARDCODE
    return await this.useOCRSpace(file, provider.config?.apiKey);
  case 'google-vision':       // ❌ HARDCODE
  case 'google_vision':       // ❌ HARDCODE
    return await this.useGoogleVision(file, provider.config?.apiKey);
  case 'compdf':              // ❌ HARDCODE (vừa thêm)
    return await this.useCompDF(file, provider.config?.publicKey, provider.config?.secretKey);
  default:
    throw new Error(`Unknown provider: ${provider.id}`);
}
```

### 2. **App_config table schema không đủ:**
```sql
-- Hiện tại: Generic config table
CREATE TABLE app_config (
  id UUID,
  key VARCHAR(255),   -- 'ocr_providers_list', 'ai_providers_list'
  value TEXT,         -- JSON string chứa toàn bộ config
  description TEXT,
  category VARCHAR,
  ...
);
```

### 3. **AI Import System cũng hardcode:**
```typescript
// Các service AI cũng có switch case tương tự
switch (provider) {
  case 'gemini':        // ❌ HARDCODE
  case 'openai':        // ❌ HARDCODE  
  case 'claude':        // ❌ HARDCODE
}
```

## ✅ GIẢI PHÁP: TÁCH BẢNG CONFIG RIÊNG

### **Phương án 1: Tách bảng config provider**
```sql
-- Tạo bảng config riêng cho provider systems
CREATE TABLE provider_configs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  system_type VARCHAR(50) NOT NULL,  -- 'ocr', 'ai', 'email'
  provider_id VARCHAR(100) NOT NULL, -- 'tesseract', 'compdf', 'gemini'
  provider_name VARCHAR(255),
  display_name VARCHAR(255),
  
  -- Provider config
  config_schema JSONB,              -- Schema cho validation
  config_data JSONB,                -- Actual config data
  
  -- Execution config
  handler_class VARCHAR(255),       -- 'TesseractHandler', 'CompDFHandler'
  handler_method VARCHAR(255),      -- 'processDocument', 'extractText'
  endpoint_url TEXT,
  
  -- Status
  enabled BOOLEAN DEFAULT false,
  is_default BOOLEAN DEFAULT false,
  priority INTEGER DEFAULT 100,
  
  -- Metadata
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  
  UNIQUE(system_type, provider_id)
);
```

### **Phương án 2: Plugin Architecture Pattern**
```sql
-- Plugin registry table
CREATE TABLE system_plugins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plugin_name VARCHAR(100) UNIQUE NOT NULL,
  plugin_type VARCHAR(50) NOT NULL,  -- 'ocr_provider', 'ai_provider'
  plugin_class VARCHAR(255) NOT NULL, -- Full class path
  
  -- Configuration
  default_config JSONB,
  config_schema JSONB,              -- JSON Schema for validation
  
  -- Capabilities
  supported_formats TEXT[],         -- ['pdf', 'png', 'jpg']
  required_credentials TEXT[],      -- ['apiKey'] or ['publicKey', 'secretKey']
  
  -- Status
  enabled BOOLEAN DEFAULT true,
  version VARCHAR(50),
  
  -- Metadata
  description TEXT,
  documentation_url TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Plugin instances (user configurations)
CREATE TABLE plugin_instances (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  instance_name VARCHAR(100) NOT NULL,
  plugin_id UUID REFERENCES system_plugins(id),
  
  -- User config
  config_data JSONB,
  credentials JSONB,                -- Encrypted
  
  -- Status
  enabled BOOLEAN DEFAULT true,
  is_default BOOLEAN DEFAULT false,
  priority INTEGER DEFAULT 100,
  
  -- Stats
  total_requests INTEGER DEFAULT 0,
  successful_requests INTEGER DEFAULT 0,
  last_used_at TIMESTAMPTZ,
  
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
```

## 🛠️ IMPLEMENTATION PLAN

### **Phase 1: Create Provider Config Tables**
```sql
-- Migration: 20251028000000_create_provider_config_tables.sql
CREATE TABLE provider_configs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  system_type VARCHAR(50) NOT NULL CHECK (system_type IN ('ocr', 'ai', 'email')),
  provider_id VARCHAR(100) NOT NULL,
  provider_name VARCHAR(255) NOT NULL,
  display_name VARCHAR(255),
  
  -- Handler configuration
  handler_config JSONB NOT NULL DEFAULT '{}',
  
  -- Provider settings
  enabled BOOLEAN DEFAULT false,
  is_default BOOLEAN DEFAULT false,
  priority INTEGER DEFAULT 100,
  
  -- Authentication
  auth_config JSONB DEFAULT '{}',  -- API keys, tokens, etc.
  
  -- Metadata
  description TEXT,
  endpoint_url TEXT,
  supported_formats TEXT[],
  pricing_info JSONB,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  
  UNIQUE(system_type, provider_id)
);

-- Seed OCR providers
INSERT INTO provider_configs (system_type, provider_id, provider_name, display_name, handler_config, enabled, priority) VALUES
('ocr', 'tesseract', 'Tesseract.js', 'Tesseract.js (Free)', '{"method": "useTesseract", "class": "DynamicOCRService"}', true, 10),
('ocr', 'compdf', 'CompDF API', 'CompDF AI OCR', '{"method": "useCompDF", "class": "DynamicOCRService", "auth_fields": ["publicKey", "secretKey"]}', false, 15),
('ocr', 'ocr_space', 'OCR.space', 'OCR.space API', '{"method": "useOCRSpace", "class": "DynamicOCRService", "auth_fields": ["apiKey"]}', false, 20),
('ocr', 'google_vision', 'Google Vision', 'Google Cloud Vision', '{"method": "useGoogleVision", "class": "DynamicOCRService", "auth_fields": ["apiKey"]}', false, 30);
```

### **Phase 2: Create Dynamic Handler System**
```typescript
// src/services/core/ProviderHandlerRegistry.ts
export class ProviderHandlerRegistry {
  private static handlers: Map<string, any> = new Map();
  
  static registerHandler(providerId: string, handlerClass: any, method: string) {
    this.handlers.set(providerId, { handlerClass, method });
  }
  
  static async executeProvider(providerId: string, ...args: any[]) {
    const handler = this.handlers.get(providerId);
    if (!handler) {
      throw new Error(`No handler registered for provider: ${providerId}`);
    }
    
    return await handler.handlerClass[handler.method](...args);
  }
}

// src/services/dynamicOCRService.ts - REFACTORED
export class DynamicOCRService {
  static async performOCR(file: File): Promise<DynamicOCRResult> {
    // Get providers from new provider_configs table
    const providers = await this.getEnabledProviders();
    
    for (const provider of providers) {
      try {
        // Dynamic execution - NO MORE SWITCH CASE!
        const result = await ProviderHandlerRegistry.executeProvider(
          provider.provider_id,
          file,
          provider.auth_config
        );
        
        if (this.isResultAcceptable(result.text, result.confidence)) {
          return result;
        }
      } catch (error) {
        console.error(`Provider ${provider.provider_id} failed:`, error);
      }
    }
  }
  
  private static async getEnabledProviders() {
    const { data } = await supabase
      .from('provider_configs')
      .select('*')
      .eq('system_type', 'ocr')
      .eq('enabled', true)
      .order('priority');
    
    return data || [];
  }
}
```

### **Phase 3: Auto-Registration System**
```typescript
// src/services/ocr/handlers/CompDFHandler.ts
@OCRProvider('compdf')
export class CompDFHandler {
  static async processDocument(file: File, authConfig: any): Promise<OCRResult> {
    // Implementation here
  }
}

// Decorator for auto-registration
function OCRProvider(providerId: string) {
  return function(target: any) {
    ProviderHandlerRegistry.registerHandler(providerId, target, 'processDocument');
  };
}
```

### **Phase 4: UI Management**
```tsx
// src/components/admin/ProviderConfigManager.tsx
export function ProviderConfigManager() {
  const [providers, setProviders] = useState<ProviderConfig[]>([]);
  
  const loadProviders = async () => {
    const { data } = await supabase
      .from('provider_configs')
      .select('*')
      .eq('system_type', 'ocr')
      .order('priority');
    
    setProviders(data || []);
  };
  
  // User có thể:
  // - Enable/disable providers
  // - Set authentication (API keys)
  // - Change priority order
  // - Add new providers (from plugin registry)
  
  return <ProviderConfigTable providers={providers} />;
}
```

## 🎯 **BENEFITS**

### ✅ **No More Hardcode:**
- Switch case → Dynamic handler registry
- Static provider list → Database-driven
- Manual code changes → UI configuration

### ✅ **Easy Provider Addition:**
- New provider = Add database record + Handler class
- No code changes in core service
- Hot-swappable providers

### ✅ **Better Separation:**
- OCR configs separate from general app_config
- Proper typing and validation
- Audit trail for provider changes

### ✅ **Plugin Architecture:**
- Third-party providers can register themselves
- Schema validation for config
- Version management

## 🤔 **RECOMMENDATION**

**Implement Phương án 2 (Plugin Architecture)** vì:
1. **Scalable**: Dễ thêm provider mới
2. **Maintainable**: Tách biệt config và logic
3. **Extensible**: Support third-party plugins
4. **Type-safe**: JSON Schema validation
5. **User-friendly**: UI quản lý provider dễ dàng

**Timeline**: 2-3 ngày implementation, test với CompDF API user đã cung cấp.