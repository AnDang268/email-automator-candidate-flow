import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { usePermissions } from "@/hooks/usePermissions";
import {
  Users,
  Box,
  Book,
  Vote,
  Calendar,
  Printer,
  Settings,
  Monitor,
  FileText,
  Search,
  Bell,
  Grid,
  User,
  LogOut,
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
import { useTranslation } from "react-i18next";
import { APP_INFO } from "@/config/constants";

const PortalCard = ({
  icon: Icon,
  label,
  description,
  colorClass,
  onClick,
  count,
}: {
  icon: any;
  label: string;
  description?: string;
  colorClass: string;
  onClick: () => void;
  count?: number;
}) => (
  <div
    onClick={onClick}
    className="group relative flex flex-col p-6 bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300 cursor-pointer overflow-hidden"
  >
    <div
      className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 ${colorClass} bg-opacity-10 transition-colors`}
    >
      <Icon
        className={`w-6 h-6 ${colorClass.replace("bg-", "text-")}`}
        strokeWidth={1.5}
      />
    </div>

    <div className="flex-1">
      <h3 className="font-semibold text-slate-900 text-lg mb-1 group-hover:text-primary transition-colors">
        {label}
      </h3>
      {description && (
        <p className="text-slate-500 text-sm line-clamp-2">{description}</p>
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
  const [searchTerm, setSearchTerm] = useState("");
  const { t } = useTranslation();

  // Define available apps with updated colors and descriptions
  const apps = [
    {
      id: "hr",
      label: t("dashboard.apps.hr"),
      description: t("dashboard.apps.hrDesc"),
      icon: Users,
      colorClass: "bg-blue-500", // Will be used as bg-opacity-10 and text-color
      path: "/hr",
      visible: can.viewCandidates(),
    },
    {
      id: "warehouse",
      label: t("dashboard.apps.warehouse"),
      description: t("dashboard.apps.warehouseDesc"),
      icon: Box,
      colorClass: "bg-indigo-500",
      path: "/mobile-ticket",
      visible: can.check("mobile_scanner.view"),
    },
    {
      id: "wiki",
      label: t("dashboard.apps.wiki"),
      description: t("dashboard.apps.wikiDesc"),
      icon: Book,
      colorClass: "bg-orange-500",
      path: "/wiki",
      visible: true, // Wiki is public for all logged in users
    },
    {
      id: "voting",
      label: t("dashboard.apps.voting"),
      description: t("dashboard.apps.votingDesc"),
      icon: Vote,
      colorClass: "bg-purple-500",
      path: "/voting",
      visible: can.check("voting.view") || can.check("evaluation.view"),
    },
    {
      id: "calendar",
      label: t("dashboard.apps.calendar"),
      description: t("dashboard.apps.calendarDesc"),
      icon: Calendar,
      colorClass: "bg-green-500",
      path: "/calendar",
      visible: can.check("calendar.view"),
    },
    {
      id: "print",
      label: t("dashboard.apps.print"),
      description: t("dashboard.apps.printDesc"),
      icon: Printer,
      colorClass: "bg-cyan-500",
      path: "/bulk-printing",
      visible:
        can.check("bulk_printing.view") || profile?.role_code === "print_staff",
    },
    {
      id: "assets",
      label: t("dashboard.apps.assets"),
      description: t("dashboard.apps.assetsDesc"),
      icon: Monitor,
      colorClass: "bg-slate-500",
      path: "/assets",
      visible: can.check("assets.view"),
    },
    {
      id: "report",
      label: t("dashboard.apps.report"),
      description: t("dashboard.apps.reportDesc"),
      icon: FileText,
      colorClass: "bg-teal-500",
      path: "/warehouse-check-report",
      visible: can.check("mobile_scanner.view"),
    },
    {
      id: "admin",
      label: t("dashboard.apps.admin"),
      description: t("dashboard.apps.adminDesc"),
      icon: Settings,
      colorClass: "bg-slate-700",
      path: "/system-admin",
      visible: can.accessAdminFeatures(),
    },
  ];

  const visibleApps = apps.filter((app) => {
    const matchesSearch =
      app.label.toLowerCase().includes(searchTerm.toLowerCase()) ||
      app.description.toLowerCase().includes(searchTerm.toLowerCase());
    return app.visible && matchesSearch;
  });

  return (
    <div className="min-h-screen w-full bg-slate-50 font-sans text-slate-900 bod-report-theme-root">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full bg-white border-b border-slate-200">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center shadow-sm">
              <Grid className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-lg tracking-tight text-slate-900">
              {APP_INFO.SHORT_NAME_UPPER}
            </span>
          </div>

          <div className="hidden md:flex items-center flex-1 max-w-md mx-8">
            <div className="relative w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                placeholder={t("dashboard.searchPlaceholder")}
                className="w-full bg-slate-100 border-transparent focus:bg-white focus:border-primary focus:ring-2 focus:ring-primary/20 pl-9 transition-all text-sm rounded-lg"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>

          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              className="text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-full"
            >
              <Bell className="w-5 h-5" />
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <div className="flex items-center gap-3 pl-4 border-l border-slate-200 cursor-pointer hover:opacity-80 transition-opacity">
                  <div className="text-right hidden md:block">
                    <p className="text-sm font-semibold text-slate-900 leading-none">
                      {profile?.full_name || user?.email?.split("@")[0]}
                    </p>
                    <p className="text-xs text-slate-500 mt-1 uppercase tracking-wide">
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
                  <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold border border-primary/20">
                    {profile?.full_name?.[0] ||
                      user?.email?.[0]?.toUpperCase() ||
                      "U"}
                  </div>
                </div>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>
                  {t("dashboard.myAccount")}
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => navigate("/profile")}>
                  <User className="mr-2 h-4 w-4" />
                  <span>{t("common.profile")}</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate("/settings")}>
                  <Settings className="mr-2 h-4 w-4" />
                  <span>{t("common.settings")}</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => signOut()}
                  className="text-red-600 focus:text-red-600 focus:bg-red-50"
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>{t("common.logout")}</span>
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
              {t("dashboard.welcome", { name: profile?.full_name || "User" })}
            </h1>
            <p className="text-slate-500 text-lg">
              {t("dashboard.welcomeDesc")}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {visibleApps.map((app) => (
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
                <h3 className="text-lg font-medium text-slate-900">
                  {t("dashboard.noAppFound")}
                </h3>
                <p className="text-slate-500">
                  {t("dashboard.tryDifferentKeyword")}
                </p>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="py-8 text-center text-slate-400 text-sm">
        <p>{t("common.copyright", { year: new Date().getFullYear() })}</p>
      </footer>
    </div>
  );
};

export default Dashboard;
