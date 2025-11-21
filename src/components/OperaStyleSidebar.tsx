import { useState, useEffect } from "react";
import { useLocation, useSearchParams, NavLink } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { usePermissions, UserPermissions } from "@/hooks/usePermissions";
import { useToast } from "@/hooks/use-toast";
import {
  Home, Users, UserSearch, LogOut, Shield, Vote, Database,
  BarChart3, Settings, Award, UserPlus, FileText,
  Target, Zap, Menu, X, Mail, Bot, Link2, Brain, Package, ScrollText, Wifi, TestTube2, Star, Calendar,
  UserCog, ChevronDown, ChevronRight
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

// Type for resource-based permission check
type ResourcePermissionCheck = {
  resource: keyof UserPermissions;
  action?: 'view' | 'add' | 'edit' | 'delete' | 'export';
};

// Menu item type
type MenuItem = {
  title: string;
  url: string;
  icon: any;
  description: string;
  adminOnly: boolean;
  color: string;
  requirePermission?: ResourcePermissionCheck;
  customCheck?: (can: any, permissions: any) => boolean;
  badge?: string;
};

// Subgroup type
type MenuSubgroup = {
  subgroup: string;
  collapsible: boolean;
  defaultCollapsed?: boolean;
  items: MenuItem[];
};

// Group type
type MenuGroup = {
  group: string;
  collapsible?: boolean;
  defaultCollapsed?: boolean;
  items: (MenuItem | MenuSubgroup)[];
};

// Menu configuration
const menuConfig: MenuGroup[] = [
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
    group: "📋 Ứng viên",
    collapsible: true,
    defaultCollapsed: false,  // Important group - open by default
    items: [
      // Quick Actions sub-group
      {
        subgroup: "📊 Quick Actions",
        collapsible: true,
        defaultCollapsed: false,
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
          }
        ]
      },
      // Reports & Analytics sub-group
      {
        subgroup: "📈 Báo cáo & Phân tích",
        collapsible: true,
        defaultCollapsed: true,
        items: [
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
            title: "Routing Templates",
            url: "/routing-templates",
            icon: Settings,
            description: "Quản lý routing templates",
            adminOnly: false,
            color: "text-indigo-600",
            requirePermission: { resource: 'routing_templates' as keyof UserPermissions }
          }
        ]
      },
      // Calendar & Interviews sub-group
      {
        subgroup: "📅 Lịch & Phỏng vấn",
        collapsible: true,
        defaultCollapsed: true,
        items: [
          {
            title: "Quản lý Lịch",
            url: "/calendar",
            icon: Calendar,
            description: "Lịch phỏng vấn, cuộc họp",
            adminOnly: false,
            color: "text-teal-600",
            requirePermission: { resource: 'calendar' as keyof UserPermissions }
          },
          {
            title: "Phỏng vấn của tôi",
            url: "/my-interviews",
            icon: UserCog,
            description: "Đánh giá buổi phỏng vấn",
            adminOnly: false,
            color: "text-amber-600"
          }
        ]
      }
    ]
  },
  {
    group: "🗳️ Voting",
    collapsible: true,
    defaultCollapsed: false,
    items: [
      {
        title: "Dashboard",
        url: "/voting",
        icon: Vote,
        description: "Bảng điều khiển voting",
        adminOnly: false,
        color: "text-pink-600"
      },
      {
        title: "Kết quả",
        url: "/voting/results",
        icon: Award,
        description: "Xem kết quả bình chọn",
        adminOnly: false,
        color: "text-yellow-600"
      },
      // Admin sub-group
      {
        subgroup: "⚙️ Quản trị",
        collapsible: true,
        defaultCollapsed: true,
        items: [
          {
            title: "Quản lý hệ thống",
            url: "/voting/admin",
            icon: Settings,
            description: "Cấu hình và quản lý (với tabs)",
            adminOnly: false,
            voteAdmin: true,
            color: "text-indigo-600"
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
      }
    ]
  },
  {
    group: "📧 Email Automation",
    collapsible: true,
    defaultCollapsed: true,  // Less frequently used - collapsed by default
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
    collapsible: true,
    defaultCollapsed: true,  // Less frequently used - collapsed by default
    items: [
      {
        title: "Hạ tầng Mạng",
        url: "/network",
        icon: Wifi,
        description: "Quản lý mạng, WiFi, ISP",
        adminOnly: false,
        color: "text-cyan-600",
        requirePermission: { resource: 'network' as keyof UserPermissions }
      },
      {
        title: "Tài sản & Thiết bị",
        url: "/assets",
        icon: Package,
        description: "Quản lý thiết bị, bảo hành",
        adminOnly: false,
        color: "text-orange-600",
        requirePermission: { resource: 'assets' as keyof UserPermissions }
      },
      {
        title: "Hợp đồng & Dịch vụ",
        url: "/contracts",
        icon: ScrollText,
        description: "Quản lý hợp đồng, dịch vụ",
        adminOnly: false,
        color: "text-blue-600",
        requirePermission: { resource: 'contracts' as keyof UserPermissions }
      },
      {
        title: "Tài nguyên Người dùng",
        url: "/user-resources",
        icon: UserCog,
        description: "Cấp phát email, tài khoản",
        adminOnly: false,
        color: "text-purple-600",
        requirePermission: { resource: 'user_resources' as keyof UserPermissions }
      }
    ]
  },
  {
    group: "⚙️ Quản trị",
    collapsible: true,
    defaultCollapsed: true,  // Admin features - collapsed by default
    items: [
      {
        title: "Cấu hình hệ thống",
        url: "/system-admin",
        icon: Settings,
        description: "Email, AI, Database",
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
        description: "Đồng bộ Google Sheets",
        adminOnly: true,
        color: "text-emerald-600"
      },
      {
        title: "Excel Import",
        url: "/excel-import",
        icon: FileText,
        description: "Nhập dữ liệu từ Excel",
        adminOnly: true,
        color: "text-green-600"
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

  // Collapsed state for groups and subgroups
  const [collapsedState, setCollapsedState] = useState<Record<string, boolean>>(() => {
    // Initialize from localStorage
    const saved = localStorage.getItem('sidebar-collapsed-state');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return {};
      }
    }

    // Initialize from menuConfig defaults
    const initialState: Record<string, boolean> = {};
    menuConfig.forEach(group => {
      if (group.collapsible) {
        initialState[group.group] = group.defaultCollapsed ?? false;
      }
      group.items.forEach((item) => {
        if ('subgroup' in item && item.collapsible) {
          const key = `${group.group}::${item.subgroup}`;
          initialState[key] = item.defaultCollapsed ?? false;
        }
      });
    });
    return initialState;
  });

  // Save to localStorage whenever collapsed state changes
  useEffect(() => {
    localStorage.setItem('sidebar-collapsed-state', JSON.stringify(collapsedState));
  }, [collapsedState]);

  // Toggle group or subgroup
  const toggleCollapsed = (key: string) => {
    setCollapsedState(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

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

  // Check if a single menu item is visible
  const isMenuItemVisible = (item: MenuItem) => {
    if ('adminOnly' in item && item.adminOnly && !can.accessAdminFeatures()) return false;
    if ('voteAdmin' in item && item.voteAdmin && !can.canManageVoteShow()) return false;
    // Check resource-based permissions
    if (item.requirePermission) {
      const { resource, action = 'view' } = item.requirePermission;
      const resourcePermissions = permissions?.[resource];
      const hasPermission = resourcePermissions?.[action] || false;
      if (!hasPermission) return false;
    }
    // Check custom permission check
    if (item.customCheck && !item.customCheck(can, permissions)) return false;
    return true;
  };

  // Check if a subgroup has any visible items
  const hasVisibleSubgroupItems = (subgroup: MenuSubgroup) => {
    return subgroup.items.some(item => isMenuItemVisible(item));
  };

  // Get visible items/subgroups in a group
  const getVisibleGroupItems = (items: (MenuItem | MenuSubgroup)[]) => {
    return items.filter((item) => {
      if ('subgroup' in item) {
        // It's a subgroup - check if it has any visible items
        return hasVisibleSubgroupItems(item);
      } else {
        // It's a regular menu item
        return isMenuItemVisible(item);
      }
    });
  };

  // Render a single menu item
  const renderMenuItem = (item: MenuItem, itemIndex: number) => (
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
            {item.badge && (
              <Badge variant="secondary" className="ml-2 text-xs">
                {item.badge}
              </Badge>
            )}
          </div>
          <p className="text-xs text-gray-500 truncate">
            {item.description}
          </p>
        </div>
      ) : (
        <div className="absolute left-full ml-2 px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-50">
          {item.title}
        </div>
      )}
    </NavLink>
  );

  // Render a subgroup
  const renderSubgroup = (subgroup: MenuSubgroup, groupName: string, subgroupIndex: number) => {
    const subgroupKey = `${groupName}::${subgroup.subgroup}`;
    const isCollapsed = collapsedState[subgroupKey] ?? false;
    const visibleItems = subgroup.items.filter(isMenuItemVisible);

    if (visibleItems.length === 0) return null;

    return (
      <div key={subgroupIndex} className="mb-2">
        {/* Subgroup header */}
        {subgroup.collapsible && (isExpanded || isMobileMenuOpen) && (
          <button
            onClick={() => toggleCollapsed(subgroupKey)}
            className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-50 rounded-lg transition-colors"
          >
            {isCollapsed ? (
              <ChevronRight className="h-3 w-3" />
            ) : (
              <ChevronDown className="h-3 w-3" />
            )}
            <span>{subgroup.subgroup}</span>
          </button>
        )}

        {/* Subgroup items */}
        {!isCollapsed && (
          <div className={cn(
            "space-y-1",
            subgroup.collapsible && (isExpanded || isMobileMenuOpen) ? "ml-4 mt-1" : ""
          )}>
            {visibleItems.map((item, itemIndex) => renderMenuItem(item, itemIndex))}
          </div>
        )}
      </div>
    );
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
          {menuConfig.map((group, groupIndex) => {
            const visibleItems = getVisibleGroupItems(group.items);

            if (!visibleItems || visibleItems.length === 0) return null;

            const groupKey = group.group;
            const isGroupCollapsed = group.collapsible ? (collapsedState[groupKey] ?? false) : false;

            return (
              <div key={groupIndex} className="mb-4">
                {/* Group header */}
                <div className="px-4 py-2">
                  {group.collapsible && (isExpanded || isMobileMenuOpen) ? (
                    <button
                      onClick={() => toggleCollapsed(groupKey)}
                      className="w-full flex items-center gap-2 text-xs font-semibold text-gray-500 uppercase tracking-wider hover:text-gray-700 transition-colors"
                    >
                      {isGroupCollapsed ? (
                        <ChevronRight className="h-3 w-3" />
                      ) : (
                        <ChevronDown className="h-3 w-3" />
                      )}
                      <span>{group.group}</span>
                    </button>
                  ) : (
                    <>
                      <h3 className={cn(
                        "text-xs font-semibold text-gray-500 uppercase tracking-wider",
                        isExpanded || isMobileMenuOpen ? "block" : "sr-only"
                      )}>
                        {group.group}
                      </h3>
                      {!isExpanded && !isMobileMenuOpen && (
                        <div className="w-full h-px bg-gray-200 my-2" />
                      )}
                    </>
                  )}
                </div>

                {/* Group items */}
                {!isGroupCollapsed && (
                  <div className="space-y-1 px-2">
                    {visibleItems.map((item, itemIndex) => {
                      if ('subgroup' in item) {
                        // Render subgroup
                        return renderSubgroup(item, group.group, itemIndex);
                      } else {
                        // Render regular menu item
                        return renderMenuItem(item, itemIndex);
                      }
                    })}
                  </div>
                )}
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