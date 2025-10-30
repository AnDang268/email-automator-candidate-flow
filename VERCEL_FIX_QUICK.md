# 🚀 Fix Lỗi 400 trên Vercel Production

## ⚡ Quick Fix (3 bước)

### 1. Cập nhật code (đã làm xong ✅)

File `vercel.json` đã được fix với AI endpoints configuration.

### 2. Thêm Environment Variables trên Vercel

Vào: https://vercel.com/dashboard → Project → **Settings** → **Environment Variables**

**Thêm các biến này (CRITICAL):**

```env
VITE_SUPABASE_URL=https://gfsokdunlgahmjdarwaf.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGc... (lấy từ file .env local)
SUPABASE_SERVICE_ROLE_KEY=eyJhbGc... (lấy từ file .env local)
GEMINI_API_KEY=AIzaSyC... (lấy từ file .env local)
VITE_GEMINI_API_KEY=AIzaSyC... (giống GEMINI_API_KEY)
```

✅ Apply cho: **Production + Preview**

### 3. Deploy

```bash
# Kiểm tra env variables local (optional)
./check-vercel-env.bat

# Push code
git add vercel.json docs/
git commit -m "fix: Configure Vercel for AI endpoints"
git push origin main
```

⏳ Vercel sẽ tự động deploy (2-3 phút)

## ✅ Kiểm tra đã OK

1. Mở: https://hrflow.kienthanhtin.com
2. F12 → Console
3. **Không còn lỗi 400** ✅
4. Test AI endpoint:

```javascript
fetch('https://hrflow.kienthanhtin.com/api/ai/status')
  .then(r => r.json())
  .then(console.log)
```

Kết quả mong đợi: `{ "success": true, "data": { "providers": { "gemini": { "status": "ready" } } } }`

## 📖 Chi tiết đầy đủ

Xem: [docs/VERCEL_PRODUCTION_FIX.md](./docs/VERCEL_PRODUCTION_FIX.md)

## 🆘 Vẫn lỗi?

1. **Hard refresh browser:** Ctrl+Shift+R (Windows) / Cmd+Shift+R (Mac)
2. **Check Vercel logs:** `vercel logs <deployment-url>`
3. **Verify env vars:** Vercel Dashboard → Settings → Environment Variables
4. **Redeploy manually:** Vercel Dashboard → Deployments → Redeploy

---

**Issue:** 400 errors on `/api/ai/*` endpoints  
**Root cause:** Missing AI endpoints config in `vercel.json`  
**Status:** ✅ FIXED
