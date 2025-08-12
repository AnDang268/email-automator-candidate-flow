import { useState, useEffect, useMemo } from "react";
import { useAuth } from "./useAuth";
import { supabase } from "@/integrations/supabase/client";

interface UserPermission {
  permission_code: string;
  permission_name: string;
  module: string;
  has_permission: boolean;
  permission_source: 'role_based' | 'user_override';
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

        const { data, error: permError } = await supabase
          .from('user_all_permissions')
          .select('*')
          .eq('user_id', profile.id);

        if (permError) {
          console.error('Error fetching permissions:', permError);
          setError(permError);
          return;
        }

        setPermissions(data || []);
      } catch (err) {
        console.error('Error in fetchPermissions:', err);
        setError(err as Error);
      } finally {
        setLoading(false);
      }
    }

    fetchPermissions();
  }, [profile?.id, authLoading]);

  // Permission checker functions
  const can: EnhancedPermissions = useMemo(() => {
    const hasPermission = (permissionCode: string): boolean => {
      const permission = permissions.find(p => p.permission_code === permissionCode);
      return permission?.has_permission || false;
    };

    const hasAnyPermission = (permissionCodes: string[]): boolean => {
      return permissionCodes.some(code => hasPermission(code));
    };

    // Fallback permission check for backward compatibility
    const hasFallbackPermission = (): boolean => {
      // If no permissions loaded but user has profile, allow basic access
      if (permissions.length === 0 && profile?.is_active) {
        console.log('Enhanced Permissions: Using fallback for user without permission data');
        return true;
      }
      return false;
    };

    return {
      // Vote Show permissions
      canAccessVoteShow: () => hasPermission('vote_show_access') || hasFallbackPermission(),
      
      canManageVoteShow: () => 
        hasAnyPermission(['vote_show_manage', 'vote_show_admin']) || 
        hasPermission('hr_admin') || 
        hasPermission('system_admin') ||
        hasFallbackPermission(),
        
      canAdminVoteShow: () => 
        hasPermission('vote_show_admin') || 
        hasPermission('system_admin') ||
        hasFallbackPermission(),
        
      canJudgeVoteShow: () => 
        hasPermission('vote_show_judge') || 
        hasPermission('vote_show_manage') || 
        hasPermission('vote_show_admin'),
        
      canExportVoteShow: () => 
        hasPermission('vote_show_export') || 
        hasPermission('vote_show_admin') || 
        hasPermission('hr_admin') ||
        hasPermission('system_admin'),

      // HR permissions
      canAccessHR: () => hasPermission('hr_access') || hasFallbackPermission(),
      canManageCandidates: () => hasPermission('hr_manage_candidates'),
      canManageApplications: () => hasPermission('hr_manage_applications'),
      canAdminHR: () => hasPermission('hr_admin') || hasPermission('system_admin'),

      // System permissions
      canManageUsers: () => hasPermission('user_management') || hasPermission('system_admin'),
      canAdminSystem: () => hasPermission('system_admin'),

      // Legacy compatibility for existing code
      accessAdminFeatures: () => 
        hasAnyPermission(['hr_admin', 'system_admin', 'vote_show_admin']) ||
        (profile?.role_code && ['super_admin', 'hr_admin'].includes(profile.role_code)) ||
        (profile?.role && ['admin', 'super_admin', 'hr_admin'].includes(profile.role)) ||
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
    }
  };
}