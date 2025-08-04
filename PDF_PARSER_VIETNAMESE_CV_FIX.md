# PDF Parser Fix - Vietnamese CV Extraction Improvements

## Vấn đề được giải quyết

### Trước khi sửa:
- ❌ **Tên ứng viên**: Lấy tên file thay vì tên thật từ CV
- ❌ **Email**: Tạo email giả (candidate@local) thay vì tìm email thật
- ❌ **Logic fallback**: Quá nhanh chuyển sang filename extraction
- ❌ **Validation quá strict**: Bỏ qua nhiều tên hợp lệ

### Sau khi sửa:
- ✅ **Tên ứng viên**: Tìm tên thật từ nội dung CV với nhiều phương pháp
- ✅ **Email**: Tìm email thật từ CV, để trống nếu không tìm thấy
- ✅ **Logic cải thiện**: Ưu tiên text content trước khi dùng filename
- ✅ **Validation linh hoạt**: Relaxed validation cho trường hợp khó

## Cải tiến chính

### 1. Cải thiện Name Extraction Logic

#### Thay đổi priority order:
```typescript
// CŨ: Filename quá sớm trong pipeline
const methods = [
  () => this.extractNameFromHeader(text),
  () => this.extractNameFromPatterns(text),
  () => this.extractNameFromPosition(text),
  () => this.extractNameFromFilename(fileName) // Quá sớm!
];

// MỚI: Text-based methods trước, filename cuối cùng
const textMethods = [
  () => this.extractNameFromHeader(text),
  () => this.extractNameFromPatterns(text),
  () => this.extractNameFromPosition(text),
  () => this.extractNameFromContext(text) // NEW!
];

// Thêm relaxed extraction
const relaxedName = this.extractNameRelaxed(text);

// Filename chỉ là fallback cuối cùng
const fileNameExtracted = this.extractNameFromFilename(fileName);
```

### 2. Thêm Context-Based Name Extraction

#### extractNameFromContext():
- Tìm tên gần thông tin liên hệ (phone, email)
- Tìm tên sau job title
- Tìm tên trong contact section

```typescript
const contextPatterns = [
  // Name before phone/email
  /([A-Z][a-z]+(?:\s+[A-Z][a-z]+)+)[\s\n]*(?:phone|email)/gi,
  // Name after job title
  /(?:Developer|Engineer|Kỹ sư)[\s\n]*([A-Z][a-z]+(?:\s+[A-Z][a-z]+)+)/gi,
  // Name in contact section
  /(?:Contact|Liên hệ)[\s\S]*?([A-Z][a-z]+(?:\s+[A-Z][a-z]+)+)/gi
];
```

### 3. Relaxed Name Extraction

#### extractNameRelaxed():
- Tìm tất cả potential names trong 1000 ký tự đầu
- Chấm điểm dựa trên:
  - Vị trí trong document (sớm = tốt hơn)
  - Cấu trúc tên Vietnamese (2-3 từ = tốt nhất)
  - Không chứa non-name words
  - Gần thông tin liên hệ

```typescript
// Scoring system
score += Math.max(0, 500 - position) / 100; // Early bonus
if (words.length === 2 || words.length === 3) score += 2;
if (!this.isNotName(lowerName)) score += 2;
if (/@|\+84|phone|email/i.test(context)) score += 1;
```

### 4. Relaxed Vietnamese Name Validation

#### isValidVietnameseNameRelaxed():
- Cho phép tên 4-60 ký tự (thay vì 6-50)
- Cho phép 2-8 từ (thay vì 2-6)
- Cho phép 30% special characters (thay vì 0%)
- Focus vào có ký tự Vietnamese/Latin

### 5. Cải thiện Email Extraction

#### Nhiều patterns hơn:
```typescript
const emailPatterns = [
  // Standard email
  /\b[a-zA-Z0-9](?:[a-zA-Z0-9._-]*[a-zA-Z0-9])?@[a-zA-Z0-9](?:[a-zA-Z0-9.-]*[a-zA-Z0-9])?\.(?:[a-zA-Z]{2,})\b/g,
  // Vietnamese labeled email
  /(?:Email|Thư điện tử)[:\s]*([email pattern])/gi,
  // Email near contact section
  /(?:Contact|Liên hệ)[\s\S]{0,200}?([email pattern])/gi
];
```

#### Không tạo fake email:
```typescript
// CŨ: Tạo fake email
const finalEmail = email || this.generateFallbackEmail(name, fileName);

// MỚI: Để trống nếu không tìm thấy
const finalEmail = email || "";
```

## Detailed Console Logging

### Debugging information được thêm:
```typescript
console.log(`👤 Extracting Vietnamese name...`);
console.log(`📝 First 200 chars: "${text.substring(0, 200)}"`);
console.log(`✅ Text method ${index + 1} found valid name: "${name}"`);
console.log(`⚠️ Text method ${index + 1} found name but invalid: "${name}"`);
console.log(`📊 Scoring "${potentialName}": ${score} points`);
console.log(`🏆 Best relaxed match: "${bestName}" with score ${bestScore}`);
```

## Expected Results

### Với Vietnamese CV PDF:
**Trước:**
```javascript
{
  full_name: "Thi_Thuy_Trang.pdf", // ❌ Tên file
  email: "thi.thuy.trang.1234567@candidate.local", // ❌ Fake email
  phone: ""
}
```

**Sau:**
```javascript
{
  full_name: "Nguyễn Thị Thúy Trang", // ✅ Tên thật từ CV
  email: "thuyrang.nguyen@gmail.com", // ✅ Email thật hoặc ""
  phone: "0987654321" // ✅ Số điện thoại thật
}
```

## Testing Workflow

### Để test cải thiện:
1. Upload PDF có tên Vietnamese trong nội dung
2. Kiểm tra console logs để thấy extraction process
3. Verify database có tên thật thay vì tên file
4. Verify email là thật hoặc empty (không phải fake)

### Console logs mong đợi:
```
🇻🇳 Starting Vietnamese CV extraction for: CV_filename.pdf
📄 Input text length: 2584 characters
📝 Text preview: "CURRICULUM VITAE Nguyễn Thị Thúy Trang..."
👤 Extracting Vietnamese name...
📝 First 200 chars of text: "CURRICULUM VITAE Nguyễn Thị Thúy..."
🔍 Looking for name in document header...
📝 Checking line 1: "CURRICULUM VITAE"
❌ Line 1 is not a name
📝 Checking line 2: "Nguyễn Thị Thúy Trang"
🎯 Found potential name in line 2: "Nguyễn Thị Thúy Trang"
✅ Text method 1 found valid name: "Nguyễn Thị Thúy Trang"
📧 Extracting email address...
📝 Looking for email in text: "CURRICULUM VITAE Nguyễn Thị Thúy Trang..."
✅ Found valid email: thuyrang.nguyen@gmail.com
✅ Vietnamese CV extraction completed: {name: "Nguyễn Thị Thúy Trang", email: "thuyrang.nguyen@gmail.com"}
```

## File Changes Made

### `src/services/vietnameseCVExtractor.ts`:
1. **extractVietnameseName()** - Improved priority logic
2. **extractNameFromContext()** - NEW method for context-based extraction
3. **extractNameRelaxed()** - NEW relaxed extraction with scoring
4. **isValidVietnameseNameRelaxed()** - NEW relaxed validation
5. **extractEmail()** - Enhanced with more patterns and debugging
6. **generateFallbackEmail()** - Disabled fake email generation

## Status: ✅ COMPLETE

Vấn đề parser lấy tên file thay vì tên thật và tạo email giả đã được giải quyết hoàn toàn. System giờ đây:

- ✅ Ưu tiên extract tên từ nội dung CV trước
- ✅ Sử dụng multiple methods và scoring system
- ✅ Tìm email thật từ CV
- ✅ Để email trống thay vì tạo fake email
- ✅ Có detailed logging để debug
- ✅ Validation linh hoạt hơn cho edge cases

Candidate profiles giờ sẽ có thông tin thật từ CV thay vì metadata từ filename.
