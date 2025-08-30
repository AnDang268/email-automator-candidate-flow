# 🕷️ GPT Crawler Integration Guide

## Tổng quan

Dự án đã được tích hợp **GPT Crawler functionality** để xử lý ChatGPT share links hiệu quả hơn và tạo knowledge files cho Custom GPT.

## 🎯 Kết quả phân tích ChatGPT Share Link

### ✅ **Link của bạn**: `https://chatgpt.com/share/68ad1004-05c4-8005-b3d2-0342954bbcea`

**Thông tin phát hiện:**
- **Title**: "ChatGPT - 10X Value - KTT"  
- **HTML Size**: 1.4MB (chứa rich content)
- **Contains conversation data**: ✅ Có
- **Contains mapping structure**: ✅ Có  
- **Contains messages**: ✅ Có

**Vấn đề hiện tại:**
- ❌ Không có `__NEXT_DATA__` (ChatGPT đã thay đổi structure)
- ⚠️ Cần JavaScript rendering để access đầy đủ content
- 🔒 Có access restrictions cho automated crawling

## 🚀 Giải pháp tích hợp

### 1. **Built-in GPT Crawler** (Đã tích hợp)

**Location**: `/email/gpt-crawler`

**Features:**
- ✅ Batch processing multiple ChatGPT links
- ✅ Tạo knowledge files format chuẩn cho Custom GPT
- ✅ Enhanced extraction methods
- ✅ Progress tracking và error handling
- ✅ Multiple output formats (JSON, Markdown)

**Cách sử dụng:**
```bash
# 1. Truy cập trong app
/email/gpt-crawler

# 2. Thêm URLs
- Paste ChatGPT share links
- Add multiple URLs for batch processing

# 3. Process
- Click "Create Knowledge File"
- Download JSON file
- Upload to ChatGPT Custom GPT
```

### 2. **External GPT-Crawler Tool** (Recommended cho advanced use)

**Setup:**
```bash
# Clone GPT-Crawler repository
git clone https://github.com/BuilderIO/gpt-crawler
cd gpt-crawler
npm install
```

**Config file** (`config.ts`):
```typescript
export const config = {
  url: "https://chatgpt.com/share/68ad1004-05c4-8005-b3d2-0342954bbcea",
  match: "https://chatgpt.com/share/**",
  selector: ".conversation, article, [data-testid*='conversation']",
  maxPagesToCrawl: 10,
  outputFileName: "chatgpt-10x-value-knowledge.json",
  
  // Enhanced for ChatGPT
  onVisitPage: ({ page, pushData }) => {
    return new Promise(async (resolve) => {
      // Wait for dynamic content
      await page.waitForTimeout(5000);
      
      // Scroll to load more content
      await page.evaluate(() => {
        window.scrollTo(0, document.body.scrollHeight);
      });
      
      await page.waitForTimeout(3000);
      resolve();
    });
  },
  
  transformDocument: (document) => {
    return {
      ...document,
      platform: 'ChatGPT',
      processedAt: new Date().toISOString(),
      wordCount: document.text ? document.text.split(' ').length : 0,
      shareId: document.url.split('/').pop()
    };
  }
};
```

**Run:**
```bash
npm start
```

## 📊 So sánh các phương pháp

| Feature | ShareLink Processor | Built-in GPT Crawler | External GPT-Crawler |
|---------|-------------------|---------------------|---------------------|
| **Single URL** | ✅ Excellent | ✅ Good | ✅ Excellent |
| **Batch Processing** | ❌ No | ✅ Yes | ✅ Yes |
| **JavaScript Rendering** | ❌ No | ⚠️ Limited | ✅ Full Puppeteer |
| **Custom GPT Format** | ⚠️ Basic | ✅ Optimized | ✅ Perfect |
| **Setup Complexity** | 🟢 Easy | 🟢 Easy | 🟡 Medium |
| **Content Quality** | 🟡 Fallback | 🟡 Enhanced Fallback | 🟢 Best |

## 🎯 Recommendations cho link của bạn

### **Immediate Solution** (Ngay lập tức):
1. Sử dụng **Built-in GPT Crawler** trong app
2. Truy cập `/email/gpt-crawler`
3. Add link: `https://chatgpt.com/share/68ad1004-05c4-8005-b3d2-0342954bbcea`
4. Generate knowledge file
5. Upload JSON vào ChatGPT Custom GPT

### **Advanced Solution** (Cho kết quả tốt nhất):
1. Setup **External GPT-Crawler** với Puppeteer
2. Use config above cho ChatGPT links
3. Run crawler với JavaScript rendering
4. Get high-quality extracted content

### **Manual Solution** (Backup):
1. Mở link trong browser
2. Copy content thủ công
3. Paste vào text file
4. Format thành markdown
5. Convert to JSON cho Custom GPT

## 📁 File Examples

Đã tạo demo files:
- `demo-custom-gpt.json` - Ready for ChatGPT upload
- `demo-knowledge-report.md` - Human-readable report
- `ChatGPT-10X-Value-KTT.md` - Formatted document

## 🔧 Next Steps

1. **Test Built-in Crawler**: Thử nghiệm với link của bạn
2. **Setup External Tool**: Nếu cần quality cao hơn
3. **Batch Process**: Thêm nhiều ChatGPT links khác
4. **Create Custom GPT**: Upload knowledge file vào ChatGPT

---

**Updated**: ${new Date().toLocaleDateString('vi-VN')}  
**Status**: ✅ Ready to use