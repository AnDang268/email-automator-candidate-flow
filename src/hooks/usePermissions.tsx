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

// Granular permission structure for Wiki module
export interface WikiPermission {
  admin?:
    | {
        view: boolean;
        create: boolean;
        edit: boolean;
        delete: boolean;
        upload: boolean;
        publish: boolean;
        categories: boolean;
      }
    | boolean;
  detail?:
    | {
        view: boolean;
        share: boolean;
        download: boolean;
        acknowledge: boolean;
      }
    | boolean;
  public?:
    | {
        view: boolean;
        filter: boolean;
        search: boolean;
      }
    | boolean;
  notifications?:
    | {
        read: boolean;
        view: boolean;
        delete: boolean;
      }
    | boolean;
  // Fallback
  view?: boolean;
  edit?: boolean;
}

export interface UserPermissions {
  candidates: CandidatesPermission; // Now uses granular structure
  applications: Permission;
  users: Permission;
  employees?: Permission; // Employee management (separate from users/profiles)
  email_templates: Permission;
  email_logs: Permission;
  reports: Permission;
  talent_pool: Permission;
  system: Permission;
  vote_show?: VoteShowPermission; // Now uses granular structure
  wiki?: WikiPermission; // Wiki Công ty
  company_wiki?: WikiPermission; // Granular wiki permissions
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
  wiki_admin?: Permission;
  // Sales & MISA
  sale_orders?: {
    view: boolean;
    add: boolean;
    edit: boolean;
    delete: boolean;
    export: boolean;
    print: boolean;
  };
  misa_master_data?: {
    view: boolean;
    sync: boolean; // trigger MISA sync
    add: boolean;
    edit: boolean;
    delete: boolean;
  };
  bod_report?: {
    view: boolean;
    add: boolean;
    edit: boolean;
    delete: boolean;
    feedback: boolean;
  };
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
  const [isUsingCustomPermissions, setIsUsingCustomPermissions] =
    useState(false);

  // Create default permissions (Locked down by default)
  const createDefaultPermissions = useCallback((): UserPermissions => {
    // Only super_admin gets a bypass in the 'can' object if no DB permissions are found.
    // All other roles MUST have explicit permissions assigned in the database.
    return {
      candidates: {
        view: false,
        add: false,
        edit: false,
        delete: false,
        export: false,
        import: false,
        scheduled_emails: {
          view: false,
          add: false,
          edit: false,
          delete: false,
        },
      },
      applications: {
        view: false,
        add: false,
        edit: false,
        delete: false,
        status_change: false,
      },
      users: {
        view: false,
        add: false,
        edit: false,
        delete: false,
        role_change: false,
      },
      employees: {
        view: false,
        add: false,
        edit: false,
        delete: false,
        export: false,
        import: false,
      },
      email_templates: {
        view: false,
        add: false,
        edit: false,
        delete: false,
      },
      email_logs: {
        view: false,
        add: false,
        edit: false,
        delete: false,
      },
      reports: {
        view: false,
        add: false,
        edit: false,
        delete: false,
        export: false,
      },
      talent_pool: {
        view: false,
        add: false,
        edit: false,
        delete: false,
      },
      system: {
        view: false,
        add: false,
        edit: false,
        delete: false,
        backup: false,
        settings: false,
      },
      vote_show: {
        view: false,
        add: false,
        edit: false,
        delete: false,
        export: false,
        dashboard: { view: false },
        results: { view: false, export: false },
        admin: {
          view: false,
          settings: { view: false, edit: false },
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
          categories: { view: false, add: false, edit: false, delete: false },
        },
        analytics: { view: false, export: false },
      },
      email_automation: {
        scheduled: {
          view: false,
          add: false,
          edit: false,
          delete: false,
        },
        worker: {
          view: false,
          edit: false,
        },
      },
      assets: {
        view: false,
        add: false,
        edit: false,
        delete: false,
        export: false,
      },
      contracts: {
        view: false,
        add: false,
        edit: false,
        delete: false,
        export: false,
      },
      network: {
        view: false,
        add: false,
        edit: false,
        delete: false,
      },
      user_resources: {
        view: false,
        add: false,
        edit: false,
        delete: false,
      },
      analytics: {
        view: false,
        add: false,
        edit: false,
        delete: false,
        export: false,
      },
      evaluation: {
        view: false,
        add: false,
        edit: false,
        delete: false,
        export: false,
      },
      calendar: {
        view: false,
        add: false,
        edit: false,
        delete: false,
      },
      routing_templates: {
        view: false,
        add: false,
        edit: false,
        delete: false,
      },
      bulk_printing: {
        view: false,
        add: false,
        edit: false,
        delete: false,
      },
      mobile_scanner: {
        view: false,
        add: false,
        edit: false,
        delete: false,
      },
      master_data: {
        view: false,
        add: false,
        edit: false,
        delete: false,
      },
      migrations: {
        view: false,
        add: false,
        edit: false,
        delete: false,
      },
      system_debug: {
        view: false,
        add: false,
        edit: false,
        delete: false,
      },
      company_wiki: {
        public: { view: false, search: false, filter: false },
        detail: {
          view: false,
          acknowledge: false,
          download: false,
          share: false,
        },
        admin: {
          view: false,
          create: false,
          edit: false,
          delete: false,
          publish: false,
          upload: false,
          categories: false,
        },
        notifications: { view: false, read: false, delete: false },
      },
      wiki_admin: {
        view: false,
        add: false,
        edit: false,
        delete: false,
        export: false,
      },
      sale_orders: {
        view: false,
        add: false,
        edit: false,
        delete: false,
        export: false,
        print: false,
      },
      misa_master_data: {
        view: false,
        sync: false,
        add: false,
        edit: false,
        delete: false,
      },
    };
  }, []);

  const fetchUserPermissions = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      if (!profile?.id) {
        console.warn("⚠️ No profile ID available for permissions fetch");
        setLoading(false);
        return;
      }

      const roleCode = profile.role_code || profile.role;
      console.log(
        `🔄 Fetching permissions/role for user ${profile.id} (${roleCode})...`,
      );

      // 1. Prepare Role Data Fetch
      const rolePromise = supabase
        .from("roles")
        .select("id, code, name, description, is_active")
        .eq("code", roleCode)
        .maybeSingle();

      // 2. Prepare Permissions Fetch (RPC)
      const fetchPromise = supabase.rpc("get_user_permissions_relational", {
        p_user_id: profile.id,
      });

      // 3. Timeout simulation
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error("TIMEOUT")), 10000),
      );

      // Execute both in parallel
      const [roleResult, raceResult] = await Promise.all([
        rolePromise,
        Promise.race([fetchPromise, timeoutPromise]),
      ]);

      const { data: roleData } = roleResult;
      const { data: rpcData, error: rpcError } = raceResult as any;

      if (roleData) {
        setRole({
          ...roleData,
          role_code: roleData.code,
          role_name: roleData.name,
        } as any);
      }

      if (rpcError) {
        console.error(
          "❌ RPC get_user_permissions_relational failed:",
          rpcError,
        );
        throw rpcError;
      }

      if (rpcData && typeof rpcData === "object") {
        console.log("✅ Successfully loaded permissions from database");
        setPermissions(rpcData as UserPermissions);
        setIsUsingCustomPermissions(true);
      } else {
        console.warn("⚠️ RPC returned empty or invalid data:", rpcData);
        const defaults = createDefaultPermissions();
        setPermissions(defaults);
        setIsUsingCustomPermissions(false);
      }
    } catch (error: any) {
      if (error.message === "TIMEOUT") {
        console.error("🕒 Permission fetch TIMED OUT after 10s");
      } else {
        console.error("❌ Error in fetchUserPermissions:", error);
      }

      setError("Không thể tải quyền từ database. Sử dụng quyền mặc định.");

      // Use defaults as last resort fallback
      const fallbackPermissions = createDefaultPermissions();
      setPermissions(fallbackPermissions);
      setIsUsingCustomPermissions(false);
    } finally {
      setLoading(false);
    }
  }, [
    profile?.role_code,
    profile?.role,
    profile?.id,
    createDefaultPermissions,
  ]);

  useEffect(() => {
    // TRIGGER: We need either a role_code OR a role from the profile to fetch permissions
    // lethikimyen reported issues where permissions didn't load; likely missing role_code
    if (profile?.id && (profile?.role_code || profile?.role)) {
      fetchUserPermissions();
    } else if (!profile) {
      // If no profile, we can't do anything yet
      setLoading(false);
    }
  }, [profile?.id, profile?.role_code, profile?.role, fetchUserPermissions]);

  // Helper functions for common permission checks - MEMOIZED to prevent infinite re-renders
  const can = useMemo(() => {
    /**
     * ⭐ SMART SUPER ADMIN BYPASS
     * - Super Admin always gets bypass to prevent being locked out
     * from new features that haven't been added to their role permissions json yet.
     */
    const isSuperAdmin = profile?.role_code === "super_admin";
    const shouldBypassPermissions = isSuperAdmin;

    return {
      // Candidates
      viewCandidates: () =>
        shouldBypassPermissions || permissions?.candidates?.view || false,
      addCandidate: () =>
        shouldBypassPermissions || permissions?.candidates?.add || false,
      editCandidate: () =>
        shouldBypassPermissions || permissions?.candidates?.edit || false,
      deleteCandidate: () =>
        shouldBypassPermissions || permissions?.candidates?.delete || false,
      exportCandidates: () =>
        shouldBypassPermissions || permissions?.candidates?.export || false,
      importCandidates: () =>
        shouldBypassPermissions || permissions?.candidates?.import || false,

      // Candidates - Scheduled Emails (nested)
      viewScheduledEmails: () =>
        shouldBypassPermissions ||
        permissions?.candidates?.scheduled_emails?.view ||
        false,
      addScheduledEmail: () =>
        shouldBypassPermissions ||
        permissions?.candidates?.scheduled_emails?.add ||
        false,
      editScheduledEmail: () =>
        shouldBypassPermissions ||
        permissions?.candidates?.scheduled_emails?.edit ||
        false,
      deleteScheduledEmail: () =>
        shouldBypassPermissions ||
        permissions?.candidates?.scheduled_emails?.delete ||
        false,

      // Applications
      viewApplications: () =>
        shouldBypassPermissions || permissions?.applications?.view || false,
      addApplication: () =>
        shouldBypassPermissions || permissions?.applications?.add || false,
      editApplication: () =>
        shouldBypassPermissions || permissions?.applications?.edit || false,
      deleteApplication: () =>
        shouldBypassPermissions || permissions?.applications?.delete || false,
      changeStatus: () =>
        shouldBypassPermissions ||
        permissions?.applications?.status_change ||
        false,

      // Users
      viewUsers: () =>
        shouldBypassPermissions || permissions?.users?.view || false,
      addUser: () =>
        shouldBypassPermissions || permissions?.users?.add || false,
      editUser: () =>
        shouldBypassPermissions || permissions?.users?.edit || false,
      deleteUser: () =>
        shouldBypassPermissions || permissions?.users?.delete || false,
      changeRole: () =>
        shouldBypassPermissions || permissions?.users?.role_change || false,

      // Employees
      viewEmployees: () =>
        shouldBypassPermissions || permissions?.employees?.view || false,
      addEmployee: () =>
        shouldBypassPermissions || permissions?.employees?.add || false,
      editEmployee: () =>
        shouldBypassPermissions || permissions?.employees?.edit || false,
      deleteEmployee: () =>
        shouldBypassPermissions || permissions?.employees?.delete || false,
      exportEmployees: () =>
        shouldBypassPermissions || permissions?.employees?.export || false,
      importEmployees: () =>
        shouldBypassPermissions || permissions?.employees?.import || false,

      // Email Templates
      viewEmailTemplates: () =>
        shouldBypassPermissions || permissions?.email_templates?.view || false,
      addEmailTemplate: () =>
        shouldBypassPermissions || permissions?.email_templates?.add || false,
      editEmailTemplate: () =>
        shouldBypassPermissions || permissions?.email_templates?.edit || false,
      deleteEmailTemplate: () =>
        shouldBypassPermissions ||
        permissions?.email_templates?.delete ||
        false,

      // Email Logs
      viewEmailLogs: () =>
        shouldBypassPermissions || permissions?.email_logs?.view || false,

      // Reports
      viewReports: () =>
        shouldBypassPermissions || permissions?.reports?.view || false,
      exportReports: () =>
        shouldBypassPermissions || permissions?.reports?.export || false,

      // Talent Pool
      viewTalentPool: () =>
        shouldBypassPermissions || permissions?.talent_pool?.view || false,
      addToTalentPool: () =>
        shouldBypassPermissions || permissions?.talent_pool?.add || false,
      editTalentPool: () =>
        shouldBypassPermissions || permissions?.talent_pool?.edit || false,
      deleteFromTalentPool: () =>
        shouldBypassPermissions || permissions?.talent_pool?.delete || false,

      // System
      systemBackup: () =>
        shouldBypassPermissions || permissions?.system?.backup || false,
      systemSettings: () =>
        shouldBypassPermissions || permissions?.system?.settings || false,
      viewWorkflow: () =>
        shouldBypassPermissions || permissions?.system?.view || false,

      // Special checks (with smart bypass)
      editAcceptedApplication: () => {
        return (
          shouldBypassPermissions || permissions?.applications?.edit || false
        );
      },

      accessAdminFeatures: () => {
        // Super admin always has access to admin features
        if (profile?.role_code === "super_admin") return true;

        // Otherwise check role-based access
        const role_code = profile?.role_code;
        const role = profile?.role;
        return (
          role_code === "hr_admin" || role === "admin" || role === "hr_admin"
        );
      },

      // Vote Show specific permissions (with smart bypass)
      canAccessVoteShow: () =>
        shouldBypassPermissions || permissions?.vote_show?.view || false,

      canManageVoteShow: () =>
        shouldBypassPermissions ||
        permissions?.vote_show?.edit ||
        permissions?.vote_show?.add ||
        false,

      // Vote Show specific permission methods (backward compatible with smart bypass)
      canViewVoteShow: () =>
        shouldBypassPermissions || permissions?.vote_show?.view || false,
      canAddVoteContent: () =>
        shouldBypassPermissions || permissions?.vote_show?.add || false,
      canEditVoteContent: () =>
        shouldBypassPermissions || permissions?.vote_show?.edit || false,
      canDeleteVoteContent: () =>
        shouldBypassPermissions || permissions?.vote_show?.delete || false,

      // Dynamic permission checker with smart bypass
      // Usage: can.check('vote_show.dashboard.view')
      //        can.check('vote_show.admin.judges.add')
      //        can.check('assets.list.view')
      check: (path: string): boolean => {
        // Super admin bypass (only if using default permissions)
        if (shouldBypassPermissions) return true;

        if (!permissions) return false;

        const parts = path.split(".");
        let current: any = permissions;

        for (const part of parts) {
          // If we hit a 'true' boolean anywhere in the path, it means
          // the user has full access to this branch and all its children.
          // This is robust against flattened structures from the DB.
          if (current === true) return true;

          if (current === undefined || current === null) return false;
          current = current[part];
        }

        return typeof current === "boolean" ? current : false;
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
      viewEmailAutomation: () =>
        shouldBypassPermissions ||
        permissions?.email_automation?.scheduled?.view ||
        false,
      addEmailAutomation: () =>
        shouldBypassPermissions ||
        permissions?.email_automation?.scheduled?.add ||
        false,
      editEmailAutomation: () =>
        shouldBypassPermissions ||
        permissions?.email_automation?.scheduled?.edit ||
        false,
      deleteEmailAutomation: () =>
        shouldBypassPermissions ||
        permissions?.email_automation?.scheduled?.delete ||
        false,

      // Email Automation - Worker Settings
      viewEmailAutomationWorker: () =>
        shouldBypassPermissions ||
        permissions?.email_automation?.worker?.view ||
        false,
      editEmailAutomationWorker: () =>
        shouldBypassPermissions ||
        permissions?.email_automation?.worker?.edit ||
        false,

      // Assets
      viewAssets: () =>
        shouldBypassPermissions || permissions?.assets?.view || false,
      addAsset: () =>
        shouldBypassPermissions || permissions?.assets?.add || false,
      editAsset: () =>
        shouldBypassPermissions || permissions?.assets?.edit || false,
      deleteAsset: () =>
        shouldBypassPermissions || permissions?.assets?.delete || false,
      exportAssets: () =>
        shouldBypassPermissions || permissions?.assets?.export || false,

      // Contracts
      viewContracts: () =>
        shouldBypassPermissions || permissions?.contracts?.view || false,
      addContract: () =>
        shouldBypassPermissions || permissions?.contracts?.add || false,
      editContract: () =>
        shouldBypassPermissions || permissions?.contracts?.edit || false,
      deleteContract: () =>
        shouldBypassPermissions || permissions?.contracts?.delete || false,
      exportContracts: () =>
        shouldBypassPermissions || permissions?.contracts?.export || false,

      // Network
      viewNetwork: () =>
        shouldBypassPermissions || permissions?.network?.view || false,
      addNetwork: () =>
        shouldBypassPermissions || permissions?.network?.add || false,
      editNetwork: () =>
        shouldBypassPermissions || permissions?.network?.edit || false,
      deleteNetwork: () =>
        shouldBypassPermissions || permissions?.network?.delete || false,

      // User Resources
      viewUserResources: () =>
        shouldBypassPermissions || permissions?.user_resources?.view || false,
      addUserResource: () =>
        shouldBypassPermissions || permissions?.user_resources?.add || false,
      editUserResource: () =>
        shouldBypassPermissions || permissions?.user_resources?.edit || false,
      deleteUserResource: () =>
        shouldBypassPermissions || permissions?.user_resources?.delete || false,

      // Analytics
      viewAnalytics: () =>
        shouldBypassPermissions || permissions?.analytics?.view || false,
      exportAnalytics: () =>
        shouldBypassPermissions || permissions?.analytics?.export || false,

      // Evaluation
      viewEvaluation: () =>
        shouldBypassPermissions || permissions?.evaluation?.view || false,
      addEvaluation: () =>
        shouldBypassPermissions || permissions?.evaluation?.add || false,
      editEvaluation: () =>
        shouldBypassPermissions || permissions?.evaluation?.edit || false,
      deleteEvaluation: () =>
        shouldBypassPermissions || permissions?.evaluation?.delete || false,
      exportEvaluation: () =>
        shouldBypassPermissions || permissions?.evaluation?.export || false,

      // Calendar
      viewCalendar: () =>
        shouldBypassPermissions || permissions?.calendar?.view || false,
      addCalendarEvent: () =>
        shouldBypassPermissions || permissions?.calendar?.add || false,
      editCalendarEvent: () =>
        shouldBypassPermissions || permissions?.calendar?.edit || false,
      deleteCalendarEvent: () =>
        shouldBypassPermissions || permissions?.calendar?.delete || false,

      // Routing Templates
      viewRoutingTemplates: () =>
        shouldBypassPermissions ||
        permissions?.routing_templates?.view ||
        false,
      addRoutingTemplate: () =>
        shouldBypassPermissions || permissions?.routing_templates?.add || false,
      editRoutingTemplate: () =>
        shouldBypassPermissions ||
        permissions?.routing_templates?.edit ||
        false,
      deleteRoutingTemplate: () =>
        shouldBypassPermissions ||
        permissions?.routing_templates?.delete ||
        false,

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
      viewMasterData: () =>
        shouldBypassPermissions || permissions?.master_data?.view || false,
      addMasterData: () =>
        shouldBypassPermissions || permissions?.master_data?.add || false,
      editMasterData: () =>
        shouldBypassPermissions || permissions?.master_data?.edit || false,
      deleteMasterData: () =>
        shouldBypassPermissions || permissions?.master_data?.delete || false,

      // Migrations
      viewMigrations: () =>
        shouldBypassPermissions || permissions?.migrations?.view || false,
      runMigrations: () =>
        shouldBypassPermissions || permissions?.migrations?.edit || false,

      // System Debug
      viewSystemDebug: () =>
        shouldBypassPermissions || permissions?.system_debug?.view || false,

      // Wiki permissions
      viewWiki: () =>
        shouldBypassPermissions ||
        can.check("company_wiki.view") ||
        can.check("wiki.view") ||
        true, // Public access by default
      canAccessWiki: () =>
        shouldBypassPermissions ||
        can.check("company_wiki.view") ||
        can.check("wiki.view") ||
        true,
      canAccessWikiAdmin: () => {
        if (shouldBypassPermissions) return true;

        // Use the robust check method which handles parent-level grants (booleans)
        // and granular objects correctly.
        if (can.check("company_wiki.admin")) return true;
        if (can.check("wiki.admin")) return true;

        // Compatibility fallbacks
        if (permissions?.wiki?.edit) return true;
        if (permissions?.company_wiki?.edit) return true;

        return false;
      },

      // Additional access checks
      canAccessMasterData: () => can.viewMasterData(),
      canAccessMigrations: () => can.viewMigrations(),
      canAccessSystemDebug: () => can.viewSystemDebug(),

      // Sale Orders
      viewSaleOrders: () =>
        shouldBypassPermissions || permissions?.sale_orders?.view || false,
      addSaleOrder: () =>
        shouldBypassPermissions || permissions?.sale_orders?.add || false,
      editSaleOrder: () =>
        shouldBypassPermissions || permissions?.sale_orders?.edit || false,
      deleteSaleOrder: () =>
        shouldBypassPermissions || permissions?.sale_orders?.delete || false,
      exportSaleOrders: () =>
        shouldBypassPermissions || permissions?.sale_orders?.export || false,
      printSaleOrder: () =>
        shouldBypassPermissions || permissions?.sale_orders?.print || false,
      canAccessSaleOrders: () =>
        shouldBypassPermissions || permissions?.sale_orders?.view || false,

      // MISA Master Data
      viewMisaMasterData: () =>
        shouldBypassPermissions || permissions?.misa_master_data?.view || false,
      syncMisaMasterData: () =>
        shouldBypassPermissions || permissions?.misa_master_data?.sync || false,
      addMisaMasterData: () =>
        shouldBypassPermissions || permissions?.misa_master_data?.add || false,
      editMisaMasterData: () =>
        shouldBypassPermissions || permissions?.misa_master_data?.edit || false,
      deleteMisaMasterData: () =>
        shouldBypassPermissions ||
        permissions?.misa_master_data?.delete ||
        false,
      canAccessMisaMasterData: () =>
        shouldBypassPermissions || permissions?.misa_master_data?.view || false,

      // BOD Quarterly Report
      viewBODReport: () =>
        shouldBypassPermissions || permissions?.bod_report?.view || false,
      addBODReport: () =>
        shouldBypassPermissions || permissions?.bod_report?.add || false,
      editBODReport: () =>
        shouldBypassPermissions || permissions?.bod_report?.edit || false,
      deleteBODReport: () =>
        shouldBypassPermissions || permissions?.bod_report?.delete || false,
      manageBODFeedback: () =>
        shouldBypassPermissions || permissions?.bod_report?.feedback || false,
      canAccessBODReport: () =>
        shouldBypassPermissions || permissions?.bod_report?.view || false,
    };
  }, [permissions, profile, isUsingCustomPermissions]);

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
    "candidates",
    "applications",
    "users",
    "email_templates",
    "email_logs",
    "reports",
    "talent_pool",
    "system",
    "vote_show",
    "assets",
    "contracts",
    "network",
    "user_resources",
    "analytics",
    "evaluation",
    "calendar",
    "routing_templates",
    "master_data",
    "bulk_printing",
    "mobile_scanner",
    "google_sheets",
    "migrations",
    "system_debug",
    "company_wiki",
    "wiki_admin",
    "bod_report",
  ];
};

// Generate a complete default permissions object with all categories
export const generateCompletePermissions = (
  allTrue: boolean = false,
): UserPermissions => {
  const categories = getPermissionCategories();
  const perms: Record<string, Permission> = {};

  categories.forEach((cat) => {
    perms[cat] = {
      view: allTrue,
      add: allTrue,
      edit: allTrue,
      delete: allTrue,
    };
  });

  return perms as any as UserPermissions;
};
