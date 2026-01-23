import { useNavigate } from "react-router-dom";
import { usePermissions } from "@/hooks/usePermissions";
import {
  Users, Box, Book, Vote, Calendar, Printer, Settings,
  Monitor, FileText, Search, Bell, Grid
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/useAuth";

const PortalIcon = ({
  icon: Icon,
  label,
  color,
  onClick,
  count
}: {
  icon: any,
  label: string,
  color: string,
  onClick: () => void,
  count?: number
}) => (
  <div
    onClick={onClick}
    className="group flex flex-col items-center gap-3 cursor-pointer transition-transform hover:scale-105"
  >
    <div
      className={`w-16 h-16 md:w-20 md:h-20 rounded-[24px] flex items-center justify-center shadow-lg text-white relative ${color} transition-all group-hover:shadow-xl group-hover:brightness-110`}
    >
      <Icon className="w-8 h-8 md:w-10 md:h-10" strokeWidth={1.5} />
      {count && (
        <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full shadow-md animate-pulse">
          {count}
        </span>
      )}
      <div className="absolute bottom-2 right-2 bg-white/20 p-1 rounded-full">
        <div className="w-2 h-2 bg-green-400 rounded-full animate-ping" />
      </div>
    </div>
    <span className="text-white font-medium text-sm md:text-base text-center drop-shadow-md group-hover:text-white/90">
      {label}
    </span>
  </div>
);

const Dashboard = () => {
  const navigate = useNavigate();
  const { can } = usePermissions();
  const { user, profile } = useAuth();

  // Define available apps
  const apps = [
    {
      id: 'hr',
      label: 'Nhân sự (HR)',
      icon: Users,
      color: 'bg-gradient-to-br from-blue-500 to-blue-600',
      path: '/hr',
      visible: true // Everyone (redirects to Login if fail, but here we are logged in) - or check can.viewCandidates?
    },
    {
      id: 'warehouse',
      label: 'Kho hàng',
      icon: Box,
      color: 'bg-gradient-to-br from-indigo-500 to-indigo-600',
      path: '/mobile-ticket',
      visible: true // can.check('mobile_scanner.view') is ideal but let's allow click and let route handle
    },
    {
      id: 'wiki',
      label: 'Tri thức (Wiki)',
      icon: Book,
      color: 'bg-gradient-to-br from-orange-400 to-orange-500',
      path: '/wiki',
      visible: false // Hidden as per user request: points to old/unsuitable wiki page
    },
    {
      id: 'voting',
      label: 'Bình chọn',
      icon: Vote,
      color: 'bg-gradient-to-br from-purple-500 to-purple-600',
      path: '/voting',
      visible: true
    },
    {
      id: 'calendar',
      label: 'Lịch biểu',
      icon: Calendar,
      color: 'bg-gradient-to-br from-green-500 to-green-600',
      path: '/calendar',
      visible: true
    },
    {
      id: 'print',
      label: 'In nợ QR',
      icon: Printer,
      color: 'bg-gradient-to-br from-cyan-500 to-cyan-600',
      path: '/bulk-printing',
      visible: can.check('bulk_printing.view') || profile?.role_code === 'print_staff'
    },
    {
      id: 'assets',
      label: 'Tài sản',
      icon: Monitor,
      color: 'bg-gradient-to-br from-slate-500 to-slate-600',
      path: '/assets',
      visible: can.check('assets.view')
    },
    {
      id: 'report',
      label: 'Báo cáo kho',
      icon: FileText,
      color: 'bg-gradient-to-br from-teal-500 to-teal-600',
      path: '/warehouse-check-report',
      visible: true
    },
    {
      id: 'admin',
      label: 'Hệ thống',
      icon: Settings,
      color: 'bg-gradient-to-br from-gray-700 to-gray-800',
      path: '/system-admin',
      visible: can.accessAdminFeatures()
    }
  ];

  const visibleApps = apps.filter(app => app.visible);

  return (
    <div className="min-h-screen w-full relative overflow-hidden bg-slate-900">
      {/* Background Image - MISA Style Nature Background */}
      <div
        className="absolute inset-0 z-0 bg-cover bg-center bg-no-repeat opacity-80"
        style={{
          backgroundImage: 'url("https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?q=80&w=2070&auto=format&fit=crop")',
        }}
      />
      <div className="absolute inset-0 z-0 bg-black/30 backdrop-blur-[2px]" />

      {/* Header */}
      <div className="relative z-10 flex items-center justify-between px-6 py-4 bg-white/10 backdrop-blur-md border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 flex items-center justify-center">
            <Grid className="w-5 h-5 text-white" />
          </div>
          <span className="text-white font-bold text-xl tracking-tight">HR PORTAL</span>
        </div>

        <div className="hidden md:flex items-center gap-4 flex-1 max-w-lg mx-8">
          <div className="relative w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/60" />
            <Input
              placeholder="Tìm kiếm chức năng..."
              className="bg-white/10 border-white/20 text-white placeholder:text-white/60 pl-9 hover:bg-white/20 focus:bg-white/20 transition-all font-light"
            />
          </div>
        </div>

        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" className="text-white hover:bg-white/20 rounded-full">
            <Bell className="w-5 h-5" />
          </Button>
          <div className="flex items-center gap-2 pl-4 border-l border-white/20">
            <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold shadow-inner">
              {profile?.full_name?.[0] || user?.email?.[0]?.toUpperCase() || 'U'}
            </div>
            <span className="text-white text-sm font-medium hidden md:block">
              {profile?.full_name || user?.email?.split('@')[0]}
            </span>
          </div>
        </div>
      </div>

      {/* Main Content (Grid) */}
      <div className="relative z-10 container mx-auto px-4 py-12 md:py-20">
        <div className="mb-8 md:mb-12 text-center md:text-left">
          <h1 className="text-3xl md:text-4xl font-bold text-white mb-2 drop-shadow-lg">
            Xin chào, {profile?.full_name || 'User'}! 👋
          </h1>
          <p className="text-white/80 text-lg drop-shadow-md">
            Chọn ứng dụng để bắt đầu làm việc
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-x-6 gap-y-10 justify-items-center">
          {visibleApps.map(app => (
            <PortalIcon
              key={app.id}
              icon={app.icon}
              label={app.label}
              color={app.color}
              onClick={() => navigate(app.path)}
            />
          ))}
        </div>
      </div>

      {/* Footer / Branding */}
      <div className="absolute bottom-6 left-0 right-0 z-10 text-center">
        <p className="text-white/40 text-sm">Powered by Email Automator System</p>
      </div>
    </div>
  );
};

export default Dashboard;