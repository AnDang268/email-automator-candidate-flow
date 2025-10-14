# 📋 OCR Configuration System - Complete Guide

## ✅ **WHAT'S NEW:**

### **Database-Driven OCR Management** 🎯
- ✅ Lưu cấu hình OCR trong database (không còn hardcode)
- ✅ CRUD đầy đủ qua UI
- ✅ Hỗ trợ nhiều providers: Tesseract, OCR.space, Google Vision, Azure
- ✅ Quản lý priority và fallback chain
- ✅ Thống kê usage và performance
- ✅ Test connection từ UI

---

## 🗄️ **DATABASE SCHEMA:**

### **Table: `ocr_configs`**

```sql
CREATE TABLE ocr_configs (
  id UUID PRIMARY KEY,
  provider_name TEXT UNIQUE, -- 'tesseract', 'ocr_space', 'google_vision'
  display_name TEXT,
  description TEXT,
  config JSONB, -- Provider-specific config
  enabled BOOLEAN,
  is_default BOOLEAN,
  priority INTEGER, -- Lower = higher priority
  
  -- Performance metrics
  success_rate DECIMAL(5,2),
  avg_processing_time INTEGER,
  total_requests INTEGER,
  failed_requests INTEGER,
  
  -- Usage tracking
  current_month_usage INTEGER,
  usage_month TEXT,
  
  -- Metadata
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ,
  created_by UUID,
  updated_by UUID
);
```

### **Default Data:**

```json
[
  {
    "provider_name": "tesseract",
    "display_name": "Tesseract.js",
    "enabled": true,
    "is_default": true,
    "priority": 10,
    "config": {
      "language": "vie",
      "scale": 4.0,
      "detectOrientation": true,
      "confidenceThreshold": 70
    }
  },
  {
    "provider_name": "ocr_space",
    "display_name": "OCR.space API",
    "enabled": false,
    "priority": 20,
    "config": {
      "apiKey": "",
      "endpoint": "https://api.ocr.space/parse/image",
      "engine": "2",
      "language": "vie",
      "monthlyLimit": 25000
    }
  }
]
```

---

## 🎨 **UI COMPONENTS:**

### **1. OCRConfigPanel (Overview)**
**Location:** `/system-admin?tab=ocr` (top section)

**Features:**
- Quick status view của tất cả providers
- Usage statistics với progress bars
- Quick enable/disable toggle
- Refresh button

### **2. OCRConfigManager (Full Management)**
**Location:** `/system-admin?tab=ocr` (bottom section)

**Features:**
- ✅ **List**: Hiển thị tất cả providers với stats
- ✅ **Add**: Thêm provider mới
- ✅ **Edit**: Sửa cấu hình (JSON editor)
- ✅ **Delete**: Xóa provider
- ✅ **Toggle**: Enable/Disable nhanh
- ✅ **Set Default**: Đặt làm default provider
- ✅ **Test Connection**: Kiểm tra kết nối
- ✅ **Statistics**: 
  - Success rate
  - Avg processing time
  - Total requests
  - Current month usage

---

## 🔧 **SERVICE LAYER:**

### **`ocrConfigService.ts`**

```typescript
// Get all configs
const result = await ocrConfigService.getAllConfigs();

// Get active providers (for OCR chain)
const active = await ocrConfigService.getActiveProviders();
// Returns: [Tesseract (priority 10), OCR.space (priority 20), ...]

// Create new config
await ocrConfigService.createConfig({
  provider_name: 'azure_ocr',
  display_name: 'Azure Computer Vision',
  config: { apiKey: 'xxx', endpoint: 'yyy' },
  enabled: true,
  priority: 30
});

// Update config
await ocrConfigService.updateConfig(configId, {
  enabled: false
});

// Toggle enabled
await ocrConfigService.toggleEnabled(configId, true);

// Set as default
await ocrConfigService.setAsDefault(configId);

// Update usage stats (sau khi OCR xong)
await ocrConfigService.updateUsageStats(
  configId, 
  success: true, 
  processingTime: 3500
);

// Test connection
await ocrConfigService.testConnection(configId);
```

---

## 🤖 **AI MAPPING INTEGRATION:**

### **Khi nào AI được kích hoạt?**

**Trong flow import PDF:**

```
User upload PDF
  ↓
Detect PDF type (text/image)
  ↓
[Image PDF] → Run OCR chain
  ↓
✅ OCR success (có text)
  ↓
[Toggle AI Mapping] → AI tự động mapping
  ↓
Hiển thị kết quả mapping
```

### **Toggle AI trong Import Flow:**

**Location:** Trang Import CSV/PDF

**UI:**
```tsx
<Switch 
  checked={enableAIMapping}
  onCheckedChange={setEnableAIMapping}
/>
<Label>Bật AI để tự động mapping sau OCR</Label>
```

**Logic:**
```typescript
// Sau khi OCR xong
if (enableAIMapping && ocrResult.confidence > 70) {
  // Gọi AI để mapping
  const mappingResult = await aiMappingService.mapCandidateFields(
    ocrResult.text
  );
  
  // Điền vào form tự động
  fillFormWithMappingResult(mappingResult);
}
```

---

## 📊 **USE CASES:**

### **Case 1: Thêm Google Cloud Vision**

1. Vào `/system-admin?tab=ocr`
2. Click "Thêm Provider"
3. Điền thông tin:
   - Provider Name: `google_vision`
   - Display Name: `Google Cloud Vision`
   - Priority: `30` (sau OCR.space)
   - Config:
   ```json
   {
     "apiKey": "YOUR_GOOGLE_API_KEY",
     "endpoint": "https://vision.googleapis.com/v1/images:annotate",
     "features": ["TEXT_DETECTION"],
     "languageHints": ["vi"]
   }
   ```
4. Enable: ✅
5. Click "Lưu"

**Result:** Hệ thống sẽ tự động thêm Google Vision vào fallback chain:
- Priority 10: Tesseract (default)
- Priority 20: OCR.space
- Priority 30: Google Vision ⭐ NEW!

### **Case 2: Tắt OCR.space tạm thời**

1. Vào `/system-admin?tab=ocr`
2. Tìm row "OCR.space API"
3. Toggle switch từ Active → Disabled
4. ✅ Done!

**Result:** Hệ thống chỉ dùng Tesseract, không gọi OCR.space

### **Case 3: Thay đổi API key**

1. Vào `/system-admin?tab=ocr`
2. Click icon Edit (✏️) trên row OCR.space
3. Sửa trong JSON editor:
   ```json
   {
     "apiKey": "NEW_API_KEY_HERE",
     ...
   }
   ```
4. Click "Lưu"
5. Click "Test" để kiểm tra

**Result:** API key mới được lưu, không cần redeploy!

### **Case 4: Xem thống kê performance**

1. Vào `/system-admin?tab=ocr`
2. Xem cột "Thống kê":
   - 89.5% thành công ← Success rate
   - 2,350ms trung bình ← Processing time
   - 150 requests ← Total usage
3. Xem cột "Sử dụng tháng này":
   - 150 / 25,000 (0.6%) ← OCR.space usage
   - Progress bar màu xanh

### **Case 5: Import PDF với AI mapping**

**Trang Import:**

1. Upload file `CV_NGUYEN_VAN_A.pdf`
2. ✅ Bật toggle "Tự động mapping với AI"
3. Click "Import"

**Behind the scenes:**
```
1. PDF được phát hiện là image-based
2. Tesseract chạy → confidence 65% (low)
3. OCR.space chạy → confidence 88% ✅
4. Text extracted: "NGUYEN VAN A\n0912345678\n..."
5. [AI Mapping activated] → Gemini API
6. AI phân tích text → mapping:
   {
     "ho_ten": "NGUYEN VAN A",
     "so_dien_thoai": "0912345678",
     ...
   }
7. Form tự động điền ✅
8. User review và confirm
```

---

## 🔄 **MIGRATION:**

### **Deploy database schema:**

```bash
# Run migration
supabase migration up

# Or manually via Supabase Dashboard:
# 1. Go to SQL Editor
# 2. Copy content from: supabase/migrations/20251014000000_create_ocr_configs.sql
# 3. Run
```

### **Verify migration:**

```sql
-- Check table exists
SELECT * FROM ocr_configs;

-- Should show 3 default providers:
-- - tesseract (enabled, priority 10)
-- - ocr_space (disabled, priority 20)
-- - google_vision (disabled, priority 30)
```

---

## ⚙️ **CONFIGURATION:**

### **Không còn hardcode!**

**Before:**
```typescript
// ❌ Hardcoded in code
const OCR_SPACE_API_KEY = 'K87989264488957';
```

**After:**
```typescript
// ✅ Load from database
const providers = await ocrConfigService.getActiveProviders();
const ocrSpaceConfig = providers.find(p => p.provider_name === 'ocr_space');
const apiKey = ocrSpaceConfig?.config.apiKey;
```

### **Update Hybrid OCR Service:**

**File:** `src/services/hybridOCRService.ts`

**Changes needed:**
```typescript
// OLD: Load from environment variables
import { ocrConfig } from '@/config/ocrConfig';

// NEW: Load from database
import { ocrConfigService } from '@/services/ocrConfigService';

async function performHybridOCR(pdfPage) {
  // Load active providers from database
  const { data: providers } = await ocrConfigService.getActiveProviders();
  
  // Iterate through providers by priority
  for (const provider of providers) {
    if (!provider.enabled) continue;
    
    const result = await runOCRProvider(provider, pdfPage);
    
    if (result.confidence >= provider.config.confidenceThreshold) {
      // Update stats
      await ocrConfigService.updateUsageStats(
        provider.id,
        true,
        result.processingTime
      );
      
      return result;
    }
  }
}
```

---

## 🎯 **ADVANTAGES:**

### **Before (Hardcode):**
- ❌ Cần sửa code để đổi API key
- ❌ Cần redeploy để thay đổi config
- ❌ Không thể thêm provider mới dễ dàng
- ❌ Không có usage tracking
- ❌ Không có performance metrics

### **After (Database-driven):**
- ✅ Đổi API key qua UI (không cần code)
- ✅ Enable/disable provider ngay lập tức
- ✅ Thêm provider mới trong 2 phút
- ✅ Theo dõi usage realtime
- ✅ Thống kê performance tự động
- ✅ Multi-provider support
- ✅ Flexible fallback chain
- ✅ Test connection từ UI

---

## 🧪 **TESTING:**

### **Test 1: CRUD Operations**

```typescript
// 1. Create
const result = await ocrConfigService.createConfig({
  provider_name: 'test_provider',
  display_name: 'Test Provider',
  config: { apiKey: 'test123' },
  enabled: true,
  priority: 999
});
console.log('Created:', result.data);

// 2. Read
const all = await ocrConfigService.getAllConfigs();
console.log('All configs:', all.data);

// 3. Update
await ocrConfigService.updateConfig(result.data.id, {
  enabled: false
});

// 4. Delete
await ocrConfigService.deleteConfig(result.data.id);
```

### **Test 2: UI Flow**

1. Vào `/system-admin?tab=ocr`
2. Click "Thêm Provider"
3. Nhập thông tin test
4. Click "Lưu"
5. Verify hiển thị trong table
6. Click "Test" → Should show result
7. Toggle enable/disable
8. Click "Edit" → Verify form populated
9. Click "Delete" → Confirm removed

### **Test 3: OCR Chain**

```typescript
// Upload PDF
const file = new File([pdfBlob], 'test.pdf');

// Process with hybrid OCR
const result = await hybridOCRService.processImagePDF(file);

// Check stats updated
const stats = await ocrConfigService.getUsageStats();
console.log('Stats:', stats.data);
// Should show increased request count
```

---

## 📚 **API REFERENCE:**

### **ocrConfigService Methods:**

| Method | Parameters | Returns | Description |
|--------|-----------|---------|-------------|
| `getAllConfigs()` | - | `OCRConfig[]` | Lấy tất cả configs |
| `getActiveProviders()` | - | `OCRConfig[]` | Lấy providers đang enabled |
| `getConfigByProvider(name)` | `string` | `OCRConfig` | Lấy config theo tên |
| `createConfig(data)` | `OCRConfigFormData` | `OCRConfig` | Tạo config mới |
| `updateConfig(id, data)` | `string, Partial<...>` | `OCRConfig` | Cập nhật config |
| `deleteConfig(id)` | `string` | `void` | Xóa config |
| `toggleEnabled(id, enabled)` | `string, boolean` | `void` | Bật/tắt provider |
| `setAsDefault(id)` | `string` | `void` | Đặt làm default |
| `updateUsageStats(...)` | `string, boolean, number` | `void` | Cập nhật stats |
| `getUsageStats()` | - | `OCRUsageStats[]` | Lấy thống kê usage |
| `testConnection(id)` | `string` | `{success, message}` | Test kết nối |

---

## ✅ **SUMMARY:**

**What you can do now:**
- ✅ Quản lý OCR providers qua UI (không cần code)
- ✅ Thêm/sửa/xóa providers dễ dàng
- ✅ Theo dõi performance và usage
- ✅ Test connection từ UI
- ✅ Tự động fallback theo priority
- ✅ AI mapping sau OCR (toggle trong import)

**No more hardcoding!** 🎉
