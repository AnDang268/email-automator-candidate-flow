import { useState, useEffect } from "react";
import { useLocation, useSearchParams, NavLink } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { usePermissions, UserPermissions } from "@/hooks/usePermissions";
import { useToast } from "@/hooks/use-toast";
import {
  Home, Users, UserSearch, LogOut, Shield, Vote, Database,
  BarChart3, Settings, Award, UserPlus, FileText,
  Target, Zap, Menu, X, Mail, Bot, Link2, Brain, Package, ScrollText, Wifi, TestTube2, Star, Calendar,
  UserCog
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

// Type for resource-based permission check
type ResourcePermissionCheck = {
  resource: keyof UserPermissions;
  action?: 'view' | 'add' | 'edit' | 'delete' | 'export';
};

// Menu configuration
const menuConfig = [
  {
    group: "Chính",
    items: [
      {
        title: "HR Management",
        url: "/",
        icon: Home,
        description: "Tổng quan hệ thống",
        adminOnly: false,
        color: "text-blue-600"
      }
    ]
  },
  {
    group: "Ứng viên",
    items: [
      {
        title: "Danh sách",
        url: "/?tab=candidates",
        icon: Users,
        description: "Xem tất cả ứng viên",
        adminOnly: false,
        color: "text-green-600"
      },
      {
        title: "Thêm mới",
        url: "/?action=add-candidate",
        icon: UserPlus,
        description: "Tạo hồ sơ mới",
        adminOnly: false,
        color: "text-emerald-600"
      },
      {
        title: "Import CV",
        url: "/?action=import",
        icon: FileText,
        description: "Nhập từ file",
        adminOnly: false,
        color: "text-orange-600"
      },
      {
        title: "Báo cáo đánh giá",
        url: "/evaluation-report",
        icon: Star,
        description: "Tổng hợp đánh giá theo tháng",
        adminOnly: false,
        color: "text-purple-600",
        requirePermission: { resource: 'evaluation' as keyof UserPermissions }
      },
      {
        title: "Analytics Dashboard",
        url: "/analytics",
        icon: BarChart3,
        description: "Phân tích hiệu quả tuyển dụng",
        adminOnly: false,
        color: "text-blue-600",
        requirePermission: { resource: 'analytics' as keyof UserPermissions }
      },
      {
        title: "Quản lý Routing Templates",
        url: "/routing-templates",
        icon: Settings,
        description: "Tạo và quản lý routing templates động",
        adminOnly: false,
        color: "text-indigo-600",
        requirePermission: { resource: 'routing_templates' as keyof UserPermissions }
      },
      {
        title: "Quản lý Lịch",
        url: "/calendar",
        icon: Calendar,
        description: "Lịch phỏng vấn, cuộc họp và sự kiện",
        adminOnly: false,
        color: "text-teal-600",
        requirePermission: { resource: 'calendar' as keyof UserPermissions }
      },
      {
        title: "Phỏng vấn của tôi",
        url: "/my-interviews",
        icon: UserCog,
        description: "Xem và đánh giá các buổi phỏng vấn được giao",
        adminOnly: false,
        color: "text-amber-600"
      }
    ]
  },
  {
    group: "Voting",
    items: [
      {
        title: "Voting Management",
        url: "/voting",
        icon: Vote,
        description: "Bảng điều khiển voting",
        adminOnly: false,
        color: "text-pink-600"
      },
      {
        title: "Quản lý",
        url: "/voting/admin",
        icon: Settings,
        description: "Cấu hình và quản lý",
        adminOnly: false,
        voteAdmin: true,
        color: "text-indigo-600"
      },
      {
        title: "Kết quả",
        url: "/voting/results",
        icon: Award,
        description: "Xem kết quả bình chọn",
        adminOnly: false,
        color: "text-yellow-600"
      },
      {
        title: "Thống kê",
        url: "/voting/analytics", 
        icon: BarChart3,
        description: "Phân tích dữ liệu",
        adminOnly: false,
        voteAdmin: true,
        color: "text-cyan-600"
      }
    ]
  },
  {
    group: "📧 Email Automation",
    items: [
      {
        title: "Smart Composer",
        url: "/email/composer",
        icon: Bot,
        description: "AI-powered email composition",
        adminOnly: false,
        color: "text-green-600",
        requirePermission: { resource: 'email_automation' as keyof UserPermissions }
      },
      {
        title: "ShareLink Processor",
        url: "/email/sharelink",
        icon: Link2,
        description: "Process AI links → Documents + Batch Mode",
        adminOnly: false,
        color: "text-purple-600",
        requirePermission: { resource: 'email_automation' as keyof UserPermissions }
      },
    ]
  },
  {
    group: "🏭 Quản lý Tài sản",
    items: [
      {
        title: "Hạ tầng Mạng",
        url: "/network",
        icon: Wifi,
        description: "Quản lý mạng, WiFi, ISP từ Google Sheets",
        adminOnly: false,
        color: "text-cyan-600",
        requirePermission: { resource: 'network' as keyof UserPermissions }
      },
      {
        title: "Tài sản & Thiết bị",
        url: "/assets",
        icon: Package,
        description: "Quản lý thiết bị, bảo hành, sửa chữa",
        adminOnly: false,
        color: "text-orange-600",
        requirePermission: { resource: 'assets' as keyof UserPermissions }
      },
      {
        title: "Hợp đồng & Dịch vụ",
        url: "/contracts",
        icon: ScrollText,
        description: "Quản lý hợp đồng mua sắm, bảo trì, dịch vụ",
        adminOnly: false,
        color: "text-blue-600",
        requirePermission: { resource: 'contracts' as keyof UserPermissions }
      },
      {
        title: "Tài nguyên Người dùng",
        url: "/user-resources",
        icon: UserCog,
        description: "Quản lý cấp phát email, tài khoản, bàn giao",
        adminOnly: false,
        color: "text-purple-600",
        requirePermission: { resource: 'user_resources' as keyof UserPermissions }
      }
    ]
  },
  {
    group: "Quản trị",
    items: [
      {
        title: "Cấu hình hệ thống",
        url: "/system-admin",
        icon: Settings,
        description: "Quản lý Email, AI, Database",
        adminOnly: true,
        color: "text-blue-600"
      },


      {
        title: "Người dùng",
        url: "/users",
        icon: UserSearch,
        description: "Quản lý tài khoản",
        adminOnly: true,
        color: "text-green-600"
      },
      {
        title: "Danh mục",
        url: "/master-data-management",
        icon: Database,
        description: "Quản lý danh mục & email",
        adminOnly: false,
        color: "text-slate-600",
        requirePermission: { resource: 'master_data' as keyof UserPermissions }
      },
      {
        title: "Google Sheets",
        url: "/google-sheets-config",
        icon: Database,
        description: "Cấu hình đồng bộ Google Sheets",
        adminOnly: true,
        color: "text-emerald-600"
      },
      {
        title: "Excel Import",
        url: "/excel-import",
        icon: FileText,
        description: "Nhập dữ liệu hàng loạt từ Excel",
        adminOnly: true,
        color: "text-green-600"
      },
      {
        title: "Voting Settings",
        url: "/voting/settings",
        icon: Settings,
        description: "Cấu hình rules và settings voting",
        adminOnly: true,
        color: "text-pink-600"
      }
    ]
  }
];

interface OperaStyleSidebarProps {
  onToggle?: (expanded: boolean) => void;
  isMobileMenuOpen?: boolean;
  onMobileMenuToggle?: (open: boolean) => void;
}

export function OperaStyleSidebar({ 
  onToggle, 
  isMobileMenuOpen = false, 
  onMobileMenuToggle 
}: OperaStyleSidebarProps) {
  const [isExpanded, setIsExpanded] = useState(false); // Start collapsed

  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { profile, signOut } = useAuth();
  const { can, permissions } = usePermissions();
  const { toast } = useToast();

  const currentPath = location.pathname;

  // Initialize parent state on mount
  useEffect(() => {
    onToggle?.(isExpanded);
  }, []);


  const handleToggle = () => {
    const newExpanded = !isExpanded;
    setIsExpanded(newExpanded);
    onToggle?.(newExpanded);
  };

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
    // More precise matching to avoid multiple highlights
    if (url === "/") {
      return currentPath === "/" || (currentPath.startsWith("/?") && currentPath.split("?")[1] === searchParams.toString());
    }
    if (url.includes("?tab=")) {
      const tabParam = url.split("?tab=")[1];
      return currentPath === "/" && searchParams.get("tab") === tabParam;
    }
    if (url.includes("?action=")) {
      const actionParam = url.split("?action=")[1];
      return currentPath === "/" && searchParams.get("action") === actionParam;
    }
    return currentPath === url;
  };

  const getVisibleMenuItems = (items: typeof menuConfig[0]['items']) => {
    return items.filter((item) => {
      if (item.adminOnly && !can.accessAdminFeatures()) return false;
      if (item.voteAdmin && !can.canManageVoteShow()) return false;
      // Check resource-based permissions
      if (item.requirePermission) {
        const { resource, action = 'view' } = item.requirePermission;
        const resourcePermissions = permissions?.[resource];
        const hasPermission = resourcePermissions?.[action] || false;
        if (!hasPermission) return false;
      }
      return true;
    });
  };

  return (
    <>
      {/* Sidebar */}
      <div 
        className={cn(
          "fixed left-0 top-0 h-screen bg-white border-r border-gray-200 shadow-lg transition-all duration-300 z-50 flex flex-col",
          // Desktop behavior
          "hidden lg:flex",
          isExpanded ? "lg:w-72" : "lg:w-16",
          // Mobile behavior
          isMobileMenuOpen ? "flex w-72" : "hidden lg:flex"
        )}
        role="navigation"
        aria-label="Main navigation"
        tabIndex={0}
        onMouseEnter={() => {
          // Only auto-expand on desktop
          if (window.innerWidth >= 1024 && !isExpanded) {
            setIsExpanded(true);
            onToggle?.(true);
          }
        }}
        onMouseLeave={() => {
          // Only auto-collapse on desktop
          if (window.innerWidth >= 1024) {
            setIsExpanded(false);
            onToggle?.(false);
          }
        }}
        onFocus={() => {
          // Auto-expand on focus for keyboard users
          if (window.innerWidth >= 1024 && !isExpanded) {
            setIsExpanded(true);
            onToggle?.(true);
          }
        }}
        onBlur={(e) => {
          // Only collapse if focus is moving outside the sidebar
          if (window.innerWidth >= 1024 && !e.currentTarget.contains(e.relatedTarget)) {
            setIsExpanded(false);
            onToggle?.(false);
          }
        }}
        onKeyDown={(e) => {
          // Allow keyboard navigation
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleToggle();
          }
        }}
      >
        {/* Header */}
        <div className="h-14 border-b border-gray-100 bg-gradient-to-r from-white via-gray-50 to-red-50 flex items-center px-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleToggle}
            className="w-10 h-10 p-0 hover:bg-blue-100 hidden lg:flex"
          >
            {isExpanded ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
          
          {/* Mobile close button */}
          {isMobileMenuOpen && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onMobileMenuToggle?.(false)}
              className="w-10 h-10 p-0 hover:bg-blue-100 lg:hidden"
            >
              <X className="h-5 w-5" />
            </Button>
          )}
          
          {(isExpanded || isMobileMenuOpen) && (
            <div className="ml-3 flex items-center space-x-2">
              <div className="w-8 h-8 bg-gradient-to-r from-red-500 to-red-600 rounded-lg flex items-center justify-center">
                <Zap className="h-5 w-5 text-white" />
              </div>
              <div>
                <h1 className="font-bold text-sm text-gray-800">HR System</h1>
                <p className="text-xs text-gray-500">Kiên Thành Tín</p>
              </div>
            </div>
          )}
        </div>


        {/* Navigation */}
        <div className="flex-1 overflow-y-auto py-2 min-h-0">
          {menuConfig.map((section, sectionIndex) => {
            const visibleItems = getVisibleMenuItems(section.items);
            
            if (!visibleItems || visibleItems.length === 0) return null;

            return (
              <div key={sectionIndex} className="mb-4">
                <div className="px-4 py-2">
                  <h3 className={cn(
                    "text-xs font-semibold text-gray-500 uppercase tracking-wider",
                    isExpanded ? "block" : "sr-only"
                  )}>
                    {section.group}
                  </h3>
                  {!isExpanded && (
                    <div className="w-full h-px bg-gray-200 my-2" />
                  )}
                </div>
                
                <div className="space-y-1 px-2">
                  {visibleItems.map((item, itemIndex) => (
                    <NavLink
                      key={itemIndex}
                      to={item.url}
                      onClick={() => {
                        // Close mobile menu when navigating
                        if (onMobileMenuToggle) {
                          onMobileMenuToggle(false);
                        }
                      }}
                      className={() => {
                        // Use custom isActive logic instead of NavLink's default
                        const active = isActive(item.url);
                        return cn(
                          "group relative flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200",
                          active
                            ? "bg-blue-50 text-blue-700 shadow-sm"
                            : "text-gray-700 hover:bg-gray-100 hover:text-gray-900"
                        );
                      }}
                    >
                      <div className={cn("flex-shrink-0", item.color)}>
                        <item.icon className="h-5 w-5" />
                      </div>
                      
                      {(isExpanded || isMobileMenuOpen) ? (
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <span className="truncate">{item.title}</span>
                            {/* Badge removed - no longer needed */}
                          </div>
                          <p className="text-xs text-gray-500 truncate">
                            {item.description}
                          </p>
                        </div>
                      ) : (
                        // Tooltip for collapsed state
                        <div className="absolute left-full ml-2 px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-50">
                          {item.title}
                          {/* Badge removed from tooltip */}
                        </div>
                      )}
                    </NavLink>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {/* User section */}
        <div className="border-t border-gray-100 p-3">
          {(isExpanded || isMobileMenuOpen) ? (
            <div className="space-y-3">
              <div className="flex items-center gap-3 p-2 bg-gray-50 rounded-lg">
                <div className="w-8 h-8 bg-gradient-to-r from-red-500 to-red-600 rounded-full flex items-center justify-center text-white font-bold text-sm">
                  {profile?.full_name?.charAt(0) || 'U'}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">
                    {profile?.full_name || "Người dùng"}
                  </p>
                  <p className="text-xs text-gray-500 truncate">
                    {profile?.role_code === 'super_admin' ? '👑 Super Admin' : 
                     profile?.role_code === 'hr_admin' ? '🛡️ HR Admin' : 
                     profile?.role_code === 'hr_manager' ? '👨‍💼 HR Manager' : 
                     profile?.role_code === 'hr_staff' ? '👥 HR Staff' : '👀 Viewer'}
                  </p>
                </div>
              </div>
              
              <Button
                variant="ghost" 
                onClick={handleSignOut}
                className="w-full justify-start text-red-600 hover:bg-red-50 hover:text-red-700"
              >
                <LogOut className="h-4 w-4 mr-2" />
                Đăng xuất
              </Button>
            </div>
          ) : (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleSignOut}
              className="w-10 h-10 p-0 text-red-600 hover:bg-red-50 group relative"
            >
              <LogOut className="h-5 w-5" />
              <div className="absolute left-full ml-2 px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-50">
                Đăng xuất
              </div>
            </Button>
          )}
        </div>
      </div>
    </>
  );
}