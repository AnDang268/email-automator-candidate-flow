# PHÂN TÍCH UI THIẾU - SUPER ADMIN

## 📸 HIỆN TRẠNG (Từ Screenshot)

### UI Đang Hiển Thị:
**Sidebar chỉ có 2 sections:**
1. **Ứng viên** (4 items)
   - ✅ Danh sách
   - ✅ Thêm mới
   - ✅ Import CV
   - ✅ Phỏng vấn của tôi

2. **Quản trị** (2 items)
   - ✅ Cấu hình hệ thống (System Admin)
   - ✅ Người dùng

### UI BỊ THIẾU:
**Missing 6 entire sections:**
3. ❌ **Hệ thống Voting** (4 items)
4. ❌ **Báo cáo & Phân tích** (2 items)
5. ❌ **Quản lý tài sản & Hạ tầng** (4 items)
6. ❌ **Lịch & Phỏng vấn** (3 items)
7. ❌ **Email Config** (không hiện trong Quản trị)
8. ❌ **Master Data** (không hiện trong Quản trị)

---

## 🔍 ROOT CAUSE

### Vấn đề: Permissions Thiếu Trong Database

**File:** `src/components/ImprovedAppSidebar.tsx`

Menu items được filter dựa trên `permissionCheck`:
```typescript
const visibleItems = items.filter(item => {
  if (item.permissionCheck === "always") return true;
  return permissionMap[item.permissionCheck]?.() || false;
});
```

**Permission Map (Line 303-340):**
```typescript
const permissionMap: Record<string, () => boolean> = {
  // Candidates
  viewCandidates: can.viewCandidates,
  addCandidate: can.addCandidate,
  importCandidates: can.importCandidates,

  // Voting
  canViewVoteShow: can.viewVoteShow,
  canManageVoteShow: can.manageVoteShow,

  // Analytics
  viewAnalytics: can.viewAnalytics,
  viewEvaluation: can.viewEvaluation,

  // Assets & Infrastructure
  viewAssets: can.viewAssets,
  viewContracts: can.viewContracts,
  viewNetwork: can.viewNetwork,
  viewUserResources: can.viewUserResources,

  // Calendar
  viewCalendar: can.viewCalendar,

  // Admin
  viewUsers: can.viewUsers,
  viewMasterData: can.viewMasterData,
  accessAdminFeatures: can.accessAdminFeatures,  // ← Email Config, System Admin

  // ... và còn nhiều nữa
};
```

---

## 📊 PERMISSIONS CẦN CÓ ĐẦY ĐỦ

### 1. Candidates Module (✅ ĐÃ CÓ)
- viewCandidates
- addCandidate
- editCandidate
- deleteCandidate
- importCandidates
- exportCandidates

### 2. Voting Module (❌ THIẾU)
- viewVoteShow
- manageVoteShow
- voteOnCandidates
- viewVoteResults

### 3. Analytics & Reports (❌ THIẾU)
- viewAnalytics
- viewEvaluation
- exportReports

### 4. Assets & Infrastructure (❌ THIẾU)
- viewAssets
- manageAssets
- viewContracts
- manageContracts
- viewNetwork
- manageNetwork
- viewUserResources
- manageUserResources

### 5. Calendar & Interviews (❌ THIẾU - MỘT PHẦN)
- viewCalendar
- manageCalendar
- scheduleInterviews
- viewEvaluation (overlap with Analytics)

### 6. System Admin (❌ THIẾU - MỘT PHẦN)
- viewUsers ✅ (có)
- manageUsers
- viewRoles
- manageRoles
- viewMasterData ❌
- manageMasterData ❌
- accessAdminFeatures ❌ (CRITICAL - cần cho Email Config)
- viewSystemLogs
- manageSystemSettings

### 7. Email Automation (❌ THIẾU HOÀN TOÀN)
- email_automation.scheduled.view
- email_automation.scheduled.add
- email_automation.scheduled.edit
- email_automation.scheduled.delete
- email_automation.worker.view
- email_automation.worker.edit

---

## 🚨 CRITICAL MISSING PERMISSIONS

### Ưu tiên cao nhất:
1. **accessAdminFeatures** - Để hiện Email Config trong menu
2. **viewMasterData** - Để hiện Danh mục
3. **email_automation.*** - Tất cả email automation permissions

### Ưu tiên cao:
4. **canViewVoteShow / canManageVoteShow** - Voting system
5. **viewAnalytics** - Analytics dashboard
6. **viewAssets, viewContracts, viewNetwork** - Assets management

---

## 🔧 FIX SOLUTION

### Option 1: Grant ALL Permissions (RECOMMENDED)
```sql
-- Run QUICK_FIX_SUPER_ADMIN.sql
-- Grants EVERY permission to super_admin
```

### Option 2: Grant Specific Missing Permissions
```sql
-- Grant critical permissions first
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.code = 'super_admin'
AND p.code IN (
    -- Critical
    'access_admin_features',
    'view_master_data',
    'manage_master_data',

    -- Email automation
    'email_automation',
    'email_automation_scheduled_view',
    'email_automation_scheduled_add',
    'email_automation_scheduled_edit',
    'email_automation_scheduled_delete',
    'email_automation_worker_view',
    'email_automation_worker_edit',

    -- Voting
    'view_vote_show',
    'manage_vote_show',
    'vote_on_candidates',

    -- Analytics
    'view_analytics',
    'view_evaluation',
    'export_reports',

    -- Assets
    'view_assets',
    'manage_assets',
    'view_contracts',
    'manage_contracts',
    'view_network',
    'manage_network',
    'view_user_resources',
    'manage_user_resources',

    -- Calendar
    'view_calendar',
    'manage_calendar',
    'schedule_interviews'
)
AND NOT EXISTS (
    SELECT 1 FROM role_permissions rp2
    WHERE rp2.role_id = r.id
    AND rp2.permission_id = p.id
)
ON CONFLICT DO NOTHING;
```

---

## 📋 VERIFICATION CHECKLIST

### Sau khi grant permissions:

#### 1. Database Check
```sql
-- Should show ~50+ permissions
SELECT COUNT(*)
FROM role_permissions rp
JOIN roles r ON r.id = rp.role_id
WHERE r.code = 'super_admin';
```

#### 2. UI Check (Sidebar should show):
- [ ] Trang chủ
- [ ] **Quản lý ứng viên** (4 items)
- [ ] **Hệ thống Voting** (4 items) ← NEW
- [ ] **Báo cáo & Phân tích** (2 items) ← NEW
- [ ] **Quản lý tài sản & Hạ tầng** (4 items) ← NEW
- [ ] **Lịch & Phỏng vấn** (3 items) ← NEW
- [ ] **Quản trị hệ thống** (7+ items including Email Config) ← EXPANDED

#### 3. Specific Features:
- [ ] Email Config page accessible
- [ ] Scheduled Email Worker tab visible
- [ ] Master Data page accessible
- [ ] Voting pages accessible
- [ ] Analytics dashboard accessible

---

## 🎯 IMMEDIATE ACTION REQUIRED

### Step 1: Run Quick Fix
```bash
# In Supabase SQL Editor
# Copy và run: QUICK_FIX_SUPER_ADMIN.sql
```

### Step 2: Verify Database
```sql
-- Check permissions granted
SELECT p.path, p.name
FROM role_permissions rp
JOIN permissions p ON p.id = rp.permission_id
JOIN roles r ON r.id = rp.role_id
WHERE r.code = 'super_admin'
ORDER BY p.path;
```

### Step 3: Refresh Browser
```
1. Hard refresh (Ctrl + Shift + R)
2. Check sidebar - should see ALL 7 sections
3. Try accessing Email Config
4. Try accessing each new menu item
```

### Step 4: Report Back
Nếu vẫn thiếu:
- Screenshot sidebar mới
- List missing features cụ thể
- Share kết quả query permissions

---

## 💡 LONG-TERM FIX

### Add Super Admin Bypass in usePermissions Hook
```typescript
// src/hooks/usePermissions.tsx
const usePermissions = () => {
  const { profile } = useAuth();
  const isSuperAdmin = profile?.role_code === 'super_admin';

  const can = {
    // ALL permission checks
    viewCandidates: () => isSuperAdmin || checkPermission('candidates.view'),
    accessAdminFeatures: () => isSuperAdmin || checkPermission('admin.access'),
    // ... etc - ALWAYS true for super admin
  };

  return { can, isSuperAdmin };
};
```

**Benefit:** Super admin ALWAYS has access, không cần database permissions

---

## 📝 EXPECTED RESULT

### Before Fix (Current):
```
Sidebar sections: 2
- Ứng viên (4 items)
- Quản trị (2 items)
Total visible: 6 menu items
```

### After Fix (Expected):
```
Sidebar sections: 7
- Trang chủ (1 item)
- Ứng viên (4 items)
- Hệ thống Voting (4 items)
- Báo cáo & Phân tích (2 items)
- Quản lý tài sản & Hạ tầng (4 items)
- Lịch & Phỏng vấn (3 items)
- Quản trị hệ thống (7 items)
Total visible: 25+ menu items
```

---

**TÓM TẮT:** Super admin thiếu ~40+ permissions trong database → UI chỉ hiển thị 25% features → Cần run QUICK_FIX_SUPER_ADMIN.sql NGAY
