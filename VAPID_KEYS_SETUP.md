# 🔑 VAPID Keys Setup - Quick Guide

## ❓ VAPID Keys Là Gì?

**VAPID = Voluntary Application Server Identification**

Think of it như **"chứng minh thư"** của server khi gửi push notifications:

```
User Browser: "Ai đang gửi notification này?"
Your Server: "Đây là VAPID signature của tôi - chứng minh tôi là chủ app!"
Browser: "OK verified ✅ Tôi sẽ show notification"
```

### ⚠️ Tại Sao Bắt Buộc Phải Có?

**Không có VAPID keys = Push Notifications KHÔNG hoạt động!**

Chrome, Firefox, Safari **BẮT BUỘC** phải có VAPID để:
- ✅ Xác thực server gửi push là hợp lệ (anti-spam)
- ✅ Encrypt communication giữa server và browser
- ✅ Tuân thủ Web Push Protocol chuẩn

---

## 🚀 Setup Nhanh (3 Bước)

### Bước 1: Generate VAPID Keys

**Option A: Dùng npx (không cần install):**
```bash
npx web-push generate-vapid-keys
```

**Option B: Install global rồi dùng:**
```bash
npm install -g web-push
web-push generate-vapid-keys
```

**Output sẽ như này:**
```
=======================================

Public Key:
BEl62iUYgUivxIkv69yViEuiBIa-Iqf9b7jeDCB8bjPr8dYM5JLWUuXYZ...

Private Key:
tUyJqr-L3H9-A7cKR5ByT6mNpQsVwXyZ...

=======================================
```

### Bước 2: Add Public Key vào Frontend

**File:** `.env` (root của project)

```bash
# Web Push VAPID Public Key
VITE_VAPID_PUBLIC_KEY=BEl62iUYgUivxIkv69yViEuiBIa-Iqf9b7jeDCB8bjPr8dYM5JLWUuXYZ...
```

⚠️ **LƯU Ý:** 
- Copy **TOÀN BỘ** public key (rất dài, ~87 ký tự)
- Không có dấu cách ở đầu/cuối
- Không để trong dấu ngoặc kép

### Bước 3: Add Private Key vào Backend

**Nếu dùng n8n webhook:**
- Add environment variable trong n8n workflow:
  ```
  VAPID_PRIVATE_KEY=tUyJqr-L3H9-A7cKR5ByT6mNpQsVwXyZ...
  VAPID_SUBJECT=mailto:your-email@company.com
  ```

**Nếu dùng Supabase Edge Function:**
- Add secret trong Supabase Dashboard:
  - Go to: Project Settings → Edge Functions → Secrets
  - Add: `VAPID_PRIVATE_KEY` = your private key
  - Add: `VAPID_SUBJECT` = mailto:your-email@company.com

---

## ✅ Verify Setup

### 1. Check Frontend (.env exists?)

```bash
# Windows PowerShell
cat .env | Select-String "VITE_VAPID_PUBLIC_KEY"

# Bash/Git Bash
grep VITE_VAPID_PUBLIC_KEY .env
```

Expected output:
```
VITE_VAPID_PUBLIC_KEY=BEl62iUYgUivxIkv69yViEuiBIa...
```

### 2. Restart Dev Server

```bash
# Stop server (Ctrl+C)
# Restart
npm run dev
```

### 3. Test in Browser Console

Mở DevTools (F12) → Console → Paste:

```javascript
// Check VAPID key loaded
console.log('VAPID key:', import.meta.env.VITE_VAPID_PUBLIC_KEY?.substring(0, 20) + '...');

// Should output: "VAPID key: BEl62iUYgUivxIkv69y..."
// NOT: "VAPID key: undefined"
```

---

## 🐛 Troubleshooting

### Issue 1: "VAPID key chưa được cấu hình"

**Lỗi:**
```
Error: Chưa cấu hình VAPID key. Vui lòng liên hệ admin...
```

**Nguyên nhân:** 
- `.env` không có `VITE_VAPID_PUBLIC_KEY`
- Hoặc viết sai tên biến (phải là `VITE_` prefix)
- Hoặc chưa restart dev server

**Fix:**
1. Check `.env` file có dòng `VITE_VAPID_PUBLIC_KEY=...`
2. Restart dev server: `Ctrl+C` → `npm run dev`

### Issue 2: "Invalid public key"

**Lỗi:**
```
DOMException: Failed to subscribe: invalid public key
```

**Nguyên nhân:** 
- VAPID key bị copy sai (thiếu ký tự)
- Hoặc thêm dấu cách/xuống dòng vào key

**Fix:**
1. Re-generate keys: `npx web-push generate-vapid-keys`
2. Copy lại **TOÀN BỘ** public key
3. Paste vào `.env` trên **1 dòng duy nhất**

### Issue 3: Key không load trong browser

**Lỗi:** Console log ra `undefined`

**Fix:**
1. Check file name: Phải là `.env` (có dấu chấm ở đầu)
2. File phải ở root của project (cùng cấp với `package.json`)
3. Biến phải bắt đầu bằng `VITE_` (Vite requirement)
4. Restart dev server

---

## 🔒 Security Best Practices

### ✅ DO:
- ✅ Add `.env` vào `.gitignore` (đã có sẵn)
- ✅ Lưu private key ở server/backend ONLY
- ✅ Public key có thể expose (nó là public!)
- ✅ Generate keys khác nhau cho dev/staging/production

### ❌ DON'T:
- ❌ KHÔNG commit `.env` lên Git
- ❌ KHÔNG share private key cho ai
- ❌ KHÔNG hardcode keys vào source code
- ❌ KHÔNG dùng chung keys cho nhiều projects

---

## 📋 Complete .env Example

**File:** `.env`

```bash
# Supabase (existing)
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# Web Push VAPID Keys (NEW)
VITE_VAPID_PUBLIC_KEY=BEl62iUYgUivxIkv69yViEuiBIa-Iqf9b7jeDCB8bjPr8dYM5JLWUuXYZ...

# API Keys (existing)
VITE_GEMINI_API_KEY=AIzaSy...
```

---

## 🎯 Next Steps After Setup

1. ✅ Generate VAPID keys (done above)
2. ✅ Add to `.env` (done above)
3. ✅ Restart dev server
4. ⏳ Apply database migration (if not done):
   ```sql
   -- Run in Supabase SQL Editor
   -- File: supabase/migrations/20251213000004_create_web_push_system.sql
   ```
5. ⏳ Add `PushNotificationSettings` component to settings page
6. ⏳ Setup backend push sender (n8n or Edge Function)
7. ✅ Test push notifications on mobile

---

## 📞 Need Help?

**VAPID keys vẫn không hoạt động?**

1. Share error message từ browser console
2. Check output của: `cat .env | grep VITE_VAPID`
3. Verify dev server restarted sau khi sửa `.env`

**Backend push sender?**

- Follow guide: `WEB_PUSH_SETUP_GUIDE.md` (section "Backend Push Sender")
- n8n workflow template included
- Supabase Edge Function example included

---

**Generated:** 2025-12-13  
**Author:** GitHub Copilot  
**Next:** Follow `WEB_PUSH_SETUP_GUIDE.md` for complete setup
