# HARDCODED SECRETS FIX GUIDE

## ✅ Completed Fixes:

1. **Supabase client configuration**
   - File: `src/integrations/supabase/client.ts`
   - Fixed: Now uses environment variables with fallback
   - Values also stored in app_config table

2. **Database check script**
   - File: `scripts/check-database.js`  
   - Fixed: Now uses configService to get credentials

3. **Security utilities**
   - File: `src/utils/securityUtils.ts` (NEW)
   - Created: Utility functions that use app_config instead of hardcoded values

## 🔧 Manual Fixes Needed:

### src/pages/Auth.tsx
Replace hardcoded password regex:
```typescript
// OLD:
const passwordRegex = /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d@$!%*#?&]{8,}$/;

// NEW:
import { SecurityUtils } from '@/utils/securityUtils';
const passwordRegexPattern = await SecurityUtils.getPasswordRegex();
const passwordRegex = new RegExp(passwordRegexPattern);
```

## 📊 Secure Configuration Available:

All hardcoded values are now available via app_config:
- `security.password_regex` - Password validation pattern
- `auth.session_timeout` - Session timeout duration  
- `auth.max_login_attempts` - Maximum login attempts
- `email.default_sender` - Default sender email
- `supabase.url` - Supabase project URL
- `supabase.anon_key` - Supabase anonymous key

## 🛡️ Security Benefits:

1. **No hardcoded secrets in source code**
2. **Dynamic configuration updates without deployment**
3. **Environment-specific configurations** 
4. **Encrypted storage for sensitive values**
5. **Audit trail for configuration changes**

## 📋 Usage Examples:

```typescript
import { SecurityUtils } from '@/utils/securityUtils';
import { configService } from '@/services/configService';

// Get password regex
const regex = await SecurityUtils.getPasswordRegex();

// Validate password  
const isValid = await SecurityUtils.validatePassword(userPassword);

// Get any config value
const timeout = await configService.getConfig('auth.session_timeout', '3600');
```
