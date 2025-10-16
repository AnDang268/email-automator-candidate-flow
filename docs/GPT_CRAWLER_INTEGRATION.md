# 🕷️ GPT Crawler Integration

## Overview
Integrated **GPT Crawler functionality** for processing ChatGPT share links and creating knowledge files for Custom GPT.

## Analysis Results
**Link**: `https://chatgpt.com/share/68ad1004-05c4-8005-b3d2-0342954bbcea`
- Title: "ChatGPT - 10X Value - KTT"
- Size: 1.4MB with rich content ✅
- Contains conversation data ✅
- Missing `__NEXT_DATA__` structure ❌
- Requires JavaScript rendering ⚠️

## Solutions

### Built-in GPT Crawler
**Location**: `/email/gpt-crawler`
- Batch processing ✅
- Standard knowledge file format ✅
- Enhanced extraction & error handling ✅
- Multiple output formats (JSON/Markdown) ✅

**Usage:**
1. Navigate to `/email/gpt-crawler`
2. Paste ChatGPT share links
3. Click "Create Knowledge File"
4. Download & upload to Custom GPT

### External GPT-Crawler (Advanced)
**Setup:**
```bash
git clone https://github.com/BuilderIO/gpt-crawler
cd gpt-crawler && npm install
```

**Config** (`config.ts`):
```typescript
export const config = {
  url: "https://chatgpt.com/share/68ad1004-05c4-8005-b3d2-0342954bbcea",
  match: "https://chatgpt.com/share/**",
  selector: ".conversation, article, [data-testid*='conversation']",
  maxPagesToCrawl: 10,
  outputFileName: "chatgpt-knowledge.json",
  onVisitPage: async ({ page }) => {
    await page.waitForTimeout(5000);
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(3000);
  }
};
```

## Comparison

| Feature | ShareLink | Built-in | External |
|---------|-----------|----------|----------|
| Single URL | ✅ | ✅ | ✅ |
| Batch Processing | ❌ | ✅ | ✅ |
| JS Rendering | ❌ | ⚠️ | ✅ |
| GPT Format | ⚠️ | ✅ | ✅ |
| Setup | 🟢 Easy | 🟢 Easy | 🟡 Medium |
| Quality | 🟡 | 🟡 | 🟢 |

## Recommendations

### Immediate
1. Use built-in GPT Crawler at `/email/gpt-crawler`
2. Add link: `https://chatgpt.com/share/68ad1004-05c4-8005-b3d2-0342954bbcea`
3. Generate & upload knowledge file

### Advanced
1. Setup external GPT-Crawler with Puppeteer
2. Use config above for JavaScript rendering
3. Get highest quality extracted content

## Demo Files
- `demo-custom-gpt.json` - Ready for ChatGPT upload
- `demo-knowledge-report.md` - Human-readable report
- `ChatGPT-10X-Value-KTT.md` - Formatted document

## Next Steps
1. Test built-in crawler with your link
2. Setup external tool if higher quality needed
3. Batch process multiple ChatGPT links
4. Create Custom GPT with knowledge files

**Status**: ✅ Ready to use

