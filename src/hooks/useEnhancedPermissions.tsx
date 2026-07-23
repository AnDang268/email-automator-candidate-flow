import { useState, useEffect, useMemo } from "react";
import { useAuth } from "./useAuth";
import { supabase } from "@/integrations/supabase/client";

interface UserPermission {
  permission_code: string;
  permission_name: string;
  module: string;
  has_permission: boolean;
  permission_source: "role_based" | "user_override";
}

export interface EnhancedPermissions {
  // Vote Show permissions
  canAccessVoteShow: () => boolean;
  canManageVoteShow: () => boolean;
  canAdminVoteShow: () => boolean;
  canJudgeVoteShow: () => boolean;
  canExportVoteShow: () => boolean;

  // HR permissions
  canAccessHR: () => boolean;
  canManageCandidates: () => boolean;
  canManageApplications: () => boolean;
  canAdminHR: () => boolean;

  // System permissions
  canManageUsers: () => boolean;
  canAdminSystem: () => boolean;

  // Legacy compatibility
  accessAdminFeatures: () => boolean;

  // Generic permission checker
  hasPermission: (permissionCode: string) => boolean;
}

// Helper function to create permissions from role code
function createPermissionsFromRoleCode(roleCode: string): UserPermission[] {
  const basePermissions: UserPermission[] = [
    // Vote Show permissions
    {
      permission_code: "vote_show_access",
      permission_name: "Vote Show Access",
      module: "vote_show",
      has_permission: true,
      permission_source: "role_based",
    },
  ];

  const adminPermissions: UserPermission[] = [
    ...basePermissions,
    {
      permission_code: "vote_show_manage",
      permission_name: "Vote Show Manage",
      module: "vote_show",
      has_permission: true,
      permission_source: "role_based",
    },
    {
      permission_code: "vote_show_admin",
      permission_name: "Vote Show Admin",
      module: "vote_show",
      has_permission: true,
      permission_source: "role_based",
    },
    {
      permission_code: "vote_show_export",
      permission_name: "Vote Show Export",
      module: "vote_show",
      has_permission: true,
      permission_source: "role_based",
    },
    {
      permission_code: "hr_access",
      permission_name: "HR Access",
      module: "hr",
      has_permission: true,
      permission_source: "role_based",
    },
    {
      permission_code: "hr_manage_candidates",
      permission_name: "HR Manage Candidates",
      module: "hr",
      has_permission: true,
      permission_source: "role_based",
    },
    {
      permission_code: "hr_manage_applications",
      permission_name: "HR Manage Applications",
      module: "hr",
      has_permission: true,
      permission_source: "role_based",
    },
    {
      permission_code: "hr_admin",
      permission_name: "HR Admin",
      module: "hr",
      has_permission: true,
      permission_source: "role_based",
    },
    {
      permission_code: "user_management",
      permission_name: "User Management",
      module: "system",
      has_permission: true,
      permission_source: "role_based",
    },
    {
      permission_code: "system_admin",
      permission_name: "System Admin",
      module: "system",
      has_permission: true,
      permission_source: "role_based",
    },
  ];

  switch (roleCode) {
    case "super_admin":
    case "admin":
    case "hr_admin":
      return adminPermissions;
    case "hr_staff":
      return [
        ...basePermissions,
        {
          permission_code: "hr_access",
          permission_name: "HR Access",
          module: "hr",
          has_permission: true,
          permission_source: "role_based",
        },
        {
          permission_code: "hr_manage_candidates",
          permission_name: "HR Manage Candidates",
          module: "hr",
          has_permission: true,
          permission_source: "role_based",
        },
        {
          permission_code: "hr_manage_applications",
          permission_name: "HR Manage Applications",
          module: "hr",
          has_permission: true,
          permission_source: "role_based",
        },
      ];
    case "vote_admin":
      return [
        ...basePermissions,
        {
          permission_code: "vote_show_manage",
          permission_name: "Vote Show Manage",
          module: "vote_show",
          has_permission: true,
          permission_source: "role_based",
        },
        {
          permission_code: "vote_show_admin",
          permission_name: "Vote Show Admin",
          module: "vote_show",
          has_permission: true,
          permission_source: "role_based",
        },
        {
          permission_code: "vote_show_export",
          permission_name: "Vote Show Export",
          module: "vote_show",
          has_permission: true,
          permission_source: "role_based",
        },
        {
          permission_code: "vote_show_judge",
          permission_name: "Vote Show Judge",
          module: "vote_show",
          has_permission: true,
          permission_source: "role_based",
        },
      ];
    default:
      return basePermissions;
  }
}

export function useEnhancedPermissions() {
  const { profile, loading: authLoading } = useAuth();
  const [permissions, setPermissions] = useState<UserPermission[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  // Fetch user permissions from database
  useEffect(() => {
    async function fetchPermissions() {
      if (!profile?.id || authLoading) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);

        // Try to fetch from user_roles first, fallback to basic role check
        const { data: userRoles, error: userRolesError } = await supabase
          .from("user_roles")
          .select("*, roles(*)")
          .eq("user_id", profile.id)
          .eq("is_active", true);

        // If user_roles doesn't exist or is empty, use profile role_code
        let permissionsData: UserPermission[] = [];

        if (userRolesError || !userRoles || userRoles.length === 0) {
          // Fallback: create permissions based on profile.role_code
          if (profile.role_code) {
            const rolePermissions = createPermissionsFromRoleCode(
              profile.role_code,
            );
            permissionsData = rolePermissions;
          }
        } else {
          // Convert user_roles to permission format
          permissionsData = userRoles.flatMap((userRole) => {
            if (userRole.roles) {
              return createPermissionsFromRoleCode(userRole.role_code);
            }
            return [];
          });
        }

        const { data, error: permError } = {
          data: permissionsData,
          error: null,
        };

        if (permError) {
          console.error("Error fetching permissions:", permError);
          setError(permError);
          return;
        }

        setPermissions(data || []);
      } catch (err) {
        console.error("Error in fetchPermissions:", err);
        setError(err as Error);
      } finally {
        setLoading(false);
      }
    }

    fetchPermissions();
  }, [profile?.id, profile?.role_code, authLoading]);

  // Permission checker functions
  const can: EnhancedPermissions = useMemo(() => {
    const hasPermission = (permissionCode: string): boolean => {
      const permission = permissions.find(
        (p) => p.permission_code === permissionCode,
      );
      return permission?.has_permission || false;
    };

    const hasAnyPermission = (permissionCodes: string[]): boolean => {
      return permissionCodes.some((code) => hasPermission(code));
    };

    // Fallback permission check for backward compatibility
    const hasFallbackPermission = (): boolean => {
      // If no permissions loaded but user has profile, allow basic access
      if (permissions.length === 0 && profile?.is_active) {
        // Using fallback permission for user without permission data
        return true;
      }
      return false;
    };

    return {
      // Vote Show permissions
      canAccessVoteShow: () =>
        hasPermission("vote_show_access") || hasFallbackPermission(),

      canManageVoteShow: () =>
        hasAnyPermission(["vote_show_manage", "vote_show_admin"]) ||
        hasPermission("hr_admin") ||
        hasPermission("system_admin") ||
        hasFallbackPermission(),

      canAdminVoteShow: () =>
        hasPermission("vote_show_admin") ||
        hasPermission("system_admin") ||
        hasFallbackPermission(),

      canJudgeVoteShow: () =>
        hasPermission("vote_show_judge") ||
        hasPermission("vote_show_manage") ||
        hasPermission("vote_show_admin"),

      canExportVoteShow: () =>
        hasPermission("vote_show_export") ||
        hasPermission("vote_show_admin") ||
        hasPermission("hr_admin") ||
        hasPermission("system_admin"),

      // HR permissions
      canAccessHR: () => hasPermission("hr_access") || hasFallbackPermission(),
      canManageCandidates: () => hasPermission("hr_manage_candidates"),
      canManageApplications: () => hasPermission("hr_manage_applications"),
      canAdminHR: () =>
        hasPermission("hr_admin") || hasPermission("system_admin"),

      // System permissions
      canManageUsers: () =>
        hasPermission("user_management") || hasPermission("system_admin"),
      canAdminSystem: () => hasPermission("system_admin"),

      // Legacy compatibility for existing code
      accessAdminFeatures: () =>
        hasAnyPermission(["hr_admin", "system_admin", "vote_show_admin"]) ||
        (profile?.role_code &&
          ["super_admin", "hr_admin"].includes(profile.role_code)) ||
        (profile?.role &&
          ["admin", "super_admin", "hr_admin"].includes(profile.role)) ||
        hasFallbackPermission(),

      // Generic permission checker
      hasPermission,
    };
  }, [permissions, profile]);

  return {
    can,
    permissions,
    loading: loading || authLoading,
    error,
    // Debug info
    debug: {
      userId: profile?.id,
      userRole: profile?.role,
      userRoleCode: profile?.role_code,
      permissionCount: permissions.length,
      hasPermissions: permissions.length > 0,
    },
  };
}
