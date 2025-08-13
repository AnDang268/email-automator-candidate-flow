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
import { Home, Users, UserSearch, LogOut, Shield, Vote, Database } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { usePermissions } from "@/hooks/usePermissions";

const menuItems = [
  {
    title: "Trang chủ",
    url: "/",
    icon: Home,
    adminOnly: false,
  },
  {
    title: "Hệ thống Voting",
    url: "/voting",
    icon: Vote,
    adminOnly: false,
  },
  {
    title: "Quản lý người dùng",
    url: "/users",
    icon: Users,
    adminOnly: true,
  },
  {
    title: "Phân quyền",
    url: "/permissions",
    icon: Shield,
    adminOnly: true,
  },
  {
    title: "Danh mục",
    url: "/master-data",
    icon: Database,
    adminOnly: true,
  },
];

export function AppSidebar() {
  const { state } = useSidebar();
  const location = useLocation();
  const { profile, signOut } = useAuth();
  const { can } = usePermissions();
  const { toast } = useToast();
  const currentPath = location.pathname;

  const isCollapsed = state === "collapsed";

  const handleSignOut = async () => {
    await signOut();
    toast({
      title: "Đăng xuất thành công",
      description: "Bạn đã đăng xuất khỏi hệ thống",
    });
  };

  // Filter menu items based on user permissions
  const visibleMenuItems = menuItems.filter((item) => {
    if (item.adminOnly) {
      return can.accessAdminFeatures();
    }
    return true;
  });

  const isActive = (path: string) => currentPath === path;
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
                src="/lovable-uploads/574c0b7c-dfa8-4ad0-9b8f-866cde134d3e.png"
                alt="Kiên Thành Tín Logo"
                className="h-8 w-auto"
              />
              <span className="font-semibold text-lg text-primary">HR System</span>
            </div>
          ) : (
            <img
              src="/lovable-uploads/574c0b7c-dfa8-4ad0-9b8f-866cde134d3e.png"
              alt="Logo"
              className="h-8 w-auto mx-auto"
            />
          )}
        </div>

        {/* Navigation Menu */}
        <SidebarGroup>
          <SidebarGroupLabel className="text-sm font-medium text-muted-foreground uppercase tracking-wide">Menu chính</SidebarGroupLabel>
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
