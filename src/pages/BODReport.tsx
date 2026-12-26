import {
  ResponsiveContainer as RechartsContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as ChartTooltip,
} from "recharts";
import { useState, useEffect, useRef, lazy, Suspense } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { usePermissions } from "@/hooks/usePermissions";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import {
  PageHeader,
  ResponsiveContainer,
} from "@/components/ui/responsive-layout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useSidebar } from "@/components/ui/sidebar";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  FALLBACK_KPI_DEFINITIONS,
  MOCK_TASKS,
} from "@/components/bod-report/kpiConstants";
import {
  BarChart3,
  Target,
  FileText,
  History,
  Plus,
  LayoutDashboard,
  ClipboardCheck,
  AlertCircle,
  TrendingUp,
  MessageSquare,
  Users,
  Search,
  Download,
  Presentation,
  Maximize2,
  Minimize2,
  Eye,
  EyeOff,
  Sparkles,
  GripHorizontal,
  X,
  Archive,
} from "lucide-react";
import { useTranslation } from "react-i18next";

const QuarterlyDashboard = lazy(() =>
  import("@/components/bod-report/QuarterlyDashboard").then((m) => ({
    default: m.QuarterlyDashboard,
  })),
);
import { ManagerReportView } from "@/components/bod-report/ManagerReportView";
const BscInteractiveDashboard = lazy(() =>
  import("@/components/bod-report/BscInteractiveDashboard").then((m) => ({
    default: m.BscInteractiveDashboard,
  })),
);
const ActionPlanDashboard = lazy(() =>
  import("@/components/bod-report/ActionPlanDashboard").then((m) => ({
    default: m.ActionPlanDashboard,
  })),
);
import { fetchDynamicBudgetData } from "@/components/bod-report/budgetHelper";
import {
  exportMergedToPdf,
  getExportDateStr,
  exportEvidenceToZip,
} from "@/utils/reportExportHelper";
import { KpiAttachmentDialog } from "@/components/bod-report/KpiAttachmentDialog";
import {
  ThemeSettings,
  ThemeConfig,
  DEFAULT_THEME_CONFIG,
  applyThemeConfigToDOM,
  getHeroBgStyle,
} from "@/components/bod-report/ThemeSettings";
import { BscStrategyModule } from "@/components/bod-report/BscStrategyModule";
import { BscWorkflowDiagram } from "@/components/bod-report/BscWorkflowDiagram";
import { Palette } from "lucide-react";

export default function BODReport() {
  const { profile } = useAuth();
  const { can } = usePermissions();
  const [activeTab, setActiveTab] = useState(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get("tab");
      const validTabs = [
        "dashboard",
        "bsc",
        "action-plan",
        "manage",
        "history",
        "formulas",
        "theme",
      ];
      if (tabParam && validTabs.includes(tabParam)) {
        return tabParam;
      }
    } catch (e) {
      console.warn("Failed to parse URL tab parameter:", e);
    }
    return "dashboard";
  });
  const { t, i18n } = useTranslation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Theme configuration state
  const [themeConfig, setThemeConfig] = useState<ThemeConfig>(() => {
    try {
      const stored = localStorage.getItem("bod-report-theme-config");
      if (stored) {
        return { ...DEFAULT_THEME_CONFIG, ...JSON.parse(stored) };
      }
    } catch (e) {
      console.error("Failed to parse theme config:", e);
    }
    return DEFAULT_THEME_CONFIG;
  });

  // Automatically apply theme color mode (light/dark) & language on load
  useEffect(() => {
    applyThemeConfigToDOM(themeConfig);

    if (themeConfig.language) {
      i18n.changeLanguage(themeConfig.language === "English" ? "en" : "vi");
    }
  }, [themeConfig, i18n]);

  // Listen to theme change events to sync tabs instantly
  useEffect(() => {
    const handleThemeChange = (e: Event) => {
      const customEvent = e as CustomEvent<ThemeConfig>;
      if (customEvent.detail) {
        setThemeConfig(customEvent.detail);
      }
    };
    window.addEventListener("bod-theme-changed", handleThemeChange);
    return () =>
      window.removeEventListener("bod-theme-changed", handleThemeChange);
  }, []);

  // Auto-refresh timer for TV Office presentation
  useEffect(() => {
    if (!themeConfig.autoRefresh || themeConfig.autoRefresh === "Tắt") return;

    const intervalMap = {
      "5 phút": 5 * 60 * 1000,
      "15 phút": 15 * 60 * 1000,
      "30 phút": 30 * 60 * 1000,
    };

    const intervalTime = intervalMap[themeConfig.autoRefresh] || 15 * 60 * 1000;

    const interval = setInterval(() => {
      queryClient.invalidateQueries({ queryKey: ["bsc-app-config"] });
      queryClient.invalidateQueries({ queryKey: ["bsc-app-config-dashboard"] });
      queryClient.invalidateQueries({
        queryKey: ["bsc-app-config-action-plan"],
      });
      queryClient.invalidateQueries({ queryKey: ["bsc-app-config-editor"] });
      toast({
        title: "Tự động làm mới dữ liệu",
        description:
          "Tiến độ KPI và ngân sách mới nhất đã được làm mới từ máy chủ.",
        duration: 3000,
      });
    }, intervalTime);

    return () => clearInterval(interval);
  }, [themeConfig.autoRefresh, queryClient, toast]);

  const getThemeStyles = (c: ThemeConfig) => {
    const fonts: Record<string, string> = {
      "Plus Jakarta Sans": "'Plus Jakarta Sans', sans-serif",
      Inter: "'Inter', sans-serif",
      Outfit: "'Outfit', sans-serif",
      Roboto: "'Roboto', sans-serif",
      Montserrat: "'Montserrat', sans-serif",
      "System UI":
        "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    };

    const sizes: Record<string, string> = {
      "11px": "11px",
      "12px": "12px",
      "13px": "13px",
      "14px": "14px",
      "15px": "15px",
    };
    const sizeVal = parseInt(sizes[c.baseFontSize] || "13px");
    const scale = sizeVal / 13;

    const radii: Record<string, string> = {
      "Sắc cạnh": "0px",
      "Hơi bo": "4px",
      "Mặc định": "8px",
      "Bo nhiều": "16px",
    };

    const colors: Record<
      string,
      { primary: string; hover: string; gradient: string }
    > = {
      "Đỏ Kiên Thành Tín": {
        primary: "0 100% 31%",
        hover: "0 100% 38%",
        gradient: "linear-gradient(135deg, hsl(0 100% 31%), hsl(0 80% 45%))",
      },
      "Xám tối giản": {
        primary: "215 25% 27%",
        hover: "215 25% 37%",
        gradient: "linear-gradient(135deg, hsl(215 25% 27%), hsl(215 15% 45%))",
      },
      "Xanh lam": {
        primary: "220 79% 15%",
        hover: "220 79% 25%",
        gradient: "linear-gradient(135deg, hsl(220 79% 15%), hsl(210 47% 49%))",
      },
      "Xanh lục bảo": {
        primary: "161 94% 20%",
        hover: "161 94% 28%",
        gradient: "linear-gradient(135deg, hsl(161 94% 20%), hsl(160 84% 35%))",
      },
      "Xanh chàm": {
        primary: "243 75% 30%",
        hover: "243 75% 40%",
        gradient: "linear-gradient(135deg, hsl(243 75% 30%), hsl(240 60% 45%))",
      },
    };

    const densities: Record<string, string> = {
      "Siêu nén": "4px 8px",
      "Cân bằng": "8px 12px",
      "Rộng rãi": "12px 18px",
    };

    const colorScheme = colors[c.primaryColor] || colors["Xanh lam"];

    const hexToHslStr = (hex: string) => {
      if (!hex) return "0 0% 0%";
      let hStr = hex.replace("#", "");
      if (hStr.length === 3) {
        hStr = hStr
          .split("")
          .map((char) => char + char)
          .join("");
      }
      const r = parseInt(hStr.substring(0, 2), 16) || 0;
      const g = parseInt(hStr.substring(2, 4), 16) || 0;
      const b = parseInt(hStr.substring(4, 6), 16) || 0;

      const rNorm = r / 255;
      const gNorm = g / 255;
      const bNorm = b / 255;
      const max = Math.max(rNorm, gNorm, bNorm);
      const min = Math.min(rNorm, gNorm, bNorm);
      let h = 0;
      let s = 0;
      const l = (max + min) / 2;

      if (max !== min) {
        const d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        switch (max) {
          case rNorm:
            h = (gNorm - bNorm) / d + (gNorm < bNorm ? 6 : 0);
            break;
          case gNorm:
            h = (bNorm - rNorm) / d + 2;
            break;
          case bNorm:
            h = (rNorm - gNorm) / d + 4;
            break;
        }
        h /= 6;
      }
      return `${Math.round(h * 360)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
    };

    // Component mappings
    const btnRadii: Record<string, string> = {
      "Sắc cạnh": "0px",
      "Hơi bo": "4px",
      "Mặc định": radii[c.borderRadius] || radii["Mặc định"],
      "Bo nhiều": "16px",
    };

    const btnShadows: Record<string, string> = {
      "Không shadow": "none",
      "Shadow nhẹ": "0 1px 2px 0 rgba(0, 0, 0, 0.05)",
      "Shadow nổi":
        "0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)",
      "Shadow phát quang (glow)": `0 0 15px hsla(${colorScheme.primary}, 0.35)`,
    };

    const iconSizes: Record<string, string> = {
      "Nhỏ (14px)": "14px",
      "Vừa (16px)": "16px",
      "Lớn (18px)": "18px",
    };

    const speeds: Record<string, string> = {
      Tắt: "9999s",
      "0.5x": "2",
      "1x": "1",
      "1.5x": "0.67",
    };

    const { background: heroBg, isLight: isHeroLight } = getHeroBgStyle(c);

    return {
      "--theme-font-family": fonts[c.fontFamily] || fonts["Montserrat"],
      "--theme-font-scale": scale.toString(),
      "--theme-border-radius": radii[c.borderRadius] || radii["Mặc định"],
      "--primary": colorScheme.primary,
      "--primary-foreground": "0 0% 100%",
      "--ring": colorScheme.primary,
      "--radius": radii[c.borderRadius] || radii["Mặc định"],
      "--theme-table-padding":
        densities[c.tableDensity] || densities["Cân bằng"],
      "--gradient-primary": colorScheme.gradient,

      // Dashboard Hero Background variables
      "--theme-hero-bg": heroBg,
      "--theme-hero-border": isHeroLight
        ? "rgba(15, 23, 42, 0.12)"
        : "rgba(245, 158, 11, 0.25)",
      "--theme-hero-divider": isHeroLight
        ? "rgba(15, 23, 42, 0.1)"
        : "rgba(51, 65, 85, 0.5)",
      "--theme-hero-progress-bg": isHeroLight
        ? "rgba(15, 23, 42, 0.08)"
        : "rgba(15, 23, 42, 0.6)",
      "--insights-text-white": isHeroLight ? "#0f172a" : "#ffffff",
      "--insights-text-light": isHeroLight ? "#334155" : "#f8fafc",
      "--insights-text-muted": isHeroLight ? "#64748b" : "#cbd5e1",
      "--insights-text-dimmed": isHeroLight ? "#94a3b8" : "#94a3b8",

      // Semantic HSL
      "--theme-success": hexToHslStr(c.colorSuccess),
      "--theme-warning": hexToHslStr(c.colorWarning),
      "--theme-danger": hexToHslStr(c.colorDanger),
      "--theme-info": hexToHslStr(c.colorInfo),

      // Surfaces HSL
      "--bg-page-custom-hsl": hexToHslStr(c.colorBgPage),
      "--bg-card-custom-hsl": hexToHslStr(c.colorBgCard),
      "--bg-hover-custom-hsl": hexToHslStr(c.colorBgHover),
      "--bg-disabled-custom-hsl": hexToHslStr(c.colorBgDisabled),

      // Texts HSL
      "--text-primary-custom-hsl": hexToHslStr(c.colorTextPrimary),
      "--text-secondary-custom-hsl": hexToHslStr(c.colorTextSecondary),
      "--text-disabled-custom-hsl": hexToHslStr(c.colorTextDisabled),

      // Typography overrides
      "--h1-size": c.h1Size,
      "--h1-weight": c.h1Weight,
      "--h1-lh": c.h1LineHeight,
      "--h1-ls": c.h1LetterSpacing,
      "--h2-size": c.h2Size,
      "--h2-weight": c.h2Weight,
      "--h2-lh": c.h2LineHeight,
      "--h2-ls": c.h2LetterSpacing,
      "--h3-size": c.h3Size,
      "--h3-weight": c.h3Weight,
      "--h3-lh": c.h3LineHeight,
      "--h3-ls": c.h3LetterSpacing,
      "--body-size": c.bodySize,
      "--body-weight": c.bodyWeight,
      "--body-lh": c.bodyLineHeight,
      "--body-ls": c.bodyLetterSpacing,
      "--caption-size": c.captionSize,
      "--caption-weight": c.captionWeight,
      "--caption-lh": c.captionLineHeight,
      "--caption-ls": c.captionLetterSpacing,
      "--label-size": c.labelSize,
      "--label-weight": c.labelWeight,
      "--label-lh": c.labelLineHeight,
      "--label-ls": c.labelLetterSpacing,

      // Component level
      "--theme-btn-radius": btnRadii[c.buttonRadius] || btnRadii["Mặc định"],
      "--theme-btn-shadow":
        btnShadows[c.buttonShadow] || btnShadows["Shadow nhẹ"],
      "--theme-icon-size": iconSizes[c.iconSize] || "16px",
      "--theme-icon-fill": c.iconStyle === "Filled" ? "currentColor" : "none",
      "--theme-icon-fill-opacity": c.iconStyle === "Filled" ? "0.15" : "0",
      "--theme-animation-duration-factor": speeds[c.animationSpeed] || "1",
    } as React.CSSProperties;
  };

  // Shared filter states lifted to parent for print synchronization
  const [selectedYear, setSelectedYear] = useState<string>("2026");
  const [isKpiAttachmentOpen, setIsKpiAttachmentOpen] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState<string>(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const p = params.get("period");
      if (p) return p;
    }
    return "Q1_Q3";
  });
  const [selectedDept, setSelectedDept] = useState<string>("IT");
  const [isExportingMerged, setIsExportingMerged] = useState(false);
  const [mergedPdfPageSize, setMergedPdfPageSize] =
    useState<string>("A3_LANDSCAPE");
  const [kpiViewMode, setKpiViewMode] = useState<"card" | "table">("card");
  const mergedOverviewRef = useRef<HTMLDivElement>(null);
  const mergedBscRef = useRef<HTMLDivElement>(null);
  const mergedActionPlanRef = useRef<HTMLDivElement>(null);

  // Fetch departments list from reports to show only departments with declared reports
  const { data: departments } = useQuery({
    queryKey: ["departments-list"],
    queryFn: async () => {
      const { data: reportsData, error: reportsError } = await supabase
        .from("bod_quarterly_reports")
        .select("department_id");
      if (reportsError) throw reportsError;

      const activeDeptCodes = Array.from(
        new Set(
          (reportsData || []).map((r) => r.department_id).filter(Boolean),
        ),
      );
      if (activeDeptCodes.length === 0) {
        activeDeptCodes.push("IT", "CTY"); // ensure default fallback
      }

      const { data: deptsData, error: deptsError } = await supabase
        .from("departments")
        .select("*")
        .in("code", activeDeptCodes)
        .order("sort_order");
      if (deptsError) throw deptsError;

      return deptsData || [];
    },
  });

  // Sticky search & control states (shared with child dashboards)
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedMode, setExpandedMode] = useState(false);
  const [showMenu, setShowMenu] = useState(true);

  // Draggable presentation menu states & handlers
  const [menuPosition, setMenuPosition] = useState<{
    x: number;
    y: number;
  } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<{
    startX: number;
    startY: number;
    posX: number;
    posY: number;
  }>({ startX: 0, startY: 0, posX: 0, posY: 0 });

  useEffect(() => {
    if (!expandedMode) {
      setMenuPosition(null);
    }
  }, [expandedMode]);

  useEffect(() => {
    if (!isDragging) return;

    const handleMouseMove = (e: MouseEvent) => {
      const dx = e.clientX - dragStartRef.current.startX;
      const dy = e.clientY - dragStartRef.current.startY;
      let newX = dragStartRef.current.posX + dx;
      let newY = dragStartRef.current.posY + dy;

      newX = Math.max(0, Math.min(window.innerWidth - 180, newX));
      newY = Math.max(0, Math.min(window.innerHeight - 60, newY));

      setMenuPosition({ x: newX, y: newY });
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isDragging]);

  useEffect(() => {
    if (!isDragging) return;

    const handleTouchMove = (e: TouchEvent) => {
      const touch = e.touches[0];
      const dx = touch.clientX - dragStartRef.current.startX;
      const dy = touch.clientY - dragStartRef.current.startY;
      let newX = dragStartRef.current.posX + dx;
      let newY = dragStartRef.current.posY + dy;

      newX = Math.max(0, Math.min(window.innerWidth - 180, newX));
      newY = Math.max(0, Math.min(window.innerHeight - 60, newY));

      setMenuPosition({ x: newX, y: newY });
    };

    const handleTouchEnd = () => {
      setIsDragging(false);
    };

    window.addEventListener("touchmove", handleTouchMove, { passive: true });
    window.addEventListener("touchend", handleTouchEnd);

    return () => {
      window.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("touchend", handleTouchEnd);
    };
  }, [isDragging]);

  const handleDragStart = (
    clientX: number,
    clientY: number,
    target: HTMLElement,
  ) => {
    if (
      target.closest("button") ||
      target.closest("input") ||
      target.closest("select") ||
      target.closest("[role='tab']")
    ) {
      return;
    }

    setIsDragging(true);

    let currentX = clientX - 350;
    let currentY = 24;

    const menuElement = target.closest(".presentation-dock") as HTMLElement;
    if (menuElement) {
      const rect = menuElement.getBoundingClientRect();
      currentX = rect.left;
      currentY = rect.top;
    }

    dragStartRef.current = {
      startX: clientX,
      startY: clientY,
      posX: currentX,
      posY: currentY,
    };
  };

  useEffect(() => {
    if (!expandedMode) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setExpandedMode(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [expandedMode]);

  const [exportPdfTrigger, setExportPdfTrigger] = useState<{
    count: number;
    pageSize: string;
  }>({ count: 0, pageSize: "A3_LANDSCAPE" });
  const [exportPptxTrigger, setExportPptxTrigger] = useState(0);

  const triggerMergedPdf = (pageSize: string) => {
    setMergedPdfPageSize(pageSize);
    setIsExportingMerged(true);

    toast({
      title: "Đang chuẩn bị xuất báo cáo toàn diện 3 Tab...",
      description:
        "Hệ thống đang tổng hợp đầy đủ: Tổng quát, Bảng điểm BSC & KPI, và Kế hoạch hành động (2 phần).",
      duration: 6000,
    });

    setTimeout(async () => {
      if (
        mergedOverviewRef.current &&
        mergedBscRef.current &&
        mergedActionPlanRef.current
      ) {
        try {
          await exportMergedToPdf(
            [
              mergedOverviewRef.current,
              mergedBscRef.current,
              mergedActionPlanRef.current,
            ],
            `[${selectedDept}].Bao cao toan dien 3 Tab_${getExportDateStr()}.pdf`,
            `${selectedDept} - ${selectedPeriod} ${selectedYear}`,
            pageSize,
          );

          toast({
            title: "Xuất báo cáo toàn diện thành công!",
            description:
              "File PDF đã được tải xuống với đầy đủ 3 Tab (Tổng quát + BSC & KPI + Kế hoạch hành động 2 phần).",
            variant: "default",
          });
        } catch (error) {
          console.error("Export merged PDF error:", error);
          toast({
            title: "Lỗi xuất báo cáo!",
            description: "Không thể tạo file báo cáo. Vui lòng thử lại.",
            variant: "destructive",
          });
        } finally {
          setIsExportingMerged(false);
        }
      } else {
        setIsExportingMerged(false);
        toast({
          title: "Lỗi xuất báo cáo!",
          description: "Không tìm thấy phần tử DOM để chụp ảnh.",
          variant: "destructive",
        });
      }
    }, 1800);
  };

  const triggerNotebookLMExport = async () => {
    toast({
      title: "Đang tổng hợp dữ liệu...",
      description:
        "Hệ thống đang truy vấn cơ sở dữ liệu để tạo tài liệu NotebookLM.",
      duration: 3000,
    });

    const getQuarterRangeLocal = (p: string) => {
      if (p === "H1" || p === "Q1_Q2") return { start: 1, end: 2 };
      if (p === "H2" || p === "Q3_Q4") return { start: 3, end: 4 };
      if (p === "YEAR" || p === "ALL" || p === "Q1_Q4")
        return { start: 1, end: 4 };
      if (p.includes("_")) {
        const parts = p.split("_");
        const start = parseInt(parts[0].replace("Q", "")) || 1;
        const end = parseInt(parts[1].replace("Q", "")) || 1;
        return { start, end };
      }
      const q = parseInt(p.replace("Q", ""));
      return { start: q || 1, end: q || 1 };
    };

    const getPeriodDisplayNameLocal = (p: string) => {
      if (p === "H1" || p === "Q1_Q2") return "6 tháng đầu năm (H1)";
      if (p === "Q1_Q3") return "9 tháng đầu năm (Q1 ➔ Q3)";
      if (p === "H2" || p === "Q3_Q4") return "6 tháng cuối năm (H2)";
      if (p === "YEAR" || p === "ALL" || p === "Q1_Q4") return "Cả năm";
      if (p.includes("_")) {
        const parts = p.split("_");
        return `Quý ${parts[0].replace("Q", "")} ➔ Quý ${parts[1].replace("Q", "")}`;
      }
      return `Quý ${p.replace("Q", "")}`;
    };

    try {
      const { start, end } = getQuarterRangeLocal(selectedPeriod);

      // 1. Fetch KPI definitions
      const { data: configKpis } = await supabase
        .from("app_config")
        .select("value")
        .eq("key", "bsc.kpis.definitions")
        .maybeSingle();

      const kpisDef = configKpis?.value
        ? typeof configKpis.value === "string"
          ? JSON.parse(configKpis.value)
          : configKpis.value
        : null;
      const resolvedKpis = kpisDef?.IT || FALLBACK_KPI_DEFINITIONS.IT || [];

      // 2. Fetch action plan notes
      const { data: actionPlanConfig } = await supabase
        .from("app_config")
        .select("value")
        .eq("key", "bsc.action_plan.notes")
        .maybeSingle();

      const actionNotesVal = actionPlanConfig?.value
        ? typeof actionPlanConfig.value === "string"
          ? JSON.parse(actionPlanConfig.value)
          : actionPlanConfig.value
        : null;
      const periodActionData =
        actionNotesVal?.[selectedYear]?.[selectedPeriod] || {};

      // 3. Fetch dynamic budget data (5 nguồn chi phí, lọc theo kỳ và ghi đè)
      const dynamicBudget = await fetchDynamicBudgetData(
        selectedYear,
        selectedPeriod,
      );
      const totalPlanned = dynamicBudget.totalPlanned;
      const actualSpent = dynamicBudget.actualSpent;
      const overspent = dynamicBudget.overspent;
      const overspentRate = totalPlanned > 0 ? overspent / totalPlanned : 0;
      const isBudgetOk = overspentRate <= 0.05;

      // 4. Fetch quarterly reports and tasks
      const { data: reports } = await supabase
        .from("bod_quarterly_reports")
        .select(
          `
          *,
          tasks:bod_quarterly_tasks(*)
        `,
        )
        .eq("department_id", "IT")
        .eq("year", parseInt(selectedYear));

      // Executive Summary from current quarter
      const activeReport =
        reports?.find((r: any) => r.quarter === end) || reports?.[0];
      const executiveSummary =
        activeReport?.summary ||
        periodActionData.improvement_notes ||
        "Bám sát các mục tiêu và giải pháp trọng tâm.";

      // Map WBS tasks
      const dbTasks: any[] = [];
      if (reports) {
        reports.forEach((r) => {
          if (r.quarter >= start && r.quarter <= end && r.tasks) {
            r.tasks.forEach((t: any) => {
              dbTasks.push({ ...t, quarter: r.quarter });
            });
          }
        });
      }

      const q4Report = reports?.find((r: any) => r.quarter === 4);
      const q4Tasks: any[] = q4Report?.tasks || [];

      const fallbackTasksList: any[] = [];
      for (let q = start; q <= end; q++) {
        const qTasks = MOCK_TASKS.IT[`Q${q}`] || [];
        fallbackTasksList.push(...qTasks);
      }

      const mappedDbTasks = dbTasks.map((t: any) => {
        const match = t.title.match(/^(\d+\.\d+)/);
        const code = match ? match[1] : "";
        let kpiId = t.kpi_id || t.kpiId || "";
        if (!kpiId) {
          const desc = (t.description || t.deliverable || "").toLowerCase();
          const title = (t.title || "").toLowerCase();
          if (
            desc.includes("[kpi 6") ||
            title.includes("n8n") ||
            title.includes("automation") ||
            desc.includes("n8n") ||
            desc.includes("automation")
          ) {
            kpiId = "it-kpi-6";
          } else if (
            desc.includes("[kpi 5") ||
            title.includes("machine learning") ||
            title.includes("ml") ||
            desc.includes("machine learning") ||
            desc.includes("ml")
          ) {
            kpiId = "it-kpi-5";
          } else if (desc.includes("[kpi 4")) {
            kpiId = "it-kpi-4";
          } else if (desc.includes("[kpi 3")) {
            kpiId = "it-kpi-3";
          } else if (desc.includes("[kpi 2")) {
            kpiId = "it-kpi-2";
          } else if (desc.includes("[kpi 1")) {
            kpiId = "it-kpi-1";
          } else {
            if (code.startsWith("1.")) kpiId = "it-kpi-1";
            else if (code.startsWith("2.")) kpiId = "it-kpi-2";
            else if (code.startsWith("3.")) kpiId = "it-kpi-3";
            else if (code.startsWith("4.")) kpiId = "it-kpi-4";
            else if (code.startsWith("5.")) kpiId = "it-kpi-5";
            else if (code.startsWith("6.")) kpiId = "it-kpi-6";
          }
        }
        return { ...t, kpiId, code, progress: t.progress || 0 };
      });

      const activeTasks = [...mappedDbTasks];
      fallbackTasksList.forEach((ft: any) => {
        const kpiHasDbTasks = mappedDbTasks.some(
          (dt) => dt.kpiId === ft.kpiId || dt.kpiId === ft.id,
        );
        if (!kpiHasDbTasks) {
          activeTasks.push({ ...ft, progress: ft.progress || 0 });
        }
      });

      // Compute KPIs
      const kpisChartData = resolvedKpis.map((kpi: any) => {
        const relatedTasks = activeTasks.filter((t) => t.kpiId === kpi.id);
        let progress = 0;
        const isBudgetKpi = kpi.id === "it-kpi-1";

        if (relatedTasks.length > 0) {
          progress =
            relatedTasks.reduce((acc, t) => acc + (t.progress || 0), 0) /
            relatedTasks.length;
        } else if (isBudgetKpi) {
          let calculatedPct = 50;
          if (end === 1) calculatedPct = 25;
          else if (end === 2) calculatedPct = 50;
          else if (end === 3) calculatedPct = 75;
          else if (end === 4) calculatedPct = 100;
          progress = isBudgetOk ? calculatedPct : 0;
        } else {
          const defaultPcts: Record<string, number> = {
            "it-kpi-1": 50,
            "it-kpi-2": 45,
            "it-kpi-3": 70,
            "it-kpi-4": 60,
            "it-kpi-5": 20,
            "it-kpi-6": 20,
          };
          progress = defaultPcts[kpi.id] || 0;
        }

        let status = "danger";
        if (progress >= 85) status = "achieved";
        else if (progress >= 70) status = "warning";

        const code =
          kpi.code ||
          (kpi.id
            ? kpi.id.replace("it-kpi-", "IT-").toUpperCase()
            : "IT");

        return {
          ...kpi,
          code,
          progress,
          status,
        };
      });

      const totalBscScore = kpisChartData.reduce(
        (acc, k) => acc + k.progress * (k.weight || 0),
        0,
      );
      let totalBscStatus = "danger";
      if (totalBscScore >= 85) totalBscStatus = "achieved";
      else if (totalBscScore >= 70) totalBscStatus = "warning";

      // Build Markdown Content
      const mdContent = `# BÁO CÁO TOÀN DIỆN BSC & KPI (BOD PRESENTATION SOURCE)
**Thời gian kỳ báo cáo**: ${getPeriodDisplayNameLocal(selectedPeriod)} / Năm ${selectedYear}
**Bộ phận thực hiện**: Phòng Công nghệ thông tin (IT Department)
**Trạng thái BSC toàn diện**: ${totalBscScore.toFixed(1)}% (${totalBscStatus === "achieved" ? "ĐẠT CHỈ TIÊU" : totalBscStatus === "warning" ? "CẢNH BÁO" : "CHƯA ĐẠT"})

---

## 1. SỐ LIỆU TỔNG QUAN HIỆU SUẤT (DỮ LIỆU SLIDE 1: TỔNG QUAN)
- **Điểm BSC chung**: ${totalBscScore.toFixed(1)}%
- **RAG Status Phân bổ (Trạng thái hiệu suất)**:
  - Số chỉ số Đạt (>= 85%): ${kpisChartData.filter((k) => k.status === "achieved").length} chỉ số
  - Số chỉ số Cảnh báo (70% - 84%): ${kpisChartData.filter((k) => k.status === "warning").length} chỉ số
  - Số chỉ số Chưa đạt (< 70%): ${kpisChartData.filter((k) => k.status === "danger").length} chỉ số
- **Ngân sách Kỳ báo cáo (Cây KTT)**:
  - Ngân sách Kế hoạch: ${(totalPlanned / 1000000).toFixed(1)}M VNĐ
  - Thực chi: ${(actualSpent / 1000000).toFixed(1)}M VNĐ
  - Hiệu quả chi phí: ${isBudgetOk ? `Tiết kiệm ${(((totalPlanned - actualSpent) / (totalPlanned || 1)) * 100).toFixed(1)}%` : `Vượt chi ${(((actualSpent - totalPlanned) / (totalPlanned || 1)) * 100).toFixed(1)}%`}

### Tóm tắt ý kiến & chỉ đạo của Quản lý IT (Executive Summary):
${executiveSummary}

---

## 2. BẢN ĐỒ CHIẾN LƯỢC BSC & KPI CHI TIẾT (DỮ LIỆU SLIDE 2 - 5: VIỄN CẢNH)

### 2.1 Bảng điểm BSC & KPI tổng hợp (${getPeriodDisplayNameLocal(selectedPeriod)} / Năm ${selectedYear})

| STT | Mã KPI | Viễn cảnh | Mục tiêu chiến lược | Chỉ số đo lường | Trọng số | Chỉ tiêu | Kết quả | Trạng thái RAG |
| :-: | :---: | :--- | :--- | :--- | :---: | :---: | :---: | :---: |
${kpisChartData
  .map((k, idx) => {
    const ragLabel =
      k.status === "achieved"
        ? "🟢 ĐẠT"
        : k.status === "warning"
          ? "🟡 CẢNH BÁO"
          : "🔴 CHƯA ĐẠT";
    return `| ${idx + 1} | **${k.code}** | ${k.perspective || "Nội bộ"} | ${k.objective || ""} | ${k.name || ""} | ${((k.weight || 0) * 100).toFixed(0)}% | ${k.targetText || k.target || "100%"} | **${k.progress.toFixed(0)}%** | ${ragLabel} |`;
  })
  .join("\n")}

### 2.2 Chi tiết theo 4 Viễn cảnh Chiến lược

#### VIỄN CẢNH TÀI CHÍNH (FINANCIAL PERSPECTIVE)
${kpisChartData
  .filter((k) => k.perspective === "FINANCIAL" || k.id === "it-kpi-1")
  .map(
    (k) => `
#### ${k.code || "IT-1"}: ${k.objective}
- **Chỉ số đo lường**: ${k.name}
- **Trọng số**: ${(k.weight * 100).toFixed(0)}%
- **Chỉ tiêu**: ${k.targetText || "Giám sát chặt chẽ ngân sách"}
- **Tiến độ thực tế**: ${k.progress.toFixed(0)}%
- **Trạng thái**: ${k.status.toUpperCase()}
- **Ghi chú & Định hướng triển khai**:
  ${k.notes || "Tách 2 phần: Duy trì ổn định + Đầu tư mới. Kế hoạch tháng 11 thực thi mua bổ sung ổ cứng cho máy chủ do dung lượng sắp đầy."}
`,
  )
  .join("\n")}

#### VIỄN CẢNH KHÁCH HÀNG (CUSTOMER PERSPECTIVE)
${kpisChartData
  .filter(
    (k) =>
      k.perspective?.toLowerCase().includes("khách hàng") ||
      k.perspective?.toUpperCase() === "CUSTOMER" ||
      k.id === "it-kpi-2",
  )
  .map(
    (k) => `
##### ${k.code || "IT-2"}: ${k.objective}
- **Chỉ số đo lường**: ${k.name}
- **Trọng số**: ${((k.weight || 0) * 100).toFixed(0)}%
- **Chỉ tiêu**: ${k.targetText || "Đạt mục tiêu"}
- **Tiến độ thực tế**: ${k.progress.toFixed(0)}%
- **Trạng thái**: ${k.status.toUpperCase()}
- **Ghi chú & Định hướng triển khai**:
  ${k.notes || "- Tách thay thế Kami: Thử nghiệm cổng đại lý tự đặt hàng & tra cứu tồn cho Khách hàng mới.\n- Đối soát công nợ CTT với MISA: Cần bổ sung resource để kiểm thử theo test case cụ thể tránh sai lệch số liệu.\n- ZNS gửi thông báo đơn hàng và đồng bộ số bao/số thùng: Chưa triển khai do chưa đánh giá được nhu cầu từ Sale/Kho/Kế toán; IT sẽ phối hợp khi các bộ phận nghiệp vụ có nhu cầu đầu ra rõ ràng."}
`,
  )
  .join("\n")}

#### VIỄN CẢNH QUY TRÌNH NỘI BỘ (INTERNAL PROCESS PERSPECTIVE)
${kpisChartData
  .filter(
    (k) =>
      k.perspective?.toLowerCase().includes("quy trình") ||
      k.perspective?.toUpperCase() === "PROCESS" ||
      k.id === "it-kpi-3" ||
      k.id === "it-kpi-4",
  )
  .map(
    (k) => `
##### ${k.code || (k.id === "it-kpi-3" ? "IT-3" : "IT-4")}: ${k.objective}
- **Chỉ số đo lường**: ${k.name}
- **Trọng số**: ${((k.weight || 0) * 100).toFixed(0)}%
- **Chỉ tiêu**: ${k.targetText || "Đạt mục tiêu"}
- **Tiến độ thực tế**: ${k.progress.toFixed(0)}%
- **Trạng thái**: ${k.status.toUpperCase()}
- **Ghi chú & Định hướng triển khai**:
  ${k.notes || (k.id === "it-kpi-4" ? "- Tạm dừng phát triển ứng dụng Forecast Mua hàng độc lập in-house (do công ty thay đổi định hướng tiếp cận).\n- Chuyển sang hướng tiếp cận mới: Hỗ trợ team Phân phối (PP) tham vấn các giải pháp hệ thống mua hàng từ nhà cung cấp bên ngoài, đánh giá năng lực tích hợp và tính khả thi để đưa vào vận hành." : "- Tiếp tục triển khai Mobile App cho bán lẻ; Q4 nhờ Quản lý kho đánh giá tính hiệu quả khi dùng cho kênh đại lý.\n- Mục LotNo & chuẩn hóa bao bì với NCC: Phối hợp bộ phận PP làm rõ hiện trạng.")}
`,
  )
  .join("\n")}

#### VIỄN CẢNH HỌC HỎI & PHÁT TRIỂN (LEARNING & GROWTH PERSPECTIVE)
${kpisChartData
  .filter(
    (k) =>
      k.perspective?.toLowerCase().includes("học hỏi") ||
      k.perspective?.toUpperCase() === "LEARNING" ||
      k.id === "it-kpi-5" ||
      k.id === "it-kpi-6",
  )
  .map(
    (k) => `
##### ${k.code || (k.id === "it-kpi-5" ? "IT-5" : "IT-6")}: ${k.objective}
- **Chỉ số đo lường**: ${k.name}
- **Trọng số**: ${((k.weight || 0) * 100).toFixed(0)}%
- **Chỉ tiêu**: ${k.targetText || "Đạt mục tiêu"}
- **Tiến độ thực tế**: ${k.progress.toFixed(0)}%
- **Trạng thái**: ${k.status.toUpperCase()}
- **Ghi chú & Định hướng triển khai**:
  ${k.notes || (k.id === "it-kpi-5" ? "- Tạm dừng học Machine Learning chuyên sâu do công ty đã tuyển dụng nhân sự chuyên trách; chủ yếu trang bị kiến thức cá nhân.\n- IT Hoàn thành khóa huấn luyện LDP; kèm cặp 1-1 cho bạn Tuấn ứng dụng AI chuyên sâu cách làm dự án với AI." : "- Hoàn thành 100% chuỗi 3 buổi đào tạo AI ứng dụng cho CBNV các phòng ban.\n- Tối ưu và cải tiến các quy trình vận hành liên quan đến các bộ phận Kinh Doanh - Kho - Kế toán (đạt 1/6 quy trình).")}
`,
  )
  .join("\n")}

---

## 3. PHÂN TÍCH KHOẢNG LỆCH & KẾ HOẠCH CỨU VÃN (DỮ LIỆU SLIDE 6 - 8: LAGGING KPIS)
Chi tiết nguyên nhân & giải pháp cho các chỉ số Lagging & Cần cải thiện (< 85%):

${(() => {
  const lagging = kpisChartData.filter((k) => k.progress < 85);
  if (lagging.length === 0) {
    return "*Tất cả các chỉ số KPI đều duy trì tiến độ đạt mục tiêu (>= 85%).*";
  }
  return lagging
    .map((k) => {
      const rootCause =
        periodActionData.kpi_details?.[k.id]?.root_cause ||
        "Chưa ghi nhận nguyên nhân chính.";
      const recoveryPlan =
        periodActionData.kpi_details?.[k.id]?.recovery_plan ||
        "Chưa ghi nhận kế hoạch cứu vãn.";
      const actionNote =
        periodActionData.kpi_notes?.[k.id] ||
        "Chưa có ý kiến chỉ đạo hành động cụ thể từ BOD.";
      return `
### ${k.code}: ${k.objective} (Hiệu suất hiện tại: ${k.progress.toFixed(0)}%)
- **Trọng số**: ${((k.weight || 0) * 100).toFixed(0)}%
- **Điểm hụt BSC**: ${((k.weight || 0) * (100 - k.progress)).toFixed(1)} điểm
- **Nguyên nhân chính (Root Cause)**:
  ${rootCause}
- **Kế hoạch khôi phục hành động (Recovery Action Plan)**:
  ${recoveryPlan}
- **Ý kiến chỉ đạo từ BOD (Action Note)**:
  ${actionNote}
`;
    })
    .join("\n");
})()}

### Kết luận chỉ đạo chiến lược chung:
${periodActionData.improvement_notes || "Tập trung tối đa nguồn lực hoàn thành các mục tiêu trễ hạn."}

---

## 4. LỘ TRÌNH CHI TIẾT NHIỆM VỤ WBS (DỮ LIỆU SLIDE 9: WBS ROADMAP)
### 4.1 Danh sách các công việc thực hiện trong kỳ:
${activeTasks
  .map((t) => {
    let mappedKpiId = t.kpiId || t.kpi_id || "";
    const kpiCode = mappedKpiId
      ? mappedKpiId.replace("it-kpi-", "IT-").toUpperCase()
      : "IT";
    return `- **[${kpiCode}] Quý ${t.quarter} - ${t.title}** (Phụ trách: ${t.owner || "IT"}, Sản phẩm bàn giao: ${t.description || t.deliverable || "N/A"}, Tiến độ: ${t.progress || 0}%)`;
  })
  .join("\n")}

### 4.2 Kế hoạch hành động trọng tâm Quý 4 (Tiếp nối các WBS Quý 3 chưa hoàn tất & Mua sắm hạ tầng):
*Ghi chú: Tiếp tục hành động cho các nhiệm vụ WBS Quý 3 chưa hoàn thành và triển khai hạ tầng & an toàn thông tin trọng yếu (Bổ sung ổ cứng Server vào tháng 11, Đánh giá & rà soát bảo mật hệ thống thông tin KTT, CRM/Kênh đại lý Kami, Đánh giá lại Mobile App Kho cho kênh đại lý, Tham vấn mua hàng PP, và Chuẩn hóa luồng Automation):*
${q4Tasks.length > 0 ? q4Tasks.map((t: any) => {
  const kpiCode = t.kpi_id ? t.kpi_id.replace("it-kpi-", "IT-").toUpperCase() : "IT";
  return `- **[${kpiCode}] Quý 4 - ${t.title}** (Sản phẩm bàn giao: ${t.description || t.deliverable || "N/A"})`;
}).join("\n") : "- Không có nhiệm vụ phát sinh thêm trong Q4."}

---

## 5. THIẾT KẾ & LAYOUT MẪU CHI TIẾT (SLIDE LAYOUT SPECS FOR NOTEBOOKLM)
*Hướng dẫn phong cách thiết kế slide chuẩn mực Executive Navy để NotebookLM dựng cấu trúc bài thuyết trình khớp phong cách dự án:*

- **Bảng màu chủ đạo (Color Palette)**:
  - **Màu nền chính (Background)**: Navy đậm cao cấp (\`#0B192C\`) - Tạo chiều sâu và phong cách chuyên nghiệp chuẩn BOD.
  - **Màu nền thẻ (Card Background)**: Navy sáng kết hợp kính mờ (\`#152A4A\` / \`rgba(21, 42, 74, 0.7)\`) - Bo tròn góc 12px, có viền nét mảnh màu xám thép (\`#1E293B\`).
  - **Màu nhấn mạnh (Accent Color)**: Xanh dương hoàng gia sáng (\`#2B59FF\`) - Dùng cho các tiêu đề chính hoặc chỉ số nổi bật.
  - **Màu trạng thái Đạt (Achieved)**: Ngọc lục bảo (\`#10B981\` / \`rgba(16, 185, 129, 0.1)\` cho nền thẻ) - Chữ màu xanh lục đậm.
  - **Màu trạng thái Cảnh báo (Warning)**: Vàng hổ phách (\`#F59E0B\` / \`rgba(245, 158, 11, 0.1)\` cho nền thẻ).
  - **Màu trạng thái Chưa đạt (Danger)**: Đỏ san hô (\`#EF4444\` / \`rgba(239, 68, 68, 0.1)\` cho nền thẻ).
- **Typography & Font**:
  - **Tiêu đề lớn / Slide Title**: Sử dụng font chữ hình khối mạnh mẽ **Space Grotesk** (Kích thước: 36px, Trọng lượng: Extrabold 800, Màu trắng hoặc Xanh nhấn).
  - **Nội dung / Body Text**: Sử dụng font chữ không chân tinh tế **DM Sans** hoặc **Inter** (Kích thước: 14px - 16px, Trọng lượng: Medium 500, Màu xám nhạt \`#94A3B8\` hoặc trắng bạc \`#E2E8F0\`).
  - **Badge / Chỉ số nhỏ**: Sử dụng font chữ **Space Grotesk** in hoa (Kích thước: 11px, Trọng lượng: Black 900).
- **Logo nhãn hiệu**:
  - Đặt logo thương hiệu tại góc trên bên trái của slide thuyết trình, tạo sự đồng bộ nhận diện.

---

## 6. PROMPT HƯỚNG DẪN NOTEBOOKLM TẠO SLIDE THUYẾT TRÌNH CHI TIẾT
*Hãy copy toàn bộ nội dung trong khung bên dưới và paste vào khung chat của NotebookLM để yêu cầu AI dựng kịch bản slide hoàn chỉnh:*

\`\`\`text
Dựa trên tài liệu báo cáo toàn diện của Phòng IT được cung cấp làm nguồn dữ liệu:
1. Hãy thiết kế cho tôi cấu trúc slide thuyết trình PowerPoint chi tiết bao gồm 10 slide theo đúng thứ tự logic báo cáo.
2. Với mỗi slide, hãy ghi rõ:
   - TIÊU ĐỀ SLIDE (sử dụng phong cách font Space Grotesk in đậm)
   - KỊCH BẢN NÓI CHI TIẾT (dành cho người thuyết trình trước hội đồng Ban Giám Đốc)
   - NỘI DUNG HIỂN THỊ TRÊN SLIDE (chia dạng gạch đầu dòng bullet points cực kỳ ngắn gọn, trực quan)
   - HƯỚNG DẪN PHỐI MÀU & LAYOUT: Áp dụng bảng màu Executive Navy (Nền chính #0B192C, nền thẻ #152A4A, màu nhấn #2B59FF). Chỉ định rõ slide nào sử dụng thẻ màu xanh lục (#10B981) cho Đạt chỉ tiêu, hoặc màu đỏ (#EF4444) cho Lagging KPIs. Gợi ý vị trí đặt biểu đồ tiến độ hoặc thanh tiến độ theo chiều ngang.
   - HƯỚNG DẪN FONT SIZE: Nêu rõ cỡ chữ tiêu đề 36px và cỡ chữ nội dung 14px.
3. Đảm bảo toàn bộ số liệu phần trăm (%), ngân sách thực chi (M VNĐ) và các nhiệm vụ WBS cụ thể của phòng IT được giữ nguyên chính xác tuyệt đối từ tài liệu nguồn.
\`\`\`
`;

      // Download file using Blob
      const blob = new Blob([mdContent], {
        type: "text/markdown;charset=utf-8;",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.setAttribute("href", url);
      link.setAttribute(
        "download",
        `notebooklm-source-it-${selectedYear}-${selectedPeriod}.md`,
      );
      link.style.visibility = "hidden";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      toast({
        title: "Tạo tài liệu thành công!",
        description: "File Markdown (.md) cho NotebookLM đã được tải xuống.",
        variant: "default",
      });
    } catch (e) {
      console.error("Error generating NotebookLM markdown:", e);
      toast({
        title: "Lỗi kết xuất tài liệu!",
        description: "Không thể thu thập dữ liệu báo cáo. Vui lòng thử lại.",
        variant: "destructive",
      });
    }
  };

  const handleExportEvidenceZip = async () => {
    try {
      toast({
        title: "Đang nén minh chứng...",
        description: "Hệ thống đang tải và đóng gói toàn bộ file ảnh minh chứng.",
        duration: 3000,
      });

      const { data: configKpis } = await supabase
        .from("app_config")
        .select("value")
        .eq("key", "bsc.kpis.definitions")
        .maybeSingle();

      const kpisDef = configKpis?.value
        ? typeof configKpis.value === "string"
          ? JSON.parse(configKpis.value)
          : configKpis.value
        : null;
      const deptKpis =
        kpisDef?.[selectedDept] || FALLBACK_KPI_DEFINITIONS[selectedDept] || [];

      await exportEvidenceToZip(
        deptKpis,
        `Minh_chung_BSC_${selectedDept}_${selectedYear}_${selectedPeriod}.zip`,
      );

      toast({
        title: "Tải thành công!",
        description: "Đã trích xuất toàn bộ ảnh minh chứng về máy.",
        duration: 3000,
      });
    } catch (err: any) {
      toast({
        title: "Lỗi trích xuất minh chứng",
        description: err.message || "Không thể tải ảnh minh chứng.",
        variant: "destructive",
      });
    }
  };

  // Determine available tabs based on permissions
  const showDashboard = can.viewBODReport() || can.manageBODFeedback();
  const showManagerView = can.addBODReport() || can.editBODReport();

  const { open: sidebarExpanded } = useSidebar();

  // Dynamic Historical Data queries
  const { data: budgetOverride } = useQuery({
    queryKey: ["bsc-budget-override"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("app_config")
        .select("value")
        .eq("key", "bsc.budget.override")
        .maybeSingle();
      if (error) throw error;
      if (data && data.value) {
        return typeof data.value === "string"
          ? JSON.parse(data.value)
          : data.value;
      }
      return {};
    },
  });

  // Fetch KPI definitions
  const { data: configKpis } = useQuery({
    queryKey: ["bsc-definitions-history"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("app_config")
        .select("value")
        .eq("key", "bsc.kpis.definitions")
        .maybeSingle();
      if (error) throw error;
      if (data && data.value) {
        return typeof data.value === "string"
          ? JSON.parse(data.value)
          : data.value;
      }
      return null;
    },
  });

  const { data: historyReports } = useQuery({
    queryKey: ["bod-history-reports", selectedDept],
    queryFn: async () => {
      let query = supabase
        .from("bod_quarterly_reports")
        .select(
          `
          *,
          tasks:bod_quarterly_tasks(*)
        `,
        )
        .eq("year", 2026);

      if (selectedDept !== "CTY") {
        query = query.eq("department_id", selectedDept);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data || [];
    },
  });

  // Calculate scores for Q1-Q4 2026 dynamically
  const chartData = [1, 2, 3, 4].map((q) => {
    const report = historyReports?.find((r) => r.quarter === q);

    // Default fallback scores if no report exists in database yet
    const fallbackScores: Record<number, number> = { 1: 85, 2: 88, 3: 0, 4: 0 };

    if (!report && selectedDept === "IT") {
      return { name: `Q${q}/26`, score: fallbackScores[q] };
    }
    if (!report) {
      return { name: `Q${q}/26`, score: q <= 2 ? 75 : 0 };
    }

    const deptDefs =
      configKpis?.[selectedDept] ||
      FALLBACK_KPI_DEFINITIONS[selectedDept] ||
      [];
    if (deptDefs.length === 0) {
      return { name: `Q${q}/26`, score: 0 };
    }

    let totalScore = 0;

    const getKpiProgress = (kpiId: string, dept: string): number => {
      const deptReport = historyReports?.find(
        (r) => r.department_id === dept && r.quarter === q,
      );
      if (!deptReport) return 0;

      const tasks = deptReport.tasks || [];
      const relatedTasks = tasks.filter((t: any) => {
        let taskKpiId = t.kpiId || t.kpi_id;
        if (!taskKpiId && dept === "IT") {
          const desc = (t.description || "").toLowerCase();
          const title = (t.title || "").toLowerCase();
          if (
            desc.includes("[kpi 6") ||
            title.includes("n8n") ||
            title.includes("automation")
          )
            taskKpiId = "it-kpi-6";
          else if (
            desc.includes("[kpi 5") ||
            title.includes("machine learning") ||
            title.includes("ml")
          )
            taskKpiId = "it-kpi-5";
          else if (desc.includes("[kpi 4")) taskKpiId = "it-kpi-4";
          else if (desc.includes("[kpi 3")) taskKpiId = "it-kpi-3";
          else if (desc.includes("[kpi 2")) taskKpiId = "it-kpi-2";
          else if (desc.includes("[kpi 1")) taskKpiId = "it-kpi-1";
          else {
            const match = t.title.match(/^(\d+\.\d+)/);
            const code = match ? match[1] : "";
            if (code) {
              if (code.startsWith("1.")) taskKpiId = "it-kpi-1";
              else if (code.startsWith("2.")) taskKpiId = "it-kpi-2";
              else if (code.startsWith("3.")) taskKpiId = "it-kpi-3";
              else if (code.startsWith("4.")) taskKpiId = "it-kpi-4";
              else if (code.startsWith("5.")) taskKpiId = "it-kpi-5";
              else if (code.startsWith("6.")) taskKpiId = "it-kpi-6";
            }
          }
        }
        return taskKpiId === kpiId;
      });

      if (relatedTasks.length > 0) {
        const sum = relatedTasks.reduce(
          (acc: number, t: any) => acc + (t.progress || 0),
          0,
        );
        return sum / relatedTasks.length;
      }
      return q === 1 ? 85 : q === 2 ? 88 : 0;
    };

    deptDefs.forEach((kpi: any) => {
      let progress = 0;
      if (selectedDept === "CTY") {
        if (kpi.contributions && kpi.contributions.length > 0) {
          kpi.contributions.forEach((contrib: any) => {
            progress +=
              getKpiProgress(contrib.kpiId, contrib.deptId) * contrib.share;
          });
        } else {
          if (kpi.id === "cty-kpi-5")
            progress = getKpiProgress("it-kpi-2", "IT") * 0.5;
          else if (kpi.id === "cty-kpi-6")
            progress = getKpiProgress("it-kpi-6", "IT") * 0.5;
          else if (kpi.id === "cty-kpi-8") {
            const avg =
              (getKpiProgress("it-kpi-2", "IT") +
                getKpiProgress("it-kpi-3", "IT") +
                getKpiProgress("it-kpi-4", "IT")) /
              3;
            progress = avg * 0.6;
          }
        }
      } else {
        progress = getKpiProgress(kpi.id, selectedDept);
      }

      totalScore += progress * kpi.weight;
    });

    return {
      name: `Q${q}/26`,
      score: Math.round(totalScore) || (q <= 2 ? 80 : 0),
    };
  });

  // Reset scroll of page scroll container and sidebar-content-area when tab changes or mounts
  useEffect(() => {
    const pageScroll = document.querySelector(".page-scroll-container");
    if (pageScroll) {
      pageScroll.scrollTop = 0;
    }
    const sidebarScroll = document.querySelector(".sidebar-content-area");
    if (sidebarScroll) {
      sidebarScroll.scrollTop = 0;
    }
  }, [activeTab]);

  return (
    <div
      className={`page-container bod-report-theme-root flex flex-col overflow-hidden bg-slate-50/40 dark:bg-[#060D17] ${
        themeConfig.animations === "Tối giản" ? "reduced-motion" : ""
      } ${
        expandedMode
          ? "fixed inset-0 z-[120] h-screen w-screen bg-slate-50 dark:bg-[#060D17] text-slate-900 dark:text-slate-100 transition-all duration-300"
          : "h-screen"
      }`}
      style={getThemeStyles(themeConfig)}
    >
      <Tabs
        value={activeTab}
        onValueChange={setActiveTab}
        className="flex-1 flex flex-col h-full overflow-hidden"
      >
        {/* Floating Presentation Dock (Visible only in expanded mode) */}
        {expandedMode && (
          <>
            {/* 1. When the dock is collapsed/hidden: show a small floating trigger pill in the top-center */}
            {!showMenu && (
              <div className="fixed right-0 top-[20%] -translate-y-1/2 z-[130] print-hidden animate-in fade-in slide-in-from-right-4 duration-300">
                <div className="flex flex-col items-center gap-2 bg-slate-950/95 text-white border border-r-0 border-slate-800/80 pl-1.5 pr-2 py-2.5 rounded-l-xl shadow-2xl backdrop-blur-md">
                  <button
                    type="button"
                    onClick={() => setShowMenu(true)}
                    className="flex items-center justify-center p-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-blue-400 cursor-pointer transition-all active:scale-95 h-9 w-9"
                    title="Mở Menu"
                  >
                    <Eye className="h-4 w-4" />
                  </button>
                  <div className="w-6 h-px bg-slate-800" />
                  <button
                    type="button"
                    onClick={() => setExpandedMode(false)}
                    className="flex items-center justify-center p-2 rounded-lg bg-rose-600 hover:bg-rose-700 border-none text-white cursor-pointer transition-all active:scale-95 shadow-md h-9 w-9"
                    title="Thoát"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            {/* 2. When the dock is expanded: show the full macOS-style floating pill in the top-center */}
            {showMenu && (
              <div
                className={`presentation-dock print-hidden animate-in fade-in slide-in-from-top-6 duration-300 w-fit max-w-[90vw] z-[130] ${
                  isDragging ? "cursor-grabbing select-none" : ""
                }`}
                style={
                  menuPosition
                    ? {
                        position: "fixed",
                        left: `${menuPosition.x}px`,
                        top: `${menuPosition.y}px`,
                        transform: "none",
                      }
                    : {
                        position: "fixed",
                        top: "6px",
                        left: "50%",
                        transform: "translateX(-50%)",
                      }
                }
              >
                <div
                  onMouseDown={(e) =>
                    handleDragStart(
                      e.clientX,
                      e.clientY,
                      e.target as HTMLElement,
                    )
                  }
                  onTouchStart={(e) => {
                    const touch = e.touches[0];
                    handleDragStart(
                      touch.clientX,
                      touch.clientY,
                      e.target as HTMLElement,
                    );
                  }}
                  className={`flex items-center gap-2.5 bg-slate-950/95 text-white border border-slate-800/80 pl-3 pr-4 py-1.5 rounded-full shadow-2xl backdrop-blur-md cursor-grab ${
                    isDragging
                      ? "cursor-grabbing border-accent/40 shadow-accent/10"
                      : "hover:border-slate-700"
                  } transition-colors`}
                >
                  {/* Grip Drag Handle */}
                  <GripHorizontal className="h-4 w-4 text-slate-650 hover:text-slate-400 transition-colors shrink-0 cursor-grab" />

                  {/* Logo & Title */}
                  <div className="flex items-center gap-2 shrink-0 select-none">
                    <img
                      src="https://kienthanhtin.com/wp-content/uploads/2026/06/cropped-Asset-6logo-avatar.png"
                      alt="Logo"
                      className="object-contain rounded-md border border-slate-800 bg-white p-0.5"
                      style={{
                        width: "24px",
                        height: "24px",
                        minWidth: "24px",
                        minHeight: "24px",
                      }}
                    />
                    <span className="text-[9px] font-black tracking-widest text-slate-400 uppercase shrink-0 font-heading">
                      Báo cáo IT
                    </span>
                  </div>

                  <div className="w-px h-3.5 bg-slate-800/80 shrink-0" />

                  {/* Pill Tab Switcher */}
                  <TabsList className="flex gap-0.5 p-0.5 bg-slate-900/90 rounded-full border border-slate-800/50 w-fit h-auto shadow-inner shrink-0">
                    <TabsTrigger
                      value="dashboard"
                      className="inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-bold rounded-full transition-all data-[state=active]:bg-white data-[state=active]:text-slate-955 text-slate-350 hover:text-white font-heading border-none shadow-none cursor-pointer"
                    >
                      <LayoutDashboard className="h-3.5 w-3.5" />
                      {i18n.language === "vi" ? "Tổng quan" : "Overview"}
                    </TabsTrigger>
                    <TabsTrigger
                      value="bsc"
                      className="inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-bold rounded-full transition-all data-[state=active]:bg-white data-[state=active]:text-slate-955 text-slate-350 hover:text-white font-heading border-none shadow-none cursor-pointer"
                    >
                      <TrendingUp className="h-3.5 w-3.5" />
                      BSC & KPI
                    </TabsTrigger>
                    <TabsTrigger
                      value="action-plan"
                      className="inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-bold rounded-full transition-all data-[state=active]:bg-white data-[state=active]:text-slate-955 text-slate-350 hover:text-white font-heading border-none shadow-none cursor-pointer"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      {i18n.language === "vi"
                        ? "Hành động & Giải pháp"
                        : "Action Plan"}
                    </TabsTrigger>
                  </TabsList>

                  <div className="w-px h-3.5 bg-slate-800/80 shrink-0" />

                  {/* Dock Actions */}
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setIsKpiAttachmentOpen(true)}
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-600 hover:bg-amber-700 text-white border-none text-[11px] font-bold cursor-pointer transition-all active:scale-95 shadow-md"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      Tài liệu gốc
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowMenu(false)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-900 hover:bg-slate-850 text-slate-300 hover:text-white border border-slate-800 text-[11px] font-bold cursor-pointer transition-all active:scale-95"
                    >
                      <Minimize2 className="h-3.5 w-3.5 text-slate-400" />
                      Thu nhỏ
                    </button>
                    <button
                      type="button"
                      onClick={() => setExpandedMode(false)}
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-rose-600 hover:bg-rose-700 text-white border-none text-[11px] font-bold cursor-pointer transition-all active:scale-95 shadow-md"
                    >
                      <X className="h-3.5 w-3.5" />
                      Thoát
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {/* Fixed Header & Tabs Container (Hides in full-screen expanded mode) */}
        {!expandedMode && (
          <header className="flex-shrink-0 border-b border-border bg-white dark:bg-[#0B192C] w-full text-left shadow-sm">
            <div className="mx-auto max-w-full px-6">
              <div className="flex h-16 items-center justify-between gap-6">
                <div className="flex items-center gap-3">
                  <img
                    src="https://kienthanhtin.com/wp-content/uploads/2026/06/cropped-Asset-6logo-avatar.png"
                    alt="Logo Kiên Thành Tín"
                    className="object-contain rounded-lg border border-slate-150 dark:border-slate-850 shadow-sm bg-white p-0.5"
                    style={{
                      width: "40px",
                      height: "40px",
                      minWidth: "40px",
                      minHeight: "40px",
                    }}
                  />
                  <div>
                    <p className="eyebrow">Executive Reporting</p>
                    <h1 className="font-display text-lg font-semibold leading-tight text-slate-900 dark:text-slate-100">
                      Báo cáo Quý — BSC & KPI{" "}
                      {departments?.find((d) => d.code === selectedDept)
                        ?.name || selectedDept}
                    </h1>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  {/* Department Switcher */}
                  <Select
                    value={selectedDept}
                    onValueChange={(val: string) => setSelectedDept(val)}
                  >
                    <SelectTrigger className="w-[140px] h-10 text-sm font-semibold bg-surface border border-input rounded-lg px-3 shadow-sm text-foreground focus:ring-1 focus:ring-accent cursor-pointer">
                      <SelectValue placeholder="Cấp báo cáo" />
                    </SelectTrigger>
                    <SelectContent className="bg-surface border border-border rounded-lg shadow-md z-[9999] font-sans">
                      {departments && departments.length > 0 ? (
                        departments.map((dept: any) => (
                          <SelectItem
                            key={dept.code}
                            value={dept.code}
                            className="text-sm font-semibold py-2 px-3 rounded-md hover:bg-secondary cursor-pointer text-slate-700 dark:text-slate-200"
                          >
                            {dept.name || dept.code}
                          </SelectItem>
                        ))
                      ) : (
                        <>
                          <SelectItem
                            value="IT"
                            className="text-sm font-semibold py-2 px-3 rounded-md hover:bg-secondary cursor-pointer text-slate-700 dark:text-slate-200"
                          >
                            Phòng IT
                          </SelectItem>
                          <SelectItem
                            value="CTY"
                            className="text-sm font-semibold py-2 px-3 rounded-md hover:bg-secondary cursor-pointer text-slate-700 dark:text-slate-200"
                          >
                            Toàn Công ty
                          </SelectItem>
                        </>
                      )}
                    </SelectContent>
                  </Select>

                  {/* Search Input */}
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Tìm KPI, chỉ số, phòng ban..."
                      className="h-10 w-72 rounded-lg border border-input bg-surface pl-9 pr-3 text-sm outline-none transition-all focus:border-accent focus:ring-2 focus:ring-accent/20"
                    />
                  </div>

                  {/* Export Button Dropdown */}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button
                        type="button"
                        className="inline-flex items-center gap-2 rounded-lg border border-input bg-surface px-3 h-10 text-sm font-medium hover:bg-muted cursor-pointer transition-colors"
                      >
                        <Download className="h-4 w-4" />
                        Xuất báo cáo
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent
                      align="end"
                      className="w-72 bg-surface border border-border rounded-lg shadow-md p-1.5 z-50 font-sans"
                    >
                      <div className="px-2.5 py-1.5 text-[10px] font-black text-blue-600 dark:text-blue-400 uppercase tracking-wider border-b border-border/80 mb-1 flex items-center justify-between">
                        <span>Báo cáo toàn diện (Đủ 3 Tab)</span>
                        <span className="bg-blue-100 text-blue-700 text-[9px] px-1.5 py-0.2 rounded font-bold">
                          Khuyên dùng
                        </span>
                      </div>
                      <DropdownMenuItem
                        onClick={() => triggerMergedPdf("A3_LANDSCAPE")}
                        className="flex items-center gap-2 px-3 py-2 text-xs font-bold rounded-md hover:bg-secondary cursor-pointer text-slate-800 dark:text-slate-100"
                      >
                        <FileText className="h-4 w-4 text-blue-600 shrink-0" />
                        A3 Ngang (Nhiều trang - Đủ 3 Tab)
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => triggerMergedPdf("AUTO_FIT")}
                        className="flex items-center gap-2 px-3 py-2 text-xs font-bold rounded-md hover:bg-secondary cursor-pointer text-slate-800 dark:text-slate-100"
                      >
                        <FileText className="h-4 w-4 text-blue-600 shrink-0" />
                        A3 Ngang (Trang cuộn liên tục - Đủ 3 Tab)
                      </DropdownMenuItem>

                      <div className="border-t border-border mt-1.5 pt-1"></div>
                      <div className="px-2.5 py-1 text-[10px] font-bold text-muted-foreground uppercase">
                        Chỉ xuất Tab đang xem (Đơn lẻ)
                      </div>
                      <DropdownMenuItem
                        onClick={() =>
                          setExportPdfTrigger((prev) => ({
                            count: prev.count + 1,
                            pageSize: "A3_LANDSCAPE",
                          }))
                        }
                        className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-md hover:bg-secondary cursor-pointer text-slate-600 dark:text-slate-300"
                      >
                        <FileText className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                        Tab hiện tại (Nhiều trang)
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() =>
                          setExportPdfTrigger((prev) => ({
                            count: prev.count + 1,
                            pageSize: "AUTO_FIT",
                          }))
                        }
                        className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-md hover:bg-secondary cursor-pointer text-slate-600 dark:text-slate-300"
                      >
                        <FileText className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                        Tab hiện tại (1 trang cuộn)
                      </DropdownMenuItem>

                      <div className="border-t border-border mt-1.5 pt-1"></div>
                      <div className="px-2.5 py-1 text-[10px] font-bold text-muted-foreground uppercase">
                        Định dạng thuyết trình & AI
                      </div>
                      <DropdownMenuItem
                        onClick={() => setExportPptxTrigger((prev) => prev + 1)}
                        className="flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-md hover:bg-secondary cursor-pointer text-slate-700 dark:text-slate-200"
                      >
                        <Presentation className="h-4 w-4 text-orange-500 shrink-0" />
                        Xuất PowerPoint (.pptx - Đủ nội dung)
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => handleExportEvidenceZip()}
                        className="flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-md hover:bg-secondary cursor-pointer text-slate-700 dark:text-slate-200"
                      >
                        <Archive className="h-4 w-4 text-emerald-500 shrink-0" />
                        Tải trọn bộ ảnh minh chứng (.zip)
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => triggerNotebookLMExport()}
                        className="flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-md hover:bg-secondary cursor-pointer text-slate-700 dark:text-slate-200"
                      >
                        <FileText className="h-4 w-4 text-purple-500 shrink-0" />
                        Tài liệu NotebookLM (.md)
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>

                  {/* Bản Gốc & Đính kèm Button */}
                  <button
                    type="button"
                    onClick={() => setIsKpiAttachmentOpen(true)}
                    className="inline-flex items-center gap-2 rounded-lg border border-input bg-surface px-4 h-10 text-sm font-medium hover:bg-muted cursor-pointer transition-colors text-slate-700 dark:text-slate-200"
                  >
                    <FileText className="h-4 w-4 text-amber-500" />
                    Bản gốc & Đính kèm
                  </button>

                  {/* Presentation Mode Button */}
                  <button
                    type="button"
                    onClick={() => {
                      setExpandedMode(true);
                      setShowMenu(true);
                    }}
                    className="inline-flex items-center gap-2 rounded-lg gradient-navy text-primary-foreground px-4 h-10 text-sm font-medium shadow-sm hover:opacity-95 cursor-pointer font-heading transition-opacity"
                  >
                    <Maximize2 className="h-4 w-4" />
                    Mở rộng
                  </button>
                </div>
              </div>

              <TabsList className="flex gap-1 p-1 bg-slate-100/80 dark:bg-slate-800/50 rounded-xl border border-slate-200/40 dark:border-slate-800/50 w-fit h-auto shadow-sm">
                <TabsTrigger
                  value="dashboard"
                  className="inline-flex items-center gap-1.5 px-4.5 py-2 text-sm font-bold rounded-lg transition-all data-[state=active]:bg-white dark:data-[state=active]:bg-slate-900 data-[state=active]:text-accent data-[state=active]:shadow-sm text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 font-heading border-none shadow-none"
                >
                  <LayoutDashboard className="h-3.5 w-3.5" />
                  {i18n.language === "vi" ? "Tổng quát" : "Overview"}
                </TabsTrigger>
                <TabsTrigger
                  value="bsc"
                  className="inline-flex items-center gap-1.5 px-4.5 py-2 text-sm font-bold rounded-lg transition-all data-[state=active]:bg-white dark:data-[state=active]:bg-slate-900 data-[state=active]:text-accent data-[state=active]:shadow-sm text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 font-heading border-none shadow-none"
                >
                  <TrendingUp className="h-3.5 w-3.5" />
                  BSC & KPI
                </TabsTrigger>
                <TabsTrigger
                  value="action-plan"
                  className="inline-flex items-center gap-1.5 px-4.5 py-2 text-sm font-bold rounded-lg transition-all data-[state=active]:bg-white dark:data-[state=active]:bg-slate-900 data-[state=active]:text-accent data-[state=active]:shadow-sm text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 font-heading border-none shadow-none"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {i18n.language === "vi"
                    ? "Hành động & Giải pháp"
                    : "Action Plan"}
                </TabsTrigger>
                <TabsTrigger
                  value="manage"
                  className="inline-flex items-center gap-1.5 px-4.5 py-2 text-sm font-bold rounded-lg transition-all data-[state=active]:bg-white dark:data-[state=active]:bg-slate-900 data-[state=active]:text-accent data-[state=active]:shadow-sm text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 font-heading border-none shadow-none"
                >
                  <ClipboardCheck className="h-3.5 w-3.5" />
                  {i18n.language === "vi" ? "Quản lý" : "Management"}
                </TabsTrigger>
                <TabsTrigger
                  value="history"
                  className="inline-flex items-center gap-1.5 px-4.5 py-2 text-sm font-bold rounded-lg transition-all data-[state=active]:bg-white dark:data-[state=active]:bg-slate-900 data-[state=active]:text-accent data-[state=active]:shadow-sm text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 font-heading border-none shadow-none"
                >
                  <History className="h-3.5 w-3.5" />
                  {i18n.language === "vi" ? "Lịch Sử" : "History"}
                </TabsTrigger>
                <TabsTrigger
                  value="formulas"
                  className="inline-flex items-center gap-1.5 px-4.5 py-2 text-sm font-bold rounded-lg transition-all data-[state=active]:bg-white dark:data-[state=active]:bg-slate-900 data-[state=active]:text-accent data-[state=active]:shadow-sm text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 font-heading border-none shadow-none"
                >
                  <FileText className="h-3.5 w-3.5" />
                  {i18n.language === "vi"
                    ? "Tra cứu Công thức"
                    : "Formula Lookup"}
                </TabsTrigger>
                <TabsTrigger
                  value="workflow"
                  className="inline-flex items-center gap-1.5 px-4.5 py-2 text-sm font-bold rounded-lg transition-all data-[state=active]:bg-white dark:data-[state=active]:bg-slate-900 data-[state=active]:text-accent data-[state=active]:shadow-sm text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 font-heading border-none shadow-none"
                >
                  <TrendingUp className="h-3.5 w-3.5" />
                  {i18n.language === "vi" ? "Quy trình BSC" : "BSC Workflow"}
                </TabsTrigger>
                <TabsTrigger
                  value="strategy"
                  className="inline-flex items-center gap-1.5 px-4.5 py-2 text-sm font-bold rounded-lg transition-all data-[state=active]:bg-white dark:data-[state=active]:bg-slate-900 data-[state=active]:text-accent data-[state=active]:shadow-sm text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 font-heading border-none shadow-none"
                >
                  <Target className="h-3.5 w-3.5" />
                  {i18n.language === "vi" ? "Thiết lập BSC (B1–B8)" : "BSC Setup (B1–B8)"}
                </TabsTrigger>
                <TabsTrigger
                  value="theme"
                  className="inline-flex items-center gap-1.5 px-4.5 py-2 text-sm font-bold rounded-lg transition-all data-[state=active]:bg-white dark:data-[state=active]:bg-slate-900 data-[state=active]:text-accent data-[state=active]:shadow-sm text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 font-heading border-none shadow-none"
                >
                  <Palette className="h-3.5 w-3.5" />
                  {i18n.language === "vi" ? "Thiết kế" : "Design"}
                </TabsTrigger>
              </TabsList>
            </div>
          </header>
        )}

        {/* Content Container inside Scroll Area */}
        <div className="flex-1 overflow-y-auto page-scroll-container">
          <div
            className={`mx-auto max-w-full w-full ${expandedMode ? "px-2 sm:px-3 pb-3" : "px-6 pb-8"}`}
            style={{
              paddingTop: expandedMode ? "0.25rem" : "1.5rem",
            }}
          >
            <TabsContent value="dashboard" className="mt-0">
              {showDashboard ? (
                <Suspense fallback={<div className="p-8 text-center text-sm text-muted-foreground">Đang tải dữ liệu...</div>}>
                  <QuarterlyDashboard
                    expandedMode={expandedMode}
                    searchQuery={searchQuery}
                    exportPdfTrigger={
                      activeTab === "dashboard"
                        ? exportPdfTrigger
                        : { count: 0, pageSize: "A4_LANDSCAPE" as const }
                    }
                    exportPptxTrigger={
                      activeTab !== "bsc" ? exportPptxTrigger : 0
                    }
                    selectedYear={selectedYear}
                    setSelectedYear={setSelectedYear}
                    selectedPeriod={selectedPeriod}
                    setSelectedPeriod={setSelectedPeriod}
                    selectedDept={selectedDept}
                  />
                </Suspense>
              ) : (
                <div className="flex flex-col items-center justify-center py-20 bg-slate-50 rounded-xl border border-slate-200">
                  <AlertCircle className="h-12 w-12 text-amber-500 mb-4" />
                  <h3 className="text-xl font-semibold">
                    {t("reports.restrictedAccess")}
                  </h3>
                  <p className="text-muted-foreground mt-2">
                    {t("reports.restrictedBODDesc")}
                  </p>
                </div>
              )}
            </TabsContent>

            <TabsContent value="bsc" className="mt-0">
              <Suspense fallback={<div className="p-8 text-center text-sm text-muted-foreground">Đang tải dữ liệu...</div>}>
                <BscInteractiveDashboard
                  expandedMode={expandedMode}
                  searchQuery={searchQuery}
                  exportPdfTrigger={
                    activeTab === "bsc"
                      ? exportPdfTrigger
                      : { count: 0, pageSize: "A4_LANDSCAPE" as const }
                  }
                  exportPptxTrigger={activeTab === "bsc" ? exportPptxTrigger : 0}
                  initialView="scorecard"
                  kpiViewMode={kpiViewMode}
                  onKpiViewModeChange={setKpiViewMode}
                  selectedYear={selectedYear}
                  setSelectedYear={setSelectedYear}
                  selectedPeriod={selectedPeriod}
                  setSelectedPeriod={setSelectedPeriod}
                  selectedDept={selectedDept}
                  setSelectedDept={setSelectedDept}
                />
              </Suspense>
            </TabsContent>

            <TabsContent value="action-plan" className="mt-0">
              <Suspense fallback={<div className="p-8 text-center text-sm text-muted-foreground">Đang tải dữ liệu...</div>}>
                <ActionPlanDashboard
                  selectedYear={selectedYear}
                  selectedPeriod={selectedPeriod}
                  expandedMode={expandedMode}
                  selectedDept={selectedDept}
                  exportPdfTrigger={
                    activeTab === "action-plan"
                      ? exportPdfTrigger
                      : { count: 0, pageSize: "A3_LANDSCAPE" }
                  }
                />
              </Suspense>
            </TabsContent>

            <TabsContent value="manage" className="mt-0">
              {showManagerView ? (
                <ManagerReportView />
              ) : (
                <div className="flex flex-col items-center justify-center py-20 bg-slate-50 rounded-xl border border-slate-200">
                  <AlertCircle className="h-12 w-12 text-amber-500 mb-4" />
                  <h3 className="text-xl font-semibold">
                    {t("reports.restrictedAccess")}
                  </h3>
                  <p className="text-muted-foreground mt-2">
                    {t("reports.restrictedBODDesc")}
                  </p>
                </div>
              )}
            </TabsContent>

            <TabsContent value="history" className="mt-0">
              <Card className="border border-border bg-surface shadow-sm rounded-xl">
                <CardHeader className="text-left font-heading border-b border-border py-4 px-6">
                  <span className="eyebrow block">DIỄN BIẾN ĐIỂM BSC</span>
                  <CardTitle className="text-sm font-bold mt-1 text-primary">
                    Lịch sử điểm số qua các quý
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-6 pb-4">
                  <div className="h-96 w-full">
                    <RechartsContainer width="100%" height="100%">
                      <LineChart
                        data={chartData}
                        margin={{ top: 20, right: 30, left: 0, bottom: 10 }}
                      >
                        <CartesianGrid
                          strokeDasharray="3 3"
                          vertical={false}
                          stroke="hsl(var(--border))"
                        />
                        <XAxis
                          dataKey="name"
                          tick={{
                            fontSize: 11,
                            fill: "hsl(var(--muted-foreground))",
                            fontWeight: 600,
                          }}
                          axisLine={{ stroke: "hsl(var(--border))" }}
                          tickLine={false}
                        />
                        <YAxis
                          domain={[50, 100]}
                          ticks={[50, 65, 80, 95, 100]}
                          tick={{
                            fontSize: 11,
                            fill: "hsl(var(--muted-foreground))",
                            fontWeight: 600,
                          }}
                          axisLine={{ stroke: "hsl(var(--border))" }}
                          tickLine={false}
                          tickFormatter={(value) => `${value}%`}
                        />
                        <ChartTooltip
                          formatter={(value) => [`${value}%`, "Điểm BSC"]}
                          contentStyle={{
                            backgroundColor: "hsl(var(--card))",
                            border: "1px solid hsl(var(--border))",
                            borderRadius: "8px",
                            fontSize: "12px",
                            fontWeight: 600,
                          }}
                        />
                        <Line
                          type="monotone"
                          dataKey="score"
                          stroke="#0F1B3D"
                          strokeWidth={3}
                          activeDot={{
                            r: 6,
                            fill: "#C9A84C",
                            stroke: "#0F1B3D",
                            strokeWidth: 2,
                          }}
                          dot={{
                            r: 4,
                            fill: "#C9A84C",
                            stroke: "#0F1B3D",
                            strokeWidth: 1.5,
                          }}
                        />
                      </LineChart>
                    </RechartsContainer>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent
              value="formulas"
              className="mt-0 animate-in fade-in duration-300 space-y-6"
            >
              <div className="rounded-lg border border-amber-200 bg-amber-50/70 px-4 py-2.5 text-xs text-amber-900">
                <b>Lưu ý (Ví dụ minh họa):</b> Các con số dưới đây là ví dụ cố định để giải thích công thức tính điểm BSC &amp; KPI, không phải số liệu thực tế của kỳ đang chọn. Ngưỡng kiểm tra tỷ trọng B7 (mặc định 50% / 70% / ±5%) được cấu hình động theo từng công ty &amp; năm trong tab <b>Thiết lập BSC (B1–B8)</b>.
              </div>
              {/* Ví dụ xuyên suốt section */}
              <Card className="border border-border bg-slate-50/50 dark:bg-slate-900/50 shadow-sm rounded-xl p-5 font-sans">
                <h3 className="text-md font-bold text-accent font-heading flex items-center gap-1.5 mb-1.5">
                  <Sparkles className="h-4.5 w-4.5 text-amber-500 animate-pulse" />
                  VÍ DỤ XUYÊN SUỐT: HÀNH TRÌNH TÍNH TOÁN CỦA KPI CRM (IT-2)
                </h3>
                <p className="text-xs text-muted-foreground mb-4">
                  Dưới đây là sơ đồ từng bước đi từ các công việc thực tế (WBS)
                  lên đến điểm đóng góp cuối cùng cho Công ty của chỉ số CRM để
                  anh dễ dàng nắm bắt toàn bộ logic:
                </p>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 relative">
                  {/* Step 1 */}
                  <div className="p-4 rounded-lg bg-white dark:bg-slate-950 border border-border/80 relative shadow-sm">
                    <div className="absolute top-2 right-2 text-[10px] font-extrabold text-slate-300 dark:text-slate-700">
                      BƯỚC 1
                    </div>
                    <h4 className="font-bold text-slate-800 dark:text-slate-200 text-xs mb-1.5 flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                      Tiến độ & Điểm nội bộ IT-2
                    </h4>
                    <div className="text-xs space-y-1.5 text-muted-foreground">
                      <p>
                        • CRM gồm 4 nhiệm vụ WBS. 3 nhiệm vụ đạt 100%, 1 nhiệm
                        vụ đạt 0%.
                      </p>
                      <p className="font-semibold text-primary">
                        ➔ Tiến độ IT-2 = (100%×3 + 0%) / 4 = 75%
                      </p>
                      <p className="font-semibold text-amber-600">
                        ➔ Điểm nội bộ IT = 75% × 20% (Trọng số IT) = 15.00%
                      </p>
                    </div>
                  </div>

                  {/* Step 2 */}
                  <div className="p-4 rounded-lg bg-white dark:bg-slate-950 border border-border/80 relative shadow-sm">
                    <div className="absolute top-2 right-2 text-[10px] font-extrabold text-slate-300 dark:text-slate-700">
                      BƯỚC 2
                    </div>
                    <h4 className="font-bold text-slate-800 dark:text-slate-200 text-xs mb-1.5 flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
                      Quy đổi Tiến độ lên CTY-8
                    </h4>
                    <div className="text-xs space-y-1.5 text-muted-foreground">
                      <p>
                        • CRM liên kết với mục tiêu CTY-8 (Trọng số Cty 5%).
                      </p>
                      <p>
                        • Trách nhiệm là "HCNS và tất cả" ➔ Tỷ lệ IT đóng góp kỹ
                        thuật là 50%.
                      </p>
                      <p className="font-semibold text-primary">
                        ➔ Tiến độ CTY-8 = 75% (Tiến độ IT) × 50% = 37.5% (Làm
                        tròn: 38%)
                      </p>
                    </div>
                  </div>

                  {/* Step 3 */}
                  <div className="p-4 rounded-lg bg-white dark:bg-slate-950 border border-border/80 relative shadow-sm">
                    <div className="absolute top-2 right-2 text-[10px] font-extrabold text-slate-300 dark:text-slate-700">
                      BƯỚC 3
                    </div>
                    <h4 className="font-bold text-slate-800 dark:text-slate-200 text-xs mb-1.5 flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                      Tính Điểm CTY-8 của IT
                    </h4>
                    <div className="text-xs space-y-1.5 text-muted-foreground">
                      <p>
                        • <strong>Điểm đóng góp tối đa (Mẫu số):</strong>
                      </p>
                      <p className="font-semibold text-amber-600 pl-2">
                        ➔ 50% (Đóng góp) × 5% (Trọng số Cty) = 2.50%
                      </p>
                      <p>
                        • <strong>Điểm đạt thực tế (Tử số):</strong>
                      </p>
                      <p className="font-semibold text-emerald-600 pl-2">
                        ➔ 37.5% (Tiến độ Cty) × 5% (Trọng số Cty) = 1.88%
                      </p>
                    </div>
                  </div>

                  {/* Step 4 */}
                  <div className="p-4 rounded-lg bg-white dark:bg-slate-950 border border-border/80 relative shadow-sm">
                    <div className="absolute top-2 right-2 text-[10px] font-extrabold text-slate-300 dark:text-slate-700">
                      BƯỚC 4
                    </div>
                    <h4 className="font-bold text-slate-800 dark:text-slate-200 text-xs mb-1.5 flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-purple-500"></span>
                      Tổng hợp lên đầu trang
                    </h4>
                    <div className="text-xs space-y-1.5 text-muted-foreground">
                      <p>
                        • <strong>Mẫu số điểm tối đa:</strong> 2.5% (CRM) + 5%
                        (Automation) + 6% (Dự án) = 13.50%
                      </p>
                      <p>
                        • <strong>Tử số điểm đạt thực tế:</strong> 1.88% (CRM) +
                        1.00% (Automation) + 4.3% (Dự án) = 7.18%
                      </p>
                      <p className="font-semibold text-primary">
                        ➔ Thẻ Điểm tổng: 7.18% / 13.50% (Hiệu suất 53.15%)
                      </p>
                    </div>
                  </div>
                </div>
              </Card>

              {/* Grid 2 cột */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 font-sans">
                {/* Column 1: Cấp Phòng IT */}
                <Card className="border border-border bg-surface shadow-sm rounded-xl">
                  <CardHeader className="text-left border-b border-border py-4 px-6 bg-slate-50/50 dark:bg-slate-900/50">
                    <span className="eyebrow block text-amber-600 font-heading">
                      ĐÁNH GIÁ NỘI BỘ PHÒNG BAN
                    </span>
                    <CardTitle className="text-lg font-bold text-primary font-heading mt-1">
                      Cấp Phòng IT
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Đo lường 100% năng lực tự hoàn thành các KPI nội bộ được
                      giao.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="p-6 space-y-6 text-sm">
                    {/* Formula 1 */}
                    <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-900/50 border border-slate-200/60 dark:border-slate-800/60">
                      <h4 className="font-bold text-primary mb-2">
                        1. Điểm quy đổi từng KPI
                      </h4>
                      <div className="font-mono text-xs bg-slate-100 dark:bg-slate-900 p-2 rounded text-center my-2 text-accent font-semibold">
                        Điểm quy đổi = % Đạt thực tế × Trọng số KPI
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        Ví dụ: CRM (IT-2) đạt 75%, trọng số 20% ➔ Điểm = 75% ×
                        20% = 15.00%
                      </p>
                    </div>

                    {/* Formula 2 */}
                    <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-900/50 border border-slate-200/60 dark:border-slate-800/60">
                      <h4 className="font-bold text-primary mb-2">
                        2. Điểm Tổng BSC Phòng IT
                      </h4>
                      <div className="font-mono text-xs bg-slate-100 dark:bg-slate-900 p-2 rounded text-center my-2 text-accent font-semibold">
                        Điểm Tổng BSC = Tổng điểm quy đổi của 6 KPI
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        Mẫu số tối đa là 100.00%. Điểm thực tế kỳ này: 56.75% /
                        100.00%.
                      </p>
                    </div>

                    {/* Formula 3 */}
                    <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-900/50 border border-slate-200/60 dark:border-slate-800/60">
                      <h4 className="font-bold text-primary mb-2">
                        3. Phân loại trạng thái RAG
                      </h4>
                      <div className="grid grid-cols-3 gap-2 text-center text-xs mt-2">
                        <div className="p-2 rounded bg-emerald-50 dark:bg-emerald-950/20 text-emerald-700 border border-emerald-100 font-semibold">
                          ≥ 75%
                          <br />
                          Đạt yêu cầu
                        </div>
                        <div className="p-2 rounded bg-amber-50 dark:bg-amber-950/20 text-amber-700 border border-amber-100 font-semibold">
                          50% - 74%
                          <br />
                          Cảnh báo
                        </div>
                        <div className="p-2 rounded bg-rose-50 dark:bg-rose-950/20 text-rose-700 border border-rose-100 font-semibold">
                          &lt; 50%
                          <br />
                          Chưa đạt
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground mt-2">
                        Hiệu suất IT là 56.75% ➔ Xếp loại Cảnh báo (Màu
                        Vàng/Cam).
                      </p>
                    </div>

                    {/* Formula 4 */}
                    <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-900/50 border border-slate-200/60 dark:border-slate-800/60">
                      <h4 className="font-bold text-primary mb-2">
                        4. Tiến độ công việc (WBS)
                      </h4>
                      <div className="font-mono text-xs bg-slate-100 dark:bg-slate-900 p-2 rounded text-center my-2 text-accent font-semibold">
                        Tiến độ = Trung bình cộng tiến độ 17 nhiệm vụ chi tiết
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        Tiến độ kỳ này đạt 63% (chưa có nhiệm vụ nào hoàn thành
                        100% nên hiển thị 0/17).
                      </p>
                    </div>
                  </CardContent>
                </Card>

                {/* Column 2: Cấp Công ty */}
                <Card className="border border-border bg-surface shadow-sm rounded-xl">
                  <CardHeader className="text-left border-b border-border py-4 px-6 bg-slate-50/50 dark:bg-slate-900/50">
                    <span className="eyebrow block text-blue-600 font-heading">
                      ĐÓNG GÓP CHIẾN LƯỢC
                    </span>
                    <CardTitle className="text-lg font-bold text-primary font-heading mt-1">
                      Cấp Công ty (IT đóng góp)
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Đánh giá số điểm thực tế IT đem về cho Công ty dựa trên
                      Trọng số và Tỷ lệ đóng góp.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="p-6 space-y-6 text-sm">
                    {/* Formula 1 */}
                    <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-900/50 border border-slate-200/60 dark:border-slate-800/60">
                      <h4 className="font-bold text-primary mb-2">
                        1. Điểm đóng góp của IT vào mỗi chỉ số
                      </h4>
                      <div className="font-mono text-xs bg-slate-100 dark:bg-slate-900 p-2 rounded text-center my-2 text-accent font-semibold">
                        Điểm đóng góp = Tiến độ IT × Tỷ lệ đóng góp × Trọng số
                        Cty
                      </div>
                      <div className="text-xs space-y-1.5 mt-2 text-muted-foreground">
                        <p>
                          • <strong>CRM (CTY-8):</strong> 75% tiến độ IT-2 × 50%
                          tỷ lệ × 5% trọng số = 1.88%
                        </p>
                        <p>
                          • <strong>Tự động hóa (CTY-9):</strong> 20% tiến độ
                          IT-6 × 50% tỷ lệ × 10% trọng số = 1.00%
                        </p>
                        <p>
                          • <strong>Dự án lớn (CTY-11):</strong> (71.67% tiến độ
                          TB × 60% tỷ lệ) × 10% trọng số = 4.30%
                        </p>
                      </div>
                    </div>

                    {/* Formula 2 */}
                    <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-900/50 border border-slate-200/60 dark:border-slate-800/60">
                      <h4 className="font-bold text-primary mb-2">
                        2. Tổng điểm đóng góp & Mẫu số Điểm tối đa
                      </h4>
                      <div className="font-mono text-xs bg-slate-100 dark:bg-slate-900 p-2 rounded text-center my-2 text-accent font-semibold">
                        Mẫu số tối đa = Σ (Tỷ lệ đóng góp × Trọng số Cty) =
                        13.50%
                      </div>
                      <div className="text-xs text-muted-foreground space-y-1.5 mt-2">
                        <p>
                          <strong>• Cách tính Mẫu số tối đa (13.50%):</strong>
                        </p>
                        <p className="pl-3">
                          CRM: 50% đóng góp × 5% trọng số = 2.50%
                        </p>
                        <p className="pl-3">
                          Automation: 50% đóng góp × 10% trọng số = 5.00%
                        </p>
                        <p className="pl-3">
                          Dự án lớn: 60% đóng góp × 10% trọng số = 6.00%
                        </p>
                        <p className="pl-3 font-semibold text-primary">
                          ➔ Tổng Điểm tối đa = 2.50% + 5.00% + 6.00% = 13.50%
                        </p>
                        <p>
                          <strong>
                            • Cách tính Điểm thực tế đạt được (7.18%):
                          </strong>
                        </p>
                        <p className="pl-3">
                          CRM: 37.5% tiến độ Cty × 5% trọng số = 1.88%
                        </p>
                        <p className="pl-3">
                          Automation: 10% tiến độ Cty × 10% trọng số = 1.00%
                        </p>
                        <p className="pl-3">
                          Dự án lớn: 43% tiến độ Cty × 10% trọng số = 4.30%
                        </p>
                        <p className="pl-3 font-semibold text-emerald-600">
                          ➔ Tổng Điểm đạt = 1.88% + 1.00% + 4.30% = 7.18%
                        </p>
                      </div>
                    </div>

                    {/* Formula 3 */}
                    <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-900/50 border border-slate-200/60 dark:border-slate-800/60">
                      <h4 className="font-bold text-primary mb-2">
                        3. Hiệu suất & Phân loại RAG cấp Công ty
                      </h4>
                      <div className="font-mono text-xs bg-slate-100 dark:bg-slate-900 p-2 rounded text-center my-2 text-accent font-semibold">
                        Hiệu suất = (Điểm đạt thực tế / 13.50%) × 100%
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        Hiệu suất thực tế: 7.18% / 13.50% = 53.15% ➔ Xếp loại
                        Cảnh báo (Màu Vàng/Cam).
                      </p>
                    </div>

                    {/* Project detail explanation */}
                    <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-900/50 border border-slate-200/60 dark:border-slate-800/60 text-xs">
                      <h4 className="font-bold text-primary mb-2 text-sm">
                        4. Chi tiết đóng góp cho mục tiêu Dự án lớn (CTY-11)
                      </h4>
                      <p className="mb-2">
                        IT chạy 3/5 dự án lớn của Công ty (mỗi dự án đóng góp
                        20% trong tổng số 10% trọng số của CTY-11):
                      </p>
                      <ul className="space-y-1 text-muted-foreground">
                        <li>
                          • Dự án CRM: 75% × 20% × 10% = 1.50% điểm đóng góp.
                        </li>
                        <li>
                          • Dự án Kho APP: 70% × 20% × 10% = 1.40% điểm đóng
                          góp.
                        </li>
                        <li>
                          • Dự án Mua hàng APP: 70% × 20% × 10% = 1.40% điểm
                          đóng góp.
                        </li>
                      </ul>
                      <p className="font-semibold text-primary mt-2">
                        ➔ Tổng cộng: 1.50% + 1.40% + 1.40% = 4.30% đóng góp vào
                        CTY-11.
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent
              value="workflow"
              className="mt-0 animate-in fade-in duration-300"
            >
              <BscWorkflowDiagram onNavigateTab={setActiveTab} />
            </TabsContent>

            <TabsContent
              value="strategy"
              className="mt-0 animate-in fade-in duration-300"
            >
              <BscStrategyModule />
            </TabsContent>

            <TabsContent
              value="theme"
              className="mt-0 animate-in fade-in duration-300"
            >
              {isAdmin ? (
                <ThemeSettings onThemeChange={setThemeConfig} />
              ) : (
                <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-6 text-center space-y-2">
                  <div className="text-sm font-bold text-amber-900">Chỉ Quản trị viên (Admin) được thay đổi Thiết kế toàn hệ thống</div>
                  <p className="text-xs text-amber-800">
                    Cấu hình giao diện ở tab này áp dụng cho toàn bộ người dùng trên hệ thống. Vui lòng liên hệ IT/Admin nếu cần điều chỉnh.
                  </p>
                </div>
              )}
            </TabsContent>
          </div>
        </div>
      </Tabs>

      <div
        className="bod-report-theme-root"
        style={{
          position: "fixed",
          top: "0px",
          left: isExportingMerged ? "0px" : "-99999px",
          width: "1920px",
          backgroundColor: "#ffffff",
          pointerEvents: "none",
          zIndex: -9999,
          ...getThemeStyles(themeConfig),
        }}
      >
        <Suspense fallback={null}>
          <div
            ref={mergedOverviewRef}
            className="w-full bod-report-theme-root bg-slate-50/40 p-6"
            style={{ width: "1920px", ...getThemeStyles(themeConfig) }}
          >
            <QuarterlyDashboard
              searchQuery=""
              exportPdfTrigger={{ count: 0, pageSize: "A4_LANDSCAPE" }}
              exportPptxTrigger={0}
              selectedYear={selectedYear}
              setSelectedYear={() => {}}
              selectedPeriod={selectedPeriod}
              setSelectedPeriod={() => {}}
              selectedDept={selectedDept}
            />
          </div>
          <div
            ref={mergedBscRef}
            className="w-full bod-report-theme-root bg-slate-50/40 p-6"
            style={{ width: "1920px", ...getThemeStyles(themeConfig) }}
          >
            <BscInteractiveDashboard
              searchQuery=""
              exportPdfTrigger={{ count: 0, pageSize: "A3_LANDSCAPE" }}
              exportPptxTrigger={0}
              initialView="scorecard"
              selectedYear={selectedYear}
              setSelectedYear={() => {}}
              selectedPeriod={selectedPeriod}
              setSelectedPeriod={() => {}}
              selectedDept={selectedDept}
              setSelectedDept={setSelectedDept}
              defaultKpiViewMode="table"
              kpiViewMode="table"
            />
          </div>
          <div
            ref={mergedActionPlanRef}
            className="w-full bod-report-theme-root bg-slate-50/40 p-6"
            style={{ width: "1920px", ...getThemeStyles(themeConfig) }}
          >
            <ActionPlanDashboard
              selectedYear={selectedYear}
              selectedPeriod={selectedPeriod}
              expandedMode={false}
              showAllSectionsForPrint={true}
              selectedDept={selectedDept}
            />
          </div>
        </Suspense>
      </div>

      {/* KPI Attachment & Original Tables Dialog */}
      <KpiAttachmentDialog
        open={isKpiAttachmentOpen}
        onOpenChange={setIsKpiAttachmentOpen}
      />
    </div>
  );
}
