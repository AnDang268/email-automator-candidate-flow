# 🔧 Giải pháp Fix Import CV 2 Cột (Layout Phức Tạp)

## 📋 Vấn đề phát hiện từ file "BẠCH THỊ TÚ VÂN - AC.pdf"

### CV có layout 2 cột:
```
┌─────────────────────────────────────┐
│  [Ảnh]   │  BẠCH THỊ TÚ VÂN        │
│  Info    │  CONTENT MARKETING       │
│  Contact │                          │
│──────────│  MỤC TIÊU NGHỀ NGHIỆP   │
│  HỌC VẤN │  ...                     │
│  CHỨNG   │  KINH NGHIỆM LÀM VIỆC   │
│  CHỈ     │  - Công ty 1             │
│  KỸ NĂNG │  - Công ty 2             │
│          │  - Công ty 3             │
└──────────┴──────────────────────────┘
```

### ❌ Kết quả extract hiện tại (SAI):
```
Quận Bình Tân BẠCH THỊ TÚ VÂN
HỌC VẤN CONTENT MARKETING
ĐẠI HỌC SÀI GÒN MỤC TIÊU NGHỀ NGHIỆP
2017-2021 Tôi tìm kiếm cơ hội...
CHỨNG CHỈ KINH NGHIỆM LÀM VIỆC
Content Marketing CÔNG TY CP...
```

Thông tin bị **xáo trộn** vì code chỉ join text theo thứ tự xuất hiện, không sắp xếp theo vị trí Y (top→bottom) và X (left→right).

### ✅ Kết quả mong muốn:
```
BẠCH THỊ TÚ VÂN
CONTENT MARKETING
Quận Bình Tân, TP.HCM
037.685.3930
bachtuvan.0109@gmail.com
06.01.1999

MỤC TIÊU NGHỀ NGHIỆP
Tôi tìm kiếm cơ hội...

HỌC VẤN
ĐẠI HỌC SÀI GÒN
2017 - 2021
...

KINH NGHIỆM LÀM VIỆC
CÔNG TY CP TRUYỀN THÔNG DG MEDIA
...
```

---

## 💡 Giải pháp chi tiết

### 1. **Cải thiện Enhanced PDF Text Extractor**

**File cần sửa:** `src/services/enhancedPDFTextExtractor.ts`

#### Vấn đề ở dòng 151-152:
```typescript
// ❌ SAI: Chỉ join text mà không sort theo vị trí
// Sort by Y position if available, then concatenate
extractedText = cleanTexts.join(' ').trim();
```

#### Giải pháp:

**Bước 1:** Parse text commands với thông tin vị trí (X, Y)
```typescript
interface TextCommand {
  type: 'text' | 'position';
  content?: string;
  x?: number;  // Vị trí ngang (left → right)
  y?: number;  // Vị trí dọc (top → bottom)
  width?: number;
  height?: number;
}
```

**Bước 2:** Sort text theo vị trí Y (top→bottom) rồi X (left→right)
```typescript
// ✅ ĐÚNG: Sort text theo vị trí trước khi join
const textsWithPosition = cleanTexts.map((text, index) => ({
  text,
  y: textYPositions[index] || 0,
  x: textXPositions[index] || 0
}));

// Sort: Top to bottom, then left to right
textsWithPosition.sort((a, b) => {
  // Tolerance: Nếu Y khác nhau < 5 pixels → cùng dòng
  if (Math.abs(a.y - b.y) < 5) {
    return a.x - b.x; // Cùng dòng → sort theo X
  }
  return a.y - b.y; // Khác dòng → sort theo Y
});

extractedText = textsWithPosition.map(t => t.text).join(' ').trim();
```

**Bước 3:** Detect column layout và xử lý đặc biệt
```typescript
// Detect 2-column layout
const isMultiColumn = this.detectMultiColumnLayout(textsWithPosition);

if (isMultiColumn) {
  // Process column by column (left → right, top → bottom)
  const columns = this.groupTextByColumns(textsWithPosition);
  extractedText = columns
    .map(col => col.map(t => t.text).join(' '))
    .join('\n\n')
    .trim();
}
```

### 2. **Cải thiện AI Prompts cho CV 2 cột**

**File:** `supabase/migrations/20251103000030_improve_ai_prompts_for_complex_layout.sql`

```sql
-- Update prompt cho full_name để xử lý CV 2 cột
UPDATE ai_extraction_prompts
SET prompt_template =
'Trích xuất TÊN ĐẦY ĐỦ của ứng viên từ CV.

⚠️ QUAN TRỌNG:
- Tên thường ở ĐẦU CV, có thể ở cột trái hoặc giữa trang
- Tên thường viết HOA hoặc in đậm
- Tên có 2-5 từ (VD: NGUYỄN VĂN AN, BẠCH THỊ TÚ VÂN)
- TUYỆT ĐỐI KHÔNG lấy tên công ty, vị trí công việc

❌ KHÔNG PHẢI TÊN:
- Tên công ty (VD: "CÔNG TY CP...", "DG MEDIA")
- Vị trí (VD: "CONTENT MARKETING", "GIÁM ĐỐC")
- Học vấn (VD: "ĐẠI HỌC SÀI GÒN")

✅ CHỈ TRẢ VỀ: Họ và tên đầy đủ của ứng viên (VD: "Nguyễn Văn An")'
WHERE field_name = 'full_name';

-- Update prompt cho phone để nhận diện đúng format Việt Nam
UPDATE ai_extraction_prompts
SET prompt_template =
'Trích xuất SỐ ĐIỆN THOẠI của ứng viên.

Format Việt Nam:
- 10 số: 0901234567
- Có dấu chấm/gạch: 090.123.4567 hoặc 090-123-4567
- Có khoảng trắng: 090 123 4567
- Bắt đầu bằng 0

⚠️ KHÔNG nhầm với:
- Ngày sinh (VD: 06.01.1999)
- Mã zip code
- Số nhà

✅ CHỈ TRẢ VỀ: Số điện thoại 10 chữ số (VD: "0901234567")'
WHERE field_name = 'phone';

-- Update prompt cho email
UPDATE ai_extraction_prompts
SET prompt_template =
'Trích xuất EMAIL của ứng viên.

Format: name@domain.com

⚠️ Kiểm tra kỹ:
- Email cá nhân (gmail, yahoo, outlook)
- KHÔNG lấy email công ty nếu có cả 2
- Email thường ở đầu CV, gần số điện thoại

✅ CHỈ TRẢ VỀ: Địa chỉ email hợp lệ'
WHERE field_name = 'email';
```

### 3. **Thêm validation cho CV 2 cột**

**File:** `src/services/pdfImportFix.ts`

Thêm function detect và handle multi-column layout:

```typescript
/**
 * Detect if CV has multi-column layout
 */
static detectMultiColumnLayout(text: string): boolean {
  // Check for common patterns in 2-column CVs
  const hasContactInfo = /\b(email|phone|điện thoại|email)\b/i.test(text);
  const hasSkillSection = /\b(kỹ năng|skills|chứng chỉ)\b/i.test(text);
  const hasWorkExp = /\b(kinh nghiệm|công ty|experience)\b/i.test(text);

  // If sections appear in weird order → likely 2-column
  const contactIndex = text.search(/\b(email|phone)\b/i);
  const skillIndex = text.search(/\b(kỹ năng|skills)\b/i);
  const workIndex = text.search(/\b(kinh nghiệm|experience)\b/i);

  // Normal CV: contact → education/work → skills
  // 2-column CV: skills might appear before work (left column first)
  if (skillIndex > 0 && workIndex > 0 && skillIndex < workIndex) {
    const distance = workIndex - skillIndex;
    // If very close → likely interleaved 2-column text
    if (distance < 500) {
      console.log('🔍 Detected potential 2-column layout');
      return true;
    }
  }

  return false;
}

/**
 * Post-process extracted text for 2-column CVs
 */
static reorderMultiColumnText(text: string): string {
  // This is a heuristic approach - AI will still do the heavy lifting
  // Just try to make it more readable for AI

  // Common sections in Vietnamese CVs
  const sections = [
    'MỤC TIÊU NGHỀ NGHIỆP',
    'KINH NGHIỆM LÀM VIỆC',
    'HỌC VẤN',
    'KỸ NĂNG',
    'CHỨNG CHỈ',
    'THÔNG TIN CÁ NHÂN'
  ];

  // Try to identify and reorder sections
  let reordered = text;

  // Add line breaks before major sections for better AI parsing
  sections.forEach(section => {
    const regex = new RegExp(`(${section})`, 'gi');
    reordered = reordered.replace(regex, '\n\n$1\n');
  });

  return reordered.trim();
}
```

Sử dụng trong `validateAndExtractPDFContent`:

```typescript
// Sau khi extract text
if (this.detectMultiColumnLayout(extractionResult.text)) {
  console.log('📋 Multi-column CV detected, applying reordering...');
  extractionResult.text = this.reorderMultiColumnText(extractionResult.text);
  warnings.push('CV có layout 2 cột - đã tối ưu hóa cho AI extraction');
}
```

---

## 🧪 Test Plan với file "BẠCH THỊ TÚ VÂN - AC.pdf"

### Test Case 1: Extract thông tin cơ bản
```
✅ Expected:
- Tên: "Bạch Thị Tú Vân" (KHÔNG phải "CONTENT MARKETING")
- Email: "bachtuvan.0109@gmail.com"
- Phone: "037.685.3930" (KHÔNG phải "06.01.1999")
- Birthday: "06.01.1999"
```

### Test Case 2: Extract kinh nghiệm
```
✅ Expected:
- 3 công ty được extract đúng thứ tự timeline
- Vị trí: "Content Marketing"
- Không bị trộn với section "Kỹ năng"
```

### Test Case 3: Extract học vấn
```
✅ Expected:
- Trường: "Đại học Sài Gòn"
- Chuyên ngành: "Marketing & Truyền thông"
- GPA: 3.18/4.0
- Năm: 2017-2021
```

---

## 🚀 Triển khai

### Option 1: Quick Fix (Cải thiện AI Prompts)
**Thời gian:** 30 phút
**Hiệu quả:** 70%

Chỉ cần update AI prompts để xử lý tốt hơn với CV 2 cột:
```sql
-- Run migration
npx supabase migration new improve_ai_prompts_for_complex_layout
-- Paste SQL từ phần 2 ở trên
npx supabase db push
```

### Option 2: Full Fix (Cải thiện PDF Parser + AI Prompts)
**Thời gian:** 2-3 giờ
**Hiệu quả:** 95%

1. Sửa `enhancedPDFTextExtractor.ts` để sort text theo vị trí Y, X
2. Thêm detect multi-column layout
3. Update AI prompts
4. Test với nhiều CV 2 cột khác nhau

---

## ✅ Recommended Approach

**Bắt đầu với Option 1** (Quick Fix):
- Update AI prompts ngay để cải thiện độ chính xác
- Test với file "BẠCH TU VAN - AC.pdf"
- Nếu vẫn chưa đủ tốt → triển khai Option 2

**Lý do:**
- AI (Gemini) rất thông minh, có thể xử lý text xáo trộn nếu có prompts rõ ràng
- Quick fix có thể giải quyết 70-80% trường hợp
- Full fix tốn thời gian hơn nhưng đảm bảo 95%+ accuracy

---

## 📊 Kết quả mong đợi

Sau khi fix:
- ✅ Import thành công CV 2 cột (như BẠCH TU VAN - AC.pdf)
- ✅ Tên không bị nhầm với tên công ty/vị trí
- ✅ Phone không bị nhầm với ngày sinh
- ✅ Email extract chính xác
- ✅ Kinh nghiệm và học vấn không bị xáo trộn

---

**Next Steps:**
1. Chạy migration để update AI prompts (Option 1)
2. Test import file "BẠCH TU VAN - AC.pdf"
3. Kiểm tra kết quả trong database
4. Nếu cần → triển khai Option 2 (full PDF parser fix)
