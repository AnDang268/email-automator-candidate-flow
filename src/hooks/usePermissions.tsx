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
  email_automation?: Permission;
  assets?: Permission;
  contracts?: Permission;
  network?: Permission;
  user_resources?: Permission;
  analytics?: Permission;
  evaluation?: Permission;
  calendar?: Permission;
  routing_templates?: Permission;
  // Additional admin resource types
  master_data?: Permission;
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

  // Create default permissions based on role
  const createDefaultPermissions = useCallback((roleCode: string | undefined): UserPermissions => {
    const isAdmin = roleCode === 'super_admin' || roleCode === 'hr_admin' || roleCode === 'admin';
    const isStaff = roleCode === 'hr_staff';
    
    return {
      candidates: {
        // Module-level (backward compatible)
        view: true,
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

      // Get role data for metadata (name, description, etc.)
      const { data: roleData } = await supabase
        .from("roles")
        .select("id, code, name, description, is_active")
        .eq("code", profile?.role_code)
        .eq("is_active", true)
        .single();

      if (roleData) {
        setRole(roleData as any);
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

    } catch (error) {
      console.error("❌ Error in fetchUserPermissions:", error);
      setError("Không thể tải quyền từ database. Vui lòng kiểm tra RPC function.");

      // Use defaults as last resort
      console.warn("⚠️ Using default permissions due to error");
      const fallbackPermissions = createDefaultPermissions(profile?.role_code || profile?.role);
      setPermissions(fallbackPermissions);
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
      // ⭐ SUPER ADMIN BYPASS: Full access to ALL features
      const isSuperAdmin = profile?.role_code === 'super_admin';

      return {
      // Candidates
      viewCandidates: () => isSuperAdmin || permissions?.candidates?.view || false,
      addCandidate: () => isSuperAdmin || permissions?.candidates?.add || false,
      editCandidate: () => isSuperAdmin || permissions?.candidates?.edit || false,
      deleteCandidate: () => isSuperAdmin || permissions?.candidates?.delete || false,
      exportCandidates: () => isSuperAdmin || permissions?.candidates?.export || false,
      importCandidates: () => isSuperAdmin || permissions?.candidates?.import || false,

      // Candidates - Scheduled Emails (nested)
      viewScheduledEmails: () => isSuperAdmin || permissions?.candidates?.scheduled_emails?.view || false,
      addScheduledEmail: () => isSuperAdmin || permissions?.candidates?.scheduled_emails?.add || false,
      editScheduledEmail: () => isSuperAdmin || permissions?.candidates?.scheduled_emails?.edit || false,
      deleteScheduledEmail: () => isSuperAdmin || permissions?.candidates?.scheduled_emails?.delete || false,

      // Applications
      viewApplications: () => isSuperAdmin || permissions?.applications?.view || false,
      addApplication: () => isSuperAdmin || permissions?.applications?.add || false,
      editApplication: () => isSuperAdmin || permissions?.applications?.edit || false,
      deleteApplication: () => isSuperAdmin || permissions?.applications?.delete || false,
      changeStatus: () => isSuperAdmin || permissions?.applications?.status_change || false,

      // Users
      viewUsers: () => isSuperAdmin || permissions?.users?.view || false,
      addUser: () => isSuperAdmin || permissions?.users?.add || false,
      editUser: () => isSuperAdmin || permissions?.users?.edit || false,
      deleteUser: () => isSuperAdmin || permissions?.users?.delete || false,
      changeRole: () => isSuperAdmin || permissions?.users?.role_change || false,

      // Employees
      viewEmployees: () => isSuperAdmin || permissions?.employees?.view || false,
      addEmployee: () => isSuperAdmin || permissions?.employees?.add || false,
      editEmployee: () => isSuperAdmin || permissions?.employees?.edit || false,
      deleteEmployee: () => isSuperAdmin || permissions?.employees?.delete || false,
      exportEmployees: () => isSuperAdmin || permissions?.employees?.export || false,
      importEmployees: () => isSuperAdmin || permissions?.employees?.import || false,

      // Email Templates
      viewEmailTemplates: () => isSuperAdmin || permissions?.email_templates?.view || false,
      addEmailTemplate: () => isSuperAdmin || permissions?.email_templates?.add || false,
      editEmailTemplate: () => isSuperAdmin || permissions?.email_templates?.edit || false,
      deleteEmailTemplate: () => isSuperAdmin || permissions?.email_templates?.delete || false,

      // Email Logs
      viewEmailLogs: () => isSuperAdmin || permissions?.email_logs?.view || false,

      // Reports
      viewReports: () => isSuperAdmin || permissions?.reports?.view || false,
      exportReports: () => isSuperAdmin || permissions?.reports?.export || false,

      // Talent Pool
      viewTalentPool: () => isSuperAdmin || permissions?.talent_pool?.view || false,
      addToTalentPool: () => isSuperAdmin || permissions?.talent_pool?.add || false,
      editTalentPool: () => isSuperAdmin || permissions?.talent_pool?.edit || false,
      deleteFromTalentPool: () => isSuperAdmin || permissions?.talent_pool?.delete || false,

      // System
      systemBackup: () => isSuperAdmin || permissions?.system?.backup || false,
      systemSettings: () => isSuperAdmin || permissions?.system?.settings || false,
      viewWorkflow: () => isSuperAdmin || permissions?.system?.view || false,

      // Special checks
      editAcceptedApplication: () => {
        const role_code = profile?.role_code;
        const hasSpecialPermission =
          role_code === "super_admin" || role_code === "hr_admin";
        const hasApplicationEditPermission =
          permissions?.applications?.edit || false;
        return hasSpecialPermission && hasApplicationEditPermission;
      },

      accessAdminFeatures: () => {
        const role_code = profile?.role_code;
        const role = profile?.role;
        // Support both role_code and role field for backward compatibility
        // Also support admin role from standard role field
        return role_code === "super_admin" || 
               role_code === "hr_admin" || 
               role === "admin" ||
               role === "super_admin" ||
               role === "hr_admin";
      },

      // Vote Show specific permissions
      canAccessVoteShow: () => {
        // First check database permissions
        if (permissions?.vote_show?.view !== undefined) {
          return permissions.vote_show.view;
        }
        // Fallback for users without configured permissions
        return !!profile && profile.is_active;
      },

      canManageVoteShow: () => {
        // First check database permissions - if explicitly set, use them
        if (permissions?.vote_show) {
          return permissions.vote_show.edit || permissions.vote_show.add || false;
        }

        // Fallback only if no vote_show permissions configured in database
        const role_code = profile?.role_code;
        const role = profile?.role;

        if (role_code === "super_admin" ||
            role_code === "vote_admin" ||
            role === "super_admin") {
          return true;
        }

        return false;
      },

      // Vote Show specific permission methods (backward compatible)
      canViewVoteShow: () => permissions?.vote_show?.view || false,
      canAddVoteContent: () => permissions?.vote_show?.add || false,
      canEditVoteContent: () => permissions?.vote_show?.edit || false,
      canDeleteVoteContent: () => permissions?.vote_show?.delete || false,

      // Dynamic permission checker - NO HARDCODE
      // Usage: can.check('vote_show.dashboard.view')
      //        can.check('vote_show.admin.judges.add')
      //        can.check('assets.list.view')
      check: (path: string): boolean => {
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
      viewEmailAutomation: () => isSuperAdmin || permissions?.email_automation?.scheduled?.view || false,
      addEmailAutomation: () => isSuperAdmin || permissions?.email_automation?.scheduled?.add || false,
      editEmailAutomation: () => isSuperAdmin || permissions?.email_automation?.scheduled?.edit || false,
      deleteEmailAutomation: () => isSuperAdmin || permissions?.email_automation?.scheduled?.delete || false,

      // Email Automation - Worker Settings
      viewEmailAutomationWorker: () => isSuperAdmin || permissions?.email_automation?.worker?.view || false,
      editEmailAutomationWorker: () => isSuperAdmin || permissions?.email_automation?.worker?.edit || false,

      // Assets
      viewAssets: () => isSuperAdmin || permissions?.assets?.view || false,
      addAsset: () => isSuperAdmin || permissions?.assets?.add || false,
      editAsset: () => isSuperAdmin || permissions?.assets?.edit || false,
      deleteAsset: () => isSuperAdmin || permissions?.assets?.delete || false,
      exportAssets: () => isSuperAdmin || permissions?.assets?.export || false,

      // Contracts
      viewContracts: () => isSuperAdmin || permissions?.contracts?.view || false,
      addContract: () => isSuperAdmin || permissions?.contracts?.add || false,
      editContract: () => isSuperAdmin || permissions?.contracts?.edit || false,
      deleteContract: () => isSuperAdmin || permissions?.contracts?.delete || false,
      exportContracts: () => isSuperAdmin || permissions?.contracts?.export || false,

      // Network
      viewNetwork: () => isSuperAdmin || permissions?.network?.view || false,
      addNetwork: () => isSuperAdmin || permissions?.network?.add || false,
      editNetwork: () => isSuperAdmin || permissions?.network?.edit || false,
      deleteNetwork: () => isSuperAdmin || permissions?.network?.delete || false,

      // User Resources
      viewUserResources: () => isSuperAdmin || permissions?.user_resources?.view || false,
      addUserResource: () => isSuperAdmin || permissions?.user_resources?.add || false,
      editUserResource: () => isSuperAdmin || permissions?.user_resources?.edit || false,
      deleteUserResource: () => isSuperAdmin || permissions?.user_resources?.delete || false,

      // Analytics
      viewAnalytics: () => isSuperAdmin || permissions?.analytics?.view || false,
      exportAnalytics: () => isSuperAdmin || permissions?.analytics?.export || false,

      // Evaluation
      viewEvaluation: () => isSuperAdmin || permissions?.evaluation?.view || false,
      addEvaluation: () => isSuperAdmin || permissions?.evaluation?.add || false,
      editEvaluation: () => isSuperAdmin || permissions?.evaluation?.edit || false,
      deleteEvaluation: () => isSuperAdmin || permissions?.evaluation?.delete || false,
      exportEvaluation: () => isSuperAdmin || permissions?.evaluation?.export || false,

      // Calendar
      viewCalendar: () => isSuperAdmin || permissions?.calendar?.view || false,
      addCalendarEvent: () => isSuperAdmin || permissions?.calendar?.add || false,
      editCalendarEvent: () => isSuperAdmin || permissions?.calendar?.edit || false,
      deleteCalendarEvent: () => isSuperAdmin || permissions?.calendar?.delete || false,

      // Routing Templates
      viewRoutingTemplates: () => isSuperAdmin || permissions?.routing_templates?.view || false,
      addRoutingTemplate: () => isSuperAdmin || permissions?.routing_templates?.add || false,
      editRoutingTemplate: () => isSuperAdmin || permissions?.routing_templates?.edit || false,
      deleteRoutingTemplate: () => isSuperAdmin || permissions?.routing_templates?.delete || false,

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
      viewMasterData: () => isSuperAdmin || permissions?.master_data?.view || false,
      addMasterData: () => isSuperAdmin || permissions?.master_data?.add || false,
      editMasterData: () => isSuperAdmin || permissions?.master_data?.edit || false,
      deleteMasterData: () => isSuperAdmin || permissions?.master_data?.delete || false,

      // Migrations
      viewMigrations: () => isSuperAdmin || permissions?.migrations?.view || false,
      runMigrations: () => isSuperAdmin || permissions?.migrations?.edit || false,

      // System Debug
      viewSystemDebug: () => isSuperAdmin || permissions?.system_debug?.view || false,

      // Wiki permissions
      viewWiki: () => isSuperAdmin || permissions?.wiki?.view || permissions?.company_wiki?.view || true,  // Public access by default
      canAccessWiki: () => isSuperAdmin || permissions?.wiki?.view || permissions?.company_wiki?.view || true,
      canAccessWikiAdmin: () => isSuperAdmin || permissions?.wiki?.edit || permissions?.company_wiki?.edit || false,

      // Additional access checks
      canAccessMasterData: () => can.viewMasterData(),
      canAccessMigrations: () => can.viewMigrations(),
      canAccessSystemDebug: () => can.viewSystemDebug(),
    };
    },
    [permissions, profile],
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

  return perms as UserPermissions;
};