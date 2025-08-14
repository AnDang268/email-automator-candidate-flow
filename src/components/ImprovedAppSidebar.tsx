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
  Home, Users, UserSearch, LogOut, Shield, Vote, Database, 
  BarChart3, Settings, Award, UserPlus, FileText,
  Target, Zap
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { usePermissions } from "@/hooks/usePermissions";
import { useState, useEffect } from "react";
import { DashboardStatsService, DashboardStats } from "@/services/dashboardStatsService";

// Menu configuration with better organization
const menuConfig = [
  {
    group: "Trang chủ",
    items: [
      {
        title: "Dashboard",
        url: "/",
        icon: Home,
        description: "Tổng quan hệ thống",
        adminOnly: false,
      }
    ]
  },
  {
    group: "Quản lý ứng viên",
    items: [
      {
        title: "Danh sách ứng viên",
        url: "/?tab=candidates",
        icon: Users,
        description: "Xem tất cả ứng viên",
        adminOnly: false,
      },
      {
        title: "Talent Pool",
        url: "/?tab=talent-pool", 
        icon: Target,
        description: "Kho tài năng",
        adminOnly: false,
      },
      {
        title: "Thêm ứng viên",
        url: "/?action=add-candidate",
        icon: UserPlus,
        description: "Tạo hồ sơ mới",
        adminOnly: false,
      },
      {
        title: "Import CV",
        url: "/?action=import",
        icon: FileText,
        description: "Nhập từ file",
        adminOnly: false,
      }
    ]
  },
  {
    group: "Hệ thống Voting",
    items: [
      {
        title: "Dashboard Voting",
        url: "/voting",
        icon: Vote,
        description: "Bảng điều khiển voting",
        adminOnly: false,
        badge: "HOT"
      },
      {
        title: "Quản lý Voting",
        url: "/voting/admin",
        icon: Settings,
        description: "Cấu hình và quản lý",
        adminOnly: false,
        voteAdmin: true
      },
      {
        title: "Kết quả",
        url: "/voting/results",
        icon: Award,
        description: "Xem kết quả bình chọn",
        adminOnly: false,
      },
      {
        title: "Thống kê",
        url: "/voting/analytics",
        icon: BarChart3,
        description: "Phân tích dữ liệu",
        adminOnly: false,
        voteAdmin: true
      }
    ]
  },
  {
    group: "Quản trị hệ thống",
    items: [
      {
        title: "Người dùng",
        url: "/users",
        icon: UserSearch,
        description: "Quản lý tài khoản",
        adminOnly: true,
      },
      {
        title: "Phân quyền",
        url: "/permissions", 
        icon: Shield,
        description: "Thiết lập quyền hạn",
        adminOnly: true,
      },
      {
        title: "Danh mục",
        url: "/master-data",
        icon: Database,
        description: "Quản lý danh mục",
        adminOnly: true,
      }
    ]
  }
];

export function ImprovedAppSidebar() {
  const { state } = useSidebar();
  const location = useLocation();
  const { profile, signOut } = useAuth();
  const { can } = usePermissions();
  const { toast } = useToast();
  const [stats, setStats] = useState<DashboardStats>({ candidates: 0, applications: 0, voting: 0 });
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
        console.error('Error loading dashboard stats:', error);
        // Keep default values on error
      } finally {
        setIsLoadingStats(false);
      }
    };

    fetchStats();

    // Set up real-time subscription
    const unsubscribe = DashboardStatsService.subscribeToStatsUpdates((newStats) => {
      setStats(newStats);
    });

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

  // Filter menu items based on permissions
  const getVisibleMenuItems = (items: typeof menuConfig[0]['items']) => {
    return items.filter((item) => {
      if (item.adminOnly && !can.accessAdminFeatures()) return false;
      if (item.voteAdmin && !can.canManageVoteShow()) return false;
      return true;
    });
  };

  const getRoleIcon = (roleCode: string) => {
    const icons = {
      'super_admin': '👑',
      'hr_admin': '🛡️',
      'hr_manager': '👨‍💼',
      'hr_staff': '👥',
      'vote_show_admin': '🎭'
    };
    return icons[roleCode as keyof typeof icons] || '👀';
  };

  const getRoleLabel = (roleCode: string) => {
    const labels = {
      'super_admin': 'Super Admin',
      'hr_admin': 'HR Admin', 
      'hr_manager': 'HR Manager',
      'hr_staff': 'HR Staff',
      'vote_show_admin': 'Vote Admin'
    };
    return labels[roleCode as keyof typeof labels] || 'Viewer';
  };

  return (
    <Sidebar className={isCollapsed ? "w-16" : "w-72"} collapsible="icon">
      <SidebarContent className="bg-gradient-to-b from-slate-50 to-white">
        {/* Logo Section */}
        <div className="p-4 border-b bg-gradient-to-r from-blue-600 to-purple-600">
          {!isCollapsed ? (
            <div className="space-y-2">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center">
                  <Zap className="h-6 w-6 text-blue-600" />
                </div>
                <div className="text-white">
                  <h1 className="font-bold text-lg">HR System</h1>
                  <p className="text-xs text-blue-100">Kiên Thành Tín</p>
                </div>
              </div>
              {/* Quick Stats */}
              <div className="grid grid-cols-3 gap-2 text-center text-white">
                <div className="bg-white/20 rounded px-2 py-1">
                  <div className="text-sm font-bold">
                    {isLoadingStats ? "..." : stats.candidates}
                  </div>
                  <div className="text-xs">Ứng viên</div>
                </div>
                <div className="bg-white/20 rounded px-2 py-1">
                  <div className="text-sm font-bold">
                    {isLoadingStats ? "..." : stats.applications}
                  </div>
                  <div className="text-xs">Đơn ứng</div>
                </div>
                <div className="bg-white/20 rounded px-2 py-1">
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
                                    <span className="font-medium">{item.title}</span>
                                    {item.badge && (
                                      <Badge 
                                        variant="secondary" 
                                        className="text-xs bg-orange-100 text-orange-700 ml-2"
                                      >
                                        {item.badge}
                                      </Badge>
                                    )}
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
                  <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center text-white font-bold">
                    {profile?.full_name?.charAt(0) || 'U'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold truncate">
                      {profile?.full_name || "Người dùng"}
                    </p>
                    <div className="flex items-center gap-1">
                      <span className="text-lg">
                        {getRoleIcon(profile?.role_code || 'viewer')}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {getRoleLabel(profile?.role_code || 'viewer')}
                      </span>
                    </div>
                  </div>
                </div>
                
                {/* Quick Actions */}
                <div className="grid grid-cols-2 gap-2">
                  <NavLink 
                    to="/?action=add-candidate"
                    className="text-center py-2 px-3 bg-blue-50 hover:bg-blue-100 rounded-lg text-blue-700 transition-colors"
                  >
                    <UserPlus className="h-4 w-4 mx-auto mb-1" />
                    <span className="text-xs font-medium">Thêm ứng viên</span>
                  </NavLink>
                  <NavLink 
                    to="/voting"
                    className="text-center py-2 px-3 bg-purple-50 hover:bg-purple-100 rounded-lg text-purple-700 transition-colors"
                  >
                    <Vote className="h-4 w-4 mx-auto mb-1" />
                    <span className="text-xs font-medium">Voting</span>
                  </NavLink>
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