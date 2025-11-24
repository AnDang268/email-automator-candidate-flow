# 🔍 HOW TO DEBUG PERMISSIONS

## ✅ Quick Check - Sau khi chạy migrations

### **Bước 1: Check Migration Logs**

Sau khi chạy migrations, bạn sẽ thấy output như sau:

```
==========================================
🔍 PERMISSION SYSTEM DEBUG REPORT
==========================================

1️⃣ Checking tables...
  ✅ permissions table exists
  ✅ role_permissions table exists
  ✅ roles table exists

2️⃣ Checking RPC functions...
  ✅ get_user_permissions_relational() exists
  ✅ sync_role_permissions_recursive() exists
  ✅ rebuild_role_permissions_jsonb() exists

3️⃣ Checking triggers...
  ✅ sync_permissions_trigger exists

4️⃣ Permission counts...
  📊 Total permissions defined: 150
  📧 Email automation permissions: 6
  📧 Email templates permissions: 5

5️⃣ Checking admin roles...
  👤 Role: Admin (admin)
     📧 Email automation permissions: 6
        ✓ email_automation_scheduled_view (path: email_automation.scheduled.view)
        ✓ email_automation_scheduled_add (path: email_automation.scheduled.add)
        ✓ email_automation_worker_view (path: email_automation.worker.view)
        ...

==========================================
✅ DIAGNOSTIC COMPLETE
==========================================
```

**Nếu thấy ❌ hoặc ⚠️ → Có vấn đề!**

---

### **Bước 2: Check Browser Console**

1. **Login** với tài khoản admin
2. **Mở DevTools** (F12)
3. **Vào tab Console**
4. **Gõ lệnh:**

```javascript
// 1. Check xem permissions có được load không
console.log("=== PERMISSIONS DEBUG ===");
console.log("Full permissions:", permissions);

// 2. Check cụ thể email_automation
console.log("\n=== EMAIL AUTOMATION ===");
console.log("email_automation object:", permissions?.email_automation);
console.log("scheduled.view:", permissions?.email_automation?.scheduled?.view);
console.log("worker.view:", permissions?.email_automation?.worker?.view);

// 3. Check permission functions
console.log("\n=== PERMISSION FUNCTIONS ===");
console.log("can.viewEmailAutomation():", can.viewEmailAutomation());
console.log("can.viewEmailAutomationWorker():", can.viewEmailAutomationWorker());

// 4. Check user role
console.log("\n=== USER INFO ===");
console.log("Role code:", profile?.role_code);
console.log("Role:", profile?.role);
```

**Expected output nếu OK:**
```javascript
=== PERMISSIONS DEBUG ===
Full permissions: {candidates: {...}, email_automation: {...}, ...}

=== EMAIL AUTOMATION ===
email_automation object: {scheduled: {view: true, add: true, ...}, worker: {view: true, ...}}
scheduled.view: true
worker.view: true

=== PERMISSION FUNCTIONS ===
can.viewEmailAutomation(): true
can.viewEmailAutomationWorker(): true

=== USER INFO ===
Role code: "admin"
```

**Nếu thấy `undefined` hoặc `false` → Có vấn đề!**

---

## 🐛 Troubleshooting

### **Problem 1: Console shows `⚠️ Relational permissions not available`**

**Cause:** RPC function không hoạt động hoặc chưa được tạo.

**Solution:**
1. Check migration `20251123000003` đã chạy thành công chưa
2. Run lại migrations theo thứ tự
3. Check trong database:
   ```sql
   SELECT proname FROM pg_proc WHERE proname LIKE '%permission%';
   ```

---

### **Problem 2: `permissions.email_automation` is `undefined`**

**Cause:** Permissions chưa được sync từ database.

**Solution:**

**Option A: Re-sync from JSONB to Relational**
```sql
SELECT sync_jsonb_to_relational_nested();
```

**Option B: Rebuild JSONB from Relational**
```sql
SELECT rebuild_role_permissions_jsonb(id) FROM roles WHERE code = 'admin';
```

**Option C: Manual grant**
```sql
-- Get IDs
SELECT id FROM roles WHERE code = 'admin';  -- Copy this ID
SELECT id FROM permissions WHERE code = 'email_automation_worker_view';  -- Copy this ID

-- Grant permission
INSERT INTO role_permissions (role_id, permission_id, granted)
VALUES ('<role-id>', '<permission-id>', true)
ON CONFLICT (role_id, permission_id) DO UPDATE SET granted = true;

-- Rebuild JSONB
SELECT rebuild_role_permissions_jsonb('<role-id>');
```

---

### **Problem 3: Permissions OK nhưng Tab vẫn không hiển thị**

**Cause:** Component đang check sai permission function.

**Check:**

1. **Dashboard > Email đã đặt lịch Tab:**
   - File: `src/pages/Dashboard.tsx`
   - Line: ~616
   - Check: `{can.viewEmailAutomation() && (...)`
   - Expected: `can.viewEmailAutomation()` returns `true`

2. **Email Config > Scheduled Email Worker Tab:**
   - File: `src/pages/EmailConfig.tsx`
   - Line: ~325
   - Check: `{can.viewEmailAutomationWorker() && (...)`
   - Expected: `can.viewEmailAutomationWorker()` returns `true`

**Debug in console:**
```javascript
// Check directly trong component render
console.log("Dashboard - can.viewEmailAutomation():", can.viewEmailAutomation());
console.log("EmailConfig - can.viewEmailAutomationWorker():", can.viewEmailAutomationWorker());
```

---

## 📋 Complete Diagnostic Checklist

| # | Check | Command | Expected Result |
|---|-------|---------|-----------------|
| 1 | Migrations ran successfully | Check migration logs | No errors |
| 2 | RPC functions exist | `SELECT proname FROM pg_proc WHERE proname LIKE '%permission%';` | 7+ functions |
| 3 | Trigger exists | `SELECT * FROM pg_trigger WHERE tgname = 'sync_permissions_trigger';` | 1 row |
| 4 | Permissions exist | `SELECT COUNT(*) FROM permissions WHERE code LIKE 'email_automation%';` | 6 rows |
| 5 | Admin has permissions | `SELECT * FROM permission_ui_catalog WHERE module = 'email';` | Shows granted roles |
| 6 | Browser loads permissions | Console: `permissions.email_automation` | Object with nested properties |
| 7 | Permission functions work | Console: `can.viewEmailAutomation()` | `true` |
| 8 | Tabs visible | Visual check in UI | Tabs appear |

---

## 🆘 Still Not Working?

**Run this comprehensive check:**

```sql
-- Email automation permissions cho role admin
SELECT
    p.code,
    p.name,
    p.path,
    p.metadata->>'ui_type' as ui_type,
    p.metadata->>'location' as location,
    rp.granted
FROM permissions p
LEFT JOIN role_permissions rp ON p.id = rp.permission_id
LEFT JOIN roles r ON rp.role_id = r.id AND r.code = 'admin'
WHERE p.code LIKE 'email_automation%'
ORDER BY p.path;
```

**Expected: All rows should have `granted = true`**

Nếu vẫn không OK, **screenshot console log và SQL output** để tôi debug tiếp!
