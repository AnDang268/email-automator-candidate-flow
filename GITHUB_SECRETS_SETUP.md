# 🔐 GitHub Secrets Setup - Thông số chính xác

## 📋 **Thông tin Supabase đã có:**

✅ **Project Details:**
- **Project ID**: `gfsokdunlgahmjdarwaf`
- **URL**: `https://gfsokdunlgahmjdarwaf.supabase.co`
- **Database Password**: `Kh0iNguyenAn@`
- **Database Host**: `db.gfsokdunlgahmjdarwaf.supabase.co`

## 🎯 **GitHub Secrets cần thêm:**

### 📍 **Truy cập GitHub Secrets:**
1. Vào: https://github.com/AnDang268/email-automator-candidate-flow/settings/secrets/actions
2. Click **"New repository secret"**
3. Thêm từng secret dưới đây:

### 🔑 **Secret #1: SUPABASE_PROJECT_REF**
```
Name: SUPABASE_PROJECT_REF
Value: gfsokdunlgahmjdarwaf
```

### 🔑 **Secret #2: SUPABASE_DB_PASSWORD**
```
Name: SUPABASE_DB_PASSWORD
Value: Kh0iNguyenAn@
```

### 🔑 **Secret #3: SUPABASE_ACCESS_TOKEN**
```
Name: SUPABASE_ACCESS_TOKEN
Value: [Cần lấy từ Supabase Dashboard]
```

## 🎫 **Cách lấy SUPABASE_ACCESS_TOKEN:**

### 📝 **Bước 1: Tạo Access Token**
1. Vào Supabase Dashboard: https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf
2. **Settings** → **Access Tokens** (sidebar trái)
3. Click **"Create token"** 
4. **Name**: `GitHub Actions Deployment`
5. **Scopes**: Chọn tất cả (hoặc ít nhất là `write:all`)
6. Click **"Create token"**
7. **Copy token** (dạng `sbp_xxxxxxxxxxxx`)

### 📝 **Bước 2: Thêm vào GitHub**
```
Name: SUPABASE_ACCESS_TOKEN
Value: sbp_xxxxxxxxxxxx (token vừa tạo)
```

## ✅ **Tóm tắt 3 Secrets:**

| Secret Name | Value | Status |
|-------------|-------|--------|
| `SUPABASE_PROJECT_REF` | `gfsokdunlgahmjdarwaf` | ✅ Ready |
| `SUPABASE_DB_PASSWORD` | `Kh0iNguyenAn@` | ✅ Ready |
| `SUPABASE_ACCESS_TOKEN` | `sbp_xxx...` | ⚠️ Cần tạo |

## 🧪 **Test Setup:**

Sau khi thêm đầy đủ 3 secrets:

1. Vào GitHub Actions: https://github.com/AnDang268/email-automator-candidate-flow/actions
2. Chọn **"Test Supabase Setup"** workflow
3. Click **"Run workflow"** → **"Run workflow"**
4. Đợi kết quả → phải PASS tất cả steps

## 🚀 **Auto-Deploy sẽ chạy:**

Sau khi test PASS, mọi thay đổi trong `supabase/migrations/` sẽ tự động deploy!

## 🛡️ **Bảo mật:**

- ❌ **KHÔNG** commit password hoặc tokens vào code
- ✅ **CHỈ** sử dụng GitHub Secrets
- ✅ **Kiểm tra** permissions của Access Token

---

## 📞 **Ready to go!**

**Next steps:**
1. Tạo SUPABASE_ACCESS_TOKEN (5 phút)
2. Thêm 3 secrets vào GitHub (2 phút)
3. Run test workflow (1 phút)
4. Verify auto-deployment works! 🎉