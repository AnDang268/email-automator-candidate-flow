# Thêm GitHub Secrets để Deploy lên Vercel

## 📋 Checklist Secrets

### ✅ Đã có (verified từ screenshot):
- [x] `VERCEL_TOKEN`
- [x] `SUPABASE_ACCESS_TOKEN`
- [x] `SUPABASE_DB_PASSWORD`
- [x] `SUPABASE_PROJECT_REF`

### ❌ Cần thêm (để deploy thành công):

## 🔧 Thêm 4 Secrets còn thiếu

Truy cập: https://github.com/AnDang268/email-automator-candidate-flow/settings/secrets/actions

Click nút **"New repository secret"** và thêm từng secret sau:

---

### 1. VERCEL_ORG_ID

**Name:** `VERCEL_ORG_ID`

**Value:**
```
team_HhFyGQppBIi725WmGWNnfYh3
```

**Giải thích:** Organization/Team ID từ Vercel project

---

### 2. VERCEL_PROJECT_ID

**Name:** `VERCEL_PROJECT_ID`

**Value:**
```
prj_zYBDjhUz0ueZFMhuh800epgHqFPc
```

**Giải thích:** Project ID của project "email-automator-candidate-flow" trên Vercel

---

### 3. VITE_SUPABASE_URL

**Name:** `VITE_SUPABASE_URL`

**Value:**
```
https://gfsokdunlgahmjdarwaf.supabase.co
```

**Giải thích:** Supabase project URL (cho frontend build)

---

### 4. VITE_SUPABASE_ANON_KEY

**Name:** `VITE_SUPABASE_ANON_KEY`

**Value:**
```
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTIxMzQ4NzIsImV4cCI6MjA2NzcxMDg3Mn0.5mPYAST4lkTVFhGkND6qb69VCw2Tw0hnXfssK6RtYbw
```

**Giải thích:** Supabase Anonymous Key (public key, cho frontend)

---

## 🚀 Sau khi thêm xong 4 secrets

### Bước 1: Xác nhận đã có đủ secrets

Trang GitHub Secrets phải có tổng cộng **8 secrets**:
- SUPABASE_ACCESS_TOKEN
- SUPABASE_DB_PASSWORD
- SUPABASE_PROJECT_REF
- VERCEL_TOKEN
- **VERCEL_ORG_ID** ← mới thêm
- **VERCEL_PROJECT_ID** ← mới thêm
- **VITE_SUPABASE_URL** ← mới thêm
- **VITE_SUPABASE_ANON_KEY** ← mới thêm

### Bước 2: Trigger deployment

Chạy lệnh sau để tạo commit và trigger GitHub Actions:

```bash
git commit --allow-empty -m "chore: trigger Vercel deployment with complete secrets"
git push origin main
```

### Bước 3: Xác nhận deployment thành công

**3.1. GitHub Actions:**
1. Truy cập: https://github.com/AnDang268/email-automator-candidate-flow/actions
2. Click vào workflow run mới nhất "Deploy to hrflow.kienthanhtin.com"
3. Kiểm tra:
   - ✅ Step "Compute deployment flags" → Phải có output `deploy_vercel=true`
   - ✅ Step "Deploy to Vercel" → Phải chạy thành công (KHÔNG skip)
   - ✅ Toàn bộ workflow có icon xanh ✓

**3.2. Vercel Dashboard:**
1. Truy cập: https://vercel.com/dashboard
2. Chọn project "email-automator-candidate-flow"
3. Tab "Deployments"
4. Phải thấy:
   - ✅ Deployment mới với commit message "chore: trigger Vercel deployment..."
   - ✅ Status: "Ready" với icon xanh
   - ✅ Domain: https://hrflow.kienthanhtin.com

**3.3. Production URL:**
1. Truy cập: https://hrflow.kienthanhtin.com
2. Kiểm tra:
   - ✅ Trang load thành công
   - ✅ Console không còn 406/400 errors (hoặc giảm xuống)
   - ✅ System admin page hoạt động

---

## 🔍 Debug nếu vẫn lỗi

### Nếu step "Deploy to Vercel" vẫn bị skip:

**Kiểm tra GitHub Actions logs:**

Tìm step "Compute deployment flags" và xem output:

```
# ❌ Nếu thấy:
deploy_vercel=false
→ Còn thiếu VERCEL_TOKEN hoặc VERCEL_PROJECT_ID

# ✅ Phải thấy:
deploy_vercel=true
→ Secrets đã đầy đủ
```

### Nếu step "Deploy to Vercel" chạy nhưng lỗi:

**Xem error logs để biết:**
- Token không hợp lệ → Tạo lại token trên Vercel
- Project ID sai → Check lại `.vercel/project.json`
- Org ID sai → Check lại Vercel dashboard

### Nếu Vercel build nhưng production vẫn lỗi:

- Check Vercel logs để xem build có thành công không
- Có thể là vấn đề về environment variables trên Vercel dashboard (khác với GitHub secrets)
- Xem phần "Vercel Environment Variables" bên dưới

---

## 🌐 Vercel Environment Variables (Nếu cần)

Ngoài GitHub Secrets, Vercel dashboard cũng có Environment Variables riêng.

**Truy cập:** https://vercel.com/[your-team]/email-automator-candidate-flow/settings/environment-variables

Đảm bảo có:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `VITE_PRODUCTION_URL` = `https://hrflow.kienthanhtin.com`

**Note:** GitHub Actions sẽ pass env vars khi deploy, nên thường KHÔNG cần set trên Vercel dashboard. Nhưng nếu vẫn lỗi, kiểm tra để chắc chắn.

---

## ✅ Kết quả mong đợi

Sau khi hoàn thành:

1. ✅ Commit mới → Push lên GitHub
2. ✅ GitHub Actions tự động trigger
3. ✅ Workflow chạy thành công với step "Deploy to Vercel"
4. ✅ Vercel nhận được deployment request
5. ✅ Vercel build và deploy code mới
6. ✅ Production URL cập nhật với code mới
7. ✅ RLS policies mới được apply (3 errors giảm hơn nữa)

---

**Tạo ngày:** 2025-10-12
**Tham khảo:**
- Workflow: `.github/workflows/deploy-to-production.yml`
- Vercel config: `.vercel/project.json`
- Environment: `.env`
