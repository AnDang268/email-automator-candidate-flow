/**
 * 🔐 Wiki Portal Permissions Hook
 *
 * Custom hook to check wiki portal permissions for current user
 * Integrates with relational permission system
 */

import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { logger } from "@/utils/logger";

interface WikiPermissions {
  // Module access
  canAccessWiki: boolean;

  // Public page permissions
  canViewPublicList: boolean;
  canSearchWiki: boolean;
  canFilterWiki: boolean;

  // Detail page permissions
  canViewDetail: boolean;
  canAcknowledge: boolean;
  canDownloadPDF: boolean;
  canSharePost: boolean;

  // Admin permissions
  canAccessAdmin: boolean;
  canCreatePost: boolean;
  canEditPost: boolean;
  canDeletePost: boolean;
  canPublishPost: boolean;
  canUploadFiles: boolean;
  canManageCategories: boolean;

  // Notification permissions
  canViewNotifications: boolean;
  canMarkAsRead: boolean;
  canDeleteNotifications: boolean;
}

/**
 * Hook to check user's wiki portal permissions
 * Uses relational permission system with role_permissions and user_permissions
 */
export function useWikiPermissions() {
  const { user } = useAuth();

  const {
    data: permissions,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["wikiPermissions", user?.id],
    queryFn: async (): Promise<WikiPermissions> => {
      if (!user?.id) {
        // Return all false for unauthenticated users
        return createEmptyPermissions();
      }

      try {
        // Get user's role
        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select("role_code, is_active")
          .eq("id", user.id)
          .single();

        if (profileError || !profile?.is_active) {
          logger.warn(
            "User profile not found or inactive",
            "useWikiPermissions",
            { userId: user.id },
          );
          return createEmptyPermissions();
        }

        // Get role ID from role_code
        const { data: roleData, error: roleError } = await supabase
          .from("roles")
          .select("id")
          .eq("code", profile.role_code)
          .single();

        if (roleError || !roleData) {
          logger.error("Failed to fetch role", "useWikiPermissions", {
            error: roleError,
            role_code: profile.role_code,
          });
          return createEmptyPermissions();
        }

        // Get role permissions
        const { data: rolePerms, error: rolePermsError } = await supabase
          .from("role_permissions")
          .select(
            `
            granted,
            permissions:permission_id (
              code,
              is_active
            )
          `,
          )
          .eq("role_id", roleData.id)
          .eq("granted", true);

        if (rolePermsError) {
          logger.error(
            "Failed to fetch role permissions",
            "useWikiPermissions",
            { error: rolePermsError },
          );
          return createEmptyPermissions();
        }

        // Get user-specific permission overrides
        const { data: userPerms, error: userPermsError } = await supabase
          .from("user_permissions")
          .select(
            `
            granted,
            permissions:permission_id (
              code,
              is_active
            )
          `,
          )
          .eq("user_id", user.id);

        if (userPermsError) {
          logger.warn(
            "Failed to fetch user permissions",
            "useWikiPermissions",
            { error: userPermsError },
          );
        }

        // Build permission map
        const permMap = new Map<string, boolean>();

        // Add role permissions
        rolePerms?.forEach((rp: any) => {
          if (rp.permissions?.is_active) {
            permMap.set(rp.permissions.code, rp.granted);
          }
        });

        // Override with user-specific permissions (higher priority)
        userPerms?.forEach((up: any) => {
          if (up.permissions?.is_active) {
            permMap.set(up.permissions.code, up.granted);
          }
        });

        // Check if this role has ANY explicit wiki permissions set
        // If there are explicit permission records, admin has customized wiki access
        const isSuperAdmin = profile.role_code === "super_admin";
        const hasExplicitWikiPerms = Array.from(permMap.keys()).some((key) =>
          key.startsWith("company_wiki"),
        );

        // Smart bypass: If super_admin AND no explicit wiki permissions in DB, grant full access
        // This ensures super_admin can access wiki by default, but respects customization
        const shouldBypass = isSuperAdmin && !hasExplicitWikiPerms;

        // Map permissions to structured object
        return {
          // Module access
          canAccessWiki: shouldBypass || permMap.get("company_wiki") || false,

          // Public page permissions
          canViewPublicList:
            shouldBypass || permMap.get("company_wiki_public_view") || false,
          canSearchWiki:
            shouldBypass || permMap.get("company_wiki_public_search") || false,
          canFilterWiki:
            shouldBypass || permMap.get("company_wiki_public_filter") || false,

          // Detail page permissions
          canViewDetail:
            shouldBypass || permMap.get("company_wiki_detail_view") || false,
          canAcknowledge:
            shouldBypass ||
            permMap.get("company_wiki_detail_acknowledge") ||
            false,
          canDownloadPDF:
            shouldBypass ||
            permMap.get("company_wiki_detail_download") ||
            false,
          canSharePost:
            shouldBypass || permMap.get("company_wiki_detail_share") || false,

          // Admin permissions
          canAccessAdmin:
            shouldBypass || permMap.get("company_wiki_admin_view") || false,
          canCreatePost:
            shouldBypass || permMap.get("company_wiki_admin_create") || false,
          canEditPost:
            shouldBypass || permMap.get("company_wiki_admin_edit") || false,
          canDeletePost:
            shouldBypass || permMap.get("company_wiki_admin_delete") || false,
          canPublishPost:
            shouldBypass || permMap.get("company_wiki_admin_publish") || false,
          canUploadFiles:
            shouldBypass || permMap.get("company_wiki_admin_upload") || false,
          canManageCategories:
            shouldBypass ||
            permMap.get("company_wiki_admin_categories") ||
            false,

          // Notification permissions
          canViewNotifications:
            shouldBypass ||
            permMap.get("company_wiki_notifications_view") ||
            false,
          canMarkAsRead:
            shouldBypass ||
            permMap.get("company_wiki_notifications_read") ||
            false,
          canDeleteNotifications:
            shouldBypass ||
            permMap.get("company_wiki_notifications_delete") ||
            false,
        };
      } catch (error) {
        logger.error("Error checking wiki permissions", "useWikiPermissions", {
          error,
          userId: user.id,
        });
        return createEmptyPermissions();
      }
    },
    enabled: !!user?.id,
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
    gcTime: 10 * 60 * 1000, // Keep in cache for 10 minutes
  });

  // For unauthenticated users, force loading to false since query won't run
  const actualIsLoading = user?.id ? isLoading : false;

  return {
    permissions: permissions ?? createEmptyPermissions(),
    isLoading: actualIsLoading,
    error,
    hasAnyAccess: permissions?.canAccessWiki ?? false,
    isAdmin: permissions?.canAccessAdmin ?? false,
  };
}

/**
 * Create empty permissions object (all false)
 */
function createEmptyPermissions(): WikiPermissions {
  return {
    canAccessWiki: false,
    canViewPublicList: false,
    canSearchWiki: false,
    canFilterWiki: false,
    canViewDetail: false,
    canAcknowledge: false,
    canDownloadPDF: false,
    canSharePost: false,
    canAccessAdmin: false,
    canCreatePost: false,
    canEditPost: false,
    canDeletePost: false,
    canPublishPost: false,
    canUploadFiles: false,
    canManageCategories: false,
    canViewNotifications: false,
    canMarkAsRead: false,
    canDeleteNotifications: false,
  };
}

/**
 * Helper hook to check a single permission
 */
export function useWikiPermission(permissionCode: keyof WikiPermissions) {
  const { permissions, isLoading } = useWikiPermissions();
  return {
    hasPermission: permissions[permissionCode],
    isLoading,
  };
}
