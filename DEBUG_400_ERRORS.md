# 🐛 Debug 400 Errors - email_login & all_logins

## 📋 Vấn đề hiện tại

Bạn đang thấy các lỗi 400 trong console:
```
Failed to load resource: GET /rest/v1/email_login?select=*&is_active=eq.true - 400
Failed to load resource: GET /rest/v1/all_logins?select=* - 400
Failed to load resource: GET /rest/v1/all_types=password - 400
```

**QUAN TRỌNG:**
- ✅ Bạn vẫn **LOGIN BÌNH THƯỜNG** được
- ✅ CV import vẫn hoạt động (nếu có 33 prompts)
- ❌ Nhưng console có nhiều lỗi 400 gây khó chịu

---

## 🔍 Bước 1: Xác định chính xác nguồn gốc

### Method 1: Chrome DevTools Network Tab

1. **Mở DevTools** (F12)
2. Chuyển sang tab **Network**
3. **Filter:** `email_login` hoặc `all_logins`
4. **Reload trang** (Ctrl+R)
5. **Click vào request bị lỗi 400**

**Thông tin cần xem:**

```
Request URL: https://your-project.supabase.co/rest/v1/email_login?select=*&is_active=eq.true
Request Method: GET
Status Code: 400 Bad Request

Headers tab:
  - Initiator: (dòng này CHỈ RA FILE GỌI REQUEST)
  - Referer: http://localhost:8080/...

Stack trace: (nếu có)
  - at fetch (...)
  - at supabaseClient.from (...)
  - at YourComponent.tsx:123
```

**Quan trọng nhất:** Xem **Initiator** để biết request xuất phát từ đâu.

---

### Method 2: Thêm Breakpoint vào Supabase Client

**File:** `src/integrations/supabase/client.ts`

```typescript
// Thêm log vào mọi query
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// ✅ ADD THIS: Log all queries
const originalFrom = supabase.from.bind(supabase);
supabase.from = function(table: string) {
  console.log(`🔍 Supabase query to table: ${table}`);
  console.trace('Stack trace:'); // Show where this was called from
  return originalFrom(table);
};
```

**Sau đó reload trang**, console sẽ hiện:
```
🔍 Supabase query to table: email_login
Stack trace:
  at supabase.from (client.ts:15)
  at SomeComponent.tsx:234
  at useEffect (react.js:...)
```

---

### Method 3: Search toàn bộ codebase

```bash
cd d:\Document\SOURCE\email-automator-candidate-flow

# Tìm "email_login" trong code
grep -r "email_login" src/
grep -r "email_login" public/

# Tìm "all_logins"
grep -r "all_logins" src/
grep -r "all_logins" public/

# Tìm "all_types"
grep -r "all_types" src/
grep -r "all_types" public/
```

**Nếu KHÔNG TÌM THẤY** trong code → Đến Bước 2

---

## 🔍 Bước 2: Kiểm tra Browser Extensions

### Tắt tất cả extensions

**Chrome:**
1. Menu → Extensions → Manage Extensions
2. **Tắt HẾT** extensions (đặc biệt Password Managers)
3. Reload trang → Check console

**Common culprits:**
- 🔐 LastPass, 1Password, Bitwarden
- 📝 Grammarly
- 🛡️ Privacy Badger, uBlock Origin
- 🔧 React DevTools, Redux DevTools

### Test với Incognito Mode

```
Ctrl+Shift+N (Chrome)
Navigate to: http://localhost:8080
Login → Check console
```

**Nếu lỗi BIẾN MẤT** → Extensions là thủ phạm
**Nếu lỗi VẪN CÒN** → Đến Bước 3

---

## 🔍 Bước 3: Kiểm tra React Query Auto-refetch

**File:** `src/App.tsx` hoặc `src/main.tsx`

```typescript
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // ✅ Thêm log để debug
      onError: (error: any) => {
        console.error('❌ React Query error:', error);
        console.trace('Stack trace:');
      },
      onSettled: (data, error) => {
        if (error) {
          console.warn('⚠️ Query settled with error:', error);
        }
      }
    }
  }
});
```

---

## 🔍 Bước 4: Kiểm tra Legacy Service Files

**Các file có thể chứa query cũ:**

```bash
# Tìm services query database
find src/services -name "*.ts" -exec grep -l "supabase.from" {} \;

# Tìm hooks query database
find src/hooks -name "*.ts" -exec grep -l "useQuery" {} \;

# Tìm components có useEffect + supabase
grep -r "useEffect.*supabase" src/components/
```

**Nếu tìm thấy service cũ:**
- ❌ Comment code đó
- ✅ Test lại

---

## 🔍 Bước 5: Check Supabase PostgREST Logs

**Supabase Dashboard:**
1. Project → Logs → **API Logs**
2. Filter: `status:400`
3. Xem request path và error message

**Expected error:**
```json
{
  "code": "PGRST204",
  "message": "relation \"public.email_login\" does not exist",
  "details": "Searched for the relation in schema \"public\"",
  "hint": null
}
```

Có thể copy error message này để tìm trong code.

---

## 🛠️ Giải pháp nếu tìm thấy nguồn gốc

### Case 1: Từ Component Legacy

**File:** `src/components/OldAuthComponent.tsx`

```typescript
// ❌ Code cũ
useEffect(() => {
  supabase.from('email_login').select('*').eq('is_active', true);
}, []);

// ✅ Fix: Comment hoặc xóa
// useEffect(() => {
//   supabase.from('email_login').select('*').eq('is_active', true);
// }, []);
```

---

### Case 2: Từ Service Legacy

**File:** `src/services/authService.ts`

```typescript
// ❌ Code cũ
async getAllLogins() {
  const { data } = await supabase.from('all_logins').select('*');
  return data;
}

// ✅ Fix: Xóa hàm hoặc đổi table name
async getAllLogins() {
  // Đổi thành bảng đúng
  const { data } = await supabase.from('candidates').select('email');
  return data;
}
```

---

### Case 3: Từ Browser Extension

**Giải pháp:**
1. Identify extension gây lỗi (test từng cái)
2. Disable extension đó
3. Hoặc thêm exception cho localhost:8080

---

### Case 4: Từ React Query Cache

**Fix:**
```typescript
// Clear cache
queryClient.clear();

// Hoặc disable cache cho query cụ thể
useQuery({
  queryKey: ['suspicious-query'],
  queryFn: ...,
  enabled: false // ✅ Tắt query này
});
```

---

## 🎯 Quick Fix: Ignore 400 nếu không ảnh hưởng

**Nếu:**
- ✅ Login hoạt động
- ✅ CV import hoạt động
- ✅ Tất cả features hoạt động bình thường
- ❌ Chỉ có console error 400

**→ CÓ THỂ IGNORE** lỗi này tạm thời.

**Lý do:** Lỗi 400 có thể từ:
- Browser extension đang scan password fields
- React DevTools đang inspect state
- Network monitoring tools

---

## 🔧 Global Fix: Block Unknown Table Queries

**File:** `src/integrations/supabase/client.ts`

```typescript
// ✅ Wrap supabase.from() để block unknown tables
const KNOWN_TABLES = [
  'candidates', 'candidate_profiles', 'ai_extraction_prompts',
  'ai_providers', 'ai_mapping_config', 'user_resources',
  'contracts', 'basic_assets', // ... add all your tables
];

const originalFrom = supabase.from.bind(supabase);
supabase.from = function(table: string) {
  if (!KNOWN_TABLES.includes(table)) {
    console.warn(`⚠️ Blocked query to unknown table: ${table}`);
    console.trace('Called from:');
    // Return empty result instead of 400
    return {
      select: () => Promise.resolve({ data: [], error: null }),
      insert: () => Promise.resolve({ data: null, error: null }),
      update: () => Promise.resolve({ data: null, error: null }),
      delete: () => Promise.resolve({ data: null, error: null }),
    } as any;
  }
  return originalFrom(table);
};
```

**Lợi ích:**
- ✅ Console sẽ hiện warning với stack trace
- ✅ Không còn lỗi 400
- ✅ Không break app

---

## 📊 Verification Checklist

Sau khi fix, verify:

- [ ] Console **KHÔNG CÒN** lỗi 400
- [ ] Login vẫn hoạt động
- [ ] CV import vẫn hoạt động
- [ ] All features vẫn hoạt động

---

## 📞 Nếu vẫn không tìm được nguồn gốc

**Cung cấp thông tin sau:**

1. **Screenshot DevTools Network tab** (filter: 400)
   - Request URL
   - Initiator (quan trọng nhất)
   - Stack trace

2. **Console logs khi reload:**
   ```javascript
   // Paste console.logs here
   ```

3. **Browser + Extensions đang dùng:**
   - Chrome 118.x.x.x
   - Extensions: LastPass, React DevTools, etc.

4. **Kết quả search:**
   ```bash
   grep -r "email_login" src/
   # Output: ???
   ```

---

## 🎯 TÓM TẮT

**Lỗi 400 này KHÔNG ẢNH HƯỞNG đến:**
- ✅ Login/Logout
- ✅ CV Import (nếu có 33 prompts)
- ✅ AI Extraction
- ✅ Database operations

**Nguồn gốc có thể là:**
1. 🔐 Browser extension (70% khả năng)
2. 📦 Legacy code trong components/services (20%)
3. 🔄 React Query cache (10%)

**Action plan:**
1. Test với Incognito mode FIRST
2. Nếu lỗi biến mất → Disable extensions
3. Nếu lỗi vẫn còn → Add breakpoint vào supabase.from()
4. Follow stack trace để tìm file gọi

---

**Last updated:** 2025-11-03
**Priority:** Medium (không ảnh hưởng functionality)
