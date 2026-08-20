import { useState, useEffect } from "react";
import { useLocation, useSearchParams, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { usePermissions, UserPermissions } from "@/hooks/usePermissions";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import {
  Home,
  Users,
  UserSearch,
  LogOut,
  Shield,
  Vote,
  Database,
  BarChart3,
  Settings,
  Award,
  UserPlus,
  FileText,
  Target,
  Zap,
  Menu,
  X,
  Mail,
  Bot,
  Link2,
  Brain,
  Package,
  ScrollText,
  Wifi,
  TestTube2,
  Star,
  Calendar,
  UserCog,
  ChevronDown,
  ChevronRight,
  BookOpen,
  Printer,
  Scan,
  MoreVertical,
  CircleUser,
  LucideIcon,
  ClipboardList,
  Key,
  Lock,
  ShoppingCart,
} from "lucide-react";
import ChangePasswordDialog from "./ChangePasswordDialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { APP_INFO } from "@/config/constants";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useSidebar } from "@/components/ui/sidebar";
import { useTranslation } from "react-i18next";

// Type for resource-based permission check
type ResourcePermissionCheck = {
  resource: keyof UserPermissions;
  action?: "view" | "add" | "edit" | "delete" | "export" | "create";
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

interface OperaStyleSidebarProps {
  onToggle?: (expanded: boolean) => void;
  isMobileMenuOpen?: boolean;
  onMobileMenuToggle?: (open: boolean) => void;
}

// Icon mapping function - maps icon name from database to lucide-react icon
const getIconComponent = (iconName: string): LucideIcon => {
  const iconMap: Record<string, LucideIcon> = {
    Home,
    Users,
    UserSearch,
    Shield,
    Vote,
    Database,
    BarChart3,
    Settings,
    Award,
    UserPlus,
    FileText,
    Target,
    Zap,
    Menu,
    X,
    Mail,
    Bot,
    Link2,
    Brain,
    Package,
    ScrollText,
    Wifi,
    TestTube2,
    Star,
    Calendar,
    UserCog,
    BookOpen,
    Printer,
    Scan,
    ClipboardList, // Added Printer, Scan, ClipboardList
  };
  return iconMap[iconName] || Settings; // Default to Settings icon if not found
};

// Color mapping based on group
const getColorForGroup = (groupName: string): string => {
  const colorMap: Record<string, string> = {
    "Ứng viên": "text-green-600",
    Voting: "text-pink-600",
    "Tài sản": "text-orange-600",
    "Tài liệu": "text-indigo-600",
    "Quản trị": "text-blue-600",
  };
  return colorMap[groupName] || "text-gray-600";
};

export function OperaStyleSidebar({
  onToggle,
  isMobileMenuOpen = false,
  onMobileMenuToggle,
}: OperaStyleSidebarProps) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { open: isExpanded, setOpen: setIsExpanded } = useSidebar();
  const [menuConfig, setMenuConfig] = useState<MenuGroup[]>([]);
  const [isLoadingMenu, setIsLoadingMenu] = useState(true);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [allowPointerEvents, setAllowPointerEvents] = useState(false);
  const [sidebarPin, setSidebarPin] = useState<"Pinned" | "Floating">(() => {
    try {
      const stored = localStorage.getItem("bod-theme-settings");
      if (stored) {
        const parsed = JSON.parse(stored);
        return parsed.sidebarPin || "Pinned";
      }
    } catch {}
    return "Pinned";
  });

  useEffect(() => {
    const handleThemeChange = (e: Event) => {
      const config = (e as CustomEvent).detail;
      if (config && config.sidebarPin) {
        setSidebarPin(config.sidebarPin);
      }
    };
    window.addEventListener("bod-theme-changed", handleThemeChange);
    return () =>
      window.removeEventListener("bod-theme-changed", handleThemeChange);
  }, []);

  useEffect(() => {
    if (isDropdownOpen) {
      const timer = setTimeout(() => {
        setAllowPointerEvents(true);
      }, 150);
      return () => clearTimeout(timer);
    } else {
      setAllowPointerEvents(false);
    }
  }, [isDropdownOpen]);

  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { profile, signOut } = useAuth();
  const { can, permissions } = usePermissions();
  const { toast } = useToast();

  const changeLanguage = (lng: string) => {
    i18n.changeLanguage(lng);
    localStorage.setItem("app-language", lng);
  };

  const currentPath = location.pathname;

  // Load menu configuration from database
  useEffect(() => {
    const loadMenu = async () => {
      if (!profile?.id) {
        setIsLoadingMenu(false);
        return;
      }

      try {
        const { data, error } = await supabase.rpc("get_user_sidebar_menu", {
          p_user_id: profile.id,
        });

        if (error) {
          console.error("Error loading menu:", error);
          toast({
            title: "Lỗi tải menu",
            description: "Không thể tải menu từ database",
            variant: "destructive",
          });
          setIsLoadingMenu(false);
          return;
        }

        if (data && data.groups) {
          // Transform database menu to MenuGroup[] format
          const transformedMenu: MenuGroup[] = data.groups.map(
            (group: any) => ({
              group: group.group,
              collapsible: group.collapsible ?? true,
              defaultCollapsed: group.defaultCollapsed ?? false,
              items: group.items.map((item: any) => ({
                title: item.title,
                url: item.url,
                icon: getIconComponent(item.icon || "Settings"),
                description: item.description || "",
                adminOnly: item.adminOnly ?? false,
                color: getColorForGroup(group.group),
              })),
            }),
          );

          // Manually inject "Tiện ích" group for Bulk Printing - REMOVED: Now loaded from DB
          /* 
          const utilityGroup: MenuGroup = { ... }; 
          transformedMenu.push(utilityGroup); 
          */

          // Manual Injection for Missing Utility Items (Hotfix)
          const utilityGroupIndex = transformedMenu.findIndex(
            (g) => g.group === "Tiện ích",
          );

          const masterDataItem = {
            title: "Danh mục",
            url: "/master-data",
            icon: Database,
            description: "Quản lý danh mục ứng viên, vị trí, giới tính...",
            adminOnly: true,
            color: "text-blue-600",
          };

          const changePasswordItem = {
            title: "Đổi mật khẩu",
            url: "/profile?action=change-password", // Redirect to profile with action
            icon: Key,
            description: "Thay đổi mật khẩu tài khoản",
            adminOnly: false,
            color: "text-orange-500",
          };

          // If Quản trị group exists, add items there, otherwise add to Tiện ích or at the end
          const adminGroupIndex = transformedMenu.findIndex(
            (g) => g.group === "Quản trị",
          );
          if (adminGroupIndex !== -1) {
            const grp = transformedMenu[adminGroupIndex];
            if (
              !grp.items.some((i) => "url" in i && i.url === masterDataItem.url)
            ) {
              grp.items.push(masterDataItem);
            }
            if (
              !grp.items.some(
                (i) => "url" in i && i.url === changePasswordItem.url,
              )
            ) {
              grp.items.push(changePasswordItem);
            }
          } else if (utilityGroupIndex !== -1) {
            // Fallback: inject into Tiện ích if Quản trị is missing
            const grp = transformedMenu[utilityGroupIndex];
            if (
              !grp.items.some((i) => "url" in i && i.url === masterDataItem.url)
            ) {
              grp.items.push(masterDataItem);
            }
            if (
              !grp.items.some(
                (i) => "url" in i && i.url === changePasswordItem.url,
              )
            ) {
              grp.items.push(changePasswordItem);
            }
          }

          const mobileScanItem = {
            title: "Phiếu Kiểm Kê (Mobile)",
            url: "/mobile-ticket",
            icon: Scan,
            description: "Quản lý phiếu & Quét QR",
            adminOnly: false,
            color: "text-indigo-600",
            requirePermission: { resource: "mobile_scanner" as any },
          };
          const bulkPrintItem = {
            title: "In Tem QR (Hàng loạt)",
            url: "/bulk-printing",
            icon: Printer,
            description: "In tem mã vạch hàng loạt",
            adminOnly: false,
            color: "text-indigo-600",
            requirePermission: { resource: "bulk_printing" as any },
          };
          const warehouseReportItem = {
            title: "Báo cáo Kiểm Kho",
            url: "/warehouse-report",
            icon: ClipboardList,
            description: "Xem báo cáo kiểm kê kho",
            adminOnly: false, // Access controlled by page
            color: "text-indigo-600",
            requirePermission: { resource: "mobile_scanner" as any },
          };
          const credentialVaultItem = {
            title: "Credential Vault",
            url: "/vault",
            icon: Lock,
            description: "Kho mật khẩu & thông tin đăng nhập bảo mật",
            adminOnly: false,
            color: "text-emerald-600",
            requirePermission: { resource: "assets" as any },
          };

          const purchaseRequestItem = {
            title: "Yêu cầu Mua sắm",
            url: "/purchase-requests",
            icon: ShoppingCart,
            description: "Quản lý yêu cầu & phê duyệt mua sắm",
            adminOnly: false,
            color: "text-orange-500",
            requirePermission: { resource: "assets" as any },
          };

          const budgetItem = {
            title: "Ngân sách IT",
            url: "/budget",
            icon: BarChart3,
            description: "Quản lý & Theo dõi ngân sách IT",
            adminOnly: true,
            color: "text-blue-600",
          };

          const licenseManagementItem = {
            title: "Quản lý Bản quyền",
            url: "/license-management",
            icon: Key,
            description: "Kiểm tra & quản lý bản quyền Windows / Office",
            adminOnly: false,
            color: "text-blue-500",
            requirePermission: { resource: "assets" as any },
          };

          const saleOrderItem = {
            title: "Đơn đặt hàng bán",
            url: "/sale-orders",
            icon: ShoppingCart,
            description: "Quản lý Đơn đặt hàng (MISA)",
            adminOnly: true,
            color: "text-green-600",
          };

          const misaMasterDataItem = {
            title: "Danh mục MISA",
            url: "/misa-master-data",
            icon: Database,
            description: "Khách hàng, Vật tư, Nhóm, Đơn vị, Kho từ MISA",
            adminOnly: true,
            color: "text-teal-600",
          };

          const bodReportItem = {
            title: "Báo cáo Quý (BOD)",
            url: "/bod-report",
            icon: BarChart3,
            description: "Báo cáo kết quả hoạt động định kỳ",
            adminOnly: false,
            color: "text-purple-600",
            requirePermission: { resource: "bod_report" as any },
          };

          const surveyItem = {
            title: "Quản lý Khảo sát",
            url: "/surveys",
            icon: ClipboardList,
            description: "Thiết kế & quản lý khảo sát trực tuyến",
            adminOnly: true,
            color: "text-blue-600",
          };

          // Do NOT inject a new Danh mục group - use the existing one from DB
          // (which is already inside Quản trị section)

          if (utilityGroupIndex !== -1) {
            // Add to existing group if not present
            const grp = transformedMenu[utilityGroupIndex];
            if (
              !grp.items.some((i) => "url" in i && i.url === "/mobile-ticket")
            ) {
              grp.items.push(mobileScanItem);
            }
            if (
              !grp.items.some((i) => "url" in i && i.url === "/bulk-printing")
            ) {
              grp.items.push(bulkPrintItem);
            }
            if (
              !grp.items.some(
                (i) => "url" in i && i.url === "/warehouse-report",
              )
            ) {
              grp.items.push(warehouseReportItem);
            }
            if (!grp.items.some((i) => "url" in i && i.url === "/vault")) {
              grp.items.push(credentialVaultItem);
            }
            if (
              !grp.items.some(
                (i) => "url" in i && i.url === "/purchase-requests",
              )
            ) {
              grp.items.push(purchaseRequestItem);
            }
            if (!grp.items.some((i) => "url" in i && i.url === "/budget")) {
              grp.items.push(budgetItem);
            }
            if (
              !grp.items.some(
                (i) => "url" in i && i.url === "/license-management",
              )
            ) {
              grp.items.push(licenseManagementItem);
            }
            if (
              !grp.items.some((i) => "url" in i && i.url === "/sale-orders")
            ) {
              grp.items.push(saleOrderItem);
            }
            if (
              !grp.items.some(
                (i) => "url" in i && i.url === "/misa-master-data",
              )
            ) {
              grp.items.push(misaMasterDataItem);
            }
            if (!grp.items.some((i) => "url" in i && i.url === "/bod-report")) {
              grp.items.push(bodReportItem);
            }
            if (!grp.items.some((i) => "url" in i && i.url === "/surveys")) {
              grp.items.push(surveyItem);
            }
          } else {
            // Create group if missing
            transformedMenu.push({
              group: "Tiện ích",
              collapsible: true,
              defaultCollapsed: false,
              items: [
                mobileScanItem,
                bulkPrintItem,
                warehouseReportItem,
                credentialVaultItem,
                licenseManagementItem,
                saleOrderItem,
                misaMasterDataItem,
                bodReportItem,
                surveyItem,
              ],
            });
          }

          setMenuConfig(
            transformedMenu.map((group) => ({
              ...group,
              items: group.items
                .map((item) => {
                  // Keep existing override just in case
                  if ("url" in item && item.url === "/mobile-scanner") {
                    return {
                      ...item,
                      title: "Phiếu Kiểm Kê (Mobile)",
                      url: "/mobile-ticket",
                      description: "Quản lý phiếu & Quét QR",
                      adminOnly: false,
                      // requirePermission removed to allow access while DB permissions are fixed
                    };
                  }
                  return item;
                })
                .filter((item) => {
                  // aggressive filter to remove Master Data from Utilities
                  if (group.group === "Tiện ích") {
                    const url = "url" in item ? item.url : "";
                    const title = "title" in item ? item.title : "";

                    if (url && url === "/master-data") return false;
                    if (title && title === "Master Data") return false;
                  }
                  return true;
                }),
            })),
          );
        }

        setIsLoadingMenu(false);
      } catch (err) {
        console.error("Error loading menu:", err);
        setIsLoadingMenu(false);
      }
    };

    loadMenu();
  }, [profile?.id]);

  // Collapsed state for groups and subgroups
  const [collapsedState, setCollapsedState] = useState<Record<string, boolean>>(
    () => {
      // Initialize from localStorage
      const saved = localStorage.getItem("sidebar-collapsed-state");
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch {
          return {};
        }
      }
      return {};
    },
  );

  // Initialize collapsed state from menuConfig after it's loaded
  useEffect(() => {
    if (menuConfig.length > 0 && Object.keys(collapsedState).length === 0) {
      const initialState: Record<string, boolean> = {};
      menuConfig.forEach((group) => {
        if (group.collapsible) {
          initialState[group.group] = group.defaultCollapsed ?? false;
        }
        group.items.forEach((item) => {
          if ("subgroup" in item && item.collapsible) {
            const key = `${group.group}::${item.subgroup} `;
            initialState[key] = item.defaultCollapsed ?? false;
          }
        });
      });
      setCollapsedState(initialState);
    }
  }, [menuConfig]);

  // Save to localStorage whenever collapsed state changes
  useEffect(() => {
    localStorage.setItem(
      "sidebar-collapsed-state",
      JSON.stringify(collapsedState),
    );
  }, [collapsedState]);

  // Toggle group or subgroup
  const toggleCollapsed = (key: string) => {
    setCollapsedState((prev) => ({
      ...prev,
      [key]: !prev[key],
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
        title: t("common.logoutSuccess"),
        description: t("common.logoutSuccessDesc"),
      });
    } catch (error) {
      toast({
        title: t("common.logoutError"),
        description: t("common.logoutErrorDesc"),
        variant: "destructive",
      });
    }
  };

  const isActive = (url: string) => {
    // More precise matching to avoid multiple highlights
    if (url === "/") {
      return (
        currentPath === "/" ||
        (currentPath.startsWith("/?") &&
          currentPath.split("?")[1] === searchParams.toString())
      );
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

  // Helper to check permission for an item
  const checkPermission = (item: MenuItem): boolean => {
    // 1. Admin restricted?
    if (item.adminOnly) {
      if (
        profile?.role_code !== "super_admin" &&
        profile?.role_code !== "hr_admin"
      )
        return false;
    }

    // 2. Resource-based permission?
    if (item.requirePermission) {
      const { resource, action } = item.requirePermission;
      const actionName = action || "view";

      // Use the generic check method for all resources
      // This ensures that if it's not explicitly handled, it respects DB permissions
      if (!can.check(`${resource}.${actionName}`)) return false;
    }

    // 3. Custom check function?
    if (item.customCheck) {
      if (!item.customCheck(can, permissions)) return false;
    }

    return true;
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
            : "text-gray-700 hover:bg-gray-100 hover:text-gray-900",
        );
      }}
    >
      <div className={cn("flex-shrink-0", item.color)}>
        <item.icon className="h-5 w-5" />
      </div>

      {isExpanded || isMobileMenuOpen ? (
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between">
            <span className="truncate">
              {t(`sidebar.menu.${item.title}`, item.title)}
            </span>
            {item.badge && (
              <Badge variant="secondary" className="ml-2 text-xs">
                {item.badge}
              </Badge>
            )}
          </div>
          <p className="text-xs text-gray-500 truncate">
            {t(`sidebar.description.${item.title}`, item.description)}
          </p>
        </div>
      ) : (
        <div className="absolute left-full ml-2 px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-50">
          {t(`sidebar.menu.${item.title}`, item.title)}
        </div>
      )}
    </NavLink>
  );

  // Render a subgroup
  const renderSubgroup = (
    subgroup: MenuSubgroup,
    groupName: string,
    subgroupIndex: number,
  ) => {
    const subgroupKey = `${groupName}::${subgroup.subgroup} `;
    const isCollapsed = collapsedState[subgroupKey] ?? false;
    // No filtering needed - RPC already filtered menu items based on permissions

    if (subgroup.items.length === 0) return null;

    return (
      <div key={subgroupIndex} className="mb-2">
        {/* Subgroup header */}
        {subgroup.collapsible && (isExpanded || isMobileMenuOpen) && (
          <button
            onClick={() => toggleCollapsed(subgroupKey)}
            className="w-full flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-gray-500 hover:bg-gray-100 rounded transition-colors"
          >
            {isCollapsed ? (
              <ChevronRight className="h-3 w-3" />
            ) : (
              <ChevronDown className="h-3 w-3" />
            )}
            <span>
              {t(`sidebar.menu.${subgroup.subgroup}`, subgroup.subgroup)}
            </span>
          </button>
        )}

        {/* Subgroup items */}
        {!isCollapsed && (
          <div
            className={cn(
              "space-y-1",
              subgroup.collapsible && (isExpanded || isMobileMenuOpen)
                ? "ml-4 mt-1"
                : "",
            )}
          >
            {subgroup.items.map((item, itemIndex) =>
              renderMenuItem(item, itemIndex),
            )}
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
          "fixed left-0 top-0 h-[100dvh] bg-white border-r border-gray-200 transition-all duration-300 z-[100] flex flex-col",
          sidebarPin === "Floating"
            ? "shadow-2xl border-r border-slate-200/50"
            : "shadow-lg",
          // Desktop behavior
          "hidden lg:flex",
          isExpanded ? "lg:w-72" : "lg:w-16",
          // Mobile behavior
          isMobileMenuOpen ? "flex w-72" : "hidden lg:flex",
        )}
        role="navigation"
        aria-label="Main navigation"
        tabIndex={0}
        onMouseEnter={() => {
          // Only auto-expand on desktop
          // Disable if any dialog is open to prevent flickering (important for full-screen forms)
          const isDialogOpen = !!document.querySelector('[role="dialog"]');
          const isFullScreenOpen = !!document.querySelector(
            '[data-layout="full-screen"]',
          );

          if (
            window.innerWidth >= 1024 &&
            !isExpanded &&
            !isDialogOpen &&
            !isFullScreenOpen &&
            !isDropdownOpen
          ) {
            setIsExpanded(true);
            onToggle?.(true);
          }
        }}
        onMouseLeave={() => {
          // Only auto-collapse on desktop
          // Disable if any dialog is open to prevent flickering
          const isDialogOpen = !!document.querySelector('[role="dialog"]');
          const isFullScreenOpen = !!document.querySelector(
            '[data-layout="full-screen"]',
          );

          if (
            window.innerWidth >= 1024 &&
            !isDialogOpen &&
            !isFullScreenOpen &&
            !isDropdownOpen
          ) {
            setIsExpanded(false);
            onToggle?.(false);
          }
        }}
        onFocus={() => {
          // Auto-expand on focus for keyboard users
          if (window.innerWidth >= 1024 && !isExpanded && !isDropdownOpen) {
            setIsExpanded(true);
            onToggle?.(true);
          }
        }}
        onBlur={(e) => {
          // Only collapse if focus is moving outside the sidebar
          if (
            window.innerWidth >= 1024 &&
            !e.currentTarget.contains(e.relatedTarget) &&
            !isDropdownOpen
          ) {
            setIsExpanded(false);
            onToggle?.(false);
          }
        }}
        onKeyDown={(e) => {
          // Allow keyboard navigation
          if (e.key === "Enter" || e.key === " ") {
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
            {isExpanded ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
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
                <h1 className="font-bold text-sm text-gray-800">
                  {APP_INFO.SHORT_NAME}
                </h1>
                <p className="text-xs text-gray-500">Kiên Thành Tín</p>
              </div>
            </div>
          )}
        </div>

        {/* Navigation */}
        <div className="flex-1 overflow-y-auto py-2 min-h-0">
          {isLoadingMenu ? (
            <div className="flex items-center justify-center h-32">
              <div className="animate-pulse text-gray-500 text-sm">
                {t("common.loadingMenu")}
              </div>
            </div>
          ) : (
            <>
              {menuConfig.map((group, groupIndex) => {
                // Check if the group has ANY visible items after permission checks
                const hasVisibleItems = group.items.some((item) => {
                  if ("subgroup" in item) {
                    return item.items.some((subItem) =>
                      checkPermission(subItem),
                    );
                  }
                  return checkPermission(item);
                });

                if (!hasVisibleItems) return null;

                const groupKey = group.group;
                const isGroupCollapsed = group.collapsible
                  ? (collapsedState[groupKey] ?? false)
                  : false;

                return (
                  <div key={groupIndex} className="mb-4">
                    {/* Group header */}
                    <div className="px-4 py-2">
                      {group.collapsible && (isExpanded || isMobileMenuOpen) ? (
                        <button
                          onClick={() => toggleCollapsed(groupKey)}
                          className="w-full flex items-center gap-2 text-sm font-semibold text-gray-600 tracking-wide hover:text-gray-700 transition-colors"
                        >
                          {isGroupCollapsed ? (
                            <ChevronRight className="h-3 w-3" />
                          ) : (
                            <ChevronDown className="h-3 w-3" />
                          )}
                          <span>
                            {t(`sidebar.groups.${group.group}`, group.group)}
                          </span>
                        </button>
                      ) : (
                        <>
                          <h3
                            className={cn(
                              "text-sm font-semibold text-gray-600 tracking-wide",
                              isExpanded || isMobileMenuOpen
                                ? "block"
                                : "sr-only",
                            )}
                          >
                            {t(`sidebar.groups.${group.group}`, group.group)}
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
                        {group.items.map((item, itemIndex) => {
                          if ("subgroup" in item) {
                            // Subgroups might need filtering internally too if we want to be strict
                            // But usually RPC handles them. For client-injected, let's just render.
                            return renderSubgroup(item, group.group, itemIndex);
                          } else {
                            // Render regular menu item
                            if (!checkPermission(item)) return null;
                            return renderMenuItem(item, itemIndex);
                          }
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </>
          )}
        </div>

        {/* User section */}
        {/* User section with Dropdown */}
        <div className="border-t border-gray-100 p-3">
          <DropdownMenu onOpenChange={setIsDropdownOpen}>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                className={cn(
                  "w-full p-2 h-auto hover:bg-gray-100 flex items-center gap-3",
                  isExpanded || isMobileMenuOpen
                    ? "justify-start"
                    : "justify-center",
                )}
              >
                <div className="w-8 h-8 bg-gradient-to-r from-red-500 to-red-600 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                  {profile?.full_name?.charAt(0) || "U"}
                </div>

                {(isExpanded || isMobileMenuOpen) && (
                  <div className="flex-1 min-w-0 text-left">
                    <p className="text-sm font-medium truncate text-gray-700">
                      {profile?.full_name || "Người dùng"}
                    </p>
                    <p className="text-xs text-gray-500 truncate">
                      {profile?.role_code === "super_admin"
                        ? "👑 Super Admin"
                        : profile?.role_code === "hr_admin"
                          ? "🛡️ HR Admin"
                          : profile?.role_code === "hr_manager"
                            ? "👨‍💼 HR Manager"
                            : profile?.role_code === "hr_staff"
                              ? "👥 HR Staff"
                              : "👀 Viewer"}
                    </p>
                  </div>
                )}

                {(isExpanded || isMobileMenuOpen) && (
                  <MoreVertical className="h-4 w-4 text-gray-400" />
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align={isExpanded ? "start" : "center"}
              className={cn(
                "w-56 mb-2 z-[200]",
                !allowPointerEvents && "pointer-events-none",
              )}
              side={isMobileMenuOpen ? "top" : "right"}
              sideOffset={10}
            >
              <DropdownMenuLabel>{t("common.account")}</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="cursor-pointer"
                onClick={() => navigate("/profile")}
              >
                <CircleUser className="mr-2 h-4 w-4" />
                <span>{t("common.profile")}</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                className="cursor-pointer"
                onClick={() => navigate("/settings")}
              >
                <Settings className="mr-2 h-4 w-4" />
                <span>{t("common.settings")}</span>
              </DropdownMenuItem>
              <ChangePasswordDialog
                userId={profile?.id || ""}
                userEmail={profile?.email || ""}
                userName={profile?.full_name || ""}
                trigger={
                  <DropdownMenuItem
                    className="cursor-pointer"
                    onSelect={(e) => e.preventDefault()}
                  >
                    <Key className="mr-2 h-4 w-4" />
                    <span>{t("common.changePassword")}</span>
                  </DropdownMenuItem>
                }
              />
              <DropdownMenuSeparator />
              <DropdownMenuLabel>{t("common.language")}</DropdownMenuLabel>
              <DropdownMenuItem
                className={cn(
                  "cursor-pointer flex items-center justify-between",
                  i18n.language === "vi" && "bg-slate-50 font-bold",
                )}
                onClick={() => changeLanguage("vi")}
              >
                <span>🇻🇳 Tiếng Việt</span>
                {i18n.language === "vi" && (
                  <span className="text-xs text-blue-600">✓</span>
                )}
              </DropdownMenuItem>
              <DropdownMenuItem
                className={cn(
                  "cursor-pointer flex items-center justify-between",
                  i18n.language === "en" && "bg-slate-50 font-bold",
                )}
                onClick={() => changeLanguage("en")}
              >
                <span>🇬🇧 English</span>
                {i18n.language === "en" && (
                  <span className="text-xs text-blue-600">✓</span>
                )}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="cursor-pointer text-red-600 focus:text-red-700 focus:bg-red-50"
                onClick={() => setShowLogoutConfirm(true)}
              >
                <LogOut className="mr-2 h-4 w-4" />
                <span>{t("common.logout")}</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <AlertDialog open={showLogoutConfirm} onOpenChange={setShowLogoutConfirm}>
        <AlertDialogContent className="z-[250]">
          <AlertDialogHeader>
            <AlertDialogTitle>{t("common.confirmLogout")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("common.confirmLogoutDesc")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleSignOut}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {t("common.logout")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
