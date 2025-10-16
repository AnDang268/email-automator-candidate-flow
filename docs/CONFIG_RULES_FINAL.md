# CONFIG SYSTEM RULES - PHIÊN BẢN CUỐI CÙNG

## 📋 HIỆN TRẠNG APP_CONFIG (Từ data thực tế)

### 🔴 EMAIL CONFIGS - HIỆN CÓ 3 HỆ THỐNG TRÙNG LẶP:

#### **1. Simple SMTP Keys (CHUẨN - SẼ GIỮ LẠI)**
```sql
smtp_host = 'smtp.gmail.com'
smtp_port = '587'
smtp_secure = 'false'
smtp_username = 'nhansu@kienthanhtin.com'
smtp_password = 'dywf pumi yofk tpbv'
smtp_from_email = 'nhansu@kienthanhtin.com'
smtp_from_name = 'Kiên Thành Tín HR'
```

#### **2. Complex JSON Configs (CŨ - SẼ XÓA SAU KHI UPDATE CODE)**
```sql
'email.config.gmail' = JSON config
'email.config.gmail.password' = 'zkhcfsfrhpwiosrg' (encrypted)
'email.config.gmail_smtp' = JSON config khác
```

#### **3. Gmail Specific Configs (TRÙNG - SẼ XÓA)**
```sql
'email.smtp.gmail.host' = 'smtp.gmail.com'
'email.smtp.gmail.port' = '587'
'email.smtp.gmail.user' = 'nhansu@kienthanhtin.com'
'email.smtp.gmail.password' = 'zkhc fsfr hpwi osrg' (encrypted)
```

### 🔴 AI CONFIGS - TRÙNG LẶP:
```sql
'ai.gemini.model' = 'gemini-1.5-flash-latest'
'ai.provider.gemini.model' = 'gemini-1.5-flash-latest'  # ← XÓA
```

---

## 🎯 RULES THỐNG NHẤT CONFIG SYSTEM

### **RULE 1: EMAIL CONFIG CHUẨN**
**Chỉ sử dụng Simple SMTP Keys:**
```sql
smtp_host         → SMTP server host
smtp_port         → SMTP server port
smtp_secure       → 'true' cho SSL, 'false' cho TLS
smtp_username     → SMTP username (email)
smtp_password     → SMTP password (App Password)
smtp_from_email   → From email address
smtp_from_name    → From display name
```

**Code phải đọc từ:**
- `api/email.js` ✅ (đã đúng)
- `EmailConfigService` ✅ (đã đúng)

### **RULE 2: AI CONFIG CHUẨN**
**Chỉ sử dụng format `ai.{provider}.{setting}`:**
```sql
ai.gemini.api_key       → API key (encrypted)
ai.gemini.model         → Model name
ai.gemini.temperature   → Temperature setting
ai.gemini.enabled       → Enable/disable
ai.active_provider      → Current active provider
```

### **RULE 3: WEBHOOK CONFIG CHUẨN**
```sql
webhook.{service}.url        → Webhook URL
webhook.{service}.secret_key → Secret key (encrypted)
```

### **RULE 4: SYSTEM CONFIG CHUẨN**
```sql
system.version      → App version
system.status       → System status
system.initialized  → Init flag
```

---

## 🔧 MIGRATION PLAN

### **BƯỚC 1: CẬP NHẬT CODE SỬ DỤNG CONFIG CŨ**

#### A. EmailMethodSwitcher.tsx:231
```typescript
// CŨ (SẼ SỬA):
const key = `email.config.${config.config_name.toLowerCase().replace(/[^a-z0-9]/g, '_')}.password`;

// MỚI:
const passwordValue = await supabase
  .from('app_config')
  .select('value')
  .eq('key', 'smtp_password')
  .single();
```

#### B. send-candidate-status-email/index.ts:97
```typescript
// CŨ (SẼ SỬA):
.eq("key", "email.config.gmail")

// MỚI: Đọc từ multiple SMTP keys
const smtpConfigs = await supabase
  .from('app_config')
  .select('key, value')
  .in('key', ['smtp_host', 'smtp_port', 'smtp_username', 'smtp_password', 'smtp_from_email', 'smtp_from_name']);
```

### **BƯỚC 2: XÓA CONFIGS CŨ SAU KHI UPDATE**

#### A. Configs An Toàn Để Xóa Ngay:
```sql
DELETE FROM app_config WHERE key IN (
  'email.config.gmail_smtp',           -- Không ai dùng
  'email.smtp.gmail.host',             -- Trùng với smtp_host
  'email.smtp.gmail.port',             -- Trùng với smtp_port
  'email.smtp.gmail.user',             -- Trùng với smtp_username
  'email.smtp.gmail.password',         -- Trùng với smtp_password
  'ai.provider.gemini.model',          -- Trùng với ai.gemini.model
  'ai.provider.gemini.enabled',        -- Trùng với ai.gemini.enabled
  'ai.provider.openai.enabled'         -- Không dùng OpenAI
);
```

#### B. Configs Xóa Sau Khi Update Code:
```sql
-- SAU KHI UPDATE EmailMethodSwitcher.tsx
DELETE FROM app_config WHERE key LIKE 'email.config.%.password';

-- SAU KHI UPDATE send-candidate-status-email
DELETE FROM app_config WHERE key IN (
  'email.config.gmail',
  'email.config.n8n_webhook__default_'
);
```

---

## ✅ KẾT QUẢ CUỐI CÙNG

### **EMAIL CONFIGS (7 keys):**
```sql
smtp_host = 'smtp.gmail.com'
smtp_port = '587'
smtp_secure = 'false'
smtp_username = 'nhansu@kienthanhtin.com'
smtp_password = 'dywf pumi yofk tpbv'
smtp_from_email = 'nhansu@kienthanhtin.com'
smtp_from_name = 'Kiên Thành Tín HR'
```

### **WEBHOOK CONFIGS:**
```sql
webhook.n8n_hr_automation.url = 'https://n8n.kienthanhtin.com/webhook/hr-automation'
webhook.n8n_hr_automation.secret_key = 'your-secret-string'
email.method.active = 'N8N'  # hoặc 'DIRECT'
```

### **AI CONFIGS:**
```sql
ai.gemini.api_key = 'AIzaSyCyVP6aC-laG9g3oGoYZc_oheBP1Dy_tEg'
ai.gemini.model = 'gemini-1.5-flash-latest'
ai.gemini.enabled = 'true'
ai.active_provider = 'gemini'
```

---

## 🚨 QUAN TRỌNG

1. **KHÔNG XÓA configs trước khi update code**
2. **Test kỹ sau mỗi bước update**
3. **Backup trước khi thực hiện**
4. **Update code theo đúng thứ tự**