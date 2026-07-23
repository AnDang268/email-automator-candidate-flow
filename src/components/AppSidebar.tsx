import { NavLink } from "react-router-dom";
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
import { Home, Users, LogOut, Shield, Vote, Database } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { usePermissions } from "@/hooks/usePermissions";
import { APP_INFO } from "@/config/constants";

const menuItems = [
  {
    title: "Trang chủ",
    url: "/",
    icon: Home,
    permissionCheck: "always",
  },
  {
    title: "Hệ thống Voting",
    url: "/voting",
    icon: Vote,
    permissionCheck: "canViewVoteShow",
  },
  {
    title: "Quản lý người dùng",
    url: "/users",
    icon: Users,
    permissionCheck: "viewUsers",
  },
  {
    title: "Quản lý người dùng",
    url: "/users",
    icon: Users,
    permissionCheck: "viewUsers",
  },
];

export function AppSidebar() {
  const { state } = useSidebar();
  const { profile, signOut } = useAuth();
  const { can } = usePermissions();
  const { toast } = useToast();

  const isCollapsed = state === "collapsed";

  const handleSignOut = async () => {
    await signOut();
    toast({
      title: "Đăng xuất thành công",
      description: "Bạn đã đăng xuất khỏi hệ thống",
    });
  };

  // Filter menu items based on actual user permissions
  const visibleMenuItems = menuItems.filter((item) => {
    const check = item.permissionCheck;

    if (check === "always") return true;

    const permissionMap: Record<string, () => boolean> = {
      viewCandidates: can.viewCandidates,
      viewUsers: can.viewUsers,
      viewMasterData: can.viewMasterData,
      canViewVoteShow: can.canViewVoteShow,
      canManageVoteShow: can.canManageVoteShow,
      accessAdminFeatures: can.accessAdminFeatures,
    };

    const checkFn = permissionMap[check];
    return checkFn ? checkFn() : true;
  });

  const getNavClass = ({ isActive }: { isActive: boolean }) =>
    isActive
      ? "bg-accent text-accent-foreground font-medium"
      : "hover:bg-accent/50";

  return (
    <Sidebar className={isCollapsed ? "w-14" : "w-60"} collapsible="icon">
      <SidebarContent>
        {/* Logo Section */}
        <div className="p-4 border-b bg-gradient-to-r from-primary/5 to-accent/5">
          {!isCollapsed ? (
            <div className="flex items-center space-x-3">
              <img
                src="/logo-ktt-do.png"
                alt="Kiên Thành Tín Logo"
                className="h-8 w-auto"
              />
              <span className="font-semibold text-lg text-primary">
                {APP_INFO.SHORT_NAME}
              </span>
            </div>
          ) : (
            <img
              src="/logo-ktt-do.png"
              alt="KTT Logo"
              className="h-8 w-auto mx-auto"
            />
          )}
        </div>

        {/* Navigation Menu */}
        <SidebarGroup>
          <SidebarGroupLabel className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
            Menu chính
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {visibleMenuItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild>
                    <NavLink to={item.url} end className={getNavClass}>
                      <item.icon className="h-4 w-4" />
                      {!isCollapsed && <span>{item.title}</span>}
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* User Info and Logout */}
        <div className="mt-auto p-4 border-t bg-gradient-to-r from-secondary/30 to-accent/10">
          {!isCollapsed && (
            <div className="mb-3 p-3 rounded-lg bg-white/50 backdrop-blur-sm">
              <p className="text-sm font-semibold text-foreground">
                {profile?.full_name || "Người dùng"}
              </p>
              <p className="text-xs font-medium text-primary">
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
          <Button
            variant="ghost"
            size={isCollapsed ? "icon" : "sm"}
            onClick={handleSignOut}
            className="w-full justify-start"
          >
            <LogOut className="h-4 w-4" />
            {!isCollapsed && <span className="ml-2">Đăng xuất</span>}
          </Button>
        </div>
      </SidebarContent>
    </Sidebar>
  );
}
