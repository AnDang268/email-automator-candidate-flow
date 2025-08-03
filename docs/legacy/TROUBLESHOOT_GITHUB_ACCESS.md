# 🔧 Troubleshoot GitHub Access - 404 Error

## 🚨 **Lỗi 404 khi truy cập GitHub Secrets?**

### 🔍 **Nguyên nhân có thể:**

1. **Không có quyền access** repository settings
2. **Repository là private** và bạn chưa login GitHub
3. **Link bị sai** hoặc repository name thay đổi

## ✅ **Cách fix:**

### **Bước 1: Đảm bảo login GitHub**

1. Vào https://github.com và đăng nhập
2. Đảm bảo bạn là **owner** hoặc có **admin access** đến repo

### **Bước 2: Truy cập thủ công (không dùng link)**

1. **Vào repository:** https://github.com/AnDang268/email-automator-candidate-flow
2. **Click tab "Settings"** (cuối cùng bên phải)
3. **Sidebar trái:** Click **"Secrets and variables"**
4. **Click:** **"Actions"**
5. **Bây giờ click:** **"New repository secret"**

### **Bước 3: Alternative path nếu vẫn không được**

1. **Vào repository:** https://github.com/AnDang268/email-automator-candidate-flow
2. **URL bar:** Thay đổi thành:
   ```
   https://github.com/AnDang268/email-automator-candidate-flow/settings
   ```
3. **Rồi click:** Secrets and variables → Actions

## 🔑 **Nếu access được, add 3 secrets:**

### **Secret 1:**

- Name: `SUPABASE_PROJECT_REF`
- Value: `gfsokdunlgahmjdarwaf`

### **Secret 2:**

- Name: `SUPABASE_DB_PASSWORD`
- Value: `Kh0iNguyenAn@`

### **Secret 3:**

- Name: `SUPABASE_ACCESS_TOKEN`
- Value: `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1MjEzNDg3MiwiZXhwIjoyMDY3NzEwODcyfQ.O9w2yjwFr9ClmmjsGQxbd7Nu7D15mxrokZ4iD15dnRw`

## 🚫 **Nếu vẫn không access được:**

### **Check permissions:**

1. **Repository owner** phải là tài khoản của bạn
2. **Repository visibility:** Public hoặc bạn phải có access
3. **GitHub permissions:** Account phải có quyền modify settings

### **Alternative: Manual deployment**

Nếu không thể setup GitHub Actions, có thể deploy manual:

1. Install Supabase CLI local
2. Run migrations thủ công
3. Setup sau khi có đầy đủ permissions

## 📞 **Need help?**

**Cho tôi biết:**

1. Bạn có phải owner của repository không?
2. Repository là public hay private?
3. Error message chính xác là gì?

---

**🎯 Mục tiêu: Access được GitHub repository settings để add secrets!**
