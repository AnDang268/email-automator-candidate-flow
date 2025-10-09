# 🔒 RLS Security - Detailed Explanation

## Câu hỏi: Fix RLS làm sao không ảnh hưởng đến bảo mật?

### ✅ TL;DR: RLS Fix hiện tại AN TOÀN vì:
1. Chỉ áp dụng cho **authenticated users** (đã đăng nhập)
2. Vẫn yêu cầu **JWT token** hợp lệ từ Supabase Auth
3. Anonymous users **KHÔNG** truy cập được
4. Phù hợp cho internal tools với small team

---

## 📊 So sánh 2 phương án

### Phương án 1: Simple RLS (Đang dùng) ✅

```sql
CREATE POLICY "app_config_all_authenticated"
  ON app_config
  FOR ALL
  TO authenticated  -- Chỉ user đã login
  USING (true)      -- Tất cả authenticated users
  WITH CHECK (true);
```

**Ưu điểm:**
- ✅ Đơn giản, dễ maintain
- ✅ Phù hợp internal tools
- ✅ Không cần quản lý roles phức tạp
- ✅ Performance tốt

**Nhược điểm:**
- ⚠️ Không có role-based access
- ⚠️ Tất cả users có quyền như nhau

**Phù hợp khi:**
- Internal tool (công ty < 50 người)
- Team tin tưởng nhau
- Development/Staging environment
- MVP/Prototype

---

### Phương án 2: Secure RLS (Nâng cao) 🔐

```sql
-- Ví dụ: Chỉ admin và HR mới được sửa candidates
CREATE POLICY "candidates_hr_write"
  ON candidates
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND (profiles.role = 'admin' OR profiles.department = 'HR')
    )
  );
```

**Ưu điểm:**
- ✅ Role-based access control
- ✅ Department isolation
- ✅ Granular permissions
- ✅ Audit trail friendly

**Nhược điểm:**
- ⚠️ Phức tạp hơn nhiều
- ⚠️ Cần thêm columns trong profiles (role, department)
- ⚠️ Performance overhead (nhiều joins)

**Phù hợp khi:**
- Multi-tenant SaaS
- Sensitive data (HR, Finance, Personal data)
- External users access
- Compliance yêu cầu (GDPR, SOC2, ISO 27001)

---

## 🛡️ Bảo mật Multi-layer của Supabase

RLS chỉ là **1 layer** trong security stack:

```
┌─────────────────────────────────────────┐
│  1. Network Layer (HTTPS/TLS)          │ ✅ Encrypt in transit
├─────────────────────────────────────────┤
│  2. Authentication (JWT Token)          │ ✅ Verify user identity
├─────────────────────────────────────────┤
│  3. Row Level Security (RLS)            │ ✅ Control data access  <-- Đây
├─────────────────────────────────────────┤
│  4. Column Permissions                  │ ✅ Hide sensitive columns
├─────────────────────────────────────────┤
│  5. Database Encryption at Rest         │ ✅ Encrypt stored data
└─────────────────────────────────────────┘
```

### Flow kiểm tra bảo mật:

```typescript
// 1. User gọi API
const { data, error } = await supabase
  .from('app_config')
  .select('*');

// 2. Supabase kiểm tra JWT token
if (!validToken) return 401 Unauthorized;

// 3. Supabase kiểm tra RLS policy
if (!policy.allows(user)) return 403 Forbidden;

// 4. Return data
return data;
```

**❌ Nếu không có token:** Lỗi ngay bước 2
**❌ Nếu RLS không cho phép:** Lỗi bước 3
**✅ Cả 2 đều pass:** Mới được data

---

## 🎯 Nên dùng phương án nào?

### Dùng **Simple RLS** nếu:
- [x] Internal tool cho nhân viên công ty
- [x] Team nhỏ (< 50 người)
- [x] Tất cả users đáng tin cậy
- [x] Không có compliance requirements
- [x] Development/Staging environment

### Nâng cấp lên **Secure RLS** nếu:
- [ ] Có external users (khách hàng, partners)
- [ ] Multi-tenant application
- [ ] Sensitive data (CCCD, lương, health records)
- [ ] Compliance required (GDPR, SOC2)
- [ ] Team lớn (> 100 người)
- [ ] Cần audit trail chi tiết

---

## 🚀 Migration Path (Nếu cần nâng cấp)

### Bước 1: Thêm columns vào profiles
```sql
ALTER TABLE profiles ADD COLUMN role VARCHAR(50) DEFAULT 'user';
ALTER TABLE profiles ADD COLUMN department VARCHAR(100);
```

### Bước 2: Phân quyền cho users hiện tại
```sql
-- Set admin cho email cụ thể
UPDATE profiles
SET role = 'admin'
WHERE email = 'admin@kienthanhtin.com';

-- Set department
UPDATE profiles
SET department = 'HR'
WHERE email LIKE '%hr@%';
```

### Bước 3: Apply secure policies
```bash
# Run the secure RLS migration
psql < database/migrations/rls-secure-version.sql
```

### Bước 4: Test thoroughly
```typescript
// Test với different roles
const adminClient = createClient(url, key, { auth: { token: adminToken } });
const hrClient = createClient(url, key, { auth: { token: hrToken } });
const userClient = createClient(url, key, { auth: { token: userToken } });

// Verify permissions
await adminClient.from('app_config').select(); // Should work
await userClient.from('app_config').select('*, value'); // Should fail
```

---

## 📝 Best Practices

### 1. Always use RLS
```sql
-- ❌ BAD: Disable RLS
ALTER TABLE users DISABLE ROW LEVEL SECURITY;

-- ✅ GOOD: Enable RLS always
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
```

### 2. Principle of Least Privilege
```sql
-- ❌ BAD: Give everyone full access
CREATE POLICY "all_access" ON table FOR ALL USING (true);

-- ✅ GOOD: Granular permissions
CREATE POLICY "read_only" ON table FOR SELECT USING (...);
CREATE POLICY "write_admin" ON table FOR INSERT USING (role = 'admin');
```

### 3. Test with different users
```typescript
// Test matrix
const testCases = [
  { user: 'admin', table: 'app_config', action: 'SELECT', expected: 'allow' },
  { user: 'user', table: 'app_config', action: 'INSERT', expected: 'deny' },
  { user: 'hr', table: 'candidates', action: 'UPDATE', expected: 'allow' },
  // ...
];
```

### 4. Monitor policy performance
```sql
-- Check policy evaluation time
EXPLAIN ANALYZE
SELECT * FROM app_config WHERE is_public = true;

-- Create indexes for policy checks
CREATE INDEX idx_profiles_role ON profiles(role);
```

---

## 📚 Resources

- [Supabase RLS Docs](https://supabase.com/docs/guides/auth/row-level-security)
- [PostgreSQL RLS](https://www.postgresql.org/docs/current/ddl-rowsecurity.html)
- [OWASP Access Control](https://owasp.org/www-project-top-ten/2017/A5_2017-Broken_Access_Control)

---

## ❓ FAQs

### Q: RLS có làm chậm database?
**A:** Có, nhưng minimal. Với simple policies (USING true) overhead < 1ms. Với complex policies có joins, có thể 5-10ms. Dùng indexes để optimize.

### Q: Có thể bypass RLS?
**A:** Không, trừ khi dùng service_role key (chỉ server-side). Anonymous key + RLS = absolute protection.

### Q: RLS vs API-level authorization?
**A:** Nên dùng cả 2! RLS = defense in depth. Nếu API có bug, RLS vẫn protect data.

### Q: Test RLS policies như thế nào?
**A:** Dùng `set role` hoặc create test users với different roles. Test matrix tất cả combinations.

---

**Last Updated:** 2025-10-09
**Current Status:** Using Simple RLS (safe for internal tool)
**Next Review:** When team > 50 or adding external users
