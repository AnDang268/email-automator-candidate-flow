# 🧠 CONFIGURATION MAPPING KNOWLEDGE BASE

## 🚨 CRITICAL ISSUES IDENTIFIED & SOLUTIONS

### **Issue 1: Email Backend URL Inconsistency**

#### **Problem:**
Frontend services có 3 different URL patterns gây confusion:

```typescript
// RealSMTPService.ts - Line 32-33
private static readonly EMAIL_SERVER_URL = import.meta.env.VITE_EMAIL_API_URL || 
  (typeof window !== 'undefined' ? window.location.origin + '/api' : 'http://localhost:3001');
```

#### **Current State:**
- Development UI: `http://localhost:8082`
- Email Server: `http://localhost:3001/send-email` 
- Vercel API: `http://localhost:8082/api/send-email` (doesn't exist in dev)
- Missing env var: `VITE_EMAIL_API_URL`

#### **Solution:**
```bash
# .env file - ADD THIS LINE
VITE_EMAIL_API_URL=http://localhost:3001
```

---

### **Issue 2: Database Config Key Mismatch**

#### **Problem:**
API code searches for wrong database keys:

```javascript
// api/send-email.js - Lines 42-47 (WRONG KEYS)
.in('key', [
  'email.smtp.gmail.user',        // ← DOESN'T EXIST
  'email.smtp.gmail.password',    // ✅ EXISTS
  'email.smtp.gmail.host',        // ← DOESN'T EXIST  
  'email.smtp.gmail.port'         // ✅ EXISTS
])
```

#### **Database Reality:**
```json
// Actual keys in app_config table:
"email.config.gmail": {
  "smtp_username": "nhansu@kienthanhtin.com",
  "smtp_host": "smtp.gmail.com", 
  "smtp_port": 587
}
"email.smtp.gmail.password": "zkhc fsfr hpwi osrg" (encrypted)
"email.smtp.gmail.port": "587"
```

#### **Solution Applied:**
✅ Fixed in `api/send-email.js` to search for correct keys and parse JSON config

---

### **Issue 3: Service Layer Data Flow Inconsistency**

#### **Problem:**
```mermaid
graph TD
    A[UI Component] --> B[UnifiedEmailService]
    B --> C[RealSMTPService] 
    C --> D[Backend API]
    D --> E[Database]
    
    F[Data Mismatch] --> B
    G[Wrong URL] --> C
    H[Wrong Keys] --> D
```

#### **Current Flow Issues:**
1. **UnifiedEmailService** expects `EmailConfig` object
2. **RealSMTPService** calls backend API directly
3. **Backend API** reads from database with wrong keys
4. **No unified config source**

#### **Corrected Flow:**
```mermaid
graph TD
    A[UI Component] --> B[UnifiedEmailService]
    B --> C[configService.getEmailConfig]
    C --> D[app_config table]
    B --> E[RealSMTPService with correct config]
    E --> F[Backend API with working keys]
```

---

## 🎯 MANDATORY RULES TO PREVENT FUTURE ISSUES

### **Rule 1: Single Source of Truth for Config**

```typescript
// ✅ ALWAYS use configService for email config
const emailConfig = await configService.getEmailConfig('gmail');

// ❌ NEVER hardcode or duplicate config keys
const GMAIL_USER = 'nhansu@kienthanhtin.com'; // DON'T DO THIS
```

### **Rule 2: Consistent Database Keys Pattern**

```sql
-- ✅ USE THIS PATTERN:
email.config.{provider}         -- JSON config object
email.smtp.{provider}.password  -- Encrypted secrets only
email.smtp.{provider}.port      -- Simple overrides only

-- ❌ AVOID FRAGMENTED KEYS:
email.smtp.{provider}.user      -- Put in config JSON instead
email.smtp.{provider}.host      -- Put in config JSON instead
```

### **Rule 3: Environment-Aware URL Configuration**

```typescript
// ✅ ALWAYS define service URLs in env
// .env
VITE_EMAIL_API_URL=http://localhost:3001

// Service code
private static readonly EMAIL_SERVER_URL = import.meta.env.VITE_EMAIL_API_URL;
```

### **Rule 4: Config Validation on Startup**

```typescript
// ✅ ADD TO APP INITIALIZATION
export async function validateEmailConfig() {
  const requiredConfigs = [
    'email.config.gmail',
    'email.smtp.gmail.password'
  ];
  
  for (const key of requiredConfigs) {
    const value = await configService.getConfig(key);
    if (!value) {
      throw new Error(`Missing required config: ${key}`);
    }
  }
}
```

### **Rule 5: API Endpoint Consistency**

```typescript
// ✅ STANDARD PATTERN:
// Development: http://localhost:3001/send-email
// Production:  https://yourdomain.com/api/send-email

// Backend APIs should accept same payload format:
interface StandardEmailPayload {
  to: string;
  subject: string;
  htmlContent?: string;
  textContent?: string;
  // ... consistent fields
}
```

---

## 📋 TESTING CHECKLIST

Before deploying any email-related changes:

### **✅ Database Config Check**
- [ ] Verify all required keys exist in `app_config`
- [ ] Test `configService.getEmailConfig()` returns valid data
- [ ] Confirm encrypted passwords are accessible

### **✅ Service Integration Check** 
- [ ] Test UnifiedEmailService with real config
- [ ] Verify RealSMTPService connects to correct backend
- [ ] Confirm backend API parses database config correctly

### **✅ End-to-End Flow Check**
- [ ] Send test email from UI component
- [ ] Verify email reaches SMTP server successfully
- [ ] Check email_logs table records transaction

### **✅ Environment Check**
- [ ] All required env variables defined
- [ ] URLs resolve correctly in dev/staging/prod
- [ ] No hardcoded values in service code

---

## 🔧 QUICK FIXES APPLIED

### **Fix 1: Environment Variable**
```bash
# Added to .env
VITE_EMAIL_API_URL=http://localhost:3001
```

### **Fix 2: API Config Keys** 
```javascript
// Updated api/send-email.js
.in('key', [
  'email.config.gmail',           // ✅ Correct JSON config
  'email.smtp.gmail.password',    // ✅ Encrypted password
  'email.smtp.gmail.host',        // ✅ Optional override
  'email.smtp.gmail.port'         // ✅ Optional override
])
```

### **Fix 3: Config Parsing Logic**
```javascript
// Updated parsing in api/send-email.js
if (item.key === 'email.config.gmail') {
  const gmailConfig = JSON.parse(item.value || '{}');
  config.user = gmailConfig.smtp_username;
  config.host = gmailConfig.smtp_host;
  config.port = gmailConfig.smtp_port;
}
```

---

## 🚀 FUTURE-PROOF ARCHITECTURE

### **Recommended Service Architecture:**

```typescript
// Core config service
class ConfigService {
  async getEmailProvider(name: string): Promise<EmailProvider> {
    // Returns unified config object
  }
}

// Provider-specific services
class GmailSMTPProvider implements EmailProvider {
  async sendEmail(payload: EmailPayload): Promise<EmailResult> {
    // Gmail-specific logic
  }
}

// Unified email service
class EmailService {
  async sendEmail(payload: EmailPayload): Promise<EmailResult> {
    const provider = await this.getActiveProvider();
    return await provider.sendEmail(payload);
  }
}
```

### **Database Schema Best Practices:**

```sql
-- Unified config table
CREATE TABLE email_providers (
  id UUID PRIMARY KEY,
  name TEXT UNIQUE NOT NULL,
  provider_type TEXT NOT NULL, -- 'smtp', 'api', 'webhook'
  config JSONB NOT NULL,
  encrypted_secrets JSONB,
  is_active BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Example config structure
{
  "smtp_host": "smtp.gmail.com",
  "smtp_port": 587,
  "smtp_username": "user@domain.com",
  "smtp_use_tls": true,
  "from_name": "Company Name"
}

-- Encrypted secrets (separate)
{
  "smtp_password": "encrypted_app_password"
}
```

---

## 🎯 KEY TAKEAWAYS

1. **Always use unified config service** - không fragment config keys
2. **Environment variables for URLs** - không hardcode endpoints  
3. **Validate config on startup** - catch issues early
4. **Test end-to-end flow** - từ UI đến database
5. **Document mapping clearly** - cho developers khác

**This knowledge base prevents recurring configuration mapping issues.**