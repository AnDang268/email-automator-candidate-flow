# 🔐 GitHub Secrets Setup - Thông số chính xác

## 📋 **Thông tin Supabase đã có:**

✅ **Project Details:**
- **Project ID**: `gfsokdunlgahmjdarwaf`
- **URL**: `https://gfsokdunlgahmjdarwaf.supabase.co`
- **Database Password**: `Kh0iNguyenAn@`
- **Database Host**: `db.gfsokdunlgahmjdarwaf.supabase.co`

✅ **API Keys đã có:**
- **Publishable Key**: `sb_publishable_QiI8yd0LzsIphfo_ryZefw_UeXeuYck`
- **Secret Key**: `sb_secret_huXWRGat6aOMtZGPTdeUTg_b3MAACSw`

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

⚠️ **LƯU Ý**: Cần **Service Role key** cho GitHub Actions, không phải publishable key!

#### **Option A: Sử dụng Service Role Key (Khuyến nghị)**
```
Name: SUPABASE_ACCESS_TOKEN
Value: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9... (Service Role key)
```

**Cách lấy Service Role Key:**
1. Vào Supabase Dashboard: https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf/settings/api
2. Tìm **"Service Role"** section (không phải anon public)
3. Copy **Service Role secret** key
4. Key này có nhiều quyền hơn và cần thiết cho migrations

#### **Option B: Tạo Personal Access Token**
```
Name: SUPABASE_ACCESS_TOKEN
Value: sbp_xxxxxxxxxxxx (Personal Access Token)
```

**Cách tạo Personal Access Token:**
1. Vào: https://supabase.com/dashboard/account/tokens
2. **Create new token** → Name: `GitHub Actions Deploy`
3. **Scopes**: `all` hoặc `write:projects`
4. Copy token (dạng `sbp_xxx...`)

## ✅ **Tóm tắt 3 Secrets:**

| Secret Name | Value | Status |
|-------------|-------|--------|
| `SUPABASE_PROJECT_REF` | `gfsokdunlgahmjdarwaf` | ✅ Ready |
| `SUPABASE_DB_PASSWORD` | `Kh0iNguyenAn@` | ✅ Ready |
| `SUPABASE_ACCESS_TOKEN` | Service Role key hoặc Personal token | ⚠️ Cần chọn option |

## 🧪 **Test Setup:**

Sau khi thêm đầy đủ 3 secrets:

1. Vào GitHub Actions: https://github.com/AnDang268/email-automator-candidate-flow/actions
2. Chọn **"Test Supabase Setup"** workflow
3. Click **"Run workflow"** → **"Run workflow"**
4. Đợi kết quả → phải PASS tất cả steps

### 🔍 **Nếu test FAIL:**
- Thử **Option A** trước (Service Role key)
- Nếu vẫn lỗi, thử **Option B** (Personal Access Token)

## 🚀 **Auto-Deploy sẽ chạy:**

Sau khi test PASS, mọi thay đổi trong `supabase/migrations/` sẽ tự động deploy!

## 🛡️ **Bảo mật:**

- ❌ **KHÔNG** commit password hoặc tokens vào code
- ✅ **CHỈ** sử dụng GitHub Secrets
- ✅ **Service Role key** có nhiều quyền - cẩn thận bảo mật

---

## 📞 **Quick Start:**

### 🎯 **Thử ngay Option A (nhanh nhất):**

1. **Service Role Key**: https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf/settings/api
2. **Add 3 secrets**: https://github.com/AnDang268/email-automator-candidate-flow/settings/secrets/actions  
3. **Test workflow**: https://github.com/AnDang268/email-automator-candidate-flow/actions

**🎉 Total time: ~5 phút!**