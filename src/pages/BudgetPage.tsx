import { useEffect, useState } from "react";
import { BudgetManager } from "@/components/BudgetManager";
import ITSummaryReport from "@/pages/ITSummaryReport";
import { PageHeader } from "@/components/ui/responsive-layout";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Wallet, BarChart3 } from "lucide-react";
import { cn } from "@/lib/utils";

const BudgetPage = () => {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get("tab") || "budget";

  // Apply Theme Configuration for dynamic radius/color
  const [themeConfig, setThemeConfig] = useState<any>(() => {
    try {
      const stored = localStorage.getItem("bod-report-theme-config");
      return stored
        ? JSON.parse(stored)
        : { borderRadius: "Mặc định", primaryColor: "Đỏ Kiên Thành Tín" };
    } catch {
      return { borderRadius: "Mặc định", primaryColor: "Đỏ Kiên Thành Tín" };
    }
  });

  useEffect(() => {
    const handleThemeChange = (e: Event) => {
      const customEvent = e as CustomEvent;
      if (customEvent.detail) {
        setThemeConfig(customEvent.detail);
      }
    };
    window.addEventListener("bod-theme-changed", handleThemeChange);
    return () =>
      window.removeEventListener("bod-theme-changed", handleThemeChange);
  }, []);

  const radii: Record<string, string> = {
    "Sắc cạnh": "0px",
    "Hơi bo": "6px",
    "Mặc định": "12px",
    "Bo nhiều": "24px",
  };

  const colors: Record<string, { primary: string }> = {
    "Đỏ Kiên Thành Tín": { primary: "0 100% 31%" },
    "Xám tối giản": { primary: "215 25% 27%" },
    "Xanh lam": { primary: "220 79% 15%" },
    "Xanh lục bảo": { primary: "161 94% 20%" },
    "Xanh chàm": { primary: "243 75% 30%" },
  };

  const themeRadius = radii[themeConfig.borderRadius] || radii["Mặc định"];
  const colorScheme =
    colors[themeConfig.primaryColor] || colors["Đỏ Kiên Thành Tín"];

  return (
    <div
      className="page-container bod-report-theme-root flex flex-col h-screen overflow-hidden bg-slate-50/30"
      style={
        {
          "--theme-border-radius": themeRadius,
          "--radius": themeRadius,
          "--primary": colorScheme.primary,
          "--ring": colorScheme.primary,
        } as React.CSSProperties
      }
    >
      <div className="page-header-wrapper sticky top-0 z-[50] bg-background shadow-sm border-b flex-shrink-0">
        <PageHeader
          title={
            activeTab === "budget"
              ? t("sidebar.menu.Ngân sách IT") || "IT Budget"
              : t("reports.itTitle") || "Báo cáo Tổng hợp IT"
          }
          description={
            activeTab === "budget"
              ? t("sidebar.description.Ngân sách IT") ||
                "Manage and track IT budgets"
              : t("reports.itDesc") || "Overview of assets, devices, software"
          }
          breadcrumbs={[
            { label: t("sidebar.menu.Dashboard") || "Dashboard", href: "/" },
            {
              label: t("sidebar.menu.Ngân sách IT") || "Budget",
              href: "/budget",
            },
          ]}
          actions={
            <Tabs
              value={activeTab}
              onValueChange={(value) =>
                setSearchParams(value === "budget" ? {} : { tab: value })
              }
              className="w-[360px]"
            >
              <TabsList className="grid w-full grid-cols-2 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200/50">
                <TabsTrigger
                  value="budget"
                  className="flex items-center justify-center gap-2 text-xs font-semibold cursor-pointer"
                >
                  <Wallet className="w-3.5 h-3.5" />
                  {t("sidebar.menu.Ngân sách IT") || "Ngân sách IT"}
                </TabsTrigger>
                <TabsTrigger
                  value="report"
                  className="flex items-center justify-center gap-2 text-xs font-semibold cursor-pointer"
                >
                  <BarChart3 className="w-3.5 h-3.5" />
                  {t("reports.itTitleShort") || "Báo cáo IT"}
                </TabsTrigger>
              </TabsList>
            </Tabs>
          }
        />
      </div>

      <div
        className={cn(
          "page-body flex-1 flex flex-col overflow-hidden w-full",
          activeTab === "budget" ? "p-6 overflow-y-auto" : "p-0",
        )}
      >
        <div
          className={cn(
            "animate-in fade-in duration-300 flex flex-col w-full flex-1",
            activeTab === "budget"
              ? "w-full"
              : "flex-1 h-full w-full",
          )}
        >
          {activeTab === "budget" ? (
            <BudgetManager />
          ) : (
            <ITSummaryReport hideHeader={true} />
          )}
        </div>
      </div>
    </div>
  );
};

export default BudgetPage;
