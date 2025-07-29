# ⚡ Quick Setup - 5 Phút Setup GitHub Secrets

## 🎯 **3 Secrets cần thêm:**

### 📍 **GitHub Secrets URL:**
https://github.com/AnDang268/email-automator-candidate-flow/settings/secrets/actions

### 🔑 **Copy/paste trực tiếp:**

```
Secret 1:
Name: SUPABASE_PROJECT_REF
Value: gfsokdunlgahmjdarwaf

Secret 2:
Name: SUPABASE_DB_PASSWORD  
Value: Kh0iNguyenAn@

Secret 3:
Name: SUPABASE_ACCESS_TOKEN
Value: [Lấy từ bước dưới]
```

## 🔐 **Lấy SUPABASE_ACCESS_TOKEN:**

### **Option A: Service Role Key (Thử trước)**
1. Vào: https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf/settings/api
2. Tìm **"service_role"** key (dài, bắt đầu bằng `eyJ...`)
3. Copy key này làm `SUPABASE_ACCESS_TOKEN`

### **Option B: Personal Token (Nếu A fail)**  
1. Vào: https://supabase.com/dashboard/account/tokens
2. **Create new token** → Name: `GitHub Deploy`
3. Copy token (bắt đầu bằng `sbp_...`)

## 🧪 **Test Setup:**

**URL:** https://github.com/AnDang268/email-automator-candidate-flow/actions

1. Chọn **"Test Supabase Setup"**
2. **Run workflow** → **Run workflow**  
3. Đợi → phải PASS ✅

## 🚀 **Khi PASS:**

- ✅ Auto-deployment active!
- ✅ Migrations sẽ tự động deploy
- ✅ Email system ready!

---

**⏱️ Time: ~5 phút | 🎯 Result: Full automation!**