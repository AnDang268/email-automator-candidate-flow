/**
 * Fix Permissions System Utility
 * This utility fixes the roles/permissions table issues
 */

import { supabase } from '@/integrations/supabase/client';

interface DefaultRole {
  code: string;
  name: string;
  role_code: string;
  role_name: string;
  description: string;
  permissions: any;
  is_active: boolean;
}

const DEFAULT_ROLES: DefaultRole[] = [
  {
    code: 'super_admin',
    name: 'Super Administrator',
    role_code: 'super_admin',
    role_name: 'Super Administrator',
    description: 'Full system access',
    permissions: {
      candidates: { view: true, add: true, edit: true, delete: true, export: true, import: true },
      applications: { view: true, add: true, edit: true, delete: true, status_change: true },
      users: { view: true, add: true, edit: true, delete: true, role_change: true },
      email_templates: { view: true, add: true, edit: true, delete: true },
      email_logs: { view: true, add: false, edit: false, delete: false },
      reports: { view: true, add: false, edit: false, delete: false, export: true },
      talent_pool: { view: true, add: true, edit: true, delete: true },
      system: { view: true, add: false, edit: true, delete: false, backup: true, settings: true },
      vote_show: { view: true, add: true, edit: true, delete: true, export: true }
    },
    is_active: true
  },
  {
    code: 'hr_admin',
    name: 'HR Administrator',
    role_code: 'hr_admin',
    role_name: 'HR Administrator',
    description: 'HR management access',
    permissions: {
      candidates: { view: true, add: true, edit: true, delete: true, export: true, import: true },
      applications: { view: true, add: true, edit: true, delete: true, status_change: true },
      users: { view: true, add: true, edit: true, delete: false, role_change: true },
      email_templates: { view: true, add: true, edit: true, delete: true },
      email_logs: { view: true, add: false, edit: false, delete: false },
      reports: { view: true, add: false, edit: false, delete: false, export: true },
      talent_pool: { view: true, add: true, edit: true, delete: true },
      system: { view: true, add: false, edit: true, delete: false, backup: true, settings: true },
      vote_show: { view: true, add: false, edit: false, delete: false, export: false }
    },
    is_active: true
  },
  {
    code: 'hr_staff',
    name: 'HR Staff',
    role_code: 'hr_staff',
    role_name: 'HR Staff',
    description: 'HR operations access',
    permissions: {
      candidates: { view: true, add: true, edit: true, delete: false, export: true, import: false },
      applications: { view: true, add: true, edit: true, delete: false, status_change: true },
      users: { view: false, add: false, edit: false, delete: false, role_change: false },
      email_templates: { view: true, add: false, edit: false, delete: false },
      email_logs: { view: true, add: false, edit: false, delete: false },
      reports: { view: true, add: false, edit: false, delete: false, export: true },
      talent_pool: { view: true, add: true, edit: true, delete: false },
      system: { view: false, add: false, edit: false, delete: false, backup: false, settings: false },
      vote_show: { view: true, add: false, edit: false, delete: false, export: false }
    },
    is_active: true
  },
  {
    code: 'user',
    name: 'Regular User',
    role_code: 'user',
    role_name: 'Regular User',
    description: 'Basic access',
    permissions: {
      candidates: { view: true, add: false, edit: false, delete: false, export: false, import: false },
      applications: { view: true, add: false, edit: false, delete: false, status_change: false },
      users: { view: false, add: false, edit: false, delete: false, role_change: false },
      email_templates: { view: false, add: false, edit: false, delete: false },
      email_logs: { view: false, add: false, edit: false, delete: false },
      reports: { view: true, add: false, edit: false, delete: false, export: false },
      talent_pool: { view: true, add: false, edit: false, delete: false },
      system: { view: false, add: false, edit: false, delete: false, backup: false, settings: false },
      vote_show: { view: true, add: false, edit: false, delete: false, export: false }
    },
    is_active: true
  },
  {
    code: 'vote_admin',
    name: 'Vote Administrator',
    role_code: 'vote_admin',
    role_name: 'Vote Administrator',
    description: 'Vote system access',
    permissions: {
      candidates: { view: true, add: false, edit: false, delete: false, export: false, import: false },
      applications: { view: true, add: false, edit: false, delete: false, status_change: false },
      users: { view: false, add: false, edit: false, delete: false, role_change: false },
      email_templates: { view: false, add: false, edit: false, delete: false },
      email_logs: { view: false, add: false, edit: false, delete: false },
      reports: { view: true, add: false, edit: false, delete: false, export: true },
      talent_pool: { view: true, add: false, edit: false, delete: false },
      system: { view: false, add: false, edit: false, delete: false, backup: false, settings: false },
      vote_show: { view: true, add: true, edit: true, delete: true, export: true }
    },
    is_active: true
  }
];

export async function fixPermissionsSystem() {
  console.log('🔧 Starting permission system fix...');

  try {
    // Check if roles table exists
    const { data: existingRoles, error: checkError } = await supabase
      .from('roles')
      .select('code')
      .limit(1);

    if (checkError) {
      console.error('❌ Roles table access error:', checkError);
      return { success: false, error: 'Cannot access roles table' };
    }

    console.log('✅ Roles table accessible');

    // Insert or update default roles
    let insertedCount = 0;
    let updatedCount = 0;

    for (const role of DEFAULT_ROLES) {
      const { data: existing } = await supabase
        .from('roles')
        .select('id')
        .eq('code', role.code)
        .single();

      if (existing) {
        // Update existing role
        const { error: updateError } = await supabase
          .from('roles')
          .update(role)
          .eq('code', role.code);

        if (updateError) {
          console.warn(`⚠️ Warning updating role ${role.code}:`, updateError.message);
        } else {
          updatedCount++;
          console.log(`🔄 Updated role: ${role.code}`);
        }
      } else {
        // Insert new role
        const { error: insertError } = await supabase
          .from('roles')
          .insert([role]);

        if (insertError) {
          console.warn(`⚠️ Warning inserting role ${role.code}:`, insertError.message);
        } else {
          insertedCount++;
          console.log(`➕ Inserted role: ${role.code}`);
        }
      }
    }

    console.log(`✅ Permission fix completed: ${insertedCount} inserted, ${updatedCount} updated`);

    return {
      success: true,
      inserted: insertedCount,
      updated: updatedCount
    };

  } catch (error) {
    console.error('❌ Error in permission fix:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

export async function verifyPermissionsSystem() {
  try {
    const { data: roles, error } = await supabase
      .from('roles')
      .select('code, name, is_active, permissions')
      .order('code');

    if (error) {
      console.error('❌ Error verifying roles:', error);
      return { success: false, error: error.message };
    }

    console.log('🔍 Current roles in system:');
    roles?.forEach(role => {
      console.log(`  - ${role.code}: ${role.name} (${role.is_active ? 'active' : 'inactive'})`);
    });

    return {
      success: true,
      roles: roles || [],
      count: roles?.length || 0
    };

  } catch (error) {
    console.error('❌ Error verifying permissions:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}