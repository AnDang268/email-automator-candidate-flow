# 🤖 Hướng dẫn: Bật chế độ AI Tự động

## 📊 So sánh 2 chế độ

| Tính năng | 🔵 Manual (hiện tại) | 🟢 Auto (tự động) |
|-----------|---------------------|-------------------|
| **Khi nào chạy AI?** | Chỉ khi user BẬT toggle | Tự động với mọi PDF |
| **Kiểm soát** | ✅ Cao - user quyết định | ⚠️ Thấp - tự động |
| **Tốc độ** | Chậm hơn (cần bật thủ công) | ✅ Nhanh hơn |
| **Chi phí AI** | Tiết kiệm (chỉ khi cần) | ⚠️ Cao hơn (mọi file) |
| **Phù hợp** | Test, import ít file | Production, import nhiều |

---

## 🔧 Cách bật chế độ Tự động

### Bước 1: Mở Supabase Dashboard

1. Vào: https://supabase.com/dashboard
2. Chọn project: `email-automator-candidate-flow`
3. Sidebar → **SQL Editor**

### Bước 2: Chạy SQL Script

Copy và paste nội dung file `enable_ai_auto_mode.sql` vào SQL Editor, sau đó click **Run**.

**Hoặc chạy trực tiếp:**

```sql
-- BẬT AUTO MODE
UPDATE ai_mapping_config
SET 
    auto_trigger = true,
    min_ocr_confidence = 60,
    max_text_length = 50000,
    updated_at = now()
WHERE enabled = true;

-- Kiểm tra kết quả
SELECT 
    name,
    auto_trigger as "Tự động",
    min_ocr_confidence as "Ngưỡng OCR",
    CASE 
        WHEN auto_trigger = true THEN '✅ AUTO MODE BẬT'
        ELSE '⚠️ Manual Mode'
    END as "Trạng thái"
FROM ai_mapping_config
WHERE enabled = true;
```

### Bước 3: Verify trên website

1. Reload trang import CV
2. Kiểm tra status message thay đổi từ:
   ```
   ❌ AI sẵn sàng (google, 12 prompts) - Chế độ Manual
   ```
   Thành:
   ```
   ✅ AI hoàn toàn sẵn sàng (google, 12 prompts, Auto mode)
   ```

---

## ⚙️ Cấu hình ngưỡng (Advanced)

### Giải thích các tham số:

| Tham số | Giá trị mặc định | Ý nghĩa |
|---------|------------------|---------|
| `auto_trigger` | `true` | Bật/tắt chế độ tự động |
| `min_ocr_confidence` | `60` | AI chỉ chạy nếu OCR ≥ 60% |
| `max_text_length` | `50000` | AI chỉ chạy nếu text ≤ 50K ký tự |

### Điều chỉnh ngưỡng (nếu cần):

**Nếu muốn AI chạy nhiều hơn (lỏng lẻo hơn):**
```sql
UPDATE ai_mapping_config
SET 
    min_ocr_confidence = 40,   -- Giảm xuống 40%
    max_text_length = 100000    -- Tăng lên 100K
WHERE enabled = true;
```

**Nếu muốn AI chạy ít hơn (strict hơn):**
```sql
UPDATE ai_mapping_config
SET 
    min_ocr_confidence = 80,   -- Tăng lên 80%
    max_text_length = 30000     -- Giảm xuống 30K
WHERE enabled = true;
```

---

## 🔄 Tắt lại chế độ Tự động

Nếu muốn quay về Manual mode:

```sql
UPDATE ai_mapping_config
SET auto_trigger = false
WHERE enabled = true;
```

---

## 📊 Kiểm tra logs & statistics

Sau khi bật Auto mode, kiểm tra performance:

```sql
-- Xem statistics
SELECT 
    name,
    total_mappings,
    successful_mappings,
    failed_mappings,
    ROUND((successful_mappings::numeric / NULLIF(total_mappings, 0) * 100), 2) as success_rate,
    avg_confidence,
    avg_processing_time
FROM ai_mapping_config
WHERE enabled = true;
```

**Kết quả tốt:**
- Success rate ≥ 80%
- Avg confidence ≥ 70%
- Avg processing time ≤ 10s

---

## ⚠️ Lưu ý quan trọng

### 1. Chi phí AI Credits
- **Manual mode**: Chỉ tốn credits khi user bật
- **Auto mode**: Tốn credits cho MỌI file PDF import

**Ước tính:**
- 1 CV = ~1000-2000 tokens
- Gemini API: ~$0.001 per 1K tokens
- 100 CVs/tháng ≈ $0.10-0.20

### 2. Performance
- Auto mode nhanh hơn cho bulk import
- Manual mode cho phép skip AI với file đơn giản

### 3. Quality Control
- Auto mode: AI luôn chạy → consistent
- Manual mode: User control → flexible

---

## 🎯 Khuyến nghị

### Dùng AUTO MODE khi:
- ✅ Import nhiều CV hàng ngày (>10 files/day)
- ✅ Chất lượng CV đồng đều
- ✅ Có budget cho AI API
- ✅ Cần tốc độ cao

### Dùng MANUAL MODE khi:
- ✅ Import ít CV (<5 files/day)
- ✅ CV chất lượng không đồng đều
- ✅ Tiết kiệm chi phí
- ✅ Cần kiểm soát từng file

---

## 🆘 Troubleshooting

### Auto mode đã bật nhưng AI vẫn không chạy?

**Kiểm tra các điều kiện:**

```sql
-- Check tất cả conditions
SELECT 
    auto_trigger,
    min_ocr_confidence,
    max_text_length,
    enabled,
    CASE 
        WHEN NOT enabled THEN '❌ Config bị disabled'
        WHEN NOT auto_trigger THEN '❌ auto_trigger = false'
        WHEN min_ocr_confidence > 90 THEN '⚠️ Ngưỡng OCR quá cao'
        WHEN max_text_length < 10000 THEN '⚠️ Max length quá thấp'
        ELSE '✅ Config OK'
    END as diagnosis
FROM ai_mapping_config
WHERE enabled = true;
```

### AI chạy nhưng kết quả không tốt?

1. Kiểm tra AI prompts trong `app_config`
2. Xem logs extraction trong browser console
3. Verify Gemini API key còn valid

---

**File scripts:**
- `enable_ai_auto_mode.sql` - Bật auto mode
- `check_ai_prompts.sql` - Kiểm tra prompts

**Last updated:** 2025-10-30
