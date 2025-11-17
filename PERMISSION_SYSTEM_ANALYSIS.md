# Permission System Analysis - Email Automator Candidate Flow

## EXECUTIVE SUMMARY

The application has a **MULTI-LAYERED permission system** with significant complexity and several architectural gaps. There are **two separate permission hooks**, inconsistent permission checking across components, and mixing of old and new permission paradigms.

---

## 1. HOW PERMISSIONS ARE DEFINED

### 1.1 Database Schema

**Tables:**
- **profiles**: User table with `role_code` (text) and legacy `role` (text) fields
- **roles**: Role definitions with JSON-encoded permissions
  - Columns: id, code, name, role_code, role_name, description, **permissions** (JSON), is_active
  - Permissions column stores object like:
    ```json
    {
      "candidates": {"view": true, "add": true, "edit": true, "delete": false},
      "applications": {"view": true, "add": true, "edit": true, "delete": false},
      "users": {"view": true, "add": false, "edit": false, "delete": false},
      "email_templates": {...},
      "email_logs": {...},
      "reports": {...},
      "talent_pool": {...},
      "system": {...},
      "vote_show": {...}
    }
    ```

**Optional Relational Tables** (defined in migrations but not consistently used):
- role_permissions: Junction table between roles and permissions (atomic permissions)
- permissions: Centralized permission definitions (code, name, module)
- user_permissions: User-level permission overrides

### 1.2 Permission Types

**Resource-based Model** (JSON in roles table):
```
Resource: candidates, applications, users, email_templates, email_logs, reports, talent_pool, system, vote_show
Actions: view, add, edit, delete, export, import, status_change, role_change, backup, settings
```

**Role Codes** (Hardcoded):
- `super_admin`: Full system access
- `hr_admin`: HR + Vote Show management
- `hr_staff`: Limited HR operations
- `user`: Basic view-only access
- `vote_admin`: Vote Show management only

### 1.3 Role Permissions Configuration

| Role | Candidates | Applications | Users | Email | Reports | Talent Pool | System | Vote Show |
|------|-----------|--------------|-------|-------|---------|-------------|--------|-----------|
| super_admin | All CRUD | All CRUD | All CRUD | All CRUD | All CRUD | All CRUD | All | All CRUD |
| hr_admin | Full | Full Edit | View+Edit | Full | View+Edit | Full | None | Full Edit |
| hr_staff | View+Add+Edit | View+Add+Edit | View | View | View | View+Add | None | View |
| user | View | View | None | None | View | View | None | View |
| vote_admin | Access | - | - | - | - | - | - | Full |

---

## 2. HOW PERMISSIONS ARE APPLIED TO MENUS

**File**: `/src/components/OperaStyleSidebar.tsx`

### Menu Configuration Structure:
```typescript
const menuConfig = [
  {
    group: "Chính",
    items: [
      {
        title: "HR Management",
        url: "/",
        icon: Home,
        description: "...",
        adminOnly: false,  // Permission flag
        color: "text-blue-600"
      },
      // Vote Show Admin Menu
      {
        title: "Quản lý",
        url: "/voting/admin",
        icon: Settings,
        adminOnly: false,
        voteAdmin: true,  // Special Vote Show permission flag
        color: "text-indigo-600"
      },
      // Routing Templates (Admin Only)
      {
        title: "Quản lý Routing Templates",
        url: "/routing-templates",
        icon: Settings,
        adminOnly: true,  // Admin-only flag
        color: "text-indigo-600"
      }
    ]
  }
];
```

### Permission Checking:
```typescript
const getVisibleMenuItems = (items: typeof menuConfig[0]['items']) => {
  return items.filter((item) => {
    if (item.adminOnly && !can.accessAdminFeatures()) return false;
    if (item.voteAdmin && !can.canManageVoteShow()) return false;
    return true;
  });
};
```

**Key Permission Methods Used**:
- `can.accessAdminFeatures()`: Checks if user is super_admin, hr_admin, or has hr_admin role
- `can.canManageVoteShow()`: Checks vote_show permissions or fallback to admin check

---

## 3. HOW PERMISSIONS ARE APPLIED TO PAGES/SCREENS

### 3.1 Route-Level Protection

**File**: `/src/App.tsx`

```typescript
// Admin-only route
<Route path="/users"
  element={
    <ProtectedRoute adminOnly>
      <AppLayout><IntegratedUserManagement /></AppLayout>
    </ProtectedRoute>
  }
/>

// Vote Show Admin route
<Route path="/voting/admin"
  element={
    <ProtectedRoute voteShowAdmin>
      <AppLayout><VotingAdmin /></AppLayout>
    </ProtectedRoute>
  }
/>

// General protected route
<Route path="/voting"
  element={
    <ProtectedRoute>
      <AppLayout><ImprovedVotingDashboard /></AppLayout>
    </ProtectedRoute>
  }
/>
```

### 3.2 ProtectedRoute Component

**File**: `/src/components/ProtectedRoute.tsx`

```typescript
interface ProtectedRouteProps {
  children: ReactNode;
  adminOnly?: boolean;
  voteShowAdmin?: boolean;
}

// Checks:
1. User authentication (redirects to /auth)
2. adminOnly: Calls can.accessAdminFeatures()
3. voteShowAdmin: Calls can.canManageVoteShow()
4. User active status: Checks profile.is_active
```

### 3.3 Page-Level Permission Checks

**Example: VotingAdmin.tsx**
```typescript
const { can } = usePermissions();
const isAdmin = can.canManageVoteShow();

if (!isAdmin) {
  return <AccessDeniedComponent />;
}
```

**Example: Dashboard.tsx**
```typescript
{can.editCandidate() && (
  <Button onClick={() => handleEditCandidate(candidate)}>
    <Edit className="h-4 w-4" />
  </Button>
)}

{can.deleteCandidate() && (
  <Button onClick={handleBulkDelete}>Delete</Button>
)}
```

---

## 4. HOW PERMISSIONS ARE APPLIED TO BUTTONS/ACTIONS

### 4.1 Permission Hooks

**Two Separate Hooks** (with overlapping functionality):

#### A. `usePermissions()` (Main Hook)
**File**: `/src/hooks/usePermissions.tsx`

```typescript
// Permission object structure
export interface UserPermissions {
  candidates: Permission;
  applications: Permission;
  users: Permission;
  email_templates: Permission;
  email_logs: Permission;
  reports: Permission;
  talent_pool: Permission;
  system: Permission;
  vote_show?: Permission;
}

// Helper methods (memoized)
const can = {
  // Candidates
  viewCandidates: () => permissions?.candidates?.view || false,
  addCandidate: () => permissions?.candidates?.add || false,
  editCandidate: () => permissions?.candidates?.edit || false,
  deleteCandidate: () => permissions?.candidates?.delete || false,
  exportCandidates: () => permissions?.candidates?.export || false,
  importCandidates: () => permissions?.candidates?.import || false,
  
  // Applications
  viewApplications: () => permissions?.applications?.view || false,
  changeStatus: () => permissions?.applications?.status_change || false,
  editAcceptedApplication: () => {
    const role_code = profile?.role_code;
    const hasSpecialPermission = 
      role_code === "super_admin" || role_code === "hr_admin";
    const hasApplicationEditPermission = 
      permissions?.applications?.edit || false;
    return hasSpecialPermission && hasApplicationEditPermission;
  },
  
  // Admin Features
  accessAdminFeatures: () => {
    return role_code === "super_admin" || 
           role_code === "hr_admin" || 
           role === "admin" ||
           role === "super_admin" ||
           role === "hr_admin";
  },
  
  // Vote Show
  canAccessVoteShow: () => !!profile && profile.is_active,
  canManageVoteShow: () => {
    const role_code = profile?.role_code;
    if (permissions?.vote_show?.edit || permissions?.vote_show?.add) return true;
    if (role_code === "super_admin" || role_code === "hr_admin" || 
        role_code === "vote_admin") return true;
    if (!!profile && profile.is_active && !role_code) return true; // Fallback!
    return false;
  }
};
```

**Loading & Fallback**:
- Attempts to fetch from `roles` table
- Falls back to default permissions based on role_code
- Even on error, provides fallback permissions

#### B. `useEnhancedPermissions()` (Secondary Hook)
**File**: `/src/hooks/useEnhancedPermissions.tsx`

```typescript
// Different structure - atomic permissions
interface UserPermission {
  permission_code: string;
  permission_name: string;
  module: string;
  has_permission: boolean;
  permission_source: 'role_based' | 'user_override';
}

// Fetches from user_roles table with role relationships
// Creates permissions from role code via createPermissionsFromRoleCode()

const can: EnhancedPermissions = {
  // Vote Show
  canAccessVoteShow: () => hasPermission('vote_show_access') || hasFallbackPermission(),
  canManageVoteShow: () => 
    hasAnyPermission(['vote_show_manage', 'vote_show_admin']) || 
    hasPermission('hr_admin') || 
    hasPermission('system_admin') ||
    hasFallbackPermission(),
  
  // HR
  canAccessHR: () => hasPermission('hr_access') || hasFallbackPermission(),
  canManageCandidates: () => hasPermission('hr_manage_candidates'),
  canManageApplications: () => hasPermission('hr_manage_applications'),
  
  // System
  canManageUsers: () => hasPermission('user_management') || hasPermission('system_admin'),
  canAdminSystem: () => hasPermission('system_admin')
};
```

**Note**: Only used in a few components, not primary hook

### 4.2 Button-Level Usage Examples

```typescript
// Simple permission check
{can.editCandidate() && (
  <Button onClick={() => handleEdit(candidate)}>Edit</Button>
)}

// Conditional disable
<Button 
  disabled={!can.deleteCandidate()}
  onClick={handleDelete}
>
  Delete
</Button>

// Complex permission logic
{can.canManageVoteShow() && (
  <div>
    <Button onClick={handleAddAct}>Add Act</Button>
    <Button onClick={handleEditCriteria}>Edit Scoring</Button>
  </div>
)}
```

---

## 5. ROLE-BASED ACCESS CONTROL IMPLEMENTATION

### 5.1 Permission Loading Flow

```
User Login
  ↓
useAuth() → Get profile with role_code
  ↓
usePermissions()
  ├─ Try: Fetch from roles table (role_code match)
  ├─ If success: Use permissions JSON from roles.permissions
  └─ If fail: Create default permissions from role_code
  ↓
Return can object with permission methods
```

### 5.2 Default Permission Matrix (Created when DB unavailable)

Created in `createDefaultPermissions()`:

```typescript
const isAdmin = roleCode === 'super_admin' || roleCode === 'hr_admin' || roleCode === 'admin';
const isStaff = roleCode === 'hr_staff';

return {
  candidates: {
    view: true,
    add: isAdmin || isStaff,
    edit: isAdmin || isStaff,
    delete: isAdmin,
    export: isAdmin || isStaff,
    import: isAdmin,
  },
  applications: {
    view: true,
    add: isAdmin || isStaff,
    edit: isAdmin || isStaff,
    delete: isAdmin,
    status_change: isAdmin || isStaff,
  },
  users: {
    view: isAdmin,
    add: isAdmin,
    edit: isAdmin,
    delete: isAdmin,
    role_change: isAdmin,
  },
  // ... etc
};
```

### 5.3 Row-Level Security (RLS) Policies

Database level (from migrations):

```sql
-- Admins can manage roles
CREATE POLICY "Admins can manage roles" ON roles
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.role_code IN ('super_admin', 'hr_admin')
        )
    );

-- All users can read
CREATE POLICY "Users can read roles" ON roles 
    FOR SELECT USING (auth.uid() IS NOT NULL);
```

---

## 6. INCONSISTENCIES AND GAPS FOUND

### CRITICAL ISSUES

#### 1. **Two Incompatible Permission Systems**
   - `usePermissions()`: JSON-based (permissions stored in roles.permissions column)
   - `useEnhancedPermissions()`: Atomic-based (separate permissions table)
   - **Problem**: Only `usePermissions()` is actively used; Enhanced is orphaned
   - **Files affected**: 39 files use usePermissions, only a few use Enhanced

#### 2. **Dangerously Permissive Fallback Logic**
   ```typescript
   // In usePermissions.canManageVoteShow()
   if (!!profile && profile.is_active && !role_code) {
     return true;  // GRANTS ACCESS TO EVERYONE WITHOUT ROLE!
   }
   ```
   - Users without a role_code can access Vote Show admin features
   - **Impact**: Permission bypass for undefined roles

#### 3. **Hardcoded Role Checks Scattered Throughout**
   - 38 instances of direct role comparisons like `role_code === "super_admin"`
   - Found in: UserManagement.tsx, TalentPool.tsx, AppSidebar.tsx, AddUserDialog.tsx
   - **Problem**: Not using permission hooks; duplicated logic; harder to maintain
   - **Example**: 
     ```typescript
     const canDelete = profile?.role === "admin" || profile?.role === "hr_admin";
     ```

#### 4. **Inconsistent Role Naming**
   - Profiles table has BOTH `role` (legacy) and `role_code` (new)
   - Some checks look for "admin", others for "hr_admin"
   - Migration attempts to map: admin → hr_admin
   - **Problem**: Version mismatch; some legacy code still uses `role` field

#### 5. **Missing Permission Checks on Components**
   - ImprovedDashboard.tsx: Uses can.editCandidate() and can.deleteCandidate()
   - Dashboard.tsx: Same checks
   - BUT: Dashboard.clean.tsx: Uses can.addCandidate() inconsistently
   - **Problem**: Multiple versions of same component with different permission checks

#### 6. **Database Schema Redundancy**
   - Roles table has duplicate columns: code AND role_code, name AND role_name
   - Migrations created 3 different versions with different structures
   - Optional tables (role_permissions, permissions) exist but unused
   - **Problem**: Schema confusion; unused tables create maintenance debt

#### 7. **Vote Show Permission Logic is Inverted**
   - canAccessVoteShow() checks: `!!profile && profile.is_active` (grants to all)
   - canManageVoteShow() has fallback that grants to unroled users
   - **Problem**: Vote Show intended as restricted feature but accessible to everyone

#### 8. **Permission Memoization Issue**
   ```typescript
   const can = useMemo(() => ({ ... }), [permissions, profile]);
   ```
   - Memoization depends on permissions and profile objects
   - But permissions often become undefined then refetch
   - **Problem**: Potential stale closures if permission object isn't stable

#### 9. **No API-Level Permission Checks**
   - All permission checks are frontend-only
   - No Supabase RLS policies actively enforced at query level
   - Roles/permissions tables have RLS but unverified
   - **Problem**: Admin bypass via direct API/Supabase client access

#### 10. **EnhancedPermissions Never Integrated**
   - Defined but only used in EnhancedPermissionManagement component
   - usePermissions() is primary but more fragile
   - No migration path defined
   - **Problem**: Dead code; confusing architecture

### MODERATE ISSUES

11. **Import Inconsistency**: VotingAdmin uses usePermissions, others might use Enhanced
12. **Permission Docs Missing**: No documentation of permission matrix per page
13. **Testing Gaps**: Permission system not unit tested
14. **Fallback Chain Unclear**: Multiple levels of fallback (DB → default → hardcoded) create confusion

### MINOR ISSUES

15. Vote_show permissions hardcoded in menu config as `voteAdmin` flag instead of using actual permission
16. Status page checks (VotingSettings) manually call can.canManageVoteShow() instead of being caught by ProtectedRoute
17. Menu filtering happens at component level, not route level

---

## 7. RECOMMENDED FIXES

### Immediate (Critical)

1. **Remove Fallback for Unroled Users**
   ```typescript
   // Current (DANGEROUS)
   if (!!profile && profile.is_active && !role_code) return true;
   
   // Should be
   return false;  // Deny unless explicitly granted
   ```

2. **Consolidate to Single Permission Hook**
   - Keep usePermissions() as primary
   - Remove useEnhancedPermissions() or clearly document its purpose
   - Audit all 39 files for consistency

3. **Standardize Role Field Usage**
   - Migrate all legacy `role` references to `role_code`
   - Drop `role` column after migration
   - Update all 38 hardcoded role checks to use permission hook

### Short-term (Important)

4. **Add API-Level RLS Enforcement**
   - Enable RLS policies on all permission-gated tables
   - Test that row-level access actually enforced at DB

5. **Create Permission Matrix Documentation**
   - Document which permissions required for each page
   - Map menu items → required permissions
   - Create quick reference table

6. **Implement Permission Testing**
   - Unit test permission hook logic
   - Integration test route protection
   - Test permission fallback chains

### Long-term (Nice to have)

7. **Migrate to Proper Atomic Permissions**
   - Create user_roles and role_permissions tables
   - Move away from JSON permissions column
   - Implement role templates

8. **Add Permission Audit Logging**
   - Log permission changes
   - Audit who granted what permission when

---

## SUMMARY TABLE

| Aspect | Method | Files | Status |
|--------|--------|-------|--------|
| Definition | JSON in roles.permissions column | PermissionManagement.tsx, migrations | Functional but inconsistent |
| Menu Filtering | getVisibleMenuItems() in OperaStyleSidebar | OperaStyleSidebar.tsx | Working |
| Page Protection | ProtectedRoute wrapper | App.tsx, 20+ routes | Working but incomplete |
| Button Visibility | can.* methods from usePermissions | 39 files | Working but scattered |
| RBAC | role_code field + permission objects | profiles, roles tables | Implemented but fragile |
| Database Enforcement | RLS policies | Migrations | Defined but untested |

---

## CODE LOCATIONS

| Component | File | Lines | Purpose |
|-----------|------|-------|---------|
| Permission Hook | /src/hooks/usePermissions.tsx | 1-342 | Main permission logic |
| Enhanced Hook | /src/hooks/useEnhancedPermissions.tsx | 1-230 | Alternative (unused) |
| Route Protection | /src/components/ProtectedRoute.tsx | 1-82 | Page-level gating |
| Menu Config | /src/components/OperaStyleSidebar.tsx | 17-228 | Menu definitions |
| Permission UI | /src/pages/PermissionManagement.tsx | 1-1056 | Admin permission editor |
| Health Check | /src/utils/permissionSystemHealth.ts | 1-320 | Diagnostics & repair |

