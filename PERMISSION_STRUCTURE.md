# 📋 PERMISSION STRUCTURE DOCUMENTATION

## 🎯 Overview

Hệ thống phân quyền sử dụng **cấu trúc phân cấp 4 levels**:

| Level | UI Type | Description | Example |
|-------|---------|-------------|---------|
| 0 | **MODULE** | Nhóm chức năng | `email_automation` |
| 1 | **MENU** | Menu trong sidebar | N/A (chưa implement) |
| 2 | **PAGE/TAB** | Trang hoặc Tab | `email_automation.scheduled.view` |
| 3 | **ACTION** | Nút chức năng | `email_automation.scheduled.add` |

---

## 📧 EMAIL AUTOMATION - Chi tiết phân quyền

### **1. Tab "Email đã đặt lịch"** (Dashboard)

| Permission Code | UI Type | Vị trí trong UI | Permission Function |
|----------------|---------|----------------|---------------------|
| `email_automation_scheduled_view` | **TAB** | Dashboard > Tab "Email đã đặt lịch" | `can.viewEmailAutomation()` |
| `email_automation_scheduled_add` | **ACTION** | Button "Đặt lịch" trong Dashboard | `can.addEmailAutomation()` |
| `email_automation_scheduled_edit` | **ACTION** | Button "Edit" trong Scheduled Email list | `can.editEmailAutomation()` |
| `email_automation_scheduled_delete` | **ACTION** | Button "Delete" trong Scheduled Email list | `can.deleteEmailAutomation()` |

**📍 Vị trí:**
```
Dashboard > HR Management
├── Tab: Ứng viên
├── Tab: Talent Pool
└── Tab: Email đã đặt lịch ← Cần permission: email_automation_scheduled_view
    ├── Component: ScheduledEmailManagement
    ├── Button: Làm mới (Add) ← Cần: email_automation_scheduled_add
    └── Table: Danh sách scheduled emails
        ├── Edit button ← Cần: email_automation_scheduled_edit
        └── Delete button ← Cần: email_automation_scheduled_delete
```

---

### **2. Tab "Scheduled Email Worker"** (Email Config)

| Permission Code | UI Type | Vị trí trong UI | Permission Function |
|----------------|---------|----------------|---------------------|
| `email_automation_worker_view` | **TAB** | Email Config > Tab "Scheduled Email Worker" | `can.viewEmailAutomationWorker()` |
| `email_automation_worker_edit` | **ACTION** | Edit worker settings | `can.editEmailAutomationWorker()` |

**📍 Vị trí:**
```
Sidebar > Quản trị hệ thống > Cấu hình Email (/email-config)
├── Tab: Current Configurations
├── Tab: Create New
└── Tab: Scheduled Email Worker ← Cần permission: email_automation_worker_view
    ├── Component: ScheduledEmailWorkerSettings
    └── Edit settings ← Cần: email_automation_worker_edit
```

---

## ✅ Mapping: Permission Code → UI Location

### **Email Automation Permissions:**

```
email_automation (MODULE - không hiển thị trực tiếp)
│
├── scheduled (Tab group)
│   ├── view → Dashboard > Tab "Email đã đặt lịch"
│   ├── add → Button "Đặt lịch email"
│   ├── edit → Edit scheduled email
│   └── delete → Delete scheduled email
│
└── worker (Tab group)
    ├── view → Email Config > Tab "Scheduled Email Worker"
    └── edit → Edit worker settings
```

---

## 🔍 Cách kiểm tra permissions đã được grant:

### **1. Via SQL:**
```sql
-- Xem tất cả permissions của email module
SELECT * FROM permission_ui_catalog WHERE module = 'email';

-- Xem permissions của một role cụ thể
SELECT * FROM get_permission_documentation('email');

-- Kiểm tra role admin có permissions gì
SELECT p.code, p.name, rp.granted
FROM permissions p
JOIN role_permissions rp ON p.id = rp.permission_id
JOIN roles r ON rp.role_id = r.id
WHERE r.code = 'admin' AND p.code LIKE 'email_automation%';
```

### **2. Via Browser Console:**

Mở DevTools (F12), vào Console, gõ:
```javascript
// Check permissions object
console.log(permissions);

// Check specific email automation permissions
console.log({
  viewTab: permissions?.email_automation?.scheduled?.view,
  addEmail: permissions?.email_automation?.scheduled?.add,
  viewWorker: permissions?.email_automation?.worker?.view
});

// Check permission functions
console.log({
  viewEmailAutomation: can.viewEmailAutomation(),
  addEmailAutomation: can.addEmailAutomation(),
  viewEmailAutomationWorker: can.viewEmailAutomationWorker()
});
```

---

## 🐛 Troubleshooting

### **Vấn đề: Tab không hiển thị sau khi grant permissions**

**Checklist:**
1. ✅ **Refresh page** (Ctrl+Shift+R)
2. ✅ **Check console logs:**
   - `"✅ Loaded permissions from relational tables"` → OK
   - `"⚠️ Relational permissions not available"` → Run migrations again
3. ✅ **Check permissions object trong console**
4. ✅ **Verify RPC functions exist:**
   ```sql
   SELECT proname FROM pg_proc WHERE proname LIKE '%permission%';
   ```

### **Vấn đề: Console shows "⚠️ Relational permissions not available"**

**Solution:**
1. Run migrations trong đúng order:
   ```bash
   20251123000002_enhance_relational_permissions.sql
   20251123000003_create_permission_rpc_functions.sql
   20251123000004_grant_email_automation_to_admin.sql
   20251123000005_add_permission_ui_metadata.sql
   ```
2. Check trigger exists:
   ```sql
   SELECT * FROM pg_trigger WHERE tgname = 'sync_permissions_trigger';
   ```

### **Vấn đề: Permissions granted nhưng vẫn không thấy UI**

**Possible causes:**
1. **Permission check function sai** → Check code ở usePermissions.tsx
2. **JSONB chưa sync** → Chạy lại sync manually:
   ```sql
   SELECT sync_jsonb_to_relational_nested();
   ```
3. **Component check sai permission** → Check component code

---

## 📊 Current Status

| Feature | Permission Code | Status | UI Location |
|---------|----------------|--------|-------------|
| Email đã đặt lịch Tab | `email_automation_scheduled_view` | ✅ Implemented | Dashboard |
| Đặt lịch Email Button | `email_automation_scheduled_add` | ✅ Implemented | Dashboard |
| Worker Settings Tab | `email_automation_worker_view` | ✅ Implemented | Email Config |
| Edit Worker Settings | `email_automation_worker_edit` | ✅ Implemented | Email Config |

---

## 🔐 Admin Roles với Email Automation

Các roles sau đã được **auto-grant** email_automation permissions:
- ✅ `super_admin`
- ✅ `hr_admin`
- ✅ `admin`

Nếu role khác cần permissions, thêm manually trong **Permission Management UI**.

---

## 📝 Notes

1. **Nested structure** trong database được flatten trong UI checks:
   - DB: `email_automation.scheduled.view`
   - JS: `permissions?.email_automation?.scheduled?.view`

2. **Backward compatibility**: Hệ thống vẫn check cả flat structure:
   ```javascript
   permissions?.email_automation?.scheduled?.view ||  // Nested (mới)
   permissions?.email_automation?.view               // Flat (cũ)
   ```

3. **isSuperAdmin bypass**: Super admin luôn có access mọi permissions (hardcoded).
