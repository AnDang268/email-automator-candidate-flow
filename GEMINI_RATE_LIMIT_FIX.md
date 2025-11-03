# Gemini API Rate Limit Fix

## Vấn đề

Khi import CV bằng AI (Gemini API), gặp lỗi **429 (Too Many Requests)** do vượt giới hạn API miễn phí của Google:

- **15 requests/phút**
- **1500 requests/ngày**

## Giải pháp đã triển khai

### 1. Tăng cường Retry Logic với Exponential Backoff

**File:** `src/services/aiPromptBasedExtractor.ts`

```typescript
// Tăng từ 3 lần thử → 5 lần thử
const maxRetries = 5;

// Thời gian chờ tăng dần: 3s, 6s, 12s, 24s, 48s
const waitTime = Math.pow(2, attempt) * 1500;
```

**Lợi ích:**
- Tự động retry khi gặp 429 error
- Thời gian chờ tăng dần để tránh spam API
- Tổng thời gian chờ tối đa: ~93 giây (3+6+12+24+48)

### 2. Error Message Thông Minh

**File:** `src/components/ImportCandidatesDialog.tsx`

```typescript
// Phát hiện rate limit error
const isRateLimitError = errorMessage.includes('rate limit') ||
                         errorMessage.includes('429') ||
                         errorMessage.includes('Too Many Requests');

if (isRateLimitError) {
  toast({
    title: "⏳ Gemini API Rate Limit",
    description: "Đã vượt giới hạn API của Gemini. Vui lòng đợi 1-2 phút trước khi import tiếp.",
    variant: "destructive",
    duration: 8000,
  });
}
```

**Lợi ích:**
- Thông báo rõ ràng bằng tiếng Việt
- Hướng dẫn user đợi 1-2 phút
- Hiển thị 8 giây để user đọc kỹ

### 3. Console Logging Chi Tiết

```typescript
console.warn(`⏳ Gemini API rate limit hit (429). Waiting ${waitTime/1000}s before retry... (attempt ${attempt}/${maxRetries})`);
console.warn(`💡 TIP: If this persists, wait 1-2 minutes before importing again.`);
```

## Hướng dẫn sử dụng

### Khi gặp lỗi Rate Limit:

1. **Đợi 1-2 phút** trước khi import tiếp
2. **Không spam click** nút Import nhiều lần
3. **Import từng file một** thay vì batch nhiều file

### Theo dõi giới hạn:

- Xem Console (F12) để theo dõi số lần retry
- Thông báo toast sẽ hiện khi vượt limit
- Progress bar sẽ hiển thị "Vượt giới hạn API - đợi 1-2 phút"

## Cải tiến trong tương lai

### Nếu vẫn gặp vấn đề thường xuyên:

1. **Upgrade API Key:**
   - Chuyển sang Gemini API Paid Plan
   - Giới hạn cao hơn: 1000+ requests/phút

2. **Request Batching:**
   - Gộp nhiều prompts vào 1 request (đã implement)
   - Giảm số lượng API calls

3. **Local Caching:**
   - Cache kết quả AI extraction
   - Tránh re-process cùng 1 CV nhiều lần

4. **Queue System:**
   - Implement hàng đợi cho batch import
   - Tự động throttle requests

## Test

Đã test với:
- ✅ TypeScript compilation: Không lỗi
- ✅ Code committed: `b8e108a`
- ✅ Pushed to GitHub: `origin/main`

## Migration Database

Đã tạo 2 migrations để thêm đầy đủ 33 AI extraction prompts:

1. `20251103000010_create_ai_extraction_prompts_aligned_with_schema.sql`
   - Tạo 12 prompts ban đầu

2. `20251103000020_add_remaining_21_prompts.sql`
   - Bổ sung 21 prompts còn thiếu
   - Tổng cộng: 33 prompts (6 cho candidates + 27 cho candidate_profiles)

## Kết luận

✅ **Đã fix xong lỗi 429 Rate Limit**

Giờ hệ thống sẽ:
- Tự động retry với exponential backoff
- Thông báo rõ ràng khi vượt limit
- Hướng dẫn user cách xử lý

**Lưu ý:** Nếu import nhiều CV liên tục, vẫn có thể gặp rate limit. Đợi 1-2 phút là cách tốt nhất.
