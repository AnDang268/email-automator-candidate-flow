# 🚨 Hướng Dẫn Sửa Lỗi CORS - AI Services

## 📋 Tóm Tắt Vấn Đề

Khi đổi tên từ `geminiAIService` thành `aiService`, các lỗi CORS xuất hiện do:

1. **AI Services gọi trực tiếp từ browser** đến Google Gemini API
2. **Gemini API không cho phép CORS** từ domain frontend
3. **Browser block requests** với message: `Access-Control-Allow-Origin header is missing`

## 🛠️ Giải Pháp Đã Triển Khai

### 1. **AI Proxy Server** (Port 3002)
- File: `api/ai-proxy.js`
- Chạy trên server-side (Node.js)
- Proxy requests từ frontend đến AI APIs
- **CORS headers** được cấu hình cho frontend domain

### 2. **Proxied AI Service**
- File: `src/services/proxiedAIService.ts`
- Gọi qua `/api/ai/*` routes (được proxy bởi Vite)
- **Không có CORS issues** vì gọi same-origin

### 3. **Enhanced AI Services**
- File: `src/services/aiService.ts` - **PRIORITY 1**: Proxied service, **FALLBACK**: Direct API
- File: `src/services/aiDocumentService.ts` - Cập nhật sử dụng proxy

### 4. **Vite Proxy Configuration**
- File: `vite.config.ts`
- Route `/api/ai/*` → `localhost:3002` (AI Proxy)
- Route `/api/*` → `localhost:3001` (Email Server)

## 🚀 Cách Khởi Động Hệ Thống

### Option 1: Automatic (Recommended)
```bash
# Windows
start-all.bat

# Sẽ tự động start:
# - Frontend (Port 8080)
# - Email Server (Port 3001) 
# - AI Proxy (Port 3002)
```

### Option 2: Manual
```bash
# Terminal 1: Frontend
npm run dev

# Terminal 2: Email Server  
npm run email-server

# Terminal 3: AI Proxy
npm run ai-proxy
```

### Option 3: Single Command
```bash
npm run dev:full
# Requires: npm install -g concurrently
```

## 🔍 Kiểm Tra Lỗi

### 1. **Check AI Proxy Status**
```bash
curl http://localhost:3002/health
# Expected: {"status":"ok","service":"ai-proxy"}
```

### 2. **Check Frontend Proxy**
```bash
curl http://localhost:8080/api/ai/status
# Expected: AI service status
```

### 3. **Monitor Browser Console**
Look for:
- ✅ `🔄 Attempting CORS-free proxied AI extraction...`
- ✅ `✅ Proxied AI extraction successful!`
- ❌ `⚠️ Proxied AI service failed, falling back to direct API:`

## 🐛 Troubleshooting

### Lỗi: "AI Proxy Server not running"
```bash
# Check if port 3002 is occupied
netstat -ano | findstr :3002

# Kill process if needed
taskkill /PID <PID> /F

# Restart AI proxy
npm run ai-proxy
```

### Lỗi: "Failed to fetch /api/ai/gemini"
1. **Check Vite proxy** in `vite.config.ts`
2. **Check AI Proxy logs** for errors
3. **Verify Gemini API key** in Supabase `app_config` table

### Lỗi: "Gemini API key not found"
```sql
-- Check Supabase app_config
SELECT key, value, is_encrypted 
FROM app_config 
WHERE key = 'ai.gemini.api_key';

-- Insert if missing
INSERT INTO app_config (key, value, category, data_type, is_encrypted)
VALUES ('ai.gemini.api_key', 'YOUR_API_KEY', 'ai', 'string', true);
```

### Lỗi vẫn còn CORS
1. **Clear browser cache** and hard refresh (Ctrl+Shift+R)
2. **Check network tab** - requests should go to `localhost:8080/api/ai/*`
3. **Verify all 3 servers** are running
4. **Check AI service priority** - should try proxy first

## 📁 Files Modified for CORS Fix

```
api/
├── ai-proxy.js                    # NEW: AI Proxy Server
src/services/
├── proxiedAIService.ts            # NEW: CORS-free AI service
├── aiService.ts                   # UPDATED: Priority proxy > direct
├── aiDocumentService.ts           # UPDATED: Use proxy first
vite.config.ts                     # UPDATED: AI proxy routing
package.json                       # UPDATED: New scripts
start-all.bat                      # NEW: Easy startup
```

## 🔧 Architecture Flow

```
Browser → Frontend (8080) → Vite Proxy → AI Proxy (3002) → Gemini API
                         → Vite Proxy → Email Server (3001)
```

**Key Benefits:**
- ✅ **No CORS issues** - All requests are same-origin to frontend
- ✅ **Fallback system** - Direct API if proxy fails
- ✅ **Easy development** - Single domain for all services
- ✅ **Production ready** - Can deploy proxy as separate service

## 📞 Next Steps

1. **Test với file CV mới** để verify CORS fix
2. **Monitor console logs** để ensure proxy routing works
3. **Kiểm tra AI extraction quality** với proxied service
4. **Deploy AI proxy** to production nếu cần

---

**Note**: Lỗi CORS là do browser security policy, không phải lỗi code. Proxy server là giải pháp standard và professional cho vấn đề này.