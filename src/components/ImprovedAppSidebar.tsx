import { useLocation, NavLink } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import {
  Home,
  Users,
  UserSearch,
  LogOut,
  Vote,
  BarChart3,
  Settings,
  Award,
  UserPlus,
  FileText,
  Zap,
  Package,
  FileText as FileContract,
  Network as NetworkIcon,
  FolderKanban,
  Calendar as CalendarIcon,
  ClipboardCheck,
  Mail,
  Upload,
  Route,
  Wrench,
  TrendingUp,
  Star,
  BookOpen,
  Store,
  Database,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { usePermissions } from "@/hooks/usePermissions";
import { useWikiPermissions } from "@/hooks/useWikiPermissions";
import { useState, useEffect } from "react";
import {
  DashboardStatsService,
  DashboardStats,
} from "@/services/dashboardStatsService";
import { APP_INFO } from "@/config/constants";

// Menu configuration with permission-based access control
const menuConfig = [
  {
    group: "Trang chủ",
    items: [
      {
        title: "HR Management",
        url: "/",
        icon: Home,
        description: "Tổng quan hệ thống",
        permissionCheck: "always", // Always visible
      },
    ],
  },
  {
    group: "Quản lý ứng viên",
    items: [
      {
        title: "Danh sách ứng viên",
        url: "/?tab=candidates",
        icon: Users,
        description: "Xem tất cả ứng viên",
        permissionCheck: "viewCandidates",
      },
      {
        title: "Thêm ứng viên",
        url: "/?action=add-candidate",
        icon: UserPlus,
        description: "Tạo hồ sơ mới",
        permissionCheck: "addCandidate",
      },
      {
        title: "Import CV",
        url: "/?action=import",
        icon: FileText,
        description: "Nhập từ file",
        permissionCheck: "importCandidates",
      },
    ],
  },
  {
    group: "Hệ thống Voting",
    items: [
      {
        title: "Voting Management",
        url: "/voting",
        icon: Vote,
        description: "Bảng điều khiển voting",
        permissionCheck: "canViewVoteShow",
      },
      {
        title: "Quản lý Voting",
        url: "/voting/admin",
        icon: Settings,
        description: "Cấu hình và quản lý",
        permissionCheck: "canManageVoteShow",
      },
      {
        title: "Kết quả",
        url: "/voting/results",
        icon: Award,
        description: "Xem kết quả bình chọn",
        permissionCheck: "canViewVoteShow",
      },
      {
        title: "Thống kê",
        url: "/voting/analytics",
        icon: BarChart3,
        description: "Phân tích dữ liệu",
        permissionCheck: "canManageVoteShow",
      },
    ],
  },
  {
    group: "Báo cáo & Phân tích",
    items: [
      {
        title: "Analytics",
        url: "/analytics",
        icon: TrendingUp,
        description: "Phân tích dữ liệu tổng quan",
        permissionCheck: "viewAnalytics",
      },
      {
        title: "Báo cáo đánh giá",
        url: "/evaluation-report",
        icon: ClipboardCheck,
        description: "Báo cáo đánh giá ứng viên",
        permissionCheck: "viewEvaluation",
      },
    ],
  },
  {
    group: "Quản lý tài sản & Hạ tầng",
    items: [
      {
        title: "Tài sản",
        url: "/assets",
        icon: Package,
        description: "Quản lý tài sản công ty",
        permissionCheck: "viewAssets",
      },
      {
        title: "Hợp đồng",
        url: "/contracts",
        icon: FileContract,
        description: "Quản lý hợp đồng",
        permissionCheck: "viewContracts",
      },
      {
        title: "Hạ tầng mạng",
        url: "/network",
        icon: NetworkIcon,
        description: "Quản lý hạ tầng mạng",
        permissionCheck: "viewNetwork",
      },
      {
        title: "Tài nguyên người dùng",
        url: "/user-resources",
        icon: FolderKanban,
        description: "Quản lý tài nguyên",
        permissionCheck: "viewUserResources",
      },
    ],
  },
  {
    group: "Lịch & Phỏng vấn",
    items: [
      {
        title: "Lịch",
        url: "/calendar",
        icon: CalendarIcon,
        description: "Quản lý lịch làm việc",
        permissionCheck: "viewCalendar",
      },
      {
        title: "Phỏng vấn của tôi",
        url: "/my-interviews",
        icon: Users,
        description: "Lịch phỏng vấn cá nhân",
        permissionCheck: "always", // Always visible for authenticated users
      },
      {
        title: "Đánh giá",
        url: "/evaluations",
        icon: Star,
        description: "Đánh giá ứng viên",
        permissionCheck: "viewEvaluation",
      },
    ],
  },
  {
    group: "Kiến thức & Tài liệu",
    items: [
      {
        title: "Wiki Công ty",
        url: "/wiki",
        icon: BookOpen,
        description: "Kiến thức và tài liệu nội bộ",
        permissionCheck: "canAccessWiki",
      },
      {
        title: "Quản lý Wiki",
        url: "/wiki/admin",
        icon: Settings,
        description: "Quản trị nội dung Wiki",
        permissionCheck: "canAccessWikiAdmin",
      },
    ],
  },
  {
    group: "Quản trị hệ thống",
    items: [
      {
        title: "Người dùng & Phân quyền",
        url: "/users",
        icon: UserSearch,
        description: "Quản lý tài khoản và quyền hạn",
        permissionCheck: "viewUsers",
      },
      {
        title: "Người dùng & Phân quyền",
        url: "/users",
        icon: UserSearch,
        description: "Quản lý tài khoản và quyền hạn",
        permissionCheck: "viewUsers",
      },
      {
        title: "System Admin",
        url: "/system-admin",
        icon: Wrench,
        description: "Quản trị hệ thống nâng cao",
        permissionCheck: "accessAdminFeatures",
      },
      {
        title: "Danh mục",
        url: "/master-data",
        icon: Database,
        description: "Quản lý danh mục hệ thống",
        permissionCheck: "accessAdminFeatures",
      },
      // {
      //   title: "Quản lý Kho",
      //   url: "/warehouses",
      //   icon: Store,
      //   description: "Quản lý danh sách kho",
      //   permissionCheck: "viewSystemConfig",
      // },
      {
        title: "Cấu hình Email",
        url: "/email-config",
        icon: Mail,
        description: "Cấu hình gửi email",
        permissionCheck: "accessAdminFeatures",
      },
      {
        title: "Cấu hình Import",
        url: "/import-config-setup",
        icon: Upload,
        description: "Cấu hình import dữ liệu",
        permissionCheck: "accessAdminFeatures",
      },
      {
        title: "Routing Templates",
        url: "/routing-templates",
        icon: Route,
        description: "Quản lý routing templates",
        permissionCheck: "viewRoutingTemplates",
      },
    ],
  },
];

export function ImprovedAppSidebar() {
  const { state } = useSidebar();
  const location = useLocation();
  const { profile, signOut } = useAuth();
  const { can } = usePermissions();
  const wikiPermissions = useWikiPermissions();
  const { toast } = useToast();
  const [stats, setStats] = useState<DashboardStats>({
    candidates: 0,
    applications: 0,
    voting: 0,
  });
  const [isLoadingStats, setIsLoadingStats] = useState(true);

  const currentPath = location.pathname;
  const isCollapsed = state === "collapsed";

  // Fetch real-time stats
  useEffect(() => {
    const fetchStats = async () => {
      try {
        setIsLoadingStats(true);
        const realStats = await DashboardStatsService.getDashboardStats();
        setStats(realStats);
      } catch (error) {
        console.error("Error loading dashboard stats:", error);
        // Keep default values on error
      } finally {
        setIsLoadingStats(false);
      }
    };

    fetchStats();

    // Set up real-time subscription
    const unsubscribe = DashboardStatsService.subscribeToStatsUpdates(
      (newStats) => {
        setStats(newStats);
      },
    );

    return () => {
      unsubscribe();
    };
  }, []);

  const handleSignOut = async () => {
    try {
      await signOut();
      toast({
        title: "Đăng xuất thành công",
        description: "Bạn đã đăng xuất khỏi hệ thống",
      });
    } catch (error) {
      toast({
        title: "Lỗi đăng xuất",
        description: "Không thể đăng xuất. Vui lòng thử lại.",
        variant: "destructive",
      });
    }
  };

  const isActive = (url: string) => {
    if (url === "/") {
      return currentPath === "/" || currentPath.startsWith("/?");
    }
    return currentPath === url || currentPath.startsWith(url + "/");
  };

  const getNavClass = (isActive: boolean) =>
    isActive
      ? "bg-primary text-primary-foreground font-medium shadow-sm"
      : "hover:bg-accent/50 transition-colors";

  // Filter menu items based on actual permissions
  const getVisibleMenuItems = (items: (typeof menuConfig)[0]["items"]) => {
    return items.filter((item) => {
      const check = item.permissionCheck;

      // Always show items marked as "always"
      if (check === "always") return true;

      // Check specific permission functions
      const permissionMap: Record<string, () => boolean> = {
        // Candidates
        viewCandidates: can.viewCandidates,
        addCandidate: can.addCandidate,
        editCandidate: can.editCandidate,
        deleteCandidate: can.deleteCandidate,
        exportCandidates: can.exportCandidates,
        importCandidates: can.importCandidates,

        // Applications
        viewApplications: can.viewApplications,
        addApplication: can.addApplication,
        editApplication: can.editApplication,
        deleteApplication: can.deleteApplication,

        // Users
        viewUsers: can.viewUsers,
        addUser: can.addUser,
        editUser: can.editUser,
        deleteUser: can.deleteUser,

        // Email
        viewEmailTemplates: can.viewEmailTemplates,
        viewEmailLogs: can.viewEmailLogs,

        // Reports
        viewReports: can.viewReports,
        exportReports: can.exportReports,

        // Talent Pool
        viewTalentPool: can.viewTalentPool,

        // System
        systemSettings: can.systemSettings,

        // Vote Show
        canViewVoteShow: can.canViewVoteShow,
        canManageVoteShow: can.canManageVoteShow,
        canAddVoteContent: can.canAddVoteContent,
        canEditVoteContent: can.canEditVoteContent,
        canDeleteVoteContent: can.canDeleteVoteContent,

        // New resource types
        viewAssets: can.viewAssets,
        viewContracts: can.viewContracts,
        viewNetwork: can.viewNetwork,
        viewUserResources: can.viewUserResources,
        viewAnalytics: can.viewAnalytics,
        viewEvaluation: can.viewEvaluation,
        viewCalendar: can.viewCalendar,
        viewRoutingTemplates: can.viewRoutingTemplates,

        viewSystemDebug: can.viewSystemDebug,

        // Wiki Portal
        canAccessWiki: () =>
          wikiPermissions.permissions?.canAccessWiki || false,
        canAccessWikiAdmin: () =>
          wikiPermissions.permissions?.canAccessAdmin || false,

        // Admin features (fallback)
        accessAdminFeatures: can.accessAdminFeatures,
      };

      const checkFn = permissionMap[check];
      if (checkFn) {
        return checkFn();
      }

      // Default: show if no specific check defined
      console.warn(`Unknown permission check: ${check}`);
      return true;
    });
  };

  const getRoleIcon = (roleCode: string) => {
    const icons = {
      super_admin: "👑",
      hr_admin: "🛡️",
      hr_manager: "👨‍💼",
      hr_staff: "👥",
      vote_show_admin: "🎭",
    };
    return icons[roleCode as keyof typeof icons] || "👀";
  };

  const getRoleLabel = (roleCode: string) => {
    const labels = {
      super_admin: "Super Admin",
      hr_admin: "HR Admin",
      hr_manager: "HR Manager",
      hr_staff: "HR Staff",
      vote_show_admin: "Vote Admin",
    };
    return labels[roleCode as keyof typeof labels] || "Viewer";
  };

  return (
    <Sidebar className={isCollapsed ? "w-16" : "w-72"} collapsible="icon">
      <SidebarContent className="bg-gradient-to-b from-slate-50 to-white">
        {/* Logo Section */}
        <div className="p-4 border-b bg-gradient-to-r from-white via-gray-50 to-red-50 border-gray-100">
          {!isCollapsed ? (
            <div className="space-y-2">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
                  <Zap className="h-6 w-6 text-red-600" />
                </div>
                <div className="text-gray-900">
                  <h1 className="font-bold text-lg">{APP_INFO.SHORT_NAME}</h1>
                  <p className="text-xs text-gray-600">Kiên Thành Tín</p>
                </div>
              </div>
              {/* Quick Stats */}
              <div className="grid grid-cols-3 gap-2 text-center text-gray-700">
                <div className="bg-red-50 border border-red-100 rounded px-2 py-1">
                  <div className="text-sm font-bold">
                    {isLoadingStats ? "..." : stats.candidates}
                  </div>
                  <div className="text-xs">Ứng viên</div>
                </div>
                <div className="bg-red-50 border border-red-100 rounded px-2 py-1">
                  <div className="text-sm font-bold">
                    {isLoadingStats ? "..." : stats.applications}
                  </div>
                  <div className="text-xs">Đơn ứng</div>
                </div>
                <div className="bg-red-50 border border-red-100 rounded px-2 py-1">
                  <div className="text-sm font-bold">
                    {isLoadingStats ? "..." : stats.voting}
                  </div>
                  <div className="text-xs">Voting</div>
                </div>
              </div>
            </div>
          ) : (
            <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center mx-auto">
              <Zap className="h-6 w-6 text-blue-600" />
            </div>
          )}
        </div>

        {/* Navigation Menu */}
        <div className="flex-1 overflow-y-auto py-4">
          {menuConfig.map((section, sectionIndex) => {
            const visibleItems = getVisibleMenuItems(section.items);

            if (!visibleItems || visibleItems.length === 0) return null;

            return (
              <SidebarGroup key={sectionIndex} className="px-3 mb-6">
                <SidebarGroupLabel className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                  {!isCollapsed && section.group}
                </SidebarGroupLabel>
                <SidebarGroupContent>
                  <SidebarMenu className="space-y-1">
                    {visibleItems.map((item, itemIndex) => (
                      <SidebarMenuItem key={itemIndex}>
                        <SidebarMenuButton
                          asChild
                          className={`h-11 ${getNavClass(isActive(item.url))}`}
                        >
                          <NavLink to={item.url} className="group">
                            <div className="flex items-center gap-3 w-full">
                              <item.icon className="h-5 w-5 flex-shrink-0" />
                              {!isCollapsed && (
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center justify-between">
                                    <span className="font-medium">
                                      {item.title}
                                    </span>
                                    {/* Badge removed - no longer needed */}
                                  </div>
                                  <p className="text-xs text-muted-foreground truncate">
                                    {item.description}
                                  </p>
                                </div>
                              )}
                            </div>
                          </NavLink>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    ))}
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            );
          })}
        </div>

        {/* User Info and Logout */}
        <div className="mt-auto border-t bg-gradient-to-r from-slate-50 to-blue-50">
          {!isCollapsed && (
            <div className="p-4">
              <div className="mb-4 p-3 rounded-xl bg-white shadow-sm border">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-10 h-10 bg-gradient-to-r from-red-500 to-red-600 rounded-full flex items-center justify-center text-white font-bold">
                    {profile?.full_name?.charAt(0) || "U"}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold truncate">
                      {profile?.full_name || "Người dùng"}
                    </p>
                    <div className="flex items-center gap-1">
                      <span className="text-lg">
                        {getRoleIcon(profile?.role_code || "viewer")}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {getRoleLabel(profile?.role_code || "viewer")}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Quick Actions */}
                <div
                  className={`grid ${can.canViewVoteShow() ? "grid-cols-2" : "grid-cols-1"} gap-2`}
                >
                  <NavLink
                    to="/?action=add-candidate"
                    className="text-center py-2 px-3 bg-blue-50 hover:bg-blue-100 rounded-lg text-blue-700 transition-colors"
                  >
                    <UserPlus className="h-4 w-4 mx-auto mb-1" />
                    <span className="text-xs font-medium">Thêm ứng viên</span>
                  </NavLink>
                  {can.canViewVoteShow() && (
                    <NavLink
                      to="/voting"
                      className="text-center py-2 px-3 bg-purple-50 hover:bg-purple-100 rounded-lg text-purple-700 transition-colors"
                    >
                      <Vote className="h-4 w-4 mx-auto mb-1" />
                      <span className="text-xs font-medium">Voting</span>
                    </NavLink>
                  )}
                </div>
              </div>

              <Button
                variant="ghost"
                className="w-full justify-start text-slate-600 hover:text-red-600 hover:bg-red-50"
                onClick={handleSignOut}
              >
                <LogOut className="h-4 w-4 mr-2" />
                Đăng xuất
              </Button>
            </div>
          )}

          {isCollapsed && (
            <div className="p-2">
              <Button
                variant="ghost"
                size="icon"
                onClick={handleSignOut}
                className="w-full h-12 text-slate-600 hover:text-red-600 hover:bg-red-50"
              >
                <LogOut className="h-5 w-5" />
              </Button>
            </div>
          )}
        </div>
      </SidebarContent>
    </Sidebar>
  );
}
