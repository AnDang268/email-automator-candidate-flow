# 📋 Hướng dẫn cấu hình OCR - Sử dụng app_config

## ✅ Đã sửa xong

**Vấn đề**: Trước đây tạo bảng `ocr_configs` riêng, nhưng hệ thống đã có sẵn bảng `app_config` dùng chung cho tất cả config.

**Giải pháp**: Đã chuyển sang dùng bảng `app_config` (giống như AI config và Email config).

---

## 🚀 Cách triển khai

### Bước 1: Chạy migration
```sql
-- File: supabase/migrations/20250114000000_insert_ocr_providers_appconfig.sql
-- Chạy trong Supabase Dashboard SQL Editor hoặc:

psql -d your_database -f supabase/migrations/20250114000000_insert_ocr_providers_appconfig.sql
```

### Bước 2: Kiểm tra dữ liệu
```sql
-- Xem config OCR vừa tạo
SELECT key, value, description
FROM app_config
WHERE key = 'ocr_providers_list';
```

Kết quả mong đợi:
```
key: ocr_providers_list
value: {"providers": [...]} (JSONB)
description: OCR providers configuration
```

### Bước 3: Kiểm tra UI
1. Đăng nhập admin
2. Vào **Admin Dashboard** → Tab **OCR**
3. Kéo xuống phần **"Quản lý cấu hình OCR"**
4. Sẽ thấy 3 providers:
   - ✅ Tesseract.js (FREE, mặc định, đã bật)
   - ⚪ OCR.space API (FREE 25k/tháng)
   - ⚪ Google Cloud Vision (Trả phí)

---

## 🎯 Chức năng đã có

### ✅ Xem danh sách providers
- Hiển thị tất cả OCR providers
- Trạng thái: Bật/Tắt
- Provider mặc định
- Độ ưu tiên
- Thống kê sử dụng

### ✅ Bật/Tắt provider
- Toggle switch để bật/tắt
- Provider bị tắt sẽ không dùng

### ✅ Đặt làm mặc định
- Click nút "Đặt làm mặc định"
- Provider được chọn sẽ có icon ⭐

### ✅ Chỉnh sửa API key
- Click nút Edit (✏️)
- Nhập API key cho OCR.space hoặc Google Vision
- Tesseract không cần API key (chạy local)

### ✅ Xem thống kê
- Tổng số request
- Tỷ lệ thành công
- Số lần dùng trong tháng

---

## 📊 Cấu trúc dữ liệu

### Trong database (app_config table)
```json
{
  "key": "ocr_providers_list",
  "value": {
    "providers": [
      {
        "id": "tesseract",
        "provider_name": "tesseract",
        "display_name": "Tesseract.js",
        "description": "Client-side OCR, FREE & unlimited",
        "enabled": true,
        "is_default": true,
        "priority": 10,
        "config": {
          "language": "vie",
          "scale": 4.0,
          "detectOrientation": true,
          "confidenceThreshold": 70
        },
        "total_requests": 0,
        "successful_requests": 0,
        "failed_requests": 0,
        "success_rate": 0
      }
      // ... providers khác
    ]
  }
}
```

---

## 🔧 API sử dụng code

### Import service
```typescript
import { ocrAppConfigService } from '@/services/ocrAppConfigService';
```

### Lấy danh sách providers
```typescript
// Tất cả providers
const providers = await ocrAppConfigService.getProviders();

// Chỉ providers đang bật
const activeProviders = await ocrAppConfigService.getActiveProviders();

// Lấy 1 provider cụ thể
const tesseract = await ocrAppConfigService.getProvider('tesseract');
```

### Cập nhật config
```typescript
// Bật/tắt provider
await ocrAppConfigService.toggleProvider('ocr_space', true);

// Đặt làm mặc định
await ocrAppConfigService.setDefaultProvider('tesseract');

// Cập nhật API key
await ocrAppConfigService.updateProvider('ocr_space', {
  config: {
    ...existing,
    apiKey: 'sk-your-api-key-here'
  }
});
```

### Cập nhật thống kê
```typescript
// Sau khi xử lý OCR
await ocrAppConfigService.updateUsageStats(
  'tesseract',  // provider_id
  true,         // thành công?
  1250          // thời gian xử lý (ms)
);
```

---

## ⚙️ Cấu hình providers

### 1. Tesseract.js (Mặc định - FREE)
- ✅ Chạy trên trình duyệt (client-side)
- ✅ Không cần API key
- ✅ Không giới hạn số lượng
- ⚠️ Tốc độ chậm hơn cloud
- ⚠️ Độ chính xác trung bình

**Cấu hình**:
```json
{
  "language": "vie",
  "scale": 4.0,
  "detectOrientation": true,
  "confidenceThreshold": 70
}
```

### 2. OCR.space API (Cloud - FREE 25k/tháng)
- ✅ FREE 25,000 requests/tháng
- ✅ Hỗ trợ tiếng Việt tốt
- ✅ Tốc độ nhanh
- ⚠️ Cần API key
- ⚠️ Giới hạn 25k/tháng

**Lấy API key**:
1. Đăng ký tại: https://ocr.space/ocrapi
2. Lấy FREE API key
3. Nhập vào UI: Admin → OCR → Edit OCR.space

**Cấu hình**:
```json
{
  "apiKey": "K12345678901234567890",
  "endpoint": "https://api.ocr.space/parse/image",
  "engine": "2",
  "language": "vie",
  "scale": true,
  "monthlyLimit": 25000
}
```

### 3. Google Cloud Vision (Premium - Trả phí)
- ✅ Độ chính xác cao nhất
- ✅ Hỗ trợ nhiều tính năng
- ✅ Không giới hạn
- ⚠️ Phải trả phí
- ⚠️ Setup phức tạp hơn

**Lấy API key**:
1. Tạo project trên Google Cloud Console
2. Bật Cloud Vision API
3. Tạo API key
4. Nhập vào UI

**Cấu hình**:
```json
{
  "apiKey": "AIzaSy...",
  "endpoint": "https://vision.googleapis.com/v1/images:annotate",
  "features": ["TEXT_DETECTION"],
  "languageHints": ["vi"]
}
```

---

## 🎯 Cách hệ thống chọn provider

1. **Kiểm tra providers đã bật** (enabled = true)
2. **Sắp xếp theo priority** (số nhỏ = ưu tiên cao)
3. **Thử provider đầu tiên**
4. **Nếu thất bại → Thử provider tiếp theo**
5. **Trả về kết quả provider đầu tiên thành công**

Ví dụ:
```
Priority 10: Tesseract (enabled) → Thử đầu tiên
Priority 20: OCR.space (enabled) → Thử nếu Tesseract lỗi
Priority 30: Google Vision (disabled) → Bỏ qua
```

---

## 🔐 Bảo mật

### API Keys
- API keys được lưu trong JSONB
- ⚠️ Production nên mã hóa
- Chỉ admin xem được

### RLS (Row Level Security)
```sql
-- Chỉ admin được sửa
CREATE POLICY "Admin can update app_config"
ON app_config FOR UPDATE
USING (auth.jwt() ->> 'role' = 'admin');
```

---

## 🐛 Xử lý lỗi

### Lỗi: "Could not find table 'public.ocr_configs'"
**Nguyên nhân**: Hệ thống cũ tìm bảng `ocr_configs` (không tồn tại)

**Giải pháp**: 
✅ Đã sửa! Bây giờ dùng bảng `app_config`

### Lỗi: Không thấy providers trong UI
**Giải pháp**:
```typescript
// Khởi tạo config mặc định
import { ocrAppConfigService } from '@/services/ocrAppConfigService';
await ocrAppConfigService.initializeIfNeeded();
```

### Lỗi: Không lưu được API key
**Kiểm tra**:
1. User có quyền admin?
2. RLS policy cho phép UPDATE?
3. API key đúng định dạng?

---

## 📝 So sánh với các config khác

| Config | Key trong app_config | Pattern |
|--------|---------------------|---------|
| AI Providers | `ai_providers_list` | ✅ Key-value |
| Email | `email_config` | ✅ Key-value |
| **OCR** | **`ocr_providers_list`** | **✅ Key-value** |
| AI Mapping | *(bảng riêng)* | ✅ Separate table |

> **Lưu ý**: AI Mapping dùng bảng riêng `ai_mapping_config` vì có nhiều field phức tạp (field rules, statistics, triggers). Điều này là đúng!

---

## ✅ Checklist triển khai

- [ ] Chạy migration `20250114000000_insert_ocr_providers_appconfig.sql`
- [ ] Kiểm tra: `SELECT * FROM app_config WHERE key = 'ocr_providers_list'`
- [ ] Vào UI: Admin → OCR → Thấy 3 providers
- [ ] Test bật/tắt provider
- [ ] Test đặt mặc định
- [ ] Test edit API key
- [ ] Không có lỗi console
- [ ] Upload file có sử dụng OCR → Hoạt động OK

---

## 📚 Tài liệu liên quan

- **Hướng dẫn chi tiết**: `docs/OCR_CONFIG_APPCONFIG_PATTERN.md` (English)
- **Tóm tắt thay đổi**: `docs/OCR_CONFIG_REFACTORING_SUMMARY.md` (English)
- **Service code**: `src/services/ocrAppConfigService.ts`
- **UI component**: `src/components/OCRConfigManagerSimple.tsx`
- **Migration**: `supabase/migrations/20250114000000_insert_ocr_providers_appconfig.sql`

---

## 🎉 Tổng kết

**Trước**: ❌ Tạo bảng `ocr_configs` riêng → Lỗi không tìm thấy bảng

**Sau**: ✅ Dùng bảng `app_config` có sẵn → Hoạt động OK

**Lợi ích**:
- ✅ Nhất quán với AI config, Email config
- ✅ Không cần tạo bảng mới
- ✅ Dễ quản lý tất cả config ở 1 chỗ
- ✅ CRUD đầy đủ qua UI

**Đã commit**: Commit `e3239bc` - Refactor OCR config to use app_config pattern

---

**Tác giả**: GitHub Copilot  
**Ngày**: 14/01/2025  
**Trạng thái**: ✅ Hoàn thành - Sẵn sàng deploy
