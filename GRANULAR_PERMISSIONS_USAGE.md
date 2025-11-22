# Granular Permissions - Usage Guide

## Dynamic Permission Checker (NO HARDCODE)

The system uses a flexible `can.check(path)` function that works with any permission structure.

---

## 1. Sidebar Menu Items

Use `customCheck` with dynamic paths:

```tsx
// src/components/OperaStyleSidebar.tsx

{
  title: "Dashboard",
  url: "/voting",
  customCheck: (can) => can.check('vote_show.dashboard.view')
},
{
  title: "Kết quả",
  url: "/voting/results",
  customCheck: (can) => can.check('vote_show.results.view')
},
{
  title: "Quản lý hệ thống",
  url: "/voting/admin",
  customCheck: (can) => can.check('vote_show.admin.view')
}
```

---

## 2. Route Protection

Use `requirePermissionPath` prop:

```tsx
// src/App.tsx

<Route
  path="/voting/dashboard"
  element={
    <ProtectedRoute requirePermissionPath="vote_show.dashboard.view">
      <AppLayout>
        <ImprovedVotingDashboard />
      </AppLayout>
    </ProtectedRoute>
  }
/>

<Route
  path="/voting/results"
  element={
    <ProtectedRoute requirePermissionPath="vote_show.results.view">
      <AppLayout>
        <VotingResults />
      </AppLayout>
    </ProtectedRoute>
  }
/>
```

---

## 3. Tab-Level Permissions

**Example: VotingAdmin with 4 tabs**

```tsx
// src/pages/Voting/VotingAdmin.tsx

import { usePermissions } from "@/hooks/usePermissions";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

export function VotingAdmin() {
  const { can } = usePermissions();

  // Filter tabs based on permissions
  const availableTabs = [
    {
      value: "settings",
      label: "Settings",
      canView: can.check('vote_show.admin.settings.view')
    },
    {
      value: "judges",
      label: "Judges",
      canView: can.check('vote_show.admin.judges.view')
    },
    {
      value: "acts",
      label: "Acts",
      canView: can.check('vote_show.admin.acts.view')
    },
    {
      value: "categories",
      label: "Categories",
      canView: can.check('vote_show.admin.categories.view')
    }
  ].filter(tab => tab.canView);

  // Default to first available tab
  const defaultTab = availableTabs[0]?.value || "settings";

  return (
    <Tabs defaultValue={defaultTab}>
      <TabsList>
        {availableTabs.map(tab => (
          <TabsTrigger key={tab.value} value={tab.value}>
            {tab.label}
          </TabsTrigger>
        ))}
      </TabsList>

      {/* Settings Tab */}
      {can.check('vote_show.admin.settings.view') && (
        <TabsContent value="settings">
          <SettingsPanel />
        </TabsContent>
      )}

      {/* Judges Tab */}
      {can.check('vote_show.admin.judges.view') && (
        <TabsContent value="judges">
          <JudgesPanel />
        </TabsContent>
      )}

      {/* Acts Tab */}
      {can.check('vote_show.admin.acts.view') && (
        <TabsContent value="acts">
          <ActsPanel />
        </TabsContent>
      )}

      {/* Categories Tab */}
      {can.check('vote_show.admin.categories.view') && (
        <TabsContent value="categories">
          <CategoriesPanel />
        </TabsContent>
      )}
    </Tabs>
  );
}
```

---

## 4. Button-Level Permissions

**Example: Judges Panel with action buttons**

```tsx
// src/pages/Voting/JudgesPanel.tsx

import { usePermissions } from "@/hooks/usePermissions";
import { Button } from "@/components/ui/button";

export function JudgesPanel() {
  const { can } = usePermissions();

  return (
    <div>
      <div className="flex gap-2 mb-4">
        {/* Add Judge Button */}
        {can.check('vote_show.admin.judges.add') && (
          <Button onClick={handleAddJudge}>
            <Plus className="mr-2" />
            Add Judge
          </Button>
        )}

        {/* Invite Button */}
        {can.check('vote_show.admin.judges.invite') && (
          <Button variant="outline" onClick={handleInvite}>
            <Mail className="mr-2" />
            Send Invitations
          </Button>
        )}
      </div>

      {/* Table with actions */}
      <Table>
        <TableBody>
          {judges.map(judge => (
            <TableRow key={judge.id}>
              <TableCell>{judge.name}</TableCell>
              <TableCell>
                <div className="flex gap-2">
                  {/* Edit Button */}
                  {can.check('vote_show.admin.judges.edit') && (
                    <Button size="sm" onClick={() => handleEdit(judge)}>
                      Edit
                    </Button>
                  )}

                  {/* Delete Button */}
                  {can.check('vote_show.admin.judges.delete') && (
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => handleDelete(judge)}
                    >
                      Delete
                    </Button>
                  )}
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
```

---

## 5. Export Button with Permission

```tsx
// src/pages/Voting/VotingResults.tsx

export function VotingResults() {
  const { can } = usePermissions();

  return (
    <div>
      <div className="flex justify-between mb-4">
        <h1>Voting Results</h1>

        {/* Export Button - only if user has export permission */}
        {can.check('vote_show.results.export') && (
          <Button onClick={handleExport}>
            <Download className="mr-2" />
            Export Results
          </Button>
        )}
      </div>

      {/* Results content */}
    </div>
  );
}
```

---

## 6. Conditional Rendering by Permission Level

```tsx
// Different UI based on permission level

export function ActsPanel() {
  const { can } = usePermissions();

  const canView = can.check('vote_show.admin.acts.view');
  const canEdit = can.check('vote_show.admin.acts.edit');
  const canAdd = can.check('vote_show.admin.acts.add');
  const canReorder = can.check('vote_show.admin.acts.reorder');

  if (!canView) {
    return <div>No permission to view acts</div>;
  }

  return (
    <div>
      {/* Add button */}
      {canAdd && (
        <Button onClick={handleAdd}>Add Act</Button>
      )}

      {/* Acts list */}
      <div className={canReorder ? "draggable-list" : "static-list"}>
        {acts.map(act => (
          <ActItem
            key={act.id}
            act={act}
            canEdit={canEdit}
            canReorder={canReorder}
          />
        ))}
      </div>
    </div>
  );
}
```

---

## 7. Form Field Permissions

```tsx
// Disable/hide fields based on permissions

export function SettingsForm() {
  const { can } = usePermissions();

  const canViewSettings = can.check('vote_show.admin.settings.view');
  const canEditSettings = can.check('vote_show.admin.settings.edit');

  if (!canViewSettings) {
    return <div>No permission</div>;
  }

  return (
    <Form>
      <FormField
        label="Voting Title"
        value={title}
        onChange={setTitle}
        disabled={!canEditSettings}  // Read-only if no edit permission
      />

      <FormField
        label="Start Date"
        value={startDate}
        onChange={setStartDate}
        disabled={!canEditSettings}
      />

      {canEditSettings && (
        <Button type="submit">Save Changes</Button>
      )}

      {!canEditSettings && (
        <Alert>You can view but not edit these settings</Alert>
      )}
    </Form>
  );
}
```

---

## 8. Permission Paths Reference

### Voting Module Permissions

```typescript
// Dashboard
can.check('vote_show.dashboard.view')

// Results
can.check('vote_show.results.view')
can.check('vote_show.results.export')

// Analytics
can.check('vote_show.analytics.view')
can.check('vote_show.analytics.export')

// Admin - Settings Tab
can.check('vote_show.admin.view')
can.check('vote_show.admin.settings.view')
can.check('vote_show.admin.settings.edit')

// Admin - Judges Tab
can.check('vote_show.admin.judges.view')
can.check('vote_show.admin.judges.add')
can.check('vote_show.admin.judges.edit')
can.check('vote_show.admin.judges.delete')
can.check('vote_show.admin.judges.invite')

// Admin - Acts Tab
can.check('vote_show.admin.acts.view')
can.check('vote_show.admin.acts.add')
can.check('vote_show.admin.acts.edit')
can.check('vote_show.admin.acts.delete')
can.check('vote_show.admin.acts.reorder')

// Admin - Categories Tab
can.check('vote_show.admin.categories.view')
can.check('vote_show.admin.categories.add')
can.check('vote_show.admin.categories.edit')
can.check('vote_show.admin.categories.delete')
```

---

## 9. Best Practices

### ✅ DO

```tsx
// ✅ Use dynamic paths
can.check('vote_show.dashboard.view')

// ✅ Hide entire sections if no permission
{can.check('vote_show.admin.judges.view') && (
  <JudgesPanel />
)}

// ✅ Disable buttons instead of hiding (better UX sometimes)
<Button disabled={!can.check('vote_show.admin.settings.edit')}>
  Save
</Button>

// ✅ Show helpful messages
{!can.check('vote_show.admin.settings.edit') && (
  <p>You can view but not edit settings</p>
)}
```

### ❌ DON'T

```tsx
// ❌ Don't hardcode permission logic
if (user.role === 'admin' || user.role === 'vote_admin') { ... }

// ❌ Don't mix permission checks and role checks
if (can.accessAdminFeatures() && role === 'super_admin') { ... }

// ❌ Don't check permissions in multiple places
// Check once, store result
const canEdit = can.check('vote_show.admin.acts.edit');
```

---

## 10. Adding New Modules

To add granular permissions for new modules (e.g., Assets):

1. **Update TypeScript types** in `usePermissions.tsx`:
```typescript
export interface AssetsPermission {
  view: boolean;
  add: boolean;
  edit: boolean;
  delete: boolean;

  list?: {
    view: boolean;
  };

  detail?: {
    view: boolean;
    edit_warranty: boolean;
    edit_assignment: boolean;
  };
}

export interface UserPermissions {
  assets?: AssetsPermission;
  // ...
}
```

2. **Update default permissions**:
```typescript
assets: {
  view: false,
  add: false,
  edit: false,
  delete: false,
  list: { view: false },
  detail: {
    view: false,
    edit_warranty: false,
    edit_assignment: false,
  }
}
```

3. **Use in components**:
```tsx
can.check('assets.list.view')
can.check('assets.detail.edit_warranty')
```

---

## Summary

**Key Points:**
- ✅ **NO HARDCODE** - Use `can.check(path)` for all permission checks
- ✅ **Dynamic paths** - Works for any module/page/tab/button
- ✅ **Flexible** - Easy to add new permissions without code changes
- ✅ **Type-safe** - TypeScript interfaces for permission structure
- ✅ **Backward compatible** - Existing `can.viewVoteShow()` still works

**Permission Levels:**
1. Module: `vote_show.view`
2. Page: `vote_show.dashboard.view`
3. Tab: `vote_show.admin.judges.view`
4. Button: `vote_show.admin.judges.add`
