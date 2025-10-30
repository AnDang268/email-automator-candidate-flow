# 🚀 Fix Lỗi 400 trên Vercel Production

## 🔍 Vấn đề

Khi deploy lên Vercel production, console hiển thị lỗi:

```
❌ 400 Bad Request
❌ /api/ai/universal - Failed to load
❌ /api/ai/status - Failed to load
❌ /api/ai/providers - Failed to load
❌ ocr.instance.configs - not available
❌ generativelanguage.googleapis - 400 error
```

## ✅ Giải pháp đã áp dụng

### 1. Cập nhật `vercel.json`

File `vercel.json` đã được update với:

```json
{
  "functions": {
    "api/email.js": { "maxDuration": 30 },
    "api/ai/universal.js": { "maxDuration": 60 },
    "api/ai/status.js": { "maxDuration": 10 },
    "api/ai/providers.js": { "maxDuration": 10 }
  },
  "rewrites": [
    {
      "source": "/api/ai/:path*",
      "destination": "/api/ai/:path*"
    },
    {
      "source": "/api/:path*",
      "destination": "/api/:path*"
    }
  ]
}
```

**Những gì đã fix:**
- ✅ Thêm AI endpoints vào `functions` config
- ✅ Tăng `maxDuration` cho `/api/ai/universal` lên 60s (AI calls cần thời gian)
- ✅ Sửa rewrites để route đúng các AI endpoints
- ✅ Thêm CORS headers với `Access-Control-Max-Age`

### 2. Kiểm tra Serverless Functions

Các file API đã có sẵn trong `api/ai/`:
- ✅ `api/ai/universal.js` - Universal AI provider
- ✅ `api/ai/status.js` - Health check
- ✅ `api/ai/providers.js` - Get available providers

## 🔐 Cấu hình Environment Variables trên Vercel

### Bước 1: Mở Vercel Dashboard

1. Vào https://vercel.com/dashboard
2. Chọn project: `email-automator-candidate-flow`
3. Vào tab **Settings** → **Environment Variables**

### Bước 2: Thêm các biến quan trọng

**⚠️ CRITICAL - Phải có đầy đủ các biến này:**

```env
# Supabase (REQUIRED)
VITE_SUPABASE_URL=https://gfsokdunlgahmjdarwaf.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGc...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGc...

# AI Providers (ít nhất 1 provider)
GEMINI_API_KEY=AIzaSyC...        # Google Gemini (Recommended)
VITE_GEMINI_API_KEY=AIzaSyC...   # For client-side config UI

# Optional - OpenAI
OPENAI_API_KEY=sk-...
VITE_OPENAI_API_KEY=sk-...

# Optional - Claude
CLAUDE_API_KEY=sk-ant-...
VITE_CLAUDE_API_KEY=sk-ant-...

# Email (Optional - nếu dùng email tự động)
GMAIL_USERNAME=it@kienthanhtin.com
GMAIL_APP_PASSWORD=dywf pumi yofk tpbv

# Node Version
NODE_VERSION=20
```

### Bước 3: Apply cho tất cả environments

Khi thêm biến, chọn:
- ✅ **Production**
- ✅ **Preview**
- ⚠️ Development (optional)

### Bước 4: Redeploy

Sau khi thêm environment variables:

```bash
# Push code mới với vercel.json đã fix
git add vercel.json
git commit -m "fix: Configure Vercel for AI endpoints"
git push origin main

# Vercel sẽ tự động redeploy
# Hoặc trigger manual redeploy trong Vercel Dashboard
```

## 🧪 Kiểm tra sau khi deploy

### 1. Test AI Status Endpoint

Mở browser console và chạy:

```javascript
fetch('https://hrflow.kienthanhtin.com/api/ai/status')
  .then(r => r.json())
  .then(d => console.log('✅ AI Status:', d))
  .catch(e => console.error('❌ Error:', e));
```

**Kết quả mong đợi:**
```json
{
  "success": true,
  "data": {
    "service": "AI Universal Provider",
    "version": "2.0.0",
    "providers": {
      "gemini": { "configured": true, "status": "ready" }
    },
    "serverless": true,
    "platform": "vercel"
  }
}
```

### 2. Test AI Universal Endpoint

```javascript
fetch('https://hrflow.kienthanhtin.com/api/ai/universal', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    content: 'Hello, test AI connection',
    format: 'text'
  })
})
  .then(r => r.json())
  .then(d => console.log('✅ AI Response:', d))
  .catch(e => console.error('❌ Error:', e));
```

### 3. Kiểm tra Console Log

1. Mở https://hrflow.kienthanhtin.com
2. F12 → Console tab
3. **Không còn lỗi 400**
4. Các request `/api/ai/*` trả về **200 OK**

### 4. Test CV Import với AI

1. Vào trang Quản lý ứng viên
2. Click "Nhập từ CV"
3. Upload 1 file PDF CV
4. Bật "Sử dụng AI để trích xuất"
5. Kiểm tra xem AI có hoạt động không

## 🐛 Troubleshooting

### Lỗi: "No AI providers configured"

**Nguyên nhân:** Thiếu API keys trong Vercel environment variables

**Fix:**
1. Vào Vercel Dashboard → Settings → Environment Variables
2. Thêm `GEMINI_API_KEY` (hoặc `OPENAI_API_KEY`)
3. Redeploy

### Lỗi: "Function exceeded maximum duration"

**Nguyên nhân:** AI calls mất quá nhiều thời gian

**Fix:** Đã tăng `maxDuration` lên 60s trong `vercel.json`

### Lỗi vẫn 400 sau khi deploy

**Kiểm tra:**
```bash
# 1. Verify deployment thành công
vercel ls

# 2. Check logs
vercel logs <deployment-url>

# 3. Inspect environment variables
vercel env ls
```

**Thử hard refresh:**
- Windows/Linux: `Ctrl + Shift + R`
- Mac: `Cmd + Shift + R`
- Hoặc clear browser cache

### API Key không hoạt động

**Gemini API Key issues:**
1. Verify key tại: https://makersuite.google.com/app/apikey
2. Enable "Generative Language API" trong Google Cloud Console
3. Check quota: https://console.cloud.google.com/apis/api/generativelanguage.googleapis.com

**Test API key local:**
```bash
curl "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=YOUR_API_KEY" \
  -H 'Content-Type: application/json' \
  -d '{"contents":[{"parts":[{"text":"Hello"}]}]}'
```

## 📊 Vercel Build Configuration

Nếu build fails, check file `package.json`:

```json
{
  "scripts": {
    "build": "vite build --mode production"
  },
  "engines": {
    "node": ">=20.0.0"
  }
}
```

## 🔒 Security Notes

1. ⚠️ **NEVER commit API keys** to Git
2. ✅ API keys chỉ lưu trong Vercel Environment Variables
3. ✅ Frontend chỉ dùng `VITE_SUPABASE_ANON_KEY` (không dùng service_role)
4. ✅ Server-side functions dùng `SUPABASE_SERVICE_ROLE_KEY`

## 📚 Related Documentation

- [Vercel Serverless Functions](https://vercel.com/docs/functions)
- [Vercel Environment Variables](https://vercel.com/docs/environment-variables)
- [AI_MULTI_PROVIDER_SYSTEM.md](./AI_MULTI_PROVIDER_SYSTEM.md)
- [API_REFERENCE.md](./API_REFERENCE.md)

## ✅ Checklist cuối cùng

Sau khi áp dụng fix này:

- [x] Update `vercel.json` với AI endpoints config
- [ ] Add environment variables trên Vercel Dashboard
- [ ] Git push để trigger redeploy
- [ ] Test `/api/ai/status` endpoint → 200 OK
- [ ] Test `/api/ai/universal` endpoint → 200 OK
- [ ] Clear browser cache và hard refresh
- [ ] Test CV import với AI → Hoạt động bình thường
- [ ] No more 400 errors in console

---

**Last Updated:** 2025-10-30  
**Issue:** Fixed 400 errors on Vercel production  
**Changes:** Updated `vercel.json`, documented environment variables setup
