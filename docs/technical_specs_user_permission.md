# Technical Specification: User Permission & Role Management Framework

## 1. Overview

This document outlines a robust, scalable **User Permission & Role Management System** designed for modern web applications. It uses a **Hybrid RBAC (Role-Based Access Control) + ABAC (Attribute-Based Access Control)** approach, allowing for broad role-based defaults while enabling granular, user-specific overrides.

### Core Philosophy

* **Granularity**: Permissions are defined hierarchically (Module → Page → Tab → Action).
* **Flexibility**: Users inherit permissions from their Role, but specific permissions can be overridden (granted or revoked) at the User level.
* **Security**: Enforcement happens at both the **Database Level (RLS)** and **Application Level (UI/API)**.
* **Performance**: Permissions are cached and calculated efficiently to minimize database hits.

---

## 2. Database Schema Design (Supabase/PostgreSQL)

The system relies on 4 core tables: `users`, `roles`, `permissions`, and the mapping tables `role_permissions` and `user_permissions`.

```mermaid
erDiagram
    users ||--o{ roles : "belongs to"
    roles ||--o{ role_permissions : "has default"
    permissions ||--o{ role_permissions : "defined in"
    users ||--o{ user_permissions : "has override"
    permissions ||--o{ user_permissions : "overrides"

    roles {
        uuid id PK
        string code "Unique identifier (e.g., 'super_admin')"
        string name "Display name"
        jsonb permissions "Cached UI permissions (optional)"
    }

    permissions {
        uuid id PK
        string code "Unique code (e.g., 'user.view')"
        string path "Hierarchical path (e.g., 'system.users.view')"
        string module "Module name"
        string description
    }

    role_permissions {
        uuid id PK
        uuid role_id FK
        uuid permission_id FK
    }

    user_permissions {
        uuid id PK
        uuid user_id FK
        uuid permission_id FK
        boolean granted "true=GRANT, false=REVOKE"
        timestamp expires_at "Optional temporary access"
    }

    users {
        uuid id PK "Matches Auth Provider ID"
        string email
        uuid role_id FK
        boolean is_active
    }
```

### Table Definitions

#### 1. `roles`

Defines the high-level groups.

* `code`: Immutable identifier used in code (e.g., `admin`, `staff`).
* `name`: Human-readable name.

#### 2. `permissions`

The master list of all possible actions in the system.

* `path`: Dot-notation path for granular checks (e.g., `inventory.reports.export`).
* `metadata`: JSONB field for UI configuration (label, visibility, icon).

#### 3. `role_permissions`

Defines the *default* set of permissions for a role.

* If a pair exists, the role has that permission.

#### 4. `user_permissions` (The Override Layer)

Allows specific exceptions for individual users.

* `granted = true`: Grants a permission the user's role normally *doesn't* have.
* `granted = false`: Revokes a permission the user's role members *normally have*.
* `expires_at`: Allows for temporary access (e.g., "Grant admin access for 2 hours").

---

## 3. Backend Logic & Security

### Resolution Priority

When checking if a user has permission `X`, the system follows this strict order:

1. **User Override (REVOKE)**: If `user_permissions` says `granted=false`, access is **DENIED**.
2. **User Override (GRANT)**: If `user_permissions` says `granted=true`, access is **ALLOWED**.
3. **Role Default**: If no user override exists, check `role_permissions`. If found, **ALLOWED**.
4. **Default**: If none of the above, access is **DENIED**.

### Important Functions (RPCs)

#### `get_user_permissions(user_id)`

Computes the final set of permissions for a user by merging Role defaults with User overrides.

```sql
CREATE OR REPLACE FUNCTION get_user_permissions(p_user_id UUID)
RETURNS JSONB AS $$
BEGIN
    -- Logic:
    -- 1. Fetch Role permissions
    -- 2. Fetch User overrides
    -- 3. Merge (User > Role)
    -- 4. Return as structured JSON object
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

#### `check_permission(user_id, permission_path)`

A fast, server-side boolean check used in RLS policies and API triggers.

### Row Level Security (RLS) policies

Every table should have RLS enabled.

```sql
CREATE POLICY "Users can view candidates if they have permission"
ON candidates
FOR SELECT
USING (
    check_permission(auth.uid(), 'candidates.view')
);
```

---

## 4. Frontend Architecture (React)

### 1. The `usePermissions` Hook

This is the central nervous system of the frontend authorization.

**Features:**

* **Fetches & Caches**: loathes permissions on login/refresh.
* **Smart Bypass**: Automatically grants full access to `super_admin` (unless specifically restricted).
* **Helper Methods**: Provides `can.check('path')` and semantic helpers like `can.viewUsers()`.

```typescript
// Usage Example
const { can } = usePermissions();

if (can.check('inventory.products.delete')) {
  showDeleteButton();
}
```

### 2. Route Protection (`ProtectedRoute`)

A wrapper component for React Router to secure entire pages.

```tsx
// App.tsx
<Route
  path="/settings"
  element={
    <ProtectedRoute requirePermission={{ resource: 'system', action: 'settings' }}>
      <SettingsPage />
    </ProtectedRoute>
  }
/>
```

**Props:**

* `requirePermission`: Check for a specific resource action.
* `requirePermissionPath`: Check using dot-notation string (more flexible).
* `adminOnly`: Shortcut for admin-only pages.

### 3. Component Visibility

Hide UI elements based on permissions to improve UX (don't show buttons users can't click).

```tsx
<Button
  disabled={!can.check('voting.judges.invite')}
  onClick={handleInvite}
>
  Invite Judge
</Button>
```

---

## 5. Implementation Guide for New Features

When adding a new module (e.g., "Project Management"), follow these steps:

### Step 1: Database

1. Add new entries to the `permissions` table:
    * `projects.view`
    * `projects.create`
    * `projects.edit`
    * `projects.delete`
2. Assign default permissions to existing Roles in `role_permissions`.

### Step 2: Types (Frontend)

Update `UserPermissions` interface in `types/auth.ts`:

```typescript
export interface UserPermissions {
  // ... existing
  projects?: {
    view: boolean;
    create: boolean;
    edit: boolean;
    delete: boolean;
  };
}
```

### Step 3: Update `usePermissions`

Add helper methods to the `can` object:

```typescript
// usePermissions.tsx
return {
    // ...
    viewProjects: () => shouldBypass || permissions?.projects?.view || false,
    createProject: () => shouldBypass || permissions?.projects?.create || false,
}
```

### Step 4: Protect Routes & UI

Wrap your new pages in `ProtectedRoute` and conditionally render buttons/tabs.

---

## 6. Best Practices

1. **Fail Safe**: Default is always **DENY**.
2. **Double Check**: Never rely solely on frontend checks. API/Database RLS is mandatory.
3. **Memoization**: Use `useMemo` for permission checks in React to prevent re-renders.
4. **Audit Logs**: Log all permission changes (`grant`/`revoke`) to an audit table for security compliance.
5. **Granularity Balance**: Don't over-engineer. "Module > Page > Action" is usually deep enough. Avoid "Button-level" unless critical.
