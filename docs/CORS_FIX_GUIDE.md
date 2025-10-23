# 🔧 HƯỚNG DẪN SỬA LỖI CORS - GEMINI AI

## 🚨 Vấn đề
Khi upgrade từ `geminiAIService` thành `aiService`, hệ thống gặp lỗi CORS khi gọi Gemini API trực tiếp từ browser:

```
Access to fetch at 'https://generativelanguage.googleapis.com/v1beta/models?key=...' 
from origin 'https://hrflow.kienthanthin.com' has been blocked by CORS policy
```

## ✅ Giải pháp đã triển khai

### 1. **AI Proxy Server** (Port 3002)
- **File:** `api/ai-proxy.js`
- **Chức năng:** Server trung gian xử lý requests đến Gemini API
- **Lợi ích:** 
  - ✅ Không CORS (server-to-server)
  - ✅ Bảo vệ API key
  - ✅ Hỗ trợ multiple providers (Gemini, OpenAI, Claude)

### 2. **Proxied AI Service** 
- **File:** `src/services/proxiedAIService.ts`
- **Chức năng:** Client service gọi đến AI proxy thay vì trực tiếp API
- **Pattern:** Fallback gracefully nếu proxy không available

### 3. **Updated Vite Config**
- **Proxy config:** `/api/ai/*` → `localhost:3002`
- **Frontend requests:** `/api/ai/gemini` → AI Proxy → Gemini API

## 🚀 Cách sử dụng

### **Khởi động hệ thống:**
\`\`\`powershell
# Terminal 1: Frontend (localhost:8080)
npm run dev

# Terminal 2: Email Server (localhost:3001) 
cd server && npm run dev

# Terminal 3: AI Proxy (localhost:3002)
npm run ai-proxy

# Hoặc all-in-one:
npm run dev:full
\`\`\`

### **Kiểm tra AI Proxy:**
\`\`\`powershell
# Health check
Invoke-RestMethod -Uri "http://localhost:3002/health" -Method Get

# Test Gemini
$body = @{
    content = "Say hello"
    model = "gemini-1.5-flash-latest"
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://localhost:3002/api/ai/gemini" -Method Post -Body $body -ContentType "application/json"
\`\`\`

## 🔄 Migration từ direct calls

### **Trước (có CORS):**
\`\`\`typescript
// Direct call to Gemini API
const response = await fetch(\`https://generativelanguage.googleapis.com/...\`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(payload)
});
\`\`\`

### **Sau (CORS-free):**
\`\`\`typescript
import { proxiedAIService } from './proxiedAIService';

// Via proxy
const result = await proxiedAIService.extractCVData(text, 'gemini');
\`\`\`

## 📋 Checklist sửa lỗi

- [x] ✅ AI Proxy Server (`api/ai-proxy.js`)
- [x] ✅ Proxied AI Service (`src/services/proxiedAIService.ts`)
- [x] ✅ Updated Vite proxy config
- [x] ✅ Updated aiService với fallback logic
- [x] ✅ Updated aiDocumentService
- [x] ✅ Package.json scripts
- [ ] 🔄 Test trên production domain

## 🐛 Troubleshooting

### **Nếu vẫn gặp CORS:**
1. **Kiểm tra AI Proxy chạy:** `http://localhost:3002/health`
2. **Xem console logs:** Proxy có nhận request không?
3. **Check Gemini API key:** Trong Supabase `app_config` table
4. **Restart tất cả servers**

### **Fallback behavior:**
1. **Ưu tiên:** Proxied AI Service (CORS-free)
2. **Backup:** Direct API calls (có thể bị CORS)
3. **Final:** Regex-based extraction (không cần AI)

## 🎯 Kết quả mong đợi

- ✅ CV import hoạt động không lỗi CORS
- ✅ AI extraction qua proxy
- ✅ Backward compatibility với old code
- ✅ Multiple AI providers support
- ✅ Production-ready deployment

## 📞 Support

Nếu vẫn gặp vấn đề:
1. Check browser DevTools Network tab
2. Check server logs (ports 3001, 3002)
3. Verify Supabase AI config keys
4. Test với simple curl/Invoke-RestMethod commands