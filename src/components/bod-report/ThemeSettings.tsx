import React, { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Save, RotateCcw, Check, Monitor, Sun, Moon, Languages } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "react-i18next";

export interface ThemeConfig {
  fontFamily: string;
  baseFontSize: string;
  borderRadius: string;
  primaryColor: string;
  tableDensity: string;
  dashboardCardSize: "Nhỏ gọn" | "Cân bằng" | "Rộng rãi";
  themeMode: "Sáng" | "Tối" | "Hệ thống";
  autoRefresh: "Tắt" | "5 phút" | "15 phút" | "30 phút";
  animations: "Mượt mà" | "Tối giản";
  language: "Tiếng Việt" | "English";
  numberFormat: "VN" | "US";
  dateFormat: "DD/MM/YYYY" | "YYYY-MM-DD";
  
  // Scope settings to allow fine-tuning per page/area
  scopeFontFamily: "Toàn hệ thống" | "Chỉ Báo cáo BOD";
  scopeFontSize: "Toàn hệ thống" | "Chỉ Báo cáo BOD";
  scopePrimaryColor: "Toàn hệ thống" | "Chỉ Báo cáo BOD";
  scopeTableDensity: "Toàn hệ thống" | "Chỉ Báo cáo BOD";
  scopeBorderRadius: "Toàn hệ thống" | "Chỉ Báo cáo BOD";
}

export const DEFAULT_THEME_CONFIG: ThemeConfig = {
  fontFamily: "Outfit",
  baseFontSize: "13px",
  borderRadius: "Mặc định",
  primaryColor: "Xanh lam",
  tableDensity: "Cân bằng",
  dashboardCardSize: "Cân bằng",
  themeMode: "Sáng",
  autoRefresh: "Tắt",
  animations: "Mượt mà",
  language: "Tiếng Việt",
  numberFormat: "VN",
  dateFormat: "DD/MM/YYYY",
  
  scopeFontFamily: "Chỉ Báo cáo BOD",
  scopeFontSize: "Chỉ Báo cáo BOD",
  scopePrimaryColor: "Chỉ Báo cáo BOD",
  scopeTableDensity: "Chỉ Báo cáo BOD",
  scopeBorderRadius: "Chỉ Báo cáo BOD"
};

const STORAGE_KEY = "bod-report-theme-config";

// Global DOM applicator for theme config, exported for App.tsx mount sync
export const applyThemeConfigToDOM = (config: ThemeConfig) => {
  if (typeof window === "undefined") return;
  const root = window.document.documentElement;
  
  // 1. Theme Mode (Light / Dark / System)
  root.classList.remove("light", "dark");
  if (config.themeMode === "Tối") {
    root.classList.add("dark");
  } else if (config.themeMode === "Sáng") {
    root.classList.add("light");
  } else {
    const systemTheme = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    root.classList.add(systemTheme);
  }
  
  // 2. Map config values to CSS Custom Properties
  const fonts: Record<string, string> = {
    "Plus Jakarta Sans": "'Plus Jakarta Sans', sans-serif",
    "Inter": "'Inter', sans-serif",
    "Outfit": "'Outfit', sans-serif",
    "Roboto": "'Roboto', sans-serif",
    "Montserrat": "'Montserrat', sans-serif",
    "System UI": "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
  };
  
  const sizes: Record<string, string> = {
    "11px": "11px",
    "12px": "12px",
    "13px": "13px",
    "14px": "14px",
    "15px": "15px"
  };
  const sizeVal = parseInt(sizes[config.baseFontSize] || "13px");
  const scale = sizeVal / 13;
  
  const radii: Record<string, string> = {
    "Sắc cạnh": "0px",
    "Hơi bo": "4px",
    "Mặc định": "8px",
    "Bo nhiều": "16px"
  };
  
  const densities: Record<string, string> = {
    "Siêu nén": "4px 8px",
    "Cân bằng": "8px 12px",
    "Rộng rãi": "12px 18px"
  };
  
  const colors: Record<string, string> = {
    "Đỏ Kiên Thành Tín": "0 100% 31%",
    "Xám tối giản": "215 25% 27%",
    "Xanh lam": "220 79% 15%",
    "Xanh lục bảo": "161 94% 20%",
    "Xanh chàm": "243 75% 30%"
  };
  
  const fontVal = fonts[config.fontFamily] || fonts["Outfit"];
  const radiusVal = radii[config.borderRadius] || radii["Mặc định"];
  const densityVal = densities[config.tableDensity] || densities["Cân bằng"];
  const primaryVal = colors[config.primaryColor] || colors["Xanh lam"];
  
  const cardSizes: Record<string, { padding: string; valueSize: string; titleSize: string; tracking: string }> = {
    "Nhỏ gọn": { padding: "12px 16px", valueSize: "1.25rem", titleSize: "9px", tracking: "0.06em" },
    "Cân bằng": { padding: "16px 20px", valueSize: "1.5rem", titleSize: "10px", tracking: "0.1em" },
    "Rộng rãi": { padding: "20px 24px", valueSize: "1.875rem", titleSize: "11px", tracking: "0.12em" }
  };
  
  const cardSizeVal = cardSizes[config.dashboardCardSize] || cardSizes["Cân bằng"];
  
  root.style.setProperty("--theme-font-family", fontVal);
  root.style.setProperty("--theme-font-scale", scale.toString());
  root.style.setProperty("--theme-border-radius", radiusVal);
  root.style.setProperty("--theme-table-padding", densityVal);
  root.style.setProperty("--global-theme-primary", primaryVal);
  root.style.setProperty("--theme-card-padding", cardSizeVal.padding);
  root.style.setProperty("--theme-card-value-size", cardSizeVal.valueSize);
  root.style.setProperty("--theme-card-title-size", cardSizeVal.titleSize);
  root.style.setProperty("--theme-card-title-tracking", cardSizeVal.tracking);
  
  // 3. Toggle Global Scope Overrides Classes dynamically on HTML root
  const toggleClass = (className: string, condition: boolean) => {
    if (condition) root.classList.add(className);
    else root.classList.remove(className);
  };
  
  toggleClass("global-theme-font", config.scopeFontFamily === "Toàn hệ thống");
  toggleClass("global-theme-scale", config.scopeFontSize === "Toàn hệ thống");
  toggleClass("global-theme-color", config.scopePrimaryColor === "Toàn hệ thống");
  toggleClass("global-theme-density", config.scopeTableDensity === "Toàn hệ thống");
  toggleClass("global-theme-radius", config.scopeBorderRadius === "Toàn hệ thống");
  toggleClass("reduced-motion", config.animations === "Tối giản");
};

interface ThemeSettingsProps {
  onThemeChange?: (theme: ThemeConfig) => void;
}

export function ThemeSettings({ onThemeChange }: ThemeSettingsProps) {
  const { toast } = useToast();
  const { i18n } = useTranslation();

  // Load initial configuration
  const [config, setConfig] = useState<ThemeConfig>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        return { ...DEFAULT_THEME_CONFIG, ...JSON.parse(stored) };
      }
    } catch (e) {
      console.error("Failed to load theme config from localStorage:", e);
    }
    return DEFAULT_THEME_CONFIG;
  });

  // Local state for interactive preview (temp changes before saving)
  const [tempConfig, setTempConfig] = useState<ThemeConfig>(config);

  useEffect(() => {
    setTempConfig(config);
  }, [config]);

  // Option lists
  const fontFamilies = ["Plus Jakarta Sans", "Inter", "Outfit", "Roboto", "Montserrat", "System UI"];
  
  const baseFontSizes = [
    { label: "Siêu nhỏ", size: "11px" },
    { label: "Nhỏ", size: "12px" },
    { label: "Chuẩn SCM", size: "13px" },
    { label: "Vừa phải", size: "14px" },
    { label: "Dễ đọc", size: "15px" }
  ];

  const borderRadii = ["Sắc cạnh", "Hơi bo", "Mặc định", "Bo nhiều"];

  const primaryColors = [
    { label: "Đỏ Kiên Thành Tín", colorClass: "bg-[#9F0000]", hex: "#9F0000" },
    { label: "Xám tối giản", colorClass: "bg-slate-500", hex: "#475569" },
    { label: "Xanh lam", colorClass: "bg-blue-600", hex: "#2563eb" },
    { label: "Xanh lục bảo", colorClass: "bg-emerald-600", hex: "#059669" },
    { label: "Xanh chàm", colorClass: "bg-indigo-600", hex: "#4f46e5" }
  ];

  const tableDensities = ["Siêu nén", "Cân bằng", "Rộng rãi"];
  const dashboardCardSizes: ("Nhỏ gọn" | "Cân bằng" | "Rộng rãi")[] = ["Nhỏ gọn", "Cân bằng", "Rộng rãi"];
  const themeModes: ("Sáng" | "Tối" | "Hệ thống")[] = ["Sáng", "Tối", "Hệ thống"];
  const refreshRates: ("Tắt" | "5 phút" | "15 phút" | "30 phút")[] = ["Tắt", "5 phút", "15 phút", "30 phút"];
  const animationOptions: ("Mượt mà" | "Tối giản")[] = ["Mượt mà", "Tối giản"];
  const languages: ("Tiếng Việt" | "English")[] = ["Tiếng Việt", "English"];
  const numberFormats: ("VN" | "US")[] = ["VN", "US"];
  const dateFormats: ("DD/MM/YYYY" | "YYYY-MM-DD")[] = ["DD/MM/YYYY", "YYYY-MM-DD"];

  // Handle Save
  const handleSave = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tempConfig));
      setConfig(tempConfig);
      
      // Apply UI Theme Settings immediately to DOM
      applyThemeConfigToDOM(tempConfig);

      // Apply i18n language instantly
      if (tempConfig.language === "English") {
        i18n.changeLanguage("en");
      } else {
        i18n.changeLanguage("vi");
      }

      if (onThemeChange) {
        onThemeChange(tempConfig);
      }
      
      // Dispatch custom event to trigger updates on other tabs immediately
      window.dispatchEvent(new CustomEvent("bod-theme-changed", { detail: tempConfig }));

      toast({
        title: "Lưu cấu hình thành công",
        description: "Các tùy chỉnh thiết kế và phạm vi áp dụng mới đã được áp dụng.",
        variant: "default"
      });
    } catch (e) {
      console.error("Failed to save theme config:", e);
      toast({
        title: "Lỗi lưu giao diện",
        description: "Không thể lưu tùy chọn cấu hình.",
        variant: "destructive"
      });
    }
  };

  // Handle Reset
  const handleReset = () => {
    setTempConfig(DEFAULT_THEME_CONFIG);
    toast({
      title: "Đã thiết lập lại",
      description: "Nhấp 'Lưu giao diện' để áp dụng lại cấu hình mặc định của hệ thống.",
      variant: "default"
    });
  };

  // Helper mappings for the preview box
  const getPreviewStyles = (c: ThemeConfig) => {
    const fonts: Record<string, string> = {
      "Plus Jakarta Sans": "'Plus Jakarta Sans', sans-serif",
      "Inter": "'Inter', sans-serif",
      "Outfit": "'Outfit', sans-serif",
      "Roboto": "'Roboto', sans-serif",
      "Montserrat": "'Montserrat', sans-serif",
      "System UI": "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
    };

    const sizes: Record<string, string> = {
      "11px": "0.7rem",
      "12px": "0.77rem",
      "13px": "0.85rem",
      "14px": "0.93rem",
      "15px": "1rem"
    };

    const radii: Record<string, string> = {
      "Sắc cạnh": "0px",
      "Hơi bo": "4px",
      "Mặc định": "8px",
      "Bo nhiều": "16px"
    };

    const colors: Record<string, string> = {
      "Đỏ Kiên Thành Tín": "#9F0000",
      "Xám tối giản": "#334155",
      "Xanh lam": "#0f1b3d",
      "Xanh lục bảo": "#064e3b",
      "Xanh chàm": "#312e81"
    };

    const paddings: Record<string, string> = {
      "Siêu nén": "4px 8px",
      "Cân bằng": "8px 12px",
      "Rộng rãi": "12px 18px"
    };

    return {
      fontFamily: fonts[c.fontFamily] || fonts["Plus Jakarta Sans"],
      fontSize: sizes[c.baseFontSize] || sizes["13px"],
      borderRadius: radii[c.borderRadius] || radii["Mặc định"],
      primaryColor: colors[c.primaryColor] || colors["Xanh lam"],
      cellPadding: paddings[c.tableDensity] || paddings["Cân bằng"]
    };
  };

  const preview = getPreviewStyles(tempConfig);

  return (
    <div className="space-y-6 font-sans">
      {/* Title Header */}
      <div className="flex flex-col text-left py-2">
        <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 font-heading">
          Giao diện & Thiết kế hệ thống
        </h2>
        <p className="text-xs text-muted-foreground mt-1">
          Cấu hình phong cách hiển thị, chế độ màu sắc, quy tắc bản địa hóa và tần suất cập nhật dữ liệu tự động.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Configurations Form */}
        <div className="lg:col-span-7 space-y-5 text-left">
          <Card className="border border-border shadow-sm rounded-xl bg-surface">
            <CardContent className="p-6 space-y-6">
              
              {/* Phân mục 1: Thiết kế giao diện */}
              <div className="border-l-4 border-red-500 pl-3 py-1 bg-red-50/50 dark:bg-red-950/20 rounded-r-lg">
                <span className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-widest font-heading">
                  1. Kiểu dáng & Thiết kế
                </span>
              </div>
              
              <div className="space-y-5">
                {/* 1.1. Phông chữ */}
                <div className="space-y-2">
                  <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
                    Phông chữ
                  </label>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                    {fontFamilies.map((font) => (
                      <button
                        key={font}
                        type="button"
                        onClick={() => setTempConfig(prev => ({ ...prev, fontFamily: font }))}
                        className={`h-10 px-3 text-xs font-semibold rounded-lg border text-left flex items-center justify-between cursor-pointer transition-all ${
                          tempConfig.fontFamily === font
                            ? "border-primary bg-primary/5 text-primary shadow-sm"
                            : "border-slate-200 hover:border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                        }`}
                        style={{ fontFamily: font === "System UI" ? "sans-serif" : `'${font}', sans-serif` }}
                      >
                        <span>{font}</span>
                        {tempConfig.fontFamily === font && <Check className="h-3.5 w-3.5 text-primary" />}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 1.2. Kích thước chữ gốc */}
                <div className="space-y-2">
                  <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
                    Kích thước chữ gốc
                  </label>
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
                    {baseFontSizes.map((item) => (
                      <button
                        key={item.size}
                        type="button"
                        onClick={() => setTempConfig(prev => ({ ...prev, baseFontSize: item.size }))}
                        className={`h-12 px-2.5 rounded-lg border flex flex-col justify-center text-left cursor-pointer transition-all ${
                          tempConfig.baseFontSize === item.size
                            ? "border-primary bg-primary/5 text-primary shadow-sm"
                            : "border-slate-200 hover:border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        <span className="text-[11px] font-bold truncate">{item.label}</span>
                        <span className="text-[9px] text-muted-foreground mt-0.5">{item.size}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* 1.3. Bán kính bo góc */}
                  <div className="space-y-2">
                    <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
                      Bán kính bo góc
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {borderRadii.map((radius) => (
                        <button
                          key={radius}
                          type="button"
                          onClick={() => setTempConfig(prev => ({ ...prev, borderRadius: radius }))}
                          className={`h-10 px-3 text-xs font-semibold rounded-lg border flex items-center justify-between cursor-pointer transition-all ${
                            tempConfig.borderRadius === radius
                              ? "border-primary bg-primary/5 text-primary shadow-sm"
                              : "border-slate-200 hover:border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                          }`}
                        >
                          <span>{radius}</span>
                          {tempConfig.borderRadius === radius && <Check className="h-3.5 w-3.5 text-primary" />}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 1.4. Mật độ hiển thị bảng */}
                  <div className="space-y-2">
                    <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
                      Mật độ hiển thị bảng
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {tableDensities.map((density) => (
                        <button
                          key={density}
                          type="button"
                          onClick={() => setTempConfig(prev => ({ ...prev, tableDensity: density }))}
                          className={`h-10 px-3 text-xs font-semibold rounded-lg border flex items-center justify-between cursor-pointer transition-all ${
                            tempConfig.tableDensity === density
                              ? "border-primary bg-primary/5 text-primary shadow-sm"
                              : "border-slate-200 hover:border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                          }`}
                        >
                          <span>{density}</span>
                          {tempConfig.tableDensity === density && <Check className="h-3.5 w-3.5 text-primary" />}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 1.5. Kích thước thẻ Dashboard */}
                  <div className="space-y-2">
                    <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
                      Kích thước thẻ Dashboard
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {dashboardCardSizes.map((size) => (
                        <button
                          key={size}
                          type="button"
                          onClick={() => setTempConfig(prev => ({ ...prev, dashboardCardSize: size }))}
                          className={`h-10 px-3 text-xs font-semibold rounded-lg border flex items-center justify-between cursor-pointer transition-all ${
                            tempConfig.dashboardCardSize === size
                              ? "border-primary bg-primary/5 text-primary shadow-sm"
                              : "border-slate-200 hover:border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                          }`}
                        >
                          <span>{size}</span>
                          {tempConfig.dashboardCardSize === size && <Check className="h-3.5 w-3.5 text-primary" />}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* 1.5. Màu sắc chủ đạo */}
                <div className="space-y-2">
                  <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
                    Màu sắc chủ đạo (Theme Accents)
                  </label>
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
                    {primaryColors.map((color) => (
                      <button
                        key={color.label}
                        type="button"
                        onClick={() => setTempConfig(prev => ({ ...prev, primaryColor: color.label }))}
                        className={`h-11 px-3 rounded-lg border flex items-center gap-2.5 text-xs font-semibold cursor-pointer transition-all ${
                          tempConfig.primaryColor === color.label
                            ? "border-primary bg-primary/5 text-primary shadow-sm"
                            : "border-slate-200 hover:border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        <span className={`w-3 h-3 rounded-full ${color.colorClass} border border-black/10`} />
                        <span className="flex-1 text-left truncate">{color.label}</span>
                        {tempConfig.primaryColor === color.label && <Check className="h-3.5 w-3.5 text-primary" />}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Phân mục 2: Chế độ hiển thị & Hiệu năng */}
              <div className="border-l-4 border-red-500 pl-3 py-1 bg-red-50/50 dark:bg-red-950/20 rounded-r-lg pt-4 border-t border-slate-100">
                <span className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-widest font-heading">
                  2. Chế độ hiển thị & Hiệu năng
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* 2.1. Chế độ màu sắc */}
                <div className="space-y-2">
                  <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
                    Chế độ màu sắc
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {themeModes.map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setTempConfig(prev => ({ ...prev, themeMode: mode }))}
                        className={`h-10 px-2 rounded-lg border flex items-center justify-center gap-1.5 text-xs font-semibold cursor-pointer transition-all ${
                          tempConfig.themeMode === mode
                            ? "border-primary bg-primary/5 text-primary shadow-sm"
                            : "border-slate-200 hover:border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        {mode === "Sáng" && <Sun className="h-3.5 w-3.5" />}
                        {mode === "Tối" && <Moon className="h-3.5 w-3.5" />}
                        {mode === "Hệ thống" && <Monitor className="h-3.5 w-3.5" />}
                        <span>{mode}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* 2.2. Hiệu ứng chuyển động */}
                <div className="space-y-2">
                  <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
                    Hiệu ứng chuyển cảnh (Animations)
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {animationOptions.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setTempConfig(prev => ({ ...prev, animations: opt }))}
                        className={`h-10 px-3 text-xs font-semibold rounded-lg border flex items-center justify-between cursor-pointer transition-all ${
                          tempConfig.animations === opt
                            ? "border-primary bg-primary/5 text-primary shadow-sm"
                            : "border-slate-200 hover:border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        <span>{opt}</span>
                        {tempConfig.animations === opt && <Check className="h-3.5 w-3.5 text-primary" />}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Phân mục 3: Bản địa hóa & Vận hành */}
              <div className="border-l-4 border-red-500 pl-3 py-1 bg-red-50/50 dark:bg-red-950/20 rounded-r-lg pt-4 border-t border-slate-100">
                <span className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-widest font-heading">
                  3. Bản địa hóa & Vận hành
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* 3.1. Ngôn ngữ */}
                <div className="space-y-2">
                  <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
                    Ngôn ngữ
                  </label>
                  <div className="grid grid-cols-1 gap-2">
                    <div className="flex gap-2">
                      {languages.map((lang) => (
                        <button
                          key={lang}
                          type="button"
                          onClick={() => setTempConfig(prev => ({ ...prev, language: lang }))}
                          className={`flex-1 h-10 px-2.5 text-xs font-semibold rounded-lg border flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                            tempConfig.language === lang
                              ? "border-primary bg-primary/5 text-primary shadow-sm"
                              : "border-slate-200 hover:border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                          }`}
                        >
                          <Languages className="h-3.5 w-3.5" />
                          <span>{lang}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* 3.2. Định dạng số */}
                <div className="space-y-2">
                  <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
                    Định dạng số
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {numberFormats.map((fmt) => (
                      <button
                        key={fmt}
                        type="button"
                        onClick={() => setTempConfig(prev => ({ ...prev, numberFormat: fmt }))}
                        className={`h-10 px-2 rounded-lg border flex flex-col justify-center items-center cursor-pointer transition-all ${
                          tempConfig.numberFormat === fmt
                            ? "border-primary bg-primary/5 text-primary shadow-sm"
                            : "border-slate-200 hover:border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        <span className="text-xs font-bold">{fmt === "VN" ? "Việt Nam (VN)" : "Quốc tế (US)"}</span>
                        <span className="text-[9px] text-muted-foreground mt-0.5">{fmt === "VN" ? "1.234,56" : "1,234.56"}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* 3.3. Tần suất làm mới */}
                <div className="space-y-2">
                  <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
                    Auto-refresh (TV Office)
                  </label>
                  <select
                    value={tempConfig.autoRefresh}
                    onChange={(e) => setTempConfig(prev => ({ ...prev, autoRefresh: e.target.value as any }))}
                    className="w-full h-10 px-3 border border-slate-200 rounded-lg bg-white text-xs font-semibold focus:ring-1 focus:ring-accent"
                  >
                    {refreshRates.map((rate) => (
                      <option key={rate} value={rate}>
                        {rate === "Tắt" ? "Không tự động làm mới" : `Tự động tải lại sau ${rate}`}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Phân mục 4: Phạm vi áp dụng & Tinh chỉnh từng Trang */}
              <div className="border-l-4 border-red-500 pl-3 py-1 bg-red-50/50 dark:bg-red-950/20 rounded-r-lg pt-4 border-t border-slate-100">
                <span className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-widest font-heading">
                  4. Phạm vi áp dụng & Tinh chỉnh từng Trang
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* 4.1. Phạm vi Phông chữ */}
                <div className="space-y-2">
                  <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
                    Áp dụng Phông chữ
                  </label>
                  <div className="flex gap-2">
                    {["Toàn hệ thống", "Chỉ Báo cáo BOD"].map((scope) => (
                      <button
                        key={scope}
                        type="button"
                        onClick={() => setTempConfig(prev => ({ ...prev, scopeFontFamily: scope as any }))}
                        className={`flex-1 h-10 px-2 text-xs font-semibold rounded-lg border cursor-pointer transition-all ${
                          tempConfig.scopeFontFamily === scope
                            ? "border-primary bg-primary/5 text-primary shadow-sm"
                            : "border-slate-200 hover:border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        {scope}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 4.2. Phạm vi Cỡ chữ */}
                <div className="space-y-2">
                  <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
                    Áp dụng Cỡ chữ (Scale)
                  </label>
                  <div className="flex gap-2">
                    {["Toàn hệ thống", "Chỉ Báo cáo BOD"].map((scope) => (
                      <button
                        key={scope}
                        type="button"
                        onClick={() => setTempConfig(prev => ({ ...prev, scopeFontSize: scope as any }))}
                        className={`flex-1 h-10 px-2 text-xs font-semibold rounded-lg border cursor-pointer transition-all ${
                          tempConfig.scopeFontSize === scope
                            ? "border-primary bg-primary/5 text-primary shadow-sm"
                            : "border-slate-200 hover:border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        {scope}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 4.3. Phạm vi Màu chủ đạo */}
                <div className="space-y-2">
                  <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
                    Áp dụng Màu chủ đạo
                  </label>
                  <div className="flex gap-2">
                    {["Toàn hệ thống", "Chỉ Báo cáo BOD"].map((scope) => (
                      <button
                        key={scope}
                        type="button"
                        onClick={() => setTempConfig(prev => ({ ...prev, scopePrimaryColor: scope as any }))}
                        className={`flex-1 h-10 px-2 text-xs font-semibold rounded-lg border cursor-pointer transition-all ${
                          tempConfig.scopePrimaryColor === scope
                            ? "border-primary bg-primary/5 text-primary shadow-sm"
                            : "border-slate-200 hover:border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        {scope}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 4.4. Phạm vi Mật độ bảng */}
                <div className="space-y-2">
                  <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
                    Áp dụng Mật độ bảng
                  </label>
                  <div className="flex gap-2">
                    {["Toàn hệ thống", "Chỉ Báo cáo BOD"].map((scope) => (
                      <button
                        key={scope}
                        type="button"
                        onClick={() => setTempConfig(prev => ({ ...prev, scopeTableDensity: scope as any }))}
                        className={`flex-1 h-10 px-2 text-xs font-semibold rounded-lg border cursor-pointer transition-all ${
                          tempConfig.scopeTableDensity === scope
                            ? "border-primary bg-primary/5 text-primary shadow-sm"
                            : "border-slate-200 hover:border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        {scope}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 4.5. Phạm vi Bo góc */}
                <div className="space-y-2">
                  <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
                    Áp dụng Bo góc
                  </label>
                  <div className="flex gap-2">
                    {["Toàn hệ thống", "Chỉ Báo cáo BOD"].map((scope) => (
                      <button
                        key={scope}
                        type="button"
                        onClick={() => setTempConfig(prev => ({ ...prev, scopeBorderRadius: scope as any }))}
                        className={`flex-1 h-10 px-2 text-xs font-semibold rounded-lg border cursor-pointer transition-all ${
                          tempConfig.scopeBorderRadius === scope
                            ? "border-primary bg-primary/5 text-primary shadow-sm"
                            : "border-slate-200 hover:border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        {scope}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleReset}
                  className="h-11 px-5 text-xs font-semibold border-slate-200 hover:bg-slate-50 text-slate-600 flex items-center gap-1.5 rounded-lg"
                >
                  <RotateCcw className="w-4 h-4" />
                  Khôi phục mặc định
                </Button>
                <Button
                  type="button"
                  onClick={handleSave}
                  className="h-11 px-6 text-xs font-semibold text-white shadow-sm flex items-center gap-1.5 rounded-lg"
                  style={{ backgroundColor: preview.primaryColor }}
                >
                  <Save className="w-4 h-4" />
                  Lưu cấu hình
                </Button>
              </div>

            </CardContent>
          </Card>
        </div>

        {/* RIGHT COLUMN: Live Visual Preview */}
        <div className="lg:col-span-5 space-y-4 text-left">
          <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 rounded-xl p-5 shadow-inner">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-4">
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Giao diện xem thử trực quan
              </span>
              <span className="bg-emerald-100 text-emerald-800 text-[10px] font-extrabold px-2 py-0.5 rounded-full uppercase tracking-wider">
                Live Play
              </span>
            </div>

            {/* Dynamic styled preview container */}
            <div 
              className={`border border-slate-200/80 p-5 shadow-sm overflow-x-auto transition-all ${
                tempConfig.themeMode === "Tối" 
                  ? "bg-slate-950 text-slate-100 border-slate-800" 
                  : "bg-white text-slate-800 border-slate-200"
              }`}
              style={{
                fontFamily: preview.fontFamily,
                fontSize: preview.fontSize,
                borderRadius: preview.borderRadius
              }}
            >
              <h3 className={`font-bold leading-tight ${tempConfig.themeMode === "Tối" ? "text-white" : "text-slate-900"}`} style={{ fontSize: '1.2em' }}>
                SCM Unified Workspace (Sample)
              </h3>
              <p className="text-slate-400 font-medium text-[0.85em] mt-1">
                Dự báo & chốt PO tuần này
              </p>

              {/* Sample Table */}
              <table className="w-full mt-4 border-collapse text-[0.9em] text-left">
                <thead>
                  <tr className="border-b border-slate-100 text-[0.85em] text-slate-500 font-bold uppercase tracking-wider">
                    <th style={{ padding: preview.cellPadding }}>SKU</th>
                    <th style={{ padding: preview.cellPadding }} className="text-right">Tồn thực tế</th>
                    <th style={{ padding: preview.cellPadding }} className="text-center">Trạng thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 dark:divide-slate-900 font-medium">
                  <tr>
                    <td style={{ padding: preview.cellPadding }} className="font-bold">24026 DYZV</td>
                    <td style={{ padding: preview.cellPadding }} className="text-right font-black">
                      {tempConfig.numberFormat === "VN" ? "24,00" : "24.00"}
                    </td>
                    <td style={{ padding: preview.cellPadding }} className="text-center">
                      <span className="bg-emerald-50 text-emerald-700 text-[0.8em] font-extrabold px-2 py-0.5 rounded border border-emerald-100 uppercase tracking-wide">
                        CÂN BẰNG
                      </span>
                    </td>
                  </tr>
                  <tr>
                    <td style={{ padding: preview.cellPadding }} className="font-bold">17111 KUBOTA</td>
                    <td style={{ padding: preview.cellPadding }} className="text-right font-black">
                      {tempConfig.numberFormat === "VN" ? "2,00" : "2.00"}
                    </td>
                    <td style={{ padding: preview.cellPadding }} className="text-center">
                      <span className="bg-rose-50 text-rose-700 text-[0.8em] font-extrabold px-2 py-0.5 rounded border border-rose-100 uppercase tracking-wide">
                        KHẨN CẤP
                      </span>
                    </td>
                  </tr>
                  <tr>
                    <td style={{ padding: preview.cellPadding }} className="font-bold">RKB 230/600</td>
                    <td style={{ padding: preview.cellPadding }} className="text-right font-black">
                      {tempConfig.numberFormat === "VN" ? "15,00" : "15.00"}
                    </td>
                    <td style={{ padding: preview.cellPadding }} className="text-center">
                      <span className="bg-amber-50 text-amber-700 text-[0.8em] font-extrabold px-2 py-0.5 rounded border border-amber-100 uppercase tracking-wide">
                        DỰ TỒN
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>

              {/* Sample Search input and action */}
              <div className="mt-5 space-y-2">
                <label className="text-[0.75em] font-bold text-slate-400 uppercase tracking-wider block">
                  Search SKU
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    disabled
                    value="24026 DYZV"
                    className={`flex-1 h-9 px-3 text-[0.9em] border border-slate-200 bg-slate-50 text-slate-700 font-semibold focus:outline-none ${
                      tempConfig.themeMode === "Tối" ? "bg-slate-900 border-slate-800 text-slate-300" : ""
                    }`}
                    style={{ borderRadius: `calc(${preview.borderRadius} * 0.75)` }}
                  />
                  <button
                    type="button"
                    className="h-9 px-4 text-[0.85em] font-extrabold text-white shadow-sm flex items-center justify-center transition-opacity"
                    style={{ 
                      backgroundColor: preview.primaryColor,
                      borderRadius: `calc(${preview.borderRadius} * 0.75)`
                    }}
                  >
                    Duyệt & Gửi ERP
                  </button>
                </div>
              </div>

              {/* Bottom advice info */}
              <p className="text-[0.8em] text-slate-400 italic mt-6 leading-relaxed border-t border-slate-100 dark:border-slate-800 pt-3">
                * Giao diện và kích thước chữ trên hộp xem thử này (và toàn bộ hệ thống thực tế bên dưới) đang co giãn và áp dụng phông chữ động theo thời gian thực khi bạn tương tác với các nút cấu hình bên trái!
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
