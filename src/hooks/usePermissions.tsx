import { useState, useEffect, useMemo, useCallback } from "react";
import { useAuth } from "./useAuth";
import { supabase } from "@/integrations/supabase/client";

export interface Permission {
  view: boolean;
  add: boolean;
  edit: boolean;
  delete: boolean;
  export?: boolean;
  import?: boolean;
  status_change?: boolean;
  role_change?: boolean;
  backup?: boolean;
  settings?: boolean;
}

// Granular permission structure for Candidates module
export interface CandidatesPermission {
  // Module-level (backward compatible)
  view: boolean;
  add: boolean;
  edit: boolean;
  delete: boolean;
  export: boolean;
  import: boolean;

  // Sub-pages
  scheduled_emails?: {
    view: boolean;
    add: boolean;
    edit: boolean;
    delete: boolean;
  };
}

// Granular permission structure for Voting module
export interface VoteShowPermission {
  // Module-level (backward compatible)
  view: boolean;
  add: boolean;
  edit: boolean;
  delete: boolean;
  export: boolean;

  // Sub-pages
  dashboard?: {
    view: boolean;
  };

  results?: {
    view: boolean;
    export: boolean;
  };

  admin?: {
    view: boolean;
    // Tabs within Admin
    settings?: {
      view: boolean;
      edit: boolean;
    };
    judges?: {
      view: boolean;
      add: boolean;
      edit: boolean;
      delete: boolean;
      invite: boolean;
    };
    acts?: {
      view: boolean;
      add: boolean;
      edit: boolean;
      delete: boolean;
      reorder: boolean;
    };
    categories?: {
      view: boolean;
      add: boolean;
      edit: boolean;
      delete: boolean;
    };
  };

  analytics?: {
    view: boolean;
    export: boolean;
  };
}

export interface UserPermissions {
  candidates: CandidatesPermission;  // Now uses granular structure
  applications: Permission;
  users: Permission;
  employees?: Permission;  // Employee management (separate from users/profiles)
  email_templates: Permission;
  email_logs: Permission;
  reports: Permission;
  talent_pool: Permission;
  system: Permission;
  vote_show?: VoteShowPermission;  // Now uses granular structure
  wiki?: Permission;  // Wiki Công ty
  company_wiki?: Permission;  // Granular wiki permissions
  // New resource types for new screens
  calendar?: Permission;
  routing_templates?: Permission;
  email_automation?: {
    scheduled: Permission;
    worker: {
      view: boolean;
      edit: boolean;
    };
  };
  assets?: Permission;
  contracts?: Permission;
  network?: Permission;
  user_resources?: Permission;
  analytics?: Permission;
  evaluation?: Permission;
  // Additional admin resource types
  master_data?: Permission;
  bulk_printing?: Permission;
  mobile_scanner?: Permission;
  google_sheets?: Permission;
  excel_import?: Permission;
  migrations?: Permission;
  system_debug?: Permission;
}

export interface Role {
  id: string;
  role_code: string;
  role_name: string;
  description: string;
  permissions: UserPermissions;
  is_active: boolean;
}

export const usePermissions = () => {
  const { profile } = useAuth();
  const [permissions, setPermissions] = useState<UserPermissions | null>(null);
  const [role, setRole] = useState<Role | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // Track if permissions are custom (from DB) or default (fallback)
  const [isUsingCustomPermissions, setIsUsingCustomPermissions] = useState(false);

  // Create default permissions based on role
  const createDefaultPermissions = useCallback((roleCode: string | undefined): UserPermissions => {
    const isAdmin = roleCode === 'super_admin' || roleCode === 'hr_admin' || roleCode === 'admin';
    const isStaff = roleCode === 'hr_staff';

    return {
      candidates: {
        // Module-level (backward compatible)
        view: isAdmin || isStaff, // Was true, changed to restrict access
        add: isAdmin || isStaff,
        edit: isAdmin || isStaff,
        delete: isAdmin,
        export: isAdmin || isStaff,
        import: isAdmin,
        // Sub-pages
        scheduled_emails: {
          view: false, // Must be explicitly enabled in database
          add: isAdmin || isStaff,
          edit: isAdmin || isStaff,
          delete: isAdmin,
        },
      },
      applications: {
        view: isAdmin || isStaff, // Was true, changed to restrict access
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
      employees: {
        view: isAdmin || isStaff,
        add: isAdmin || isStaff,
        edit: isAdmin || isStaff,
        delete: isAdmin,
        export: isAdmin || isStaff,
        import: isAdmin,
      },
      email_templates: {
        view: false, // Must be explicitly enabled in database
        add: isAdmin,
        edit: isAdmin,
        delete: isAdmin,
      },
      email_logs: {
        view: false, // Must be explicitly enabled in database
        add: false,
        edit: false,
        delete: false,
      },
      reports: {
        view: true,
        add: false,
        edit: false,
        delete: false,
        export: isAdmin || isStaff,
      },
      talent_pool: {
        view: true,
        add: isAdmin || isStaff,
        edit: isAdmin || isStaff,
        delete: isAdmin,
      },
      system: {
        view: isAdmin,
        add: false,
        edit: isAdmin,
        delete: false,
        backup: isAdmin,
        settings: isAdmin,
      },
      vote_show: {
        // Module-level (backward compatible)
        view: false, // Must be explicitly enabled in database
        add: isAdmin || roleCode === 'vote_admin',
        edit: isAdmin || roleCode === 'vote_admin',
        delete: isAdmin || roleCode === 'vote_admin',
        export: isAdmin || roleCode === 'vote_admin',

        // Sub-pages - all default to false for granular control
        dashboard: {
          view: false,
        },
        results: {
          view: false,
          export: false,
        },
        admin: {
          view: false,
          settings: {
            view: false,
            edit: false,
          },
          judges: {
            view: false,
            add: false,
            edit: false,
            delete: false,
            invite: false,
          },
          acts: {
            view: false,
            add: false,
            edit: false,
            delete: false,
            reorder: false,
          },
          categories: {
            view: false,
            add: false,
            edit: false,
            delete: false,
          },
        },
        analytics: {
          view: false,
          export: false,
        },
      },
      // Email Automation - NESTED STRUCTURE to match database
      email_automation: {
        // Scheduled email permissions
        scheduled: {
          view: false, // Must be explicitly enabled in database
          add: isAdmin || isStaff,
          edit: isAdmin || isStaff,
          delete: isAdmin,
        },
        // Worker settings permissions
        worker: {
          view: false, // Must be explicitly enabled in database
          edit: isAdmin,
        },
      },
      assets: {
        view: false, // Must be explicitly enabled in database
        add: isAdmin || isStaff,
        edit: isAdmin || isStaff,
        delete: isAdmin,
        export: isAdmin || isStaff,
      },
      contracts: {
        view: false, // Must be explicitly enabled in database
        add: isAdmin || isStaff,
        edit: isAdmin || isStaff,
        delete: isAdmin,
        export: isAdmin || isStaff,
      },
      network: {
        view: false, // Must be explicitly enabled in database
        add: isAdmin,
        edit: isAdmin,
        delete: isAdmin,
      },
      user_resources: {
        view: false, // Must be explicitly enabled in database
        add: isAdmin || isStaff,
        edit: isAdmin || isStaff,
        delete: isAdmin,
      },
      analytics: {
        view: false, // Must be explicitly enabled in database
        add: false,
        edit: false,
        delete: false,
        export: isAdmin || isStaff,
      },
      evaluation: {
        view: false, // Must be explicitly enabled in database
        add: isAdmin || isStaff,
        edit: isAdmin || isStaff,
        delete: isAdmin,
        export: isAdmin || isStaff,
      },
      calendar: {
        view: false, // Must be explicitly enabled in database
        add: isAdmin || isStaff,
        edit: isAdmin || isStaff,
        delete: isAdmin,
      },
      routing_templates: {
        view: false, // Must be explicitly enabled in database
        add: isAdmin,
        edit: isAdmin,
        delete: isAdmin,
      },
      bulk_printing: {
        view: isAdmin || isStaff,
        add: isAdmin || isStaff,
        edit: isAdmin,
        delete: isAdmin,
      },
      mobile_scanner: {
        view: isAdmin || isStaff,
        add: isAdmin || isStaff,
        edit: isAdmin || isStaff,
        delete: isAdmin,
      },
      // Additional admin resource types
      master_data: {
        view: false, // Must be explicitly enabled in database
        add: isAdmin,
        edit: isAdmin,
        delete: isAdmin,
      },
      migrations: {
        view: false, // Must be explicitly enabled in database
        add: isAdmin,
        edit: isAdmin,
        delete: false, // No delete for migrations
      },
      system_debug: {
        view: false, // Must be explicitly enabled in database
        add: false,
        edit: false,
        delete: false,
      },
    };
  }, []);

  const fetchUserPermissions = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      // Check if this role has ANY explicit permissions set in the database
      // This determines if smart bypass should be used
      const { data: roleData } = await supabase
        .from("roles")
        .select("id, code")
        .eq("code", profile?.role_code)
        .single();

      let hasExplicitPermissions = false;
      if (roleData) {
        // Check if there are any role_permissions records for this role
        const { data: rolePermCount } = await supabase
          .from("role_permissions")
          .select("id", { count: 'exact', head: true })
          .eq("role_id", roleData.id);

        // If there are ANY permission records, admin has customized this role
        hasExplicitPermissions = (rolePermCount !== null);
        console.log(`🔍 Role ${profile?.role_code} has explicit permissions:`, hasExplicitPermissions);
      }

      // ONLY SOURCE: Get permissions from relational tables via RPC
      // NO MORE JSONB FALLBACK - relational is single source of truth
      const { data: relationalPerms, error: rpcError } = await supabase
        .rpc('get_user_permissions_relational', { p_user_id: profile?.id });

      if (rpcError) {
        console.error("❌ RPC get_user_permissions_relational failed:", rpcError);
        console.error("Details:", {
          message: rpcError.message,
          details: rpcError.details,
          hint: rpcError.hint,
          code: rpcError.code
        });
        throw new Error(`RPC function failed: ${rpcError.message}`);
      }

      if (!relationalPerms) {
        console.warn("⚠️ RPC returned null/undefined permissions");
        throw new Error("RPC returned no data");
      }

      console.log("✅ Loaded permissions from relational tables:", relationalPerms);

      // Get role metadata (name, description, etc.) - reuse roleData from above
      if (roleData) {
        // Fetch full role data
        const { data: fullRoleData } = await supabase
          .from("roles")
          .select("id, code, name, description, is_active")
          .eq("id", roleData.id)
          .single();

        if (fullRoleData) {
          setRole(fullRoleData as any);
        }
      }

      // Merge with defaults to ensure all categories exist
      const defaultPerms = createDefaultPermissions(profile?.role_code || profile?.role);
      const dbPerms = relationalPerms as Partial<UserPermissions>;

      // Deep merge function for nested permission structures
      // Database values ALWAYS take priority over defaults (even if false)
      const deepMergePermissions = (defaultObj: any, dbObj: any): any => {
        // If database has explicit value (including false), use it
        if (dbObj === null || dbObj === undefined) {
          return defaultObj;
        }

        // If dbObj is a boolean or primitive, use it directly (database priority)
        if (typeof dbObj !== 'object' || dbObj === null) {
          return dbObj;
        }

        // If dbObj is an object, deep merge
        const result: any = Array.isArray(dbObj) ? [...dbObj] : { ...defaultObj };

        Object.keys(dbObj).forEach(key => {
          if (dbObj[key] !== undefined) {
            // Check if both are objects and need deep merge
            if (
              typeof dbObj[key] === 'object' &&
              dbObj[key] !== null &&
              !Array.isArray(dbObj[key]) &&
              typeof defaultObj?.[key] === 'object' &&
              defaultObj[key] !== null &&
              !Array.isArray(defaultObj[key])
            ) {
              // Deep merge nested objects
              result[key] = deepMergePermissions(defaultObj[key], dbObj[key]);
            } else {
              // Direct assignment for primitives (database priority)
              result[key] = dbObj[key];
            }
          }
        });

        return result;
      };

      // Dynamic merge: iterate over all categories from defaults and database
      const allCategories = new Set([
        ...Object.keys(defaultPerms),
        ...Object.keys(dbPerms)
      ]);

      const mergedPermissions: Record<string, any> = {};
      allCategories.forEach(category => {
        const defaultPerm = defaultPerms[category as keyof UserPermissions];
        const dbPerm = dbPerms[category as keyof UserPermissions];

        // Use deep merge for all permissions (handles both flat and nested)
        mergedPermissions[category] = deepMergePermissions(defaultPerm, dbPerm);
      });

      console.log("✅ Final merged permissions:", mergedPermissions);
      setPermissions(mergedPermissions as UserPermissions);

      // ⭐ IMPROVED SMART CHECK: Check if role has ANY explicit permissions in database
      // If there are explicit permission records, admin has customized this role
      // This is more reliable than comparing values
      setIsUsingCustomPermissions(hasExplicitPermissions);

      if (hasExplicitPermissions) {
        console.log("📝 Using CUSTOM permissions - Admin has set explicit permissions in database");
      } else {
        console.log("📝 Using DEFAULT permissions - No explicit permissions found, super_admin bypass active");
      }

    } catch (error) {
      console.error("❌ Error in fetchUserPermissions:", error);
      setError("Không thể tải quyền từ database. Vui lòng kiểm tra RPC function.");

      // Use defaults as last resort
      console.warn("⚠️ Using default permissions due to error");
      const fallbackPermissions = createDefaultPermissions(profile?.role_code || profile?.role);
      setPermissions(fallbackPermissions);

      // Mark as NOT custom (using defaults)
      setIsUsingCustomPermissions(false);
      console.log("📝 Using DEFAULT permissions (fallback)");
    } finally {
      setLoading(false);
    }
  }, [profile?.role_code, profile?.role, profile?.id, createDefaultPermissions]);

  useEffect(() => {
    if (profile?.role_code) {
      fetchUserPermissions();
    } else {
      setLoading(false);
    }
  }, [profile?.role_code, fetchUserPermissions]);

  // Helper functions for common permission checks - MEMOIZED to prevent infinite re-renders
  const can = useMemo(
    () => {
      /**
       * ⭐ SMART SUPER ADMIN BYPASS
       * - If using DEFAULT permissions => Full bypass (backward compatible)
       * - If using CUSTOM permissions from DB => Respect admin's custom settings
       *
       * This allows admins to customize super_admin permissions via UI if needed
       */
      const isSuperAdmin = profile?.role_code === 'super_admin';
      const shouldBypassPermissions = isSuperAdmin && !isUsingCustomPermissions;

      return {
        // Candidates
        viewCandidates: () => shouldBypassPermissions || permissions?.candidates?.view || false,
        addCandidate: () => shouldBypassPermissions || permissions?.candidates?.add || false,
        editCandidate: () => shouldBypassPermissions || permissions?.candidates?.edit || false,
        deleteCandidate: () => shouldBypassPermissions || permissions?.candidates?.delete || false,
        exportCandidates: () => shouldBypassPermissions || permissions?.candidates?.export || false,
        importCandidates: () => shouldBypassPermissions || permissions?.candidates?.import || false,

        // Candidates - Scheduled Emails (nested)
        viewScheduledEmails: () => shouldBypassPermissions || permissions?.candidates?.scheduled_emails?.view || false,
        addScheduledEmail: () => shouldBypassPermissions || permissions?.candidates?.scheduled_emails?.add || false,
        editScheduledEmail: () => shouldBypassPermissions || permissions?.candidates?.scheduled_emails?.edit || false,
        deleteScheduledEmail: () => shouldBypassPermissions || permissions?.candidates?.scheduled_emails?.delete || false,

        // Applications
        viewApplications: () => shouldBypassPermissions || permissions?.applications?.view || false,
        addApplication: () => shouldBypassPermissions || permissions?.applications?.add || false,
        editApplication: () => shouldBypassPermissions || permissions?.applications?.edit || false,
        deleteApplication: () => shouldBypassPermissions || permissions?.applications?.delete || false,
        changeStatus: () => shouldBypassPermissions || permissions?.applications?.status_change || false,

        // Users
        viewUsers: () => shouldBypassPermissions || permissions?.users?.view || false,
        addUser: () => shouldBypassPermissions || permissions?.users?.add || false,
        editUser: () => shouldBypassPermissions || permissions?.users?.edit || false,
        deleteUser: () => shouldBypassPermissions || permissions?.users?.delete || false,
        changeRole: () => shouldBypassPermissions || permissions?.users?.role_change || false,

        // Employees
        viewEmployees: () => shouldBypassPermissions || permissions?.employees?.view || false,
        addEmployee: () => shouldBypassPermissions || permissions?.employees?.add || false,
        editEmployee: () => shouldBypassPermissions || permissions?.employees?.edit || false,
        deleteEmployee: () => shouldBypassPermissions || permissions?.employees?.delete || false,
        exportEmployees: () => shouldBypassPermissions || permissions?.employees?.export || false,
        importEmployees: () => shouldBypassPermissions || permissions?.employees?.import || false,

        // Email Templates
        viewEmailTemplates: () => shouldBypassPermissions || permissions?.email_templates?.view || false,
        addEmailTemplate: () => shouldBypassPermissions || permissions?.email_templates?.add || false,
        editEmailTemplate: () => shouldBypassPermissions || permissions?.email_templates?.edit || false,
        deleteEmailTemplate: () => shouldBypassPermissions || permissions?.email_templates?.delete || false,

        // Email Logs
        viewEmailLogs: () => shouldBypassPermissions || permissions?.email_logs?.view || false,

        // Reports
        viewReports: () => shouldBypassPermissions || permissions?.reports?.view || false,
        exportReports: () => shouldBypassPermissions || permissions?.reports?.export || false,

        // Talent Pool
        viewTalentPool: () => shouldBypassPermissions || permissions?.talent_pool?.view || false,
        addToTalentPool: () => shouldBypassPermissions || permissions?.talent_pool?.add || false,
        editTalentPool: () => shouldBypassPermissions || permissions?.talent_pool?.edit || false,
        deleteFromTalentPool: () => shouldBypassPermissions || permissions?.talent_pool?.delete || false,

        // System
        systemBackup: () => shouldBypassPermissions || permissions?.system?.backup || false,
        systemSettings: () => shouldBypassPermissions || permissions?.system?.settings || false,
        viewWorkflow: () => shouldBypassPermissions || permissions?.system?.view || false,

        // Special checks (with smart bypass)
        editAcceptedApplication: () => {
          return shouldBypassPermissions || permissions?.applications?.edit || false;
        },

        accessAdminFeatures: () => {
          // Use smart bypass for admin access
          if (shouldBypassPermissions) return true;

          // Otherwise check role-based access (for non-super-admin users)
          const role_code = profile?.role_code;
          const role = profile?.role;
          return role_code === "hr_admin" ||
            role === "admin" ||
            role === "hr_admin";
        },

        // Vote Show specific permissions (with smart bypass)
        canAccessVoteShow: () => shouldBypassPermissions || permissions?.vote_show?.view || false,

        canManageVoteShow: () => shouldBypassPermissions || permissions?.vote_show?.edit || permissions?.vote_show?.add || false,

        // Vote Show specific permission methods (backward compatible with smart bypass)
        canViewVoteShow: () => shouldBypassPermissions || permissions?.vote_show?.view || false,
        canAddVoteContent: () => shouldBypassPermissions || permissions?.vote_show?.add || false,
        canEditVoteContent: () => shouldBypassPermissions || permissions?.vote_show?.edit || false,
        canDeleteVoteContent: () => shouldBypassPermissions || permissions?.vote_show?.delete || false,

        // Dynamic permission checker with smart bypass
        // Usage: can.check('vote_show.dashboard.view')
        //        can.check('vote_show.admin.judges.add')
        //        can.check('assets.list.view')
        check: (path: string): boolean => {
          // Super admin bypass (only if using default permissions)
          if (shouldBypassPermissions) return true;

          if (!permissions) return false;

          const parts = path.split('.');
          let current: any = permissions;

          for (const part of parts) {
            if (current === undefined || current === null) return false;
            current = current[part];
          }

          return typeof current === 'boolean' ? current : false;
        },

        // Consistency checks for UI elements
        canAccessUserManagement: () => {
          return (
            can.viewUsers() || can.addUser() || can.editUser() || can.changeRole()
          );
        },

        canAccessPermissionManagement: () => {
          return can.accessAdminFeatures() && can.viewUsers();
        },

        canAccessEmailManagement: () => {
          return can.viewEmailTemplates() || can.viewEmailLogs();
        },

        // Tab visibility checks for Dashboard
        canAccessTalentPoolTab: () => can.viewTalentPool(),
        canAccessWorkflowTab: () => can.viewWorkflow(),
        canAccessEmailLogsTab: () => can.viewEmailLogs(),
        canAccessTemplatesTab: () => can.viewEmailTemplates(),
        canAccessAutomationTab: () => can.viewEmailAutomation(),

        // Action permission shortcuts
        canCreateApplication: () => can.addApplication(),
        canEditAnyApplication: () => can.editApplication(),
        canDeleteAnyCandidate: () => can.deleteCandidate(),
        canExportData: () => can.exportCandidates() || can.exportReports(),
        canImportData: () => can.importCandidates(),

        // Multi-screen consistency helpers
        canManageUser: (userId: string) => {
          // Users can't manage themselves unless they're super admin
          if (profile?.id === userId && profile?.role_code !== "super_admin") {
            return false;
          }
          return can.editUser() || can.changeRole();
        },

        canToggleUserStatus: (userId: string) => {
          if (profile?.id === userId && profile?.role_code !== "super_admin") {
            return false;
          }
          return can.editUser();
        },

        // Email Automation - Scheduled
        viewEmailAutomation: () => shouldBypassPermissions || permissions?.email_automation?.scheduled?.view || false,
        addEmailAutomation: () => shouldBypassPermissions || permissions?.email_automation?.scheduled?.add || false,
        editEmailAutomation: () => shouldBypassPermissions || permissions?.email_automation?.scheduled?.edit || false,
        deleteEmailAutomation: () => shouldBypassPermissions || permissions?.email_automation?.scheduled?.delete || false,

        // Email Automation - Worker Settings
        viewEmailAutomationWorker: () => shouldBypassPermissions || permissions?.email_automation?.worker?.view || false,
        editEmailAutomationWorker: () => shouldBypassPermissions || permissions?.email_automation?.worker?.edit || false,

        // Assets
        viewAssets: () => shouldBypassPermissions || permissions?.assets?.view || false,
        addAsset: () => shouldBypassPermissions || permissions?.assets?.add || false,
        editAsset: () => shouldBypassPermissions || permissions?.assets?.edit || false,
        deleteAsset: () => shouldBypassPermissions || permissions?.assets?.delete || false,
        exportAssets: () => shouldBypassPermissions || permissions?.assets?.export || false,

        // Contracts
        viewContracts: () => shouldBypassPermissions || permissions?.contracts?.view || false,
        addContract: () => shouldBypassPermissions || permissions?.contracts?.add || false,
        editContract: () => shouldBypassPermissions || permissions?.contracts?.edit || false,
        deleteContract: () => shouldBypassPermissions || permissions?.contracts?.delete || false,
        exportContracts: () => shouldBypassPermissions || permissions?.contracts?.export || false,

        // Network
        viewNetwork: () => shouldBypassPermissions || permissions?.network?.view || false,
        addNetwork: () => shouldBypassPermissions || permissions?.network?.add || false,
        editNetwork: () => shouldBypassPermissions || permissions?.network?.edit || false,
        deleteNetwork: () => shouldBypassPermissions || permissions?.network?.delete || false,

        // User Resources
        viewUserResources: () => shouldBypassPermissions || permissions?.user_resources?.view || false,
        addUserResource: () => shouldBypassPermissions || permissions?.user_resources?.add || false,
        editUserResource: () => shouldBypassPermissions || permissions?.user_resources?.edit || false,
        deleteUserResource: () => shouldBypassPermissions || permissions?.user_resources?.delete || false,

        // Analytics
        viewAnalytics: () => shouldBypassPermissions || permissions?.analytics?.view || false,
        exportAnalytics: () => shouldBypassPermissions || permissions?.analytics?.export || false,

        // Evaluation
        viewEvaluation: () => shouldBypassPermissions || permissions?.evaluation?.view || false,
        addEvaluation: () => shouldBypassPermissions || permissions?.evaluation?.add || false,
        editEvaluation: () => shouldBypassPermissions || permissions?.evaluation?.edit || false,
        deleteEvaluation: () => shouldBypassPermissions || permissions?.evaluation?.delete || false,
        exportEvaluation: () => shouldBypassPermissions || permissions?.evaluation?.export || false,

        // Calendar
        viewCalendar: () => shouldBypassPermissions || permissions?.calendar?.view || false,
        addCalendarEvent: () => shouldBypassPermissions || permissions?.calendar?.add || false,
        editCalendarEvent: () => shouldBypassPermissions || permissions?.calendar?.edit || false,
        deleteCalendarEvent: () => shouldBypassPermissions || permissions?.calendar?.delete || false,

        // Routing Templates
        viewRoutingTemplates: () => shouldBypassPermissions || permissions?.routing_templates?.view || false,
        addRoutingTemplate: () => shouldBypassPermissions || permissions?.routing_templates?.add || false,
        editRoutingTemplate: () => shouldBypassPermissions || permissions?.routing_templates?.edit || false,
        deleteRoutingTemplate: () => shouldBypassPermissions || permissions?.routing_templates?.delete || false,

        // Access checks for new screens
        canAccessEmailAutomation: () => can.viewEmailAutomation(),
        canAccessAssets: () => can.viewAssets(),
        canAccessContracts: () => can.viewContracts(),
        canAccessNetwork: () => can.viewNetwork(),
        canAccessUserResources: () => can.viewUserResources(),
        canAccessAnalytics: () => can.viewAnalytics(),
        canAccessEvaluation: () => can.viewEvaluation(),
        canAccessCalendar: () => can.viewCalendar(),
        canAccessRoutingTemplates: () => can.viewRoutingTemplates(),

        // Master Data
        viewMasterData: () => shouldBypassPermissions || permissions?.master_data?.view || false,
        addMasterData: () => shouldBypassPermissions || permissions?.master_data?.add || false,
        editMasterData: () => shouldBypassPermissions || permissions?.master_data?.edit || false,
        deleteMasterData: () => shouldBypassPermissions || permissions?.master_data?.delete || false,

        // Migrations
        viewMigrations: () => shouldBypassPermissions || permissions?.migrations?.view || false,
        runMigrations: () => shouldBypassPermissions || permissions?.migrations?.edit || false,

        // System Debug
        viewSystemDebug: () => shouldBypassPermissions || permissions?.system_debug?.view || false,

        // Wiki permissions
        viewWiki: () => shouldBypassPermissions || permissions?.wiki?.view || permissions?.company_wiki?.view || true,  // Public access by default
        canAccessWiki: () => shouldBypassPermissions || permissions?.wiki?.view || permissions?.company_wiki?.view || true,
        canAccessWikiAdmin: () => shouldBypassPermissions || permissions?.wiki?.edit || permissions?.company_wiki?.edit || false,

        // Additional access checks
        canAccessMasterData: () => can.viewMasterData(),
        canAccessMigrations: () => can.viewMigrations(),
        canAccessSystemDebug: () => can.viewSystemDebug(),
      };
    },
    [permissions, profile, isUsingCustomPermissions],
  );

  return {
    permissions,
    role,
    loading,
    error,
    can,
    fetchUserPermissions,
    // Helper method to check if user has any permissions
    hasAnyPermissions: () =>
      Boolean(permissions && Object.keys(permissions || {}).length > 0),
    // Helper method to check role
    isRole: (roleCode: string) => profile?.role_code === roleCode,
    isSuperAdmin: () => profile?.role_code === "super_admin",
    isAdmin: () =>
      profile?.role_code === "hr_admin" || profile?.role_code === "super_admin",
  };
};

export default usePermissions;

// UTILITY: Export all permission category keys for dynamic UI generation
// When adding a new feature, add the category here and it will automatically appear everywhere
export const getPermissionCategories = (): string[] => {
  return [
    'candidates',
    'applications',
    'users',
    'email_templates',
    'email_logs',
    'reports',
    'talent_pool',
    'system',
    'vote_show',
    'assets',
    'contracts',
    'network',
    'user_resources',
    'analytics',
    'evaluation',
    'calendar',
    'routing_templates',
    'master_data',
    'bulk_printing',
    'mobile_scanner',
    'google_sheets',
    'migrations',
    'system_debug',
  ];
};

// Generate a complete default permissions object with all categories
export const generateCompletePermissions = (allTrue: boolean = false): UserPermissions => {
  const categories = getPermissionCategories();
  const perms: Record<string, Permission> = {};

  categories.forEach(cat => {
    perms[cat] = {
      view: allTrue,
      add: allTrue,
      edit: allTrue,
      delete: allTrue,
    };
  });

  return perms as any as UserPermissions;
};