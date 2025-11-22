# Granular Permissions Architecture Design

## Overview

This document describes the granular permission system for managing access to:
- Sub-pages within modules
- Tabs within pages
- Individual buttons and actions

---

## Permission Structure

### Level 1: Module (Base Resource)
Main module access control

### Level 2: Sub-pages
Individual pages within a module

### Level 3: Tabs & Actions
Specific tabs and buttons within pages

---

## Example: Voting Module

```typescript
vote_show: {
  // Level 1: Module-level (backward compatible)
  view: boolean,    // Can see voting module at all
  add: boolean,     // Can create new content
  edit: boolean,    // Can modify content
  delete: boolean,  // Can remove content
  export: boolean,  // Can export data

  // Level 2: Sub-pages
  dashboard: {
    view: boolean,
    // Dashboard specific actions
  },

  results: {
    view: boolean,
    export: boolean,
  },

  admin: {
    view: boolean,  // Can access admin panel

    // Level 3: Tabs within Admin
    settings: {
      view: boolean,
      edit: boolean,
    },

    judges: {
      view: boolean,
      add: boolean,
      edit: boolean,
      delete: boolean,
      invite: boolean,  // Send invitation emails
    },

    acts: {
      view: boolean,
      add: boolean,
      edit: boolean,
      delete: boolean,
      reorder: boolean, // Change display order
    },

    categories: {
      view: boolean,
      add: boolean,
      edit: boolean,
      delete: boolean,
    }
  },

  analytics: {
    view: boolean,
    export: boolean,
  }
}
```

---

## Example: Assets Module

```typescript
assets: {
  // Module level
  view: boolean,
  add: boolean,
  edit: boolean,
  delete: boolean,
  export: boolean,

  // Sub-pages
  list: {
    view: boolean,
    filter: boolean,
    search: boolean,
  },

  detail: {
    view: boolean,
    edit_basic: boolean,
    edit_warranty: boolean,
    edit_assignment: boolean,
    view_history: boolean,
  },

  reports: {
    view: boolean,
    export: boolean,
    schedule: boolean,
  }
}
```

---

## Example: Candidates Module

```typescript
candidates: {
  // Module level
  view: boolean,
  add: boolean,
  edit: boolean,
  delete: boolean,
  export: boolean,
  import: boolean,

  // Sub-pages
  list: {
    view: boolean,
    filter: boolean,
    search: boolean,
    bulk_actions: boolean,
  },

  detail: {
    view: boolean,
    edit_basic: boolean,
    edit_contact: boolean,
    edit_experience: boolean,
    edit_education: boolean,
    view_cv: boolean,
    download_cv: boolean,
    add_note: boolean,
    view_timeline: boolean,
  },

  import: {
    view: boolean,
    upload: boolean,
    validate: boolean,
    execute: boolean,
  },

  // Tabs in dashboard
  applications: {
    view: boolean,
    add: boolean,
    edit: boolean,
    change_status: boolean,
  },

  interviews: {
    view: boolean,
    schedule: boolean,
    reschedule: boolean,
    cancel: boolean,
    add_feedback: boolean,
  },

  evaluations: {
    view: boolean,
    add: boolean,
    edit: boolean,
  }
}
```

---

## Implementation Plan

### Phase 1: TypeScript Types
- [ ] Extend `UserPermissions` interface with nested structure
- [ ] Create helper types for sub-resources
- [ ] Update `Permission` interface to support nesting

### Phase 2: Default Permissions
- [ ] Update `createDefaultPermissions` to include all sub-resources
- [ ] Set all sub-permissions to `false` by default
- [ ] Maintain backward compatibility

### Phase 3: Permission Checks
- [ ] Add granular check functions to `usePermissions` hook
- [ ] Examples:
  - `can.viewVotingDashboard()`
  - `can.viewVotingAdminJudges()`
  - `can.addVotingAct()`
  - `can.editAssetWarranty()`

### Phase 4: Sidebar Updates
- [ ] Update sidebar menu items to check specific sub-permissions
- [ ] Hide menu items when user lacks sub-page permission

### Phase 5: Route Protection
- [ ] Update routes to check sub-page permissions
- [ ] Add granular `ProtectedRoute` support:
  ```tsx
  <ProtectedRoute
    requirePermission={{
      resource: 'vote_show',
      subResource: 'dashboard'
    }}
  >
  ```

### Phase 6: Component-Level Checks
- [ ] Add tab visibility checks in admin panels
- [ ] Add button-level permission checks
- [ ] Example:
  ```tsx
  {can.addVotingJudge() && (
    <Button>Add Judge</Button>
  )}

  {can.viewVotingAdminSettings() && (
    <Tab>Settings</Tab>
  )}
  ```

### Phase 7: Database Schema
- [ ] Update roles table to support nested JSON
- [ ] Create migration for existing permissions
- [ ] Add UI for managing granular permissions

---

## Permission Check Examples

### In Routes
```tsx
// Old way
<ProtectedRoute requirePermission={{ resource: 'vote_show' }}>

// New way - specific sub-page
<ProtectedRoute requirePermission={{
  resource: 'vote_show',
  subResource: 'dashboard'
}}>
```

### In Components
```tsx
// Check sub-page access
{can.viewVotingResults() && (
  <Link to="/voting/results">Results</Link>
)}

// Check tab access
{can.viewVotingAdminJudges() && (
  <TabsContent value="judges">
    {/* Judges tab content */}
  </TabsContent>
)}

// Check button access
{can.addVotingJudge() && (
  <Button onClick={handleAddJudge}>
    Add Judge
  </Button>
)}

{can.deleteVotingAct() && (
  <Button variant="destructive">
    Delete Act
  </Button>
)}
```

### In Sidebar
```tsx
{
  title: "Dashboard",
  url: "/voting/dashboard",
  customCheck: (can) => can.viewVotingDashboard()
},
{
  title: "Results",
  url: "/voting/results",
  customCheck: (can) => can.viewVotingResults()
},
{
  title: "Admin",
  url: "/voting/admin",
  customCheck: (can) => can.viewVotingAdmin()
}
```

---

## Migration Strategy

### Step 1: Add new structure (backward compatible)
Keep existing `vote_show.view` working while adding sub-permissions

### Step 2: Update UI to use granular checks
Components check specific permissions instead of general ones

### Step 3: Database migration
```sql
-- Example: Enable all sub-permissions for existing roles with vote_show.view
UPDATE roles
SET permissions = jsonb_set(
  permissions,
  '{vote_show,dashboard}',
  '{"view": true}'
)
WHERE (permissions->'vote_show'->>'view')::boolean = true;
```

### Step 4: Remove backward compatibility
After migration complete, deprecate module-level checks

---

## Benefits

✅ **Fine-grained control**: Admin can control exactly what users see
✅ **Better UX**: Users only see what they can use
✅ **Security**: Reduced attack surface
✅ **Flexibility**: Easy to add new pages/tabs without breaking permissions
✅ **Scalable**: Supports complex organizational hierarchies

---

## Considerations

⚠️ **Complexity**: More permissions to manage
⚠️ **Performance**: More checks = more computation (mitigated by memoization)
⚠️ **Migration**: Need to update all existing roles
⚠️ **UI**: Permission management UI becomes more complex

---

## Recommended Approach

**For most systems:**
Use 2-level (Module + Sub-page) for balance:
```
vote_show.dashboard
vote_show.results
vote_show.admin
```

**For complex systems:**
Use all 3 levels (Module + Sub-page + Tab):
```
vote_show.admin.judges
vote_show.admin.acts
vote_show.admin.settings
```

**Start simple, scale as needed!**
