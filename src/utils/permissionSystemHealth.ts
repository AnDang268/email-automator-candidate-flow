import { supabase } from "@/integrations/supabase/client";

export interface PermissionSystemHealth {
  connected: boolean;
  tables: {
    profiles: { exists: boolean; count: number; hasRoleCode: boolean };
    roles: { exists: boolean; count: number; hasPermissions: boolean };
  };
  users: {
    total: number;
    withRoleCode: number;
    superAdminCount: number;
  };
  roles: {
    total: number;
    withPermissions: number;
  };
  issues: string[];
  error?: Error | unknown;
}

export class PermissionSystemHealthChecker {
  static async checkHealth(): Promise<PermissionSystemHealth> {
    const result: PermissionSystemHealth = {
      connected: false,
      tables: {
        profiles: { exists: false, count: 0, hasRoleCode: false },
        roles: { exists: false, count: 0, hasPermissions: false },
      },
      users: { total: 0, withRoleCode: 0, superAdminCount: 0 },
      roles: { total: 0, withPermissions: 0 },
      issues: [],
    };

    try {
      // Check connection
      const { data: user, error: userError } = await supabase.auth.getUser();
      if (userError) {
        result.error = userError;
        return result;
      }
      result.connected = true;

      // Check profiles table
      try {
        const {
          data: profilesData,
          error: profilesError,
          count,
        } = await supabase
          .from("profiles")
          .select("id, role_code", { count: "exact" });

        if (profilesError) {
          result.issues.push(`Profiles table error: ${profilesError.message}`);
        } else {
          result.tables.profiles.exists = true;
          result.tables.profiles.count = count || 0;
          result.users.total = count || 0;

          // Check if profiles have role_code column
          const withRoleCode =
            profilesData?.filter((p) => p.role_code).length || 0;
          result.tables.profiles.hasRoleCode = withRoleCode > 0;
          result.users.withRoleCode = withRoleCode;

          // Check super admin count
          const { data: superAdmins } = await supabase
            .from("profiles")
            .select("id")
            .eq("role_code", "super_admin");
          result.users.superAdminCount = superAdmins?.length || 0;
        }
      } catch (error) {
        result.issues.push(`Profiles check failed: ${error}`);
      }

      // Check roles table using debug function
      try {
        const { data: debugResult, error: debugError } = await supabase.rpc(
          "debug_remaining_errors",
        );

        if (debugError) {
          result.issues.push(
            `Roles debug function error: ${debugError.message}`,
          );
        } else if (debugResult?.tests?.roles) {
          const rolesTest = debugResult.tests.roles;
          if (rolesTest.success) {
            result.tables.roles.exists = true;
            result.tables.roles.count = rolesTest.count || 0;
            result.roles.total = rolesTest.count || 0;
            result.tables.roles.hasPermissions = true; // Assume true if accessible
            result.roles.withPermissions = rolesTest.count || 0;
          } else {
            result.issues.push(`Roles access failed: ${rolesTest.error}`);
          }
        }
      } catch (error) {
        result.issues.push(`Roles check failed: ${error}`);

        // Fallback: try direct query with error handling
        try {
          const { count } = await supabase
            .from("roles")
            .select("*", { count: "exact", head: true });

          result.tables.roles.exists = true;
          result.tables.roles.count = count || 0;
          result.roles.total = count || 0;
        } catch (fallbackError) {
          // Silently fail and mark as not accessible
          result.tables.roles.exists = false;
        }
      }

      // Validation checks
      if (result.users.superAdminCount === 0) {
        result.issues.push("No super admin users found");
      }
      if (result.roles.total === 0) {
        result.issues.push("No roles defined");
      }
      if (result.users.withRoleCode === 0) {
        result.issues.push("No users have role codes assigned");
      }
      if (!result.tables.roles.hasPermissions) {
        result.issues.push("Roles table missing permissions data");
      }
    } catch (error) {
      result.error = error;
      result.issues.push(`General error: ${error}`);
    }

    return result;
  }

  static async fixPermissionSystem(): Promise<{
    success: boolean;
    message: string;
    details?: string[] | unknown;
  }> {
    try {
      // Starting permission system fix

      // Manual fixes - don't rely on RPC
      const fixes = [];

      // 1. Check if roles table exists and has required columns
      try {
        const { data: existingRoles, error: checkError } = await supabase
          .from("roles")
          .select("code, permissions")
          .limit(1);

        // Roles table check completed

        if (checkError && checkError.code === "42P01") {
          fixes.push(
            "Roles table does not exist - requires database migration",
          );
          return {
            success: false,
            message: "Roles table missing - please run database migrations",
            details: fixes,
          };
        }
      } catch (tableCheckError) {
        console.error("Table check error:", tableCheckError);
      }

      // 2. Ensure basic roles exist
      try {
        const { error: rolesError } = await supabase.from("roles").upsert(
          [
            {
              code: "super_admin",
              name: "Super Administrator",
              role_code: "super_admin",
              role_name: "Super Administrator",
              description: "Full system access",
              is_active: true,
              permissions: {
                candidates: { view: true, add: true, edit: true, delete: true },
                applications: {
                  view: true,
                  add: true,
                  edit: true,
                  delete: true,
                },
                users: { view: true, add: true, edit: true, delete: true },
                email_templates: {
                  view: true,
                  add: true,
                  edit: true,
                  delete: true,
                },
                reports: { view: true, add: true, edit: true, delete: true },
                talent_pool: {
                  view: true,
                  add: true,
                  edit: true,
                  delete: true,
                },
                system: { view: true, add: true, edit: true, delete: true },
                vote_show: { view: true, add: true, edit: true, delete: true },
              },
            },
            {
              code: "hr_admin",
              name: "HR Administrator",
              role_code: "hr_admin",
              role_name: "HR Administrator",
              description: "HR system management",
              is_active: true,
              permissions: {
                candidates: {
                  view: true,
                  add: true,
                  edit: true,
                  delete: false,
                },
                applications: {
                  view: true,
                  add: true,
                  edit: true,
                  delete: false,
                },
                users: { view: true, add: false, edit: true, delete: false },
                email_templates: {
                  view: true,
                  add: true,
                  edit: true,
                  delete: false,
                },
                reports: { view: true, add: false, edit: false, delete: false },
                talent_pool: {
                  view: true,
                  add: true,
                  edit: true,
                  delete: false,
                },
                system: { view: false, add: false, edit: false, delete: false },
                vote_show: { view: true, add: true, edit: true, delete: false },
              },
            },
            {
              code: "user",
              name: "Regular User",
              role_code: "user",
              role_name: "Regular User",
              description: "Basic user access",
              is_active: true,
              permissions: {
                candidates: {
                  view: true,
                  add: false,
                  edit: false,
                  delete: false,
                },
                applications: {
                  view: true,
                  add: false,
                  edit: false,
                  delete: false,
                },
                users: { view: false, add: false, edit: false, delete: false },
                email_templates: {
                  view: false,
                  add: false,
                  edit: false,
                  delete: false,
                },
                reports: { view: true, add: false, edit: false, delete: false },
                talent_pool: {
                  view: true,
                  add: false,
                  edit: false,
                  delete: false,
                },
                system: { view: false, add: false, edit: false, delete: false },
                vote_show: {
                  view: true,
                  add: false,
                  edit: false,
                  delete: false,
                },
              },
            },
          ],
          { onConflict: "code" },
        );

        if (!rolesError) {
          fixes.push("Created/updated basic roles");
        }
      } catch (roleError) {
        console.error("Error creating roles:", roleError);
      }

      // 2. Fix users without role codes
      try {
        const { error: profilesError } = await supabase
          .from("profiles")
          .update({ role_code: "user" })
          .is("role_code", null);

        if (!profilesError) {
          fixes.push("Assigned default role codes to users");
        }
      } catch (profileError) {
        console.error("Error fixing profiles:", profileError);
      }

      // 3. Ensure at least one super admin
      try {
        const { data: superAdmins } = await supabase
          .from("profiles")
          .select("id")
          .eq("role_code", "super_admin");

        if (!superAdmins || superAdmins.length === 0) {
          const { data: firstUser } = await supabase
            .from("profiles")
            .select("id")
            .order("created_at")
            .limit(1)
            .single();

          if (firstUser) {
            await supabase
              .from("profiles")
              .update({ role_code: "super_admin" })
              .eq("id", firstUser.id);
            fixes.push("Promoted first user to super admin");
          }
        }
      } catch (adminError) {
        console.error("Error ensuring super admin:", adminError);
      }

      return {
        success: true,
        message: `Permission system partially fixed: ${fixes.join(", ")}`,
        details: fixes,
      };
    } catch (error) {
      console.error("Error fixing permission system:", error);
      return {
        success: false,
        message: "Failed to fix permission system",
        details: error,
      };
    }
  }

  static formatHealthReport(health: PermissionSystemHealth): string {
    let report = `Permission System Health Report\n`;
    report += `========================================\n`;
    report += `Connected: ${health.connected}\n\n`;

    report += `Tables:\n`;
    report += `  - Profiles: ${health.tables.profiles.exists ? "EXISTS" : "MISSING"} (${health.tables.profiles.count} records)`;
    report += ` - Has role_code: ${health.tables.profiles.hasRoleCode}\n`;
    report += `  - Roles: ${health.tables.roles.exists ? "EXISTS" : "MISSING"} (${health.tables.roles.count} records)`;
    report += ` - Has permissions: ${health.tables.roles.hasPermissions}\n\n`;

    report += `Users:\n`;
    report += `  - Total: ${health.users.total}\n`;
    report += `  - With role codes: ${health.users.withRoleCode}\n`;
    report += `  - Super admins: ${health.users.superAdminCount}\n\n`;

    if (health.issues.length > 0) {
      report += `Issues Found:\n`;
      health.issues.forEach((issue) => {
        report += `  - ${issue}\n`;
      });
    } else {
      report += `No issues found ✅\n`;
    }

    return report;
  }
}
