import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { usePermissions } from "@/hooks/usePermissions";
import {
  Users, Box, Book, Vote, Calendar, Printer, Settings,
  Monitor, FileText, Search, Bell, Grid, User, LogOut
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/useAuth";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";

const PortalCard = ({
  icon: Icon,
  label,
  description,
  colorClass,
  onClick,
  count
}: {
  icon: any,
  label: string,
  description?: string,
  colorClass: string,
  onClick: () => void,
  count?: number
}) => (
  <div
    onClick={onClick}
    className="group relative flex flex-col p-6 bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300 cursor-pointer overflow-hidden"
  >
    <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 ${colorClass} bg-opacity-10 transition-colors`}>
      <Icon className={`w-6 h-6 ${colorClass.replace('bg-', 'text-')}`} strokeWidth={1.5} />
    </div>

    <div className="flex-1">
      <h3 className="font-semibold text-slate-900 text-lg mb-1 group-hover:text-blue-600 transition-colors">
        {label}
      </h3>
      {description && (
        <p className="text-slate-500 text-sm line-clamp-2">
          {description}
        </p>
      )}
    </div>

    {count && (
      <span className="absolute top-4 right-4 bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full shadow-sm animate-pulse">
        {count}
      </span>
    )}

    <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-transparent to-slate-50 opacity-0 group-hover:opacity-100 transition-opacity rounded-bl-[100px] pointer-events-none" />
  </div>
);

const Dashboard = () => {
  const navigate = useNavigate();
  const { can } = usePermissions();
  const { user, profile, signOut } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');

  // Define available apps with updated colors and descriptions
  const apps = [
    {
      id: 'hr',
      label: 'Nhân sự (HR)',
      description: 'Quản lý hồ sơ, tuyển dụng và đánh giá nhân sự',
      icon: Users,
      colorClass: 'bg-blue-500', // Will be used as bg-opacity-10 and text-color
      path: '/hr',
      visible: can.viewCandidates()
    },
    {
      id: 'warehouse',
      label: 'Kho hàng',
      description: 'Quản lý xuất nhập kho, kiểm kê và báo cáo',
      icon: Box,
      colorClass: 'bg-indigo-500',
      path: '/mobile-ticket',
      visible: can.check('mobile_scanner.view')
    },
    {
      id: 'wiki',
      label: 'Tri thức (Wiki)',
      description: 'Tài liệu, quy trình và hướng dẫn nội bộ',
      icon: Book,
      colorClass: 'bg-orange-500',
      path: '/wiki',
      visible: true // Wiki is public for all logged in users
    },
    {
      id: 'voting',
      label: 'Bình chọn',
      description: 'Hệ thống bình chọn và đánh giá trực tuyến',
      icon: Vote,
      colorClass: 'bg-purple-500',
      path: '/voting',
      visible: can.check('voting.view') || can.check('evaluation.view')
    },
    {
      id: 'calendar',
      label: 'Lịch biểu',
      description: 'Lịch làm việc, sự kiện và phòng họp',
      icon: Calendar,
      colorClass: 'bg-green-500',
      path: '/calendar',
      visible: can.check('calendar.view')
    },
    {
      id: 'print',
      label: 'In QR',
      description: 'In tem nhãn QR code cho sản phẩm',
      icon: Printer,
      colorClass: 'bg-cyan-500',
      path: '/bulk-printing',
      visible: can.check('bulk_printing.view') || profile?.role_code === 'print_staff'
    },
    {
      id: 'assets',
      label: 'Tài sản',
      description: 'Quản lý tài sản, thiết bị và cấp phát',
      icon: Monitor,
      colorClass: 'bg-slate-500',
      path: '/assets',
      visible: can.check('assets.view')
    },
    {
      id: 'report',
      label: 'Báo cáo kho',
      description: 'Tổng hợp báo cáo tồn kho và biến động',
      icon: FileText,
      colorClass: 'bg-teal-500',
      path: '/warehouse-check-report',
      visible: can.check('mobile_scanner.view')
    },
    {
      id: 'admin',
      label: 'Hệ thống',
      description: 'Cấu hình hệ thống và phân quyền người dùng',
      icon: Settings,
      colorClass: 'bg-slate-700',
      path: '/system-admin',
      visible: can.accessAdminFeatures()
    }
  ];

  const visibleApps = apps.filter(app => {
    const matchesSearch = app.label.toLowerCase().includes(searchTerm.toLowerCase()) ||
      app.description.toLowerCase().includes(searchTerm.toLowerCase());
    return app.visible && matchesSearch;
  });

  return (
    <div className="min-h-screen w-full bg-slate-50 font-sans text-slate-900">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full bg-white border-b border-slate-200">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center shadow-sm">
              <Grid className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-lg tracking-tight text-slate-900">HR PORTAL</span>
          </div>

          <div className="hidden md:flex items-center flex-1 max-w-md mx-8">
            <div className="relative w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                placeholder="Tìm kiếm chức năng..."
                className="w-full bg-slate-100 border-transparent focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 pl-9 transition-all text-sm rounded-lg"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>

          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" className="text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-full">
              <Bell className="w-5 h-5" />
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <div className="flex items-center gap-3 pl-4 border-l border-slate-200 cursor-pointer hover:opacity-80 transition-opacity">
                  <div className="text-right hidden md:block">
                    <p className="text-sm font-semibold text-slate-900 leading-none">
                      {profile?.full_name || user?.email?.split('@')[0]}
                    </p>
                    <p className="text-xs text-slate-500 mt-1 uppercase tracking-wide">
                      {profile?.role || 'User'}
                    </p>
                  </div>
                  <div className="w-9 h-9 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold border border-blue-200">
                    {profile?.full_name?.[0] || user?.email?.[0]?.toUpperCase() || 'U'}
                  </div>
                </div>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>Tài khoản của tôi</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => navigate('/profile')}>
                  <User className="mr-2 h-4 w-4" />
                  <span>Hồ sơ cá nhân</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate('/settings')}>
                  <Settings className="mr-2 h-4 w-4" />
                  <span>Cài đặt</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => signOut()} className="text-red-600 focus:text-red-600 focus:bg-red-50">
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Đăng xuất</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-12">
        <div className="max-w-6xl mx-auto">
          <div className="mb-10">
            <h1 className="text-3xl font-bold text-slate-900 mb-3 tracking-tight">
              Xin chào, {profile?.full_name || 'User'}! 👋
            </h1>
            <p className="text-slate-500 text-lg">
              Chào mừng trở lại. Chọn ứng dụng để bắt đầu làm việc hôm nay.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {visibleApps.map(app => (
              <PortalCard
                key={app.id}
                icon={app.icon}
                label={app.label}
                description={app.description}
                colorClass={app.colorClass}
                onClick={() => navigate(app.path)}
              />
            ))}
            {visibleApps.length === 0 && (
              <div className="col-span-full text-center py-12">
                <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Search className="w-8 h-8 text-slate-400" />
                </div>
                <h3 className="text-lg font-medium text-slate-900">Không tìm thấy ứng dụng</h3>
                <p className="text-slate-500">Thử tìm kiếm với từ khóa khác</p>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="py-8 text-center text-slate-400 text-sm">
        <p>&copy; {new Date().getFullYear()} Email Automator System. All rights reserved.</p>
      </footer>
    </div>
  );
};

export default Dashboard;