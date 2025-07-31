import { useState, useEffect, useMemo } from 'react';
import { useAuth } from './useAuth';
import { supabase } from '@/integrations/supabase/client';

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

export interface UserPermissions {
  candidates: Permission;
  applications: Permission;
  users: Permission;
  email_templates: Permission;
  email_logs: Permission;
  reports: Permission;
  talent_pool: Permission;
  system: Permission;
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

  useEffect(() => {
    if (profile?.role_code) {
      fetchUserPermissions();
    }
  }, [profile?.role_code]);

  const fetchUserPermissions = async () => {
    try {
      setLoading(true);
      
      // Get role with permissions
      const { data: roleData, error } = await supabase
        .from('roles')
        .select('*')
        .eq('role_code', profile?.role_code)
        .eq('is_active', true)
        .single();

      if (error) {
        console.error('Error fetching permissions:', error);
        return;
      }

      setRole(roleData);
      setPermissions(roleData.permissions as UserPermissions);
    } catch (error) {
      console.error('Error in fetchUserPermissions:', error);
    } finally {
      setLoading(false);
    }
  };

  // Helper functions for common permission checks - MEMOIZED to prevent infinite re-renders
  const can = useMemo(() => ({
    // Candidates
    viewCandidates: () => permissions?.candidates?.view || false,
    addCandidate: () => permissions?.candidates?.add || false,
    editCandidate: () => permissions?.candidates?.edit || false,
    deleteCandidate: () => permissions?.candidates?.delete || false,
    exportCandidates: () => permissions?.candidates?.export || false,
    importCandidates: () => permissions?.candidates?.import || false,

    // Applications  
    viewApplications: () => permissions?.applications?.view || false,
    addApplication: () => permissions?.applications?.add || false,
    editApplication: () => permissions?.applications?.edit || false,
    deleteApplication: () => permissions?.applications?.delete || false,
    changeStatus: () => permissions?.applications?.status_change || false,

    // Users
    viewUsers: () => permissions?.users?.view || false,
    addUser: () => permissions?.users?.add || false,
    editUser: () => permissions?.users?.edit || false,
    deleteUser: () => permissions?.users?.delete || false,
    changeRole: () => permissions?.users?.role_change || false,

    // Email Templates
    viewEmailTemplates: () => permissions?.email_templates?.view || false,
    addEmailTemplate: () => permissions?.email_templates?.add || false,
    editEmailTemplate: () => permissions?.email_templates?.edit || false,
    deleteEmailTemplate: () => permissions?.email_templates?.delete || false,

    // Reports
    viewReports: () => permissions?.reports?.view || false,
    exportReports: () => permissions?.reports?.export || false,

    // Talent Pool
    viewTalentPool: () => permissions?.talent_pool?.view || false,
    addToTalentPool: () => permissions?.talent_pool?.add || false,
    editTalentPool: () => permissions?.talent_pool?.edit || false,
    deleteFromTalentPool: () => permissions?.talent_pool?.delete || false,

    // System
    systemBackup: () => permissions?.system?.backup || false,
    systemSettings: () => permissions?.system?.settings || false,

    // Special checks
    editAcceptedApplication: () => {
      const role_code = profile?.role_code;
      console.log('🔍 editAcceptedApplication check:', {
        profile,
        role_code,
        result: role_code === 'super_admin' || role_code === 'hr_admin'
      });
      return role_code === 'super_admin' || role_code === 'hr_admin';
    },

    accessAdminFeatures: () => {
      const role_code = profile?.role_code;
      console.log('🔍 accessAdminFeatures check:', {
        profile,
        role_code,
        result: role_code === 'super_admin' || role_code === 'hr_admin'
      });
      return role_code === 'super_admin' || role_code === 'hr_admin';
    }
  }), [permissions, profile?.role_code]);

  return {
    permissions,
    role,
    loading,
    can,
    fetchUserPermissions
  };
};

export default usePermissions; 