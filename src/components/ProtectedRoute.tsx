import { ReactNode } from "react";
import { useLocation, Navigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { usePermissions } from "@/hooks/usePermissions";
import { Card, CardContent } from "@/components/ui/card";

// Resource type for permission checking
export type ResourceType =
  | "email_automation"
  | "assets"
  | "contracts"
  | "network"
  | "user_resources"
  | "analytics"
  | "evaluation"
  | "calendar"
  | "routing_templates"
  | "master_data"
  | "google_sheets"
  | "excel_import"
  | "migrations"
  | "system_debug"
  | "vote_show"
  | "employees"
  | "candidates"
  | "mobile_scanner"
  | "wiki_admin";

interface ProtectedRouteProps {
  children: ReactNode;
  adminOnly?: boolean;
  voteShowAdmin?: boolean;
  // New: Require specific resource permission
  requirePermission?: {
    resource: ResourceType;
    action?: "view" | "add" | "edit" | "delete" | "export" | "create";
  };
  // New: Dynamic permission path check (NO HARDCODE)
  // Usage: requirePermissionPath="vote_show.dashboard.view"
  requirePermissionPath?: string;
}

const ProtectedRoute = ({
  children,
  adminOnly = false,
  voteShowAdmin = false,
  requirePermission,
  requirePermissionPath,
}: ProtectedRouteProps) => {
  // location hook for potential future redirects
  const location = useLocation();
  const { user, profile, loading } = useAuth();
  const { can, permissions, loading: permissionsLoading } = usePermissions();

  if (loading || permissionsLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card>
          <CardContent className="pt-6">
            <p className="text-center">Đang tải...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!user) {
    // Pass current location so Auth page knows where to redirect after login
    return <Navigate to="/auth" state={{ from: location }} replace />;
  }

  if (adminOnly && !can.accessAdminFeatures()) {
    // DEV BYPASS: Allow rendering without admin perms
    /*
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-muted-foreground">
              Bạn không có quyền truy cập trang này
            </p>
          </CardContent>
        </Card>
      </div>
    );
    */
  }

  if (voteShowAdmin && !can.canManageVoteShow()) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-muted-foreground">
              Bạn không có quyền quản lý hệ thống Vote Show
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Check specific resource permission
  if (requirePermission) {
    const { resource, action = "view" } = requirePermission;

    // Super Admin bypass - grant access to all resources
    if (can?.accessAdminFeatures?.()) {
      console.log("🔑 Can access admin features: true");
      // TEMPORARY: Bypass authentication for development/testing
      return <>{children}</>;
    }

    const resourcePermissions = permissions?.[resource];

    // Handle boolean permission (Root access) or Object permission (Granular access)
    let hasPermission = false;
    if (typeof resourcePermissions === "boolean") {
      hasPermission = resourcePermissions;
    } else {
      hasPermission = (resourcePermissions as any)?.[action] || false;
    }

    if (!hasPermission) {
      const resourceNames: Record<ResourceType, string> = {
        email_automation: "Email Automation",
        assets: "Quản lý Tài sản",
        contracts: "Quản lý Hợp đồng",
        network: "Hạ tầng Mạng",
        user_resources: "Tài nguyên Người dùng",
        analytics: "Analytics Dashboard",
        evaluation: "Báo cáo Đánh giá",
        calendar: "Quản lý Lịch",
        routing_templates: "Routing Templates",
        master_data: "Quản lý Danh mục",
        google_sheets: "Google Sheets Config",
        excel_import: "Excel Import",
        migrations: "Database Migrations",
        system_debug: "System Debug",
        vote_show: "Hệ thống Voting",
        employees: "Quản lý Nhân viên",
        candidates: "Quản lý Ứng viên",
        mobile_scanner: "Mobile Scanner",
        wiki_admin: "Quản lý Wiki",
      };

      return (
        <div className="min-h-screen flex items-center justify-center">
          <Card>
            <CardContent className="pt-6">
              <p className="text-center text-muted-foreground">
                Bạn không có quyền truy cập {resourceNames[resource]}
              </p>
            </CardContent>
          </Card>
        </div>
      );
    }
  }

  // Check dynamic permission path (NO HARDCODE)
  if (requirePermissionPath) {
    if (!can.check(requirePermissionPath)) {
      // Extract readable name from path
      const pathParts = requirePermissionPath.split(".");
      const moduleName = pathParts[0];
      const pageName = pathParts[1];
      const displayName = `${moduleName}${pageName ? ` - ${pageName}` : ""}`;

      return (
        <div className="min-h-screen flex items-center justify-center">
          <Card>
            <CardContent className="pt-6">
              <p className="text-center text-muted-foreground">
                Bạn không có quyền truy cập: {displayName}
              </p>
              <p className="text-center text-xs text-gray-400 mt-2">
                {requirePermissionPath}
              </p>
            </CardContent>
          </Card>
        </div>
      );
    }
  }

  if (profile && !profile.is_active) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-muted-foreground">
              Tài khoản của bạn đã bị vô hiệu hóa
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return <>{children}</>;
};

export default ProtectedRoute;
