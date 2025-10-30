# ✅ Checklist Fix Lỗi 400 trên Vercel Production

## 📦 Đã hoàn thành (Automated)

- [x] Update `vercel.json` với AI endpoints config
- [x] Thêm maxDuration cho các AI functions
- [x] Fix rewrites để route đúng `/api/ai/*`
- [x] Thêm CORS headers
- [x] Git commit và push code
- [x] Trigger Vercel deployment

## 🔐 BẠN CẦN LÀM (Manual - QUAN TRỌNG!)

### Bước 1: Thêm Environment Variables trên Vercel

🔗 **Link:** https://vercel.com/dashboard

1. Chọn project: `email-automator-candidate-flow`
2. Vào tab **Settings** → **Environment Variables**
3. Click **Add** và nhập các biến sau:

#### CRITICAL (Phải có - lấy từ file .env local):

```
Key: VITE_SUPABASE_URL
Value: https://gfsokdunlgahmjdarwaf.supabase.co
Environment: ✅ Production, ✅ Preview
```

```
Key: VITE_SUPABASE_ANON_KEY
Value: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTIxMzQ4NzIsImV4cCI6MjA2NzcxMDg3Mn0.5mPYAST4lkTVFhGkND6qb69VCw2Tw0hnXfssK6RtYbw
Environment: ✅ Production, ✅ Preview
```

```
Key: SUPABASE_SERVICE_ROLE_KEY
Value: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1MjEzNDg3MiwiZXhwIjoyMDY3NzEwODcyfQ.O9w2yjwFr9ClmmjsGQxbd7Nu7D15mxrokZ4iD15dnRw
Environment: ✅ Production, ✅ Preview
```

```
Key: GEMINI_API_KEY
Value: AIzaSyCyVP6aC-laG9g3oGoYZc_oheBP1Dy_tEg
Environment: ✅ Production, ✅ Preview
```

```
Key: VITE_GEMINI_API_KEY
Value: AIzaSyCyVP6aC-laG9g3oGoYZc_oheBP1Dy_tEg
Environment: ✅ Production, ✅ Preview
```

#### Optional (Cho email automation):

```
Key: GMAIL_USERNAME
Value: it@kienthanhtin.com
Environment: ✅ Production, ✅ Preview
```

```
Key: GMAIL_APP_PASSWORD
Value: dywf pumi yofk tpbv
Environment: ✅ Production, ✅ Preview
```

### Bước 2: Redeploy (Nếu cần)

Sau khi add environment variables:

1. Vào tab **Deployments**
2. Click vào deployment mới nhất
3. Click **Redeploy** (với nút 3 chấm)
4. Chọn **Redeploy** lần nữa để confirm

⏳ Deployment mất khoảng **2-3 phút**

### Bước 3: Kiểm tra deployment thành công

Sau khi deployment xong (trạng thái **Ready**):

#### 3.1. Test AI Status Endpoint

Mở browser và vào:
```
https://hrflow.kienthanhtin.com/api/ai/status
```

**Kết quả mong đợi:**
```json
{
  "success": true,
  "data": {
    "service": "AI Universal Provider",
    "version": "2.0.0",
    "providers": {
      "gemini": {
        "configured": true,
        "status": "ready"
      }
    },
    "serverless": true,
    "platform": "vercel"
  }
}
```

#### 3.2. Kiểm tra Console Errors

1. Mở: https://hrflow.kienthanhtin.com
2. F12 → Console tab
3. ✅ **Không còn lỗi 400**
4. ✅ **Không còn "not available"**

#### 3.3. Test CV Import với AI

1. Login vào hệ thống
2. Vào trang **Quản lý ứng viên**
3. Click **Nhập từ CV**
4. Upload 1 file PDF
5. Bật **"Sử dụng AI để trích xuất"**
6. ✅ AI extract thành công

## 🐛 Nếu vẫn gặp lỗi

### Lỗi: Still showing 400 errors

**Fix:**
1. Hard refresh browser: **Ctrl + Shift + R** (Windows) hoặc **Cmd + Shift + R** (Mac)
2. Clear browser cache
3. Try incognito/private window

### Lỗi: "No AI providers configured"

**Fix:**
1. Verify đã add đầy đủ environment variables trên Vercel
2. Check `GEMINI_API_KEY` có đúng không
3. Redeploy lại sau khi add env vars

### Lỗi: "Function exceeded maximum duration"

**Fix:**
- Đã cấu hình `maxDuration: 60` trong `vercel.json`
- Nếu vẫn timeout, có thể do API key Gemini bị rate limit
- Check quota tại: https://console.cloud.google.com/apis/api/generativelanguage.googleapis.com

### Check Vercel Logs

```bash
# Install Vercel CLI nếu chưa có
npm i -g vercel

# Login
vercel login

# Xem logs
vercel logs <deployment-url>
```

## 📞 Liên hệ support

Nếu vẫn gặp vấn đề sau khi làm theo checklist:

1. Check file: `docs/VERCEL_PRODUCTION_FIX.md` (detailed guide)
2. Check file: `docs/TROUBLESHOOTING_400_ERRORS.md` (common issues)
3. Screenshot lỗi và gửi qua Slack/Email

---

**Estimated time:** 5-10 phút  
**Critical step:** Add environment variables trên Vercel Dashboard  
**Status:** ⏳ Waiting for manual env vars configuration
