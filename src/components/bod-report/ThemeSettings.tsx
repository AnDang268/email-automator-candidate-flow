import React, { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Save,
  RotateCcw,
  Check,
  Monitor,
  Sun,
  Moon,
  Languages,
  Upload,
  Download,
  History,
  Eye,
  EyeOff,
  Split,
  FileJson,
  AlertTriangle,
  Undo2,
} from "lucide-react";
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

  dashboardHeroBg: string;
  dashboardHeroBgColor1: string;
  dashboardHeroBgColor2: string;

  // Scope settings to allow fine-tuning per page/area
  scopeFontFamily: "Toàn hệ thống" | "Báo cáo BOD & Wiki" | "Chỉ Báo cáo BOD";
  scopeFontSize: "Toàn hệ thống" | "Báo cáo BOD & Wiki" | "Chỉ Báo cáo BOD";
  scopePrimaryColor: "Toàn hệ thống" | "Báo cáo BOD & Wiki" | "Chỉ Báo cáo BOD";
  scopeTableDensity: "Toàn hệ thống" | "Báo cáo BOD & Wiki" | "Chỉ Báo cáo BOD";
  scopeBorderRadius: "Toàn hệ thống" | "Báo cáo BOD & Wiki" | "Chỉ Báo cáo BOD";

  // Granular Typography
  h1Size: string;
  h1Weight: string;
  h1LineHeight: string;
  h1LetterSpacing: string;
  h2Size: string;
  h2Weight: string;
  h2LineHeight: string;
  h2LetterSpacing: string;
  h3Size: string;
  h3Weight: string;
  h3LineHeight: string;
  h3LetterSpacing: string;
  bodySize: string;
  bodyWeight: string;
  bodyLineHeight: string;
  bodyLetterSpacing: string;
  captionSize: string;
  captionWeight: string;
  captionLineHeight: string;
  captionLetterSpacing: string;
  labelSize: string;
  labelWeight: string;
  labelLineHeight: string;
  labelLetterSpacing: string;

  // Semantic Colors
  colorSuccess: string;
  colorWarning: string;
  colorDanger: string;
  colorInfo: string;
  colorBgPage: string;
  colorBgCard: string;
  colorBgHover: string;
  colorBgDisabled: string;
  colorTextPrimary: string;
  colorTextSecondary: string;
  colorTextDisabled: string;

  // Spacing & Layout
  spacingMultiplier: number;
  containerMaxWidth: string;
  sidebarPin: "Pinned" | "Floating";

  // Component level settings
  buttonRadius: "Sắc cạnh" | "Hơi bo" | "Mặc định" | "Bo nhiều" | "Tròn (Pill)";
  buttonShadow:
    | "Không shadow"
    | "Shadow nhẹ"
    | "Shadow nổi"
    | "Shadow phát quang (glow)";
  buttonBgColor: string;
  buttonTextColor: string;
  buttonSize: "Nhỏ (Compact)" | "Mặc định (Standard)" | "Lớn (Spacious)";
  scopeButtonStyles: "Toàn hệ thống" | "Báo cáo BOD & Wiki" | "Chỉ Báo cáo BOD";
  iconStyle: "Outline" | "Filled";
  iconSize: "Nhỏ (14px)" | "Vừa (16px)" | "Lớn (18px)";
  tableBorders: "Có viền" | "Không viền";
  tableZebra: "Zebra (Dòng xen kẽ)" | "Không Zebra";

  // Accessibility
  highContrast: boolean;
  animationSpeed: "Tắt" | "0.5x" | "1x" | "1.5x";
}

export const DEFAULT_THEME_CONFIG: ThemeConfig = {
  fontFamily: "Montserrat",
  baseFontSize: "13px",
  borderRadius: "Mặc định",
  primaryColor: "Đỏ Kiên Thành Tín",
  tableDensity: "Cân bằng",
  dashboardCardSize: "Cân bằng",
  themeMode: "Sáng",
  autoRefresh: "Tắt",
  animations: "Mượt mà",
  language: "Tiếng Việt",
  numberFormat: "VN",
  dateFormat: "DD/MM/YYYY",

  dashboardHeroBg: "Mặc định (Navy)",
  dashboardHeroBgColor1: "#0a192f",
  dashboardHeroBgColor2: "#172a45",

  scopeFontFamily: "Chỉ Báo cáo BOD",
  scopeFontSize: "Chỉ Báo cáo BOD",
  scopePrimaryColor: "Toàn hệ thống",
  scopeTableDensity: "Chỉ Báo cáo BOD",
  scopeBorderRadius: "Chỉ Báo cáo BOD",

  // Granular Typography
  h1Size: "32px",
  h1Weight: "700",
  h1LineHeight: "1.2",
  h1LetterSpacing: "normal",
  h2Size: "24px",
  h2Weight: "600",
  h2LineHeight: "1.3",
  h2LetterSpacing: "normal",
  h3Size: "20px",
  h3Weight: "600",
  h3LineHeight: "1.35",
  h3LetterSpacing: "normal",
  bodySize: "13px",
  bodyWeight: "400",
  bodyLineHeight: "1.5",
  bodyLetterSpacing: "normal",
  captionSize: "11px",
  captionWeight: "400",
  captionLineHeight: "1.4",
  captionLetterSpacing: "normal",
  labelSize: "11px",
  labelWeight: "700",
  labelLineHeight: "1.2",
  labelLetterSpacing: "0.1em",

  // Semantic Colors
  colorSuccess: "#10b981",
  colorWarning: "#f59e0b",
  colorDanger: "#ef4444",
  colorInfo: "#3b82f6",
  colorBgPage: "#f8fafc",
  colorBgCard: "#ffffff",
  colorBgHover: "#f1f5f9",
  colorBgDisabled: "#e2e8f0",
  colorTextPrimary: "#0f172a",
  colorTextSecondary: "#475569",
  colorTextDisabled: "#94a3b8",

  // Spacing & Layout
  spacingMultiplier: 1.0,
  containerMaxWidth: "1440px",
  sidebarPin: "Pinned",

  // Component level settings
  buttonRadius: "Mặc định",
  buttonShadow: "Shadow nhẹ",
  buttonBgColor: "#9F0000",
  buttonTextColor: "#ffffff",
  buttonSize: "Mặc định (Standard)",
  scopeButtonStyles: "Toàn hệ thống",
  iconStyle: "Outline",
  iconSize: "Vừa (16px)",
  tableBorders: "Có viền",
  tableZebra: "Không Zebra",

  // Accessibility
  highContrast: false,
  animationSpeed: "1x",
};

const STORAGE_KEY = "bod-report-theme-config";
const BACKUP_KEY = "bod-report-theme-config-backup";

export interface PresetTheme {
  name: string;
  desc: string;
  colors: string[];
  config: Partial<ThemeConfig>;
}

export const PRESET_THEMES: PresetTheme[] = [
  {
    name: "Royal Navy & Gold (Mặc định)",
    desc: "Đẳng cấp hoàng gia, phong cách Bloomberg, Financial Times. Tone xanh navy trầm kết hợp điểm nhấn vàng gold.",
    colors: ["#0f1b3d", "#f4f6fa", "#10b981", "#ef4444"],
    config: {
      primaryColor: "Xanh lam",
      dashboardHeroBg: "Mặc định (Navy)",
      colorSuccess: "#10b981",
      colorWarning: "#f59e0b",
      colorDanger: "#ef4444",
      colorInfo: "#3b82f6",
      colorBgPage: "#f4f6fa",
      colorBgCard: "#ffffff",
      colorBgHover: "#e9ecf5",
      colorBgDisabled: "#e2e8f0",
      colorTextPrimary: "#0f172a",
      colorTextSecondary: "#475569",
      colorTextDisabled: "#94a3b8",
      buttonBgColor: "#0f1b3d",
      buttonTextColor: "#ffffff",
      borderRadius: "Mặc định",
      buttonRadius: "Mặc định",
      buttonShadow: "Shadow nhẹ",
    },
  },
  {
    name: "Forest Emerald & Mint",
    desc: "Tươi mới, tràn đầy năng lượng tăng trưởng và sinh thái. Tone xanh lục bảo kết hợp nền mint dịu nhẹ.",
    colors: ["#047857", "#f0f6f3", "#10b981", "#ef4444"],
    config: {
      primaryColor: "Xanh lục bảo",
      dashboardHeroBg: "Xanh lục bảo",
      colorSuccess: "#10b981",
      colorWarning: "#f59e0b",
      colorDanger: "#ef4444",
      colorInfo: "#3b82f6",
      colorBgPage: "#f0f6f3",
      colorBgCard: "#ffffff",
      colorBgHover: "#e2efe9",
      colorBgDisabled: "#e6ece9",
      colorTextPrimary: "#064e3b",
      colorTextSecondary: "#047857",
      colorTextDisabled: "#86bba7",
      buttonBgColor: "#047857",
      buttonTextColor: "#ffffff",
      borderRadius: "Bo nhiều",
      buttonRadius: "Bo nhiều",
      buttonShadow: "Shadow nhẹ",
    },
  },
  {
    name: "Sleek Slate & Charcoal",
    desc: "Tối giản, hiện đại và vô cùng tinh tế. Phù hợp cho những ai yêu thích sự gọn gàng, rõ ràng trong số liệu.",
    colors: ["#475569", "#f8fafc", "#059669", "#dc2626"],
    config: {
      primaryColor: "Xám tối giản",
      dashboardHeroBg: "Xám tối giản",
      colorSuccess: "#059669",
      colorWarning: "#d97706",
      colorDanger: "#dc2626",
      colorInfo: "#2563eb",
      colorBgPage: "#f8fafc",
      colorBgCard: "#ffffff",
      colorBgHover: "#f1f5f9",
      colorBgDisabled: "#e2e8f0",
      colorTextPrimary: "#0f172a",
      colorTextSecondary: "#475569",
      colorTextDisabled: "#94a3b8",
      buttonBgColor: "#475569",
      buttonTextColor: "#ffffff",
      borderRadius: "Hơi bo",
      buttonRadius: "Hơi bo",
      buttonShadow: "Shadow nhẹ",
    },
  },
  {
    name: "Modern Tech Indigo",
    desc: "Năng động, đậm chất SaaS và công nghệ số. Tone xanh chàm huyền bí kết hợp nền tím nhạt thời thượng.",
    colors: ["#4f46e5", "#f5f3ff", "#10b981", "#ef4444"],
    config: {
      primaryColor: "Xanh chàm",
      dashboardHeroBg: "Xanh chàm",
      colorSuccess: "#10b981",
      colorWarning: "#f59e0b",
      colorDanger: "#ef4444",
      colorInfo: "#3b82f6",
      colorBgPage: "#f5f3ff",
      colorBgCard: "#ffffff",
      colorBgHover: "#ede9fe",
      colorBgDisabled: "#e2e8f0",
      colorTextPrimary: "#1e1b4b",
      colorTextSecondary: "#4338ca",
      colorTextDisabled: "#94a3b8",
      buttonBgColor: "#4f46e5",
      buttonTextColor: "#ffffff",
      borderRadius: "Mặc định",
      buttonRadius: "Mặc định",
      buttonShadow: "Shadow phát quang (glow)",
    },
  },
  {
    name: "Brand Kiên Thành Tín",
    desc: "Tone đỏ thương hiệu đặc trưng của Kiên Thành Tín. Đậm đà bản sắc doanh nghiệp, nổi bật và nhiệt huyết.",
    colors: ["#9F0000", "#fafafa", "#10b981", "#ef4444"],
    config: {
      primaryColor: "Đỏ Kiên Thành Tín",
      dashboardHeroBg: "Đỏ Kiên Thành",
      colorSuccess: "#10b981",
      colorWarning: "#f59e0b",
      colorDanger: "#ef4444",
      colorInfo: "#3b82f6",
      colorBgPage: "#fafafa",
      colorBgCard: "#ffffff",
      colorBgHover: "#f1f5f9",
      colorBgDisabled: "#e2e8f0",
      colorTextPrimary: "#0f172a",
      colorTextSecondary: "#475569",
      colorTextDisabled: "#94a3b8",
      buttonBgColor: "#9F0000",
      buttonTextColor: "#ffffff",
      borderRadius: "Mặc định",
      buttonRadius: "Mặc định",
      buttonShadow: "Shadow nhẹ",
    },
  },
];

// Programmatic conversion helper from Hex code to space-separated HSL values
export function hexToHslStr(hex: string): string {
  if (!hex) return "0 0% 0%";
  hex = hex.replace(/^#/, "");
  if (hex.length === 3) {
    hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
  }
  if (hex.length !== 6) return "0 0% 0%";
  const r = parseInt(hex.substring(0, 2), 16) / 255;
  const g = parseInt(hex.substring(2, 4), 16) / 255;
  const b = parseInt(hex.substring(4, 6), 16) / 255;

  const max = Math.max(r, g, b),
    min = Math.min(r, g, b);
  let h = 0,
    s = 0,
    l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }
    h /= 6;
  }
  return `${Math.round(h * 360)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
}

// Helper to determine the best contrast color (White or Dark Slate) for a hex background color
export function getContrastColor(hex: string): string {
  if (!hex) return "#ffffff";
  let cleanHex = hex.replace(/^#/, "");
  if (cleanHex.length === 3) {
    cleanHex =
      cleanHex[0] +
      cleanHex[0] +
      cleanHex[1] +
      cleanHex[1] +
      cleanHex[2] +
      cleanHex[2];
  }
  if (cleanHex.length !== 6) return "#ffffff";
  const r = parseInt(cleanHex.substring(0, 2), 16);
  const g = parseInt(cleanHex.substring(2, 4), 16);
  const b = parseInt(cleanHex.substring(4, 6), 16);
  // YIQ luminance formula
  const yiq = (r * 299 + g * 587 + b * 114) / 1000;
  return yiq >= 128 ? "#0f172a" : "#ffffff";
}

// Relative luminance for WCAG compliance checking
function getLuminance(hex: string): number {
  hex = hex.replace(/^#/, "");
  if (hex.length === 3) {
    hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
  }
  if (hex.length !== 6) return 0;
  const r = parseInt(hex.substring(0, 2), 16) / 255;
  const g = parseInt(hex.substring(2, 4), 16) / 255;
  const b = parseInt(hex.substring(4, 6), 16) / 255;

  const a = [r, g, b].map((v) => {
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return a[0] * 0.2126 + a[1] * 0.7152 + a[2] * 0.0722;
}

export function calculateContrast(hex1: string, hex2: string): number {
  const l1 = getLuminance(hex1);
  const l2 = getLuminance(hex2);
  const brightest = Math.max(l1, l2);
  const darkest = Math.min(l1, l2);
  return parseFloat(((brightest + 0.05) / (darkest + 0.05)).toFixed(2));
}

export function isHexColorLight(hex: string): boolean {
  if (!hex) return false;
  const cleanHex = hex.replace(/^#/, "");
  if (cleanHex.length !== 6) return false;
  const r = parseInt(cleanHex.substring(0, 2), 16);
  const g = parseInt(cleanHex.substring(2, 4), 16);
  const b = parseInt(cleanHex.substring(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.6;
}

export function getHeroBgStyle(config: ThemeConfig): {
  background: string;
  isLight: boolean;
} {
  let background =
    "linear-gradient(135deg, #0a192f 0%, #0f2a4a 50%, #172a45 100%)";
  let isLight = false;

  switch (config.dashboardHeroBg) {
    case "Đỏ Kiên Thành":
      background =
        "linear-gradient(135deg, #7f0000 0%, #9F0000 50%, #5f0000 100%)";
      break;
    case "Xám tối giản":
      background =
        "linear-gradient(135deg, #334155 0%, #475569 50%, #1e293b 100%)";
      break;
    case "Xanh lục bảo":
      background =
        "linear-gradient(135deg, #064e3b 0%, #047857 50%, #022c22 100%)";
      break;
    case "Xanh chàm":
      background =
        "linear-gradient(135deg, #1e1b4b 0%, #312e81 50%, #111827 100%)";
      break;
    case "Tối tối giản":
      background =
        "linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #020617 100%)";
      break;
    case "Sáng tinh tế":
      background =
        "linear-gradient(135deg, #f8fafc 0%, #f1f5f9 50%, #e2e8f0 100%)";
      isLight = true;
      break;
    case "Màu đơn sắc": {
      const c1 = config.dashboardHeroBgColor1 || "#0a192f";
      background = c1;
      isLight = isHexColorLight(c1);
      break;
    }
    case "Màu chuyển sắc": {
      const c1 = config.dashboardHeroBgColor1 || "#0a192f";
      const c2 = config.dashboardHeroBgColor2 || "#172a45";
      background = `linear-gradient(135deg, ${c1} 0%, ${c2} 100%)`;
      isLight = isHexColorLight(c1) && isHexColorLight(c2);
      break;
    }
    case "Mặc định (Navy)":
    default:
      // Dynamically match primary brand color if Mặc định is chosen
      switch (config?.primaryColor) {
        case "Đỏ Kiên Thành Tín":
          background =
            "linear-gradient(135deg, #7f0000 0%, #9F0000 50%, #5f0000 100%)";
          break;
        case "Xám tối giản":
          background =
            "linear-gradient(135deg, #334155 0%, #475569 50%, #1e293b 100%)";
          break;
        case "Xanh lục bảo":
          background =
            "linear-gradient(135deg, #064e3b 0%, #047857 50%, #022c22 100%)";
          break;
        case "Xanh chàm":
          background =
            "linear-gradient(135deg, #1e1b4b 0%, #312e81 50%, #111827 100%)";
          break;
        default:
          background =
            "linear-gradient(135deg, #0a192f 0%, #0f2a4a 50%, #172a45 100%)";
          break;
      }
      break;
  }

  return { background, isLight };
}

// Global DOM applicator for theme config, exported for App.tsx mount sync
export const applyThemeConfigToDOM = (config: ThemeConfig) => {
  if (typeof window === "undefined") return;

  // Defer DOM styling updates to the next tick to prevent blocking the main thread during render (fixes INP)
  setTimeout(() => {
    const root = window.document.documentElement;

    // 1. Theme Mode (Light / Dark / System)
    root.classList.remove("light", "dark");
    if (config.themeMode === "Tối") {
      root.classList.add("dark");
    } else if (config.themeMode === "Sáng") {
      root.classList.add("light");
    } else {
      const systemTheme = window.matchMedia("(prefers-color-scheme: dark)")
        .matches
        ? "dark"
        : "light";
      root.classList.add(systemTheme);
    }

    // 2. Map config values to CSS Custom Properties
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
    const sizeVal = parseInt(sizes[config.baseFontSize] || "13px");
    const scale = sizeVal / 13;

    const radii: Record<string, string> = {
      "Sắc cạnh": "0px",
      "Hơi bo": "4px",
      "Mặc định": "8px",
      "Bo nhiều": "16px",
    };

    const densities: Record<string, string> = {
      "Siêu nén": "4px 8px",
      "Cân bằng": "8px 12px",
      "Rộng rãi": "12px 18px",
    };

    const colors: Record<string, string> = {
      "Đỏ Kiên Thành Tín": "0 100% 31%",
      "Xám tối giản": "215 25% 27%",
      "Xanh lam": "220 79% 15%",
      "Xanh lục bảo": "161 94% 20%",
      "Xanh chàm": "243 75% 30%",
    };

    const accentColors: Record<string, string> = {
      "Đỏ Kiên Thành Tín": "0 100% 96%",
      "Xám tối giản": "215 25% 94%",
      "Xanh lam": "210 100% 96%",
      "Xanh lục bảo": "161 94% 95%",
      "Xanh chàm": "243 75% 96%",
    };

    const accentForegroundColors: Record<string, string> = {
      "Đỏ Kiên Thành Tín": "0 100% 31%",
      "Xám tối giản": "215 25% 27%",
      "Xanh lam": "220 79% 15%",
      "Xanh lục bảo": "161 94% 20%",
      "Xanh chàm": "243 75% 30%",
    };

    const fontVal = fonts[config.fontFamily] || fonts["Montserrat"];
    const radiusVal = radii[config.borderRadius] || radii["Mặc định"];
    const densityVal = densities[config.tableDensity] || densities["Cân bằng"];
    const primaryVal = colors[config.primaryColor] || colors["Xanh lam"];
    const accentVal =
      accentColors[config.primaryColor] || accentColors["Xanh lam"];
    const accentForegroundVal =
      accentForegroundColors[config.primaryColor] ||
      accentForegroundColors["Xanh lam"];

    const cardSizes: Record<
      string,
      {
        padding: string;
        valueSize: string;
        titleSize: string;
        tracking: string;
      }
    > = {
      "Nhỏ gọn": {
        padding: "12px 16px",
        valueSize: "1.25rem",
        titleSize: "9px",
        tracking: "0.06em",
      },
      "Cân bằng": {
        padding: "16px 20px",
        valueSize: "1.5rem",
        titleSize: "10px",
        tracking: "0.1em",
      },
      "Rộng rãi": {
        padding: "20px 24px",
        valueSize: "1.875rem",
        titleSize: "11px",
        tracking: "0.12em",
      },
    };

    const cardSizeVal =
      cardSizes[config.dashboardCardSize] || cardSizes["Cân bằng"];

    root.style.setProperty("--theme-font-family", fontVal);
    root.style.setProperty("--theme-font-scale", scale.toString());
    root.style.setProperty("--theme-border-radius", radiusVal);
    root.style.setProperty("--theme-table-padding", densityVal);
    root.style.setProperty("--global-theme-primary", primaryVal);
    root.style.setProperty("--global-theme-accent", accentVal);
    root.style.setProperty(
      "--global-theme-accent-foreground",
      accentForegroundVal,
    );
    root.style.setProperty("--theme-card-padding", cardSizeVal.padding);
    root.style.setProperty("--theme-card-value-size", cardSizeVal.valueSize);
    root.style.setProperty("--theme-card-title-size", cardSizeVal.titleSize);
    root.style.setProperty("--theme-card-title-tracking", cardSizeVal.tracking);

    // Apply Granular Typography Scale
    root.style.setProperty("--theme-h1-size", config.h1Size || "32px");
    root.style.setProperty("--theme-h1-weight", config.h1Weight || "700");
    root.style.setProperty("--theme-h1-lh", config.h1LineHeight || "1.2");
    root.style.setProperty("--theme-h1-ls", config.h1LetterSpacing || "normal");

    root.style.setProperty("--theme-h2-size", config.h2Size || "24px");
    root.style.setProperty("--theme-h2-weight", config.h2Weight || "600");
    root.style.setProperty("--theme-h2-lh", config.h2LineHeight || "1.3");
    root.style.setProperty("--theme-h2-ls", config.h2LetterSpacing || "normal");

    root.style.setProperty("--theme-h3-size", config.h3Size || "20px");
    root.style.setProperty("--theme-h3-weight", config.h3Weight || "600");
    root.style.setProperty("--theme-h3-lh", config.h3LineHeight || "1.35");
    root.style.setProperty("--theme-h3-ls", config.h3LetterSpacing || "normal");

    root.style.setProperty("--theme-body-size", config.bodySize || "13px");
    root.style.setProperty("--theme-body-weight", config.bodyWeight || "400");
    root.style.setProperty("--theme-body-lh", config.bodyLineHeight || "1.5");
    root.style.setProperty(
      "--theme-body-ls",
      config.bodyLetterSpacing || "normal",
    );

    root.style.setProperty(
      "--theme-caption-size",
      config.captionSize || "11px",
    );
    root.style.setProperty(
      "--theme-caption-weight",
      config.captionWeight || "400",
    );
    root.style.setProperty(
      "--theme-caption-lh",
      config.captionLineHeight || "1.4",
    );
    root.style.setProperty(
      "--theme-caption-ls",
      config.captionLetterSpacing || "normal",
    );

    root.style.setProperty("--theme-label-size", config.labelSize || "11px");
    root.style.setProperty("--theme-label-weight", config.labelWeight || "700");
    root.style.setProperty("--theme-label-lh", config.labelLineHeight || "1.2");
    root.style.setProperty(
      "--theme-label-ls",
      config.labelLetterSpacing || "0.1em",
    );

    // Apply Spacing & Layout
    root.style.setProperty(
      "--theme-spacing-multiplier",
      (config.spacingMultiplier || 1.0).toString(),
    );
    root.style.setProperty(
      "--theme-container-max-width",
      config.containerMaxWidth || "1440px",
    );

    // Apply Dashboard Hero Background variables
    const { background: heroBg, isLight: isHeroLight } = getHeroBgStyle(config);
    root.style.setProperty("--theme-hero-bg", heroBg);
    root.style.setProperty(
      "--theme-hero-border",
      isHeroLight ? "rgba(15, 23, 42, 0.12)" : "rgba(245, 158, 11, 0.25)",
    );
    root.style.setProperty(
      "--theme-hero-divider",
      isHeroLight ? "rgba(15, 23, 42, 0.1)" : "rgba(51, 65, 85, 0.5)",
    );
    root.style.setProperty(
      "--theme-hero-progress-bg",
      isHeroLight ? "rgba(15, 23, 42, 0.08)" : "rgba(15, 23, 42, 0.6)",
    );
    root.style.setProperty(
      "--insights-text-white",
      isHeroLight ? "#0f172a" : "#ffffff",
    );
    root.style.setProperty(
      "--insights-text-light",
      isHeroLight ? "#334155" : "#f8fafc",
    );
    root.style.setProperty(
      "--insights-text-muted",
      isHeroLight ? "#64748b" : "#cbd5e1",
    );
    root.style.setProperty(
      "--insights-text-dimmed",
      isHeroLight ? "#94a3b8" : "#94a3b8",
    );

    // Apply Semantic & Surface Colors in HSL
    root.style.setProperty(
      "--success-custom",
      hexToHslStr(config.colorSuccess || "#10b981"),
    );
    root.style.setProperty(
      "--warning-custom",
      hexToHslStr(config.colorWarning || "#f59e0b"),
    );
    root.style.setProperty(
      "--danger-custom",
      hexToHslStr(config.colorDanger || "#ef4444"),
    );
    root.style.setProperty(
      "--info-custom",
      hexToHslStr(config.colorInfo || "#3b82f6"),
    );

    root.style.setProperty(
      "--bg-page-custom-hsl",
      hexToHslStr(config.colorBgPage || "#f8fafc"),
    );
    root.style.setProperty(
      "--bg-card-custom-hsl",
      hexToHslStr(config.colorBgCard || "#ffffff"),
    );
    root.style.setProperty(
      "--bg-hover-custom-hsl",
      hexToHslStr(config.colorBgHover || "#f1f5f9"),
    );
    root.style.setProperty(
      "--bg-disabled-custom-hsl",
      hexToHslStr(config.colorBgDisabled || "#e2e8f0"),
    );

    root.style.setProperty(
      "--text-primary-custom-hsl",
      hexToHslStr(config.colorTextPrimary || "#0f172a"),
    );
    root.style.setProperty(
      "--text-secondary-custom-hsl",
      hexToHslStr(config.colorTextSecondary || "#475569"),
    );
    root.style.setProperty(
      "--text-disabled-custom-hsl",
      hexToHslStr(config.colorTextDisabled || "#94a3b8"),
    );

    // Apply Button specs
    const btnRadii: Record<string, string> = {
      "Sắc cạnh": "0px",
      "Hơi bo": "4px",
      "Mặc định": radiusVal,
      "Bo nhiều": "16px",
      "Tròn (Pill)": "9999px",
    };
    const btnShadows: Record<string, string> = {
      "Không shadow": "none",
      "Shadow nhẹ": "0 1px 2px 0 rgba(0, 0, 0, 0.05)",
      "Shadow nổi":
        "0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)",
      "Shadow phát quang (glow)": `0 0 15px hsla(${primaryVal}, 0.35)`,
    };
    root.style.setProperty(
      "--theme-btn-radius",
      btnRadii[config.buttonRadius] || btnRadii["Mặc định"],
    );
    root.style.setProperty(
      "--theme-btn-shadow",
      btnShadows[config.buttonShadow] || btnShadows["Shadow nhẹ"],
    );

    // Apply custom button colors
    if (config.buttonBgColor) {
      root.style.setProperty("--theme-btn-bg-custom", config.buttonBgColor);
    } else {
      root.style.removeProperty("--theme-btn-bg-custom");
    }

    if (config.buttonTextColor) {
      root.style.setProperty("--theme-btn-text-custom", config.buttonTextColor);
    } else {
      root.style.removeProperty("--theme-btn-text-custom");
    }

    // Apply button size scale multiplier
    const btnScaleMultipliers: Record<string, string> = {
      "Nhỏ (Compact)": "0.85",
      "Mặc định (Standard)": "1.0",
      "Lớn (Spacious)": "1.15",
    };
    root.style.setProperty(
      "--theme-btn-scale-multiplier",
      btnScaleMultipliers[config.buttonSize] || "1.0",
    );

    // Apply Icons
    const iconSizes: Record<string, string> = {
      "Nhỏ (14px)": "14px",
      "Vừa (16px)": "16px",
      "Lớn (18px)": "18px",
    };
    root.style.setProperty(
      "--theme-icon-size",
      iconSizes[config.iconSize] || "16px",
    );
    root.style.setProperty(
      "--theme-icon-fill",
      config.iconStyle === "Filled" ? "currentColor" : "none",
    );
    root.style.setProperty(
      "--theme-icon-fill-opacity",
      config.iconStyle === "Filled" ? "0.15" : "0",
    );

    // 3. Toggle Global Scope Overrides Classes dynamically on HTML root
    const toggleClass = (className: string, condition: boolean) => {
      if (condition) root.classList.add(className);
      else root.classList.remove(className);
    };

    const pathname = window.location.pathname;
    const isBOD = 
      pathname.includes("/bod-report") || 
      pathname.includes("/settings") || 
      pathname.includes("/hr") ||
      pathname.includes("/calendar") ||
      pathname.includes("/public-calendar");
    const isWiki = pathname.includes("/wiki");

    const shouldApplyFont =
      config.scopeFontFamily === "Toàn hệ thống" ||
      (config.scopeFontFamily === "Báo cáo BOD & Wiki" && (isBOD || isWiki)) ||
      (config.scopeFontFamily === "Chỉ Báo cáo BOD" && isBOD);

    const shouldApplySize =
      config.scopeFontSize === "Toàn hệ thống" ||
      (config.scopeFontSize === "Báo cáo BOD & Wiki" && (isBOD || isWiki)) ||
      (config.scopeFontSize === "Chỉ Báo cáo BOD" && isBOD);

    const shouldApplyColor =
      config.scopePrimaryColor === "Toàn hệ thống" ||
      (config.scopePrimaryColor === "Báo cáo BOD & Wiki" && (isBOD || isWiki)) ||
      (config.scopePrimaryColor === "Chỉ Báo cáo BOD" && isBOD);

    const shouldApplyDensity =
      config.scopeTableDensity === "Toàn hệ thống" ||
      (config.scopeTableDensity === "Báo cáo BOD & Wiki" && (isBOD || isWiki)) ||
      (config.scopeTableDensity === "Chỉ Báo cáo BOD" && isBOD);

    const shouldApplyRadius =
      config.scopeBorderRadius === "Toàn hệ thống" ||
      (config.scopeBorderRadius === "Báo cáo BOD & Wiki" && (isBOD || isWiki)) ||
      (config.scopeBorderRadius === "Chỉ Báo cáo BOD" && isBOD);

    const shouldApplyButtons =
      config.scopeButtonStyles === "Toàn hệ thống" ||
      (config.scopeButtonStyles === "Báo cáo BOD & Wiki" && (isBOD || isWiki)) ||
      (config.scopeButtonStyles === "Chỉ Báo cáo BOD" && isBOD);

    toggleClass("global-theme-font", shouldApplyFont);
    toggleClass("global-theme-scale", shouldApplySize);
    toggleClass("global-theme-color", shouldApplyColor);
    toggleClass("global-theme-density", shouldApplyDensity);
    toggleClass("global-theme-radius", shouldApplyRadius);
    toggleClass("global-theme-buttons", shouldApplyButtons);
    toggleClass("reduced-motion", config.animations === "Tối giản");

    // Table styling modifiers
    toggleClass("table-borderless", config.tableBorders === "Không viền");
    toggleClass("table-zebra", config.tableZebra === "Zebra (Dòng xen kẽ)");

    // Accessibility classes
    toggleClass("high-contrast", !!config.highContrast);

    const speeds: Record<string, string> = {
      Tắt: "9999s",
      "0.5x": "2",
      "1x": "1",
      "1.5x": "0.67",
    };
    root.style.setProperty(
      "--theme-animation-duration-factor",
      speeds[config.animationSpeed] || "1",
    );
  }, 0);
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

  // Preview Mode: After (Xem thử), Before (Cấu hình cũ), Compare (So sánh song song)
  const [previewMode, setPreviewMode] = useState<
    "After" | "Before" | "Compare"
  >("After");

  // Version history state
  const [historyList, setHistoryList] = useState<
    { id: string; name: string; timestamp: number; config: ThemeConfig }[]
  >(() => {
    try {
      const stored = localStorage.getItem("bod-theme-history");
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  // Check if a backup exists
  const [hasBackup, setHasBackup] = useState<boolean>(() => {
    try {
      return !!localStorage.getItem(BACKUP_KEY);
    } catch {
      return false;
    }
  });

  // Collapsible sub-panel states
  const [showAdvancedTypo, setShowAdvancedTypo] = useState(false);
  const [showAdvancedColors, setShowAdvancedColors] = useState(false);
  const [showAdvancedLayout, setShowAdvancedLayout] = useState(false);
  const [showAdvancedComponents, setShowAdvancedComponents] = useState(false);

  useEffect(() => {
    setTempConfig(config);
  }, [config]);

  // Apply temporary changes instantly to the DOM and parent state for real-time live preview
  useEffect(() => {
    applyThemeConfigToDOM(tempConfig);
    if (onThemeChange) {
      onThemeChange(tempConfig);
    }
  }, [tempConfig, onThemeChange]);

  // Option lists
  const fontFamilies = [
    "Plus Jakarta Sans",
    "Inter",
    "Outfit",
    "Roboto",
    "Montserrat",
    "System UI",
  ];

  const baseFontSizes = [
    { label: "Siêu nhỏ", size: "11px" },
    { label: "Nhỏ", size: "12px" },
    { label: "Chuẩn SCM", size: "13px" },
    { label: "Vừa phải", size: "14px" },
    { label: "Dễ đọc", size: "15px" },
  ];

  const borderRadii = ["Sắc cạnh", "Hơi bo", "Mặc định", "Bo nhiều"];

  const primaryColors = [
    { label: "Đỏ Kiên Thành Tín", colorClass: "bg-[#9F0000]", hex: "#9F0000" },
    { label: "Xám tối giản", colorClass: "bg-slate-500", hex: "#475569" },
    { label: "Xanh lam", colorClass: "bg-blue-600", hex: "#2563eb" },
    { label: "Xanh lục bảo", colorClass: "bg-emerald-600", hex: "#059669" },
    { label: "Xanh chàm", colorClass: "bg-indigo-600", hex: "#4f46e5" },
  ];

  const dashboardHeroBgPresets = [
    {
      label: "Mặc định (Navy)",
      previewBg: "linear-gradient(135deg, #0a192f 0%, #172a45 100%)",
    },
    {
      label: "Đỏ Kiên Thành",
      previewBg: "linear-gradient(135deg, #7f0000 0%, #5f0000 100%)",
    },
    {
      label: "Xám tối giản",
      previewBg: "linear-gradient(135deg, #334155 0%, #1e293b 100%)",
    },
    {
      label: "Xanh lục bảo",
      previewBg: "linear-gradient(135deg, #064e3b 0%, #022c22 100%)",
    },
    {
      label: "Xanh chàm",
      previewBg: "linear-gradient(135deg, #1e1b4b 0%, #111827 100%)",
    },
    {
      label: "Tối tối giản",
      previewBg: "linear-gradient(135deg, #0f172a 0%, #020617 100%)",
    },
    {
      label: "Sáng tinh tế",
      previewBg: "linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%)",
    },
    { label: "Màu đơn sắc", previewBg: "#4f46e5" },
    {
      label: "Màu chuyển sắc",
      previewBg: "linear-gradient(135deg, #3b82f6 0%, #ec4899 100%)",
    },
  ];

  const tableDensities = ["Siêu nén", "Cân bằng", "Rộng rãi"];
  const dashboardCardSizes: ("Nhỏ gọn" | "Cân bằng" | "Rộng rãi")[] = [
    "Nhỏ gọn",
    "Cân bằng",
    "Rộng rãi",
  ];
  const themeModes: ("Sáng" | "Tối" | "Hệ thống")[] = [
    "Sáng",
    "Tối",
    "Hệ thống",
  ];
  const refreshRates: ("Tắt" | "5 phút" | "15 phút" | "30 phút")[] = [
    "Tắt",
    "5 phút",
    "15 phút",
    "30 phút",
  ];
  const animationOptions: ("Mượt mà" | "Tối giản")[] = ["Mượt mà", "Tối giản"];
  const languages: ("Tiếng Việt" | "English")[] = ["Tiếng Việt", "English"];
  const numberFormats: ("VN" | "US")[] = ["VN", "US"];
  const dateFormats: ("DD/MM/YYYY" | "YYYY-MM-DD")[] = [
    "DD/MM/YYYY",
    "YYYY-MM-DD",
  ];

  // Handle Save
  const handleSave = () => {
    try {
      // Save current configuration to backup key before overwriting
      const currentStored = localStorage.getItem(STORAGE_KEY);
      if (currentStored) {
        localStorage.setItem(BACKUP_KEY, currentStored);
        setHasBackup(true);
      }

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

      // Add to Version History list
      const timestamp = Date.now();
      const versionDate = new Date(timestamp);
      const versionName = `Bản ghi ${versionDate.getDate()}/${versionDate.getMonth() + 1}/${versionDate.getFullYear()} ${String(versionDate.getHours()).padStart(2, "0")}:${String(versionDate.getMinutes()).padStart(2, "0")}`;
      const newHistoryItem = {
        id: String(timestamp),
        name: versionName,
        timestamp,
        config: tempConfig,
      };
      const updatedHistory = [newHistoryItem, ...historyList].slice(0, 10);
      setHistoryList(updatedHistory);
      localStorage.setItem("bod-theme-history", JSON.stringify(updatedHistory));

      // Dispatch custom event to trigger updates on other tabs immediately
      window.dispatchEvent(
        new CustomEvent("bod-theme-changed", { detail: tempConfig }),
      );

      toast({
        title: "Lưu cấu hình thành công",
        description:
          "Các tùy chỉnh thiết kế và phạm vi áp dụng mới đã được áp dụng.",
        variant: "default",
      });
    } catch (e) {
      console.error("Failed to save theme config:", e);
      toast({
        title: "Lỗi lưu giao diện",
        description: "Không thể lưu tùy chọn cấu hình.",
        variant: "destructive",
      });
    }
  };

  // Handle Revert Backup (Undo last save)
  const handleRevertBackup = () => {
    try {
      const backup = localStorage.getItem(BACKUP_KEY);
      if (backup) {
        const parsedBackup = JSON.parse(backup);
        setTempConfig(parsedBackup);
        localStorage.setItem(STORAGE_KEY, backup);
        setConfig(parsedBackup);

        applyThemeConfigToDOM(parsedBackup);
        if (onThemeChange) {
          onThemeChange(parsedBackup);
        }
        window.dispatchEvent(
          new CustomEvent("bod-theme-changed", { detail: parsedBackup }),
        );

        toast({
          title: "Khôi phục thành công",
          description: "Giao diện đã quay lại cấu hình hoạt động trước đó.",
          variant: "default",
        });
      } else {
        toast({
          title: "Không có bản sao lưu",
          description: "Chưa tìm thấy cấu hình hoạt động trước đó.",
          variant: "destructive",
        });
      }
    } catch (e) {
      console.error("Failed to revert backup:", e);
    }
  };

  // Handle Reset
  const handleReset = () => {
    setTempConfig(DEFAULT_THEME_CONFIG);
    toast({
      title: "Đã thiết lập lại",
      description:
        "Nhấp 'Lưu giao diện' để áp dụng lại cấu hình mặc định của hệ thống.",
      variant: "default",
    });
  };

  // Handle Restore History Version
  const handleRestoreVersion = (versionConfig: ThemeConfig) => {
    setTempConfig(versionConfig);
    toast({
      title: "Đã nạp phiên bản lịch sử",
      description:
        "Xem thử trực quan bên phải và nhấn 'Lưu cấu hình' để áp dụng chính thức.",
      variant: "default",
    });
  };

  // Handle Export Configuration to JSON File
  const handleExportJSON = () => {
    try {
      const dataStr =
        "data:text/json;charset=utf-8," +
        encodeURIComponent(JSON.stringify(tempConfig, null, 2));
      const downloadAnchor = document.createElement("a");
      downloadAnchor.setAttribute("href", dataStr);
      downloadAnchor.setAttribute(
        "download",
        `bod-theme-config-${Date.now()}.json`,
      );
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
      toast({
        title: "Xuất file thành công",
        description: "Cấu hình hiện tại đã được tải xuống dưới dạng file JSON.",
        variant: "default",
      });
    } catch (e) {
      console.error("JSON Export error:", e);
    }
  };

  // Handle Import Configuration from JSON File
  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileReader = new FileReader();
    const files = e.target.files;
    if (!files || files.length === 0) return;

    fileReader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (
          parsed &&
          typeof parsed === "object" &&
          "fontFamily" in parsed &&
          "baseFontSize" in parsed
        ) {
          const merged = { ...DEFAULT_THEME_CONFIG, ...parsed };
          setTempConfig(merged);
          toast({
            title: "Nhập cấu hình thành công",
            description:
              "Dữ liệu cấu hình mới đã nạp vào Xem thử. Nhấn 'Lưu cấu hình' để lưu chính thức.",
            variant: "default",
          });
        } else {
          toast({
            title: "File không đúng định dạng",
            description: "JSON không chứa đúng cấu trúc cấu hình giao diện.",
            variant: "destructive",
          });
        }
      } catch (err) {
        toast({
          title: "Lỗi đọc tệp",
          description: "Không thể phân tích dữ liệu JSON từ file này.",
          variant: "destructive",
        });
      }
    };
    fileReader.readAsText(files[0]);
    e.target.value = ""; // clear
  };

  // Helper mappings for the preview box
  const getPreviewStyles = (c: ThemeConfig) => {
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
      "11px": "0.7rem",
      "12px": "0.77rem",
      "13px": "0.85rem",
      "14px": "0.93rem",
      "15px": "1rem",
    };

    const radii: Record<string, string> = {
      "Sắc cạnh": "0px",
      "Hơi bo": "4px",
      "Mặc định": "8px",
      "Bo nhiều": "16px",
    };

    const colors: Record<string, string> = {
      "Đỏ Kiên Thành Tín": "#9F0000",
      "Xám tối giản": "#334155",
      "Xanh lam": "#0f1b3d",
      "Xanh lục bảo": "#064e3b",
      "Xanh chàm": "#312e81",
    };

    const paddings: Record<string, string> = {
      "Siêu nén": "4px 8px",
      "Cân bằng": "8px 12px",
      "Rộng rãi": "12px 18px",
    };

    return {
      fontFamily: fonts[c.fontFamily] || fonts["Plus Jakarta Sans"],
      fontSize: sizes[c.baseFontSize] || sizes["13px"],
      borderRadius: radii[c.borderRadius] || radii["Mặc định"],
      primaryColor: colors[c.primaryColor] || colors["Xanh lam"],
      cellPadding: paddings[c.tableDensity] || paddings["Cân bằng"],
    };
  };

  const preview = getPreviewStyles(tempConfig);
  const currentSavedPreview = getPreviewStyles(config);

  return (
    <div className="space-y-6 font-sans">
      {/* Title Header */}
      <div className="flex flex-col text-left py-2">
        <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 font-heading">
          Giao diện & Thiết kế hệ thống
        </h2>
        <p className="text-xs text-muted-foreground mt-1">
          Cấu hình phong cách hiển thị, chế độ màu sắc, quy tắc bản địa hóa và
          tần suất cập nhật dữ liệu tự động.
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

              <div className="text-xs p-3.5 bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 dark:border-amber-500/10 rounded-xl font-semibold leading-relaxed">
                💡 <b>Xem trước trực quan (Live Preview):</b> Mọi thay đổi thiết
                kế sẽ hiển thị trực tiếp trên hệ thống ngay khi bấm chọn. Hãy
                nhấn nút <b>"Lưu cấu hình"</b> màu đỏ ở dưới cùng để lưu lại
                vĩnh viễn các tùy chỉnh này.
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
                        onClick={() =>
                          setTempConfig((prev) => ({
                            ...prev,
                            fontFamily: font,
                          }))
                        }
                        className={`h-10 px-3 text-xs font-semibold rounded-lg border text-left flex items-center justify-between cursor-pointer transition-all ${
                          tempConfig.fontFamily === font
                            ? "border-primary bg-primary/5 text-primary shadow-sm"
                            : "border-slate-200 hover:border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                        }`}
                        style={{
                          fontFamily:
                            font === "System UI"
                              ? "sans-serif"
                              : `'${font}', sans-serif`,
                        }}
                      >
                        <span>{font}</span>
                        {tempConfig.fontFamily === font && (
                          <Check className="h-3.5 w-3.5 text-primary" />
                        )}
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
                        onClick={() =>
                          setTempConfig((prev) => ({
                            ...prev,
                            baseFontSize: item.size,
                          }))
                        }
                        className={`h-12 px-2.5 rounded-lg border flex flex-col justify-center text-left cursor-pointer transition-all ${
                          tempConfig.baseFontSize === item.size
                            ? "border-primary bg-primary/5 text-primary shadow-sm"
                            : "border-slate-200 hover:border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        <span className="text-[11px] font-bold truncate">
                          {item.label}
                        </span>
                        <span className="text-[9px] text-muted-foreground mt-0.5">
                          {item.size}
                        </span>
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
                          onClick={() =>
                            setTempConfig((prev) => ({
                              ...prev,
                              borderRadius: radius,
                            }))
                          }
                          className={`h-10 px-3 text-xs font-semibold rounded-lg border flex items-center justify-between cursor-pointer transition-all ${
                            tempConfig.borderRadius === radius
                              ? "border-primary bg-primary/5 text-primary shadow-sm"
                              : "border-slate-200 hover:border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                          }`}
                        >
                          <span>{radius}</span>
                          {tempConfig.borderRadius === radius && (
                            <Check className="h-3.5 w-3.5 text-primary" />
                          )}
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
                          onClick={() =>
                            setTempConfig((prev) => ({
                              ...prev,
                              tableDensity: density,
                            }))
                          }
                          className={`h-10 px-3 text-xs font-semibold rounded-lg border flex items-center justify-between cursor-pointer transition-all ${
                            tempConfig.tableDensity === density
                              ? "border-primary bg-primary/5 text-primary shadow-sm"
                              : "border-slate-200 hover:border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                          }`}
                        >
                          <span>{density}</span>
                          {tempConfig.tableDensity === density && (
                            <Check className="h-3.5 w-3.5 text-primary" />
                          )}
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
                          onClick={() =>
                            setTempConfig((prev) => ({
                              ...prev,
                              dashboardCardSize: size,
                            }))
                          }
                          className={`h-10 px-3 text-xs font-semibold rounded-lg border flex items-center justify-between cursor-pointer transition-all ${
                            tempConfig.dashboardCardSize === size
                              ? "border-primary bg-primary/5 text-primary shadow-sm"
                              : "border-slate-200 hover:border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                          }`}
                        >
                          <span>{size}</span>
                          {tempConfig.dashboardCardSize === size && (
                            <Check className="h-3.5 w-3.5 text-primary" />
                          )}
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
                        onClick={() =>
                          setTempConfig((prev) => ({
                            ...prev,
                            primaryColor: color.label,
                          }))
                        }
                        className={`h-11 px-3 rounded-lg border flex items-center gap-2.5 text-xs font-semibold cursor-pointer transition-all ${
                          tempConfig.primaryColor === color.label
                            ? "border-primary bg-primary/5 text-primary shadow-sm"
                            : "border-slate-200 hover:border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        <span
                          className={`w-3 h-3 rounded-full ${color.colorClass} border border-black/10`}
                        />
                        <span className="flex-1 text-left truncate">
                          {color.label}
                        </span>
                        {tempConfig.primaryColor === color.label && (
                          <Check className="h-3.5 w-3.5 text-primary" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 1.6. Màu nền Banner Dashboard */}
                <div className="space-y-3 pt-2">
                  <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
                    Màu nền Banner Dashboard (Hero Background)
                  </label>

                  {/* Preset Grid */}
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
                    {dashboardHeroBgPresets.map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => {
                          const colorsMap: Record<
                            string,
                            { c1: string; c2: string }
                          > = {
                            "Mặc định (Navy)": { c1: "#0a192f", c2: "#172a45" },
                            "Đỏ Kiên Thành": { c1: "#7f0000", c2: "#5f0000" },
                            "Xám tối giản": { c1: "#334155", c2: "#1e293b" },
                            "Xanh lục bảo": { c1: "#064e3b", c2: "#022c22" },
                            "Xanh chàm": { c1: "#1e1b4b", c2: "#111827" },
                            "Tối tối giản": { c1: "#0f172a", c2: "#020617" },
                            "Sáng tinh tế": { c1: "#f8fafc", c2: "#e2e8f0" },
                          };
                          const mapped = colorsMap[preset.label];
                          setTempConfig((prev) => ({
                            ...prev,
                            dashboardHeroBg: preset.label,
                            dashboardHeroBgColor1: mapped
                              ? mapped.c1
                              : prev.dashboardHeroBgColor1,
                            dashboardHeroBgColor2: mapped
                              ? mapped.c2
                              : prev.dashboardHeroBgColor2,
                          }));
                        }}
                        className={`h-11 px-3 rounded-lg border flex items-center gap-2.5 text-xs font-semibold cursor-pointer transition-all ${
                          tempConfig.dashboardHeroBg === preset.label
                            ? "border-primary bg-primary/5 text-primary shadow-sm"
                            : "border-slate-200 hover:border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-300"
                        }`}
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-black/10 shrink-0"
                          style={{ background: preset.previewBg }}
                        />
                        <span className="flex-1 text-left truncate">
                          {preset.label}
                        </span>
                        {tempConfig.dashboardHeroBg === preset.label && (
                          <Check className="h-3.5 w-3.5 text-primary shrink-0" />
                        )}
                      </button>
                    ))}
                  </div>

                  {/* Custom Pickers if Solid/Gradient custom selected */}
                  {(tempConfig.dashboardHeroBg === "Màu đơn sắc" ||
                    tempConfig.dashboardHeroBg === "Màu chuyển sắc") && (
                    <div className="p-3 border border-slate-100 dark:border-slate-800 rounded-lg bg-slate-50/50 dark:bg-slate-900/50 flex flex-wrap gap-4 items-center animate-in fade-in duration-200">
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-slate-600 dark:text-slate-400">
                          {tempConfig.dashboardHeroBg === "Màu đơn sắc"
                            ? "Chọn màu nền:"
                            : "Màu bắt đầu (Start):"}
                        </span>
                        <input
                          type="color"
                          value={tempConfig.dashboardHeroBgColor1 || "#0a192f"}
                          onChange={(e) =>
                            setTempConfig((prev) => ({
                              ...prev,
                              dashboardHeroBgColor1: e.target.value,
                            }))
                          }
                          className="w-8 h-8 border rounded cursor-pointer p-0"
                        />
                        <input
                          type="text"
                          value={tempConfig.dashboardHeroBgColor1 || "#0a192f"}
                          onChange={(e) =>
                            setTempConfig((prev) => ({
                              ...prev,
                              dashboardHeroBgColor1: e.target.value,
                            }))
                          }
                          className="w-20 h-8 border rounded text-[11px] px-1 text-center font-mono dark:bg-slate-950 dark:border-slate-800"
                        />
                      </div>

                      {tempConfig.dashboardHeroBg === "Màu chuyển sắc" && (
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-slate-600 dark:text-slate-400">
                            Màu kết thúc (End):
                          </span>
                          <input
                            type="color"
                            value={
                              tempConfig.dashboardHeroBgColor2 || "#172a45"
                            }
                            onChange={(e) =>
                              setTempConfig((prev) => ({
                                ...prev,
                                dashboardHeroBgColor2: e.target.value,
                              }))
                            }
                            className="w-8 h-8 border rounded cursor-pointer p-0"
                          />
                          <input
                            type="text"
                            value={
                              tempConfig.dashboardHeroBgColor2 || "#172a45"
                            }
                            onChange={(e) =>
                              setTempConfig((prev) => ({
                                ...prev,
                                dashboardHeroBgColor2: e.target.value,
                              }))
                            }
                            className="w-20 h-8 border rounded text-[11px] px-1 text-center font-mono dark:bg-slate-950 dark:border-slate-800"
                          />
                        </div>
                      )}
                    </div>
                  )}

                  {/* Real-time mini card preview */}
                  <div className="pt-1.5 pb-2">
                    <span className="text-[10px] font-extrabold uppercase tracking-wide text-slate-500 dark:text-slate-400 block mb-1.5">
                      Xem trước thực tế (Real-time Preview)
                    </span>
                    {(() => {
                      let background =
                        "linear-gradient(135deg, #0a192f 0%, #172a45 100%)";
                      let isLight = false;
                      switch (tempConfig.dashboardHeroBg) {
                        case "Đỏ Kiên Thành":
                          background =
                            "linear-gradient(135deg, #7f0000 0%, #5f0000 100%)";
                          break;
                        case "Xám tối giản":
                          background =
                            "linear-gradient(135deg, #334155 0%, #1e293b 100%)";
                          break;
                        case "Xanh lục bảo":
                          background =
                            "linear-gradient(135deg, #064e3b 0%, #022c22 100%)";
                          break;
                        case "Xanh chàm":
                          background =
                            "linear-gradient(135deg, #1e1b4b 0%, #111827 100%)";
                          break;
                        case "Tối tối giản":
                          background =
                            "linear-gradient(135deg, #0f172a 0%, #020617 100%)";
                          break;
                        case "Sáng tinh tế":
                          background =
                            "linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%)";
                          isLight = true;
                          break;
                        case "Màu đơn sắc":
                          background =
                            tempConfig.dashboardHeroBgColor1 || "#0a192f";
                          isLight = isHexColorLight(background);
                          break;
                        case "Màu chuyển sắc":
                          background = `linear-gradient(135deg, ${tempConfig.dashboardHeroBgColor1 || "#0a192f"} 0%, ${tempConfig.dashboardHeroBgColor2 || "#172a45"} 100%)`;
                          isLight =
                            isHexColorLight(
                              tempConfig.dashboardHeroBgColor1 || "#0a192f",
                            ) &&
                            isHexColorLight(
                              tempConfig.dashboardHeroBgColor2 || "#172a45",
                            );
                          break;
                        default:
                          break;
                      }
                      return (
                        <div
                          className="p-4 rounded-xl border flex flex-col justify-between h-28 relative overflow-hidden transition-all duration-300 font-heading shadow-inner"
                          style={{
                            background,
                            borderColor: isLight
                              ? "rgba(15, 23, 42, 0.12)"
                              : "rgba(245, 158, 11, 0.25)",
                            color: isLight ? "#0f172a" : "#ffffff",
                          }}
                        >
                          <div className="absolute top-0 right-0 w-32 h-32 bg-accent/5 rounded-full blur-xl pointer-events-none"></div>
                          <div className="flex justify-between items-start z-10">
                            <span className="text-[9px] font-bold tracking-widest uppercase">
                              ★ BẢNG ĐIỂM ĐIỀU HÀNH BSC
                            </span>
                            <span
                              className="px-2 py-0.5 rounded-full text-[8px] font-black tracking-wider uppercase border"
                              style={{
                                color: isLight ? "#0f172a" : "#fbbf24",
                                borderColor: isLight
                                  ? "rgba(15, 23, 42, 0.2)"
                                  : "rgba(251, 191, 36, 0.4)",
                                backgroundColor: isLight
                                  ? "rgba(15, 23, 42, 0.05)"
                                  : "rgba(251, 191, 36, 0.1)",
                              }}
                            >
                              CẢNH BÁO
                            </span>
                          </div>
                          <div className="flex items-baseline gap-2 z-10">
                            <span className="text-3xl font-black tracking-tighter">
                              58.4%
                            </span>
                            <span className="text-[10px] opacity-70">
                              Khởi đầu → Mục tiêu 100%
                            </span>
                          </div>
                          <div className="text-[10px] opacity-80 leading-snug z-10 truncate">
                            Màu nền sẽ thay đổi thực tế trên Dashboard banner
                            sau khi lưu cấu hình.
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </div>

                {/* 1.7. Cấu hình Typography nâng cao (H1, H2, H3, Body, Caption, Label) */}
                <div className="border border-slate-200 rounded-lg overflow-hidden bg-slate-50/50 dark:bg-slate-900/50">
                  <button
                    type="button"
                    onClick={() => setShowAdvancedTypo(!showAdvancedTypo)}
                    className="w-full h-11 px-4 text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center justify-between hover:bg-slate-100/50 transition-colors"
                  >
                    <span>
                      1.7 Cấu hình chi tiết phông chữ (Typography Scale)
                    </span>
                    <span className="text-muted-foreground">
                      {showAdvancedTypo ? "▼ Thu gọn" : "▲ Mở rộng"}
                    </span>
                  </button>

                  {showAdvancedTypo && (
                    <div className="p-4 border-t border-slate-200 grid grid-cols-1 md:grid-cols-2 gap-4 bg-white dark:bg-slate-950">
                      {[
                        { key: "h1", label: "Tiêu đề trang (H1)" },
                        { key: "h2", label: "Tiêu đề mục (H2)" },
                        { key: "h3", label: "Tiêu đề Card/Popup (H3)" },
                        {
                          key: "body",
                          label: "Văn bản chính/Popup Body (Body)",
                        },
                        {
                          key: "caption",
                          label: "Chú thích/Tooltip (Caption)",
                        },
                        {
                          key: "label",
                          label: "Nhãn trường/Form label (Label)",
                        },
                      ].map((tier) => (
                        <div
                          key={tier.key}
                          className="space-y-2 border border-slate-100 p-3 rounded bg-slate-50/30"
                        >
                          <span className="text-[10px] font-extrabold uppercase tracking-wide text-slate-500 block">
                            {tier.label}
                          </span>
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <span className="text-[9px] text-muted-foreground">
                                Kích thước (size)
                              </span>
                              <input
                                type="text"
                                value={(tempConfig as any)[`${tier.key}Size`]}
                                onChange={(e) =>
                                  setTempConfig((prev) => ({
                                    ...prev,
                                    [`${tier.key}Size`]: e.target.value,
                                  }))
                                }
                                className="w-full h-8 px-2 border rounded text-xs"
                              />
                            </div>
                            <div>
                              <span className="text-[9px] text-muted-foreground">
                                Độ dày (weight)
                              </span>
                              <select
                                value={(tempConfig as any)[`${tier.key}Weight`]}
                                onChange={(e) =>
                                  setTempConfig((prev) => ({
                                    ...prev,
                                    [`${tier.key}Weight`]: e.target.value,
                                  }))
                                }
                                className="w-full h-8 px-1.5 border rounded text-xs bg-white"
                              >
                                <option value="400">Regular (400)</option>
                                <option value="500">Medium (500)</option>
                                <option value="600">Semibold (600)</option>
                                <option value="700">Bold (700)</option>
                              </select>
                            </div>
                          </div>
                          <div className="grid grid-cols-2 gap-2 mt-1">
                            <div>
                              <span className="text-[9px] text-muted-foreground">
                                Dòng (line-height)
                              </span>
                              <input
                                type="text"
                                value={
                                  (tempConfig as any)[`${tier.key}LineHeight`]
                                }
                                onChange={(e) =>
                                  setTempConfig((prev) => ({
                                    ...prev,
                                    [`${tier.key}LineHeight`]: e.target.value,
                                  }))
                                }
                                className="w-full h-8 px-2 border rounded text-xs"
                              />
                            </div>
                            <div>
                              <span className="text-[9px] text-muted-foreground">
                                Khách cách chữ (tracking)
                              </span>
                              <input
                                type="text"
                                value={
                                  (tempConfig as any)[
                                    `${tier.key}LetterSpacing`
                                  ]
                                }
                                onChange={(e) =>
                                  setTempConfig((prev) => ({
                                    ...prev,
                                    [`${tier.key}LetterSpacing`]:
                                      e.target.value,
                                  }))
                                }
                                className="w-full h-8 px-2 border rounded text-xs"
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* 1.8. Bảng màu ngữ nghĩa & Các cấp nền (Semantic Colors & Surface Levels) */}
                <div className="border border-slate-200 rounded-lg overflow-hidden bg-slate-50/50 dark:bg-slate-900/50">
                  <button
                    type="button"
                    onClick={() => setShowAdvancedColors(!showAdvancedColors)}
                    className="w-full h-11 px-4 text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center justify-between hover:bg-slate-100/50 transition-colors"
                  >
                    <span>
                      1.8 Bảng màu ngữ nghĩa & Cấp độ nền (Colors & Contrast)
                    </span>
                    <span className="text-muted-foreground">
                      {showAdvancedColors ? "▼ Thu gọn" : "▲ Mở rộng"}
                    </span>
                  </button>

                  {showAdvancedColors && (
                    <div className="p-4 border-t border-slate-200 space-y-4 bg-white dark:bg-slate-950">
                      {/* Chọn nhanh Bộ Màu Sắc Chuẩn (Color Presets) */}
                      <div className="border-b border-slate-100 dark:border-slate-800 pb-5">
                        <div className="flex flex-col mb-3">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                            Bộ sưu tập màu sắc chuẩn (Design Presets)
                          </span>
                          <span className="text-[10px] text-muted-foreground mt-0.5">
                            Chọn nhanh cấu hình màu được phối sẵn tối ưu về độ
                            tương phản, thẩm mỹ và sự hiện đại.
                          </span>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {PRESET_THEMES.map((theme) => {
                            const isSelected =
                              tempConfig.primaryColor ===
                                theme.config.primaryColor &&
                              tempConfig.colorBgPage?.toLowerCase() ===
                                theme.config.colorBgPage?.toLowerCase() &&
                              tempConfig.colorSuccess?.toLowerCase() ===
                                theme.config.colorSuccess?.toLowerCase();

                            return (
                              <button
                                key={theme.name}
                                type="button"
                                onClick={() => {
                                  setTempConfig((prev) => ({
                                    ...prev,
                                    ...theme.config,
                                  }));
                                  toast({
                                    title: `Đã áp dụng: ${theme.name}`,
                                    description:
                                      "Nhấp 'Lưu cấu hình' để áp dụng chính thức cho hệ thống.",
                                    variant: "default",
                                  });
                                }}
                                className={`p-3 rounded-xl border text-left flex flex-col justify-between hover:bg-slate-50 dark:hover:bg-slate-900/40 cursor-pointer transition-all ${
                                  isSelected
                                    ? "border-primary bg-primary/5 ring-1 ring-primary shadow-sm"
                                    : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300"
                                }`}
                              >
                                <div className="w-full">
                                  <div className="flex items-center justify-between w-full mb-1">
                                    <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                                      {theme.name}
                                    </span>
                                    {isSelected && (
                                      <Check className="h-3.5 w-3.5 text-primary shrink-0 animate-in zoom-in-50 duration-200" />
                                    )}
                                  </div>
                                  <p className="text-[10px] text-muted-foreground leading-normal mb-3 line-clamp-2">
                                    {theme.desc}
                                  </p>
                                </div>

                                {/* Color Swatches */}
                                <div className="flex items-center gap-1.5 mt-auto">
                                  {theme.colors.map((c, i) => {
                                    let label = "";
                                    if (i === 0) label = "Chủ đạo";
                                    if (i === 1) label = "Nền trang";
                                    if (i === 2) label = "Thành công";
                                    if (i === 3) label = "Lỗi";
                                    return (
                                      <div
                                        key={i}
                                        className="group relative flex items-center justify-center"
                                        title={`${label}: ${c}`}
                                      >
                                        <span
                                          className="w-5 h-5 rounded border border-black/10 shadow-sm shrink-0"
                                          style={{ backgroundColor: c }}
                                        />
                                      </div>
                                    );
                                  })}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Bảng màu ngữ nghĩa */}
                      <div>
                        <span className="text-[10px] font-extrabold uppercase tracking-wide text-slate-500 block mb-2">
                          Bảng màu trạng thái (Semantic Colors)
                        </span>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                          {[
                            {
                              key: "colorSuccess",
                              label: "Thành công (Success)",
                            },
                            {
                              key: "colorWarning",
                              label: "Cảnh báo (Warning)",
                            },
                            { key: "colorDanger", label: "Off-track (Danger)" },
                            { key: "colorInfo", label: "Thông tin (Info)" },
                          ].map((c) => (
                            <div
                              key={c.key}
                              className="space-y-1.5 p-2 border rounded bg-slate-50/30"
                            >
                              <span className="text-[9px] text-slate-600 block">
                                {c.label}
                              </span>
                              <div className="flex gap-2">
                                <input
                                  type="color"
                                  value={(tempConfig as any)[c.key]}
                                  onChange={(e) =>
                                    setTempConfig((prev) => ({
                                      ...prev,
                                      [c.key]: e.target.value,
                                    }))
                                  }
                                  className="w-7 h-7 border rounded cursor-pointer p-0"
                                />
                                <input
                                  type="text"
                                  value={(tempConfig as any)[c.key]}
                                  onChange={(e) =>
                                    setTempConfig((prev) => ({
                                      ...prev,
                                      [c.key]: e.target.value,
                                    }))
                                  }
                                  className="flex-1 h-7 border rounded text-[10px] px-1 text-center font-mono"
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Các cấp nền & Tương phản chữ */}
                      <div>
                        <span className="text-[10px] font-extrabold uppercase tracking-wide text-slate-500 block mb-2">
                          Cấp độ nền & Tương phản chữ (Surface & Typography
                          Contrast)
                        </span>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-2 border border-slate-100 p-3 rounded">
                            <span className="text-[9px] font-bold text-slate-700 block border-b pb-1">
                              Màu nền bề mặt (Surface levels)
                            </span>
                            {[
                              {
                                key: "colorBgPage",
                                label: "Nền trang chính (Page)",
                              },
                              {
                                key: "colorBgCard",
                                label: "Nền thẻ thông tin (Card)",
                              },
                              {
                                key: "colorBgHover",
                                label: "Nền mục hover (Hover)",
                              },
                              {
                                key: "colorBgDisabled",
                                label: "Nền nút vô hiệu (Disabled)",
                              },
                            ].map((s) => (
                              <div
                                key={s.key}
                                className="flex items-center justify-between text-xs"
                              >
                                <span className="text-slate-600">
                                  {s.label}
                                </span>
                                <div className="flex items-center gap-1.5">
                                  <input
                                    type="color"
                                    value={(tempConfig as any)[s.key]}
                                    onChange={(e) =>
                                      setTempConfig((prev) => ({
                                        ...prev,
                                        [s.key]: e.target.value,
                                      }))
                                    }
                                    className="w-6 h-6 border rounded cursor-pointer p-0"
                                  />
                                  <input
                                    type="text"
                                    value={(tempConfig as any)[s.key]}
                                    onChange={(e) =>
                                      setTempConfig((prev) => ({
                                        ...prev,
                                        [s.key]: e.target.value,
                                      }))
                                    }
                                    className="w-20 h-6 border rounded text-[10px] text-center font-mono"
                                  />
                                </div>
                              </div>
                            ))}
                          </div>

                          <div className="space-y-2 border border-slate-100 p-3 rounded">
                            <span className="text-[9px] font-bold text-slate-700 block border-b pb-1">
                              Độ tương phản chữ (WCAG Checker)
                            </span>
                            {[
                              {
                                key: "colorTextPrimary",
                                label: "Chữ chính (Primary Text)",
                              },
                              {
                                key: "colorTextSecondary",
                                label: "Chữ phụ (Secondary Text)",
                              },
                              {
                                key: "colorTextDisabled",
                                label: "Chữ bị khóa (Disabled Text)",
                              },
                            ].map((t) => {
                              const ratio = calculateContrast(
                                (tempConfig as any)[t.key],
                                tempConfig.colorBgCard,
                              );
                              const pass = ratio >= 4.5;
                              return (
                                <div key={t.key} className="space-y-1">
                                  <div className="flex items-center justify-between text-xs">
                                    <span className="text-slate-600">
                                      {t.label}
                                    </span>
                                    <div className="flex items-center gap-1.5">
                                      <input
                                        type="color"
                                        value={(tempConfig as any)[t.key]}
                                        onChange={(e) =>
                                          setTempConfig((prev) => ({
                                            ...prev,
                                            [t.key]: e.target.value,
                                          }))
                                        }
                                        className="w-6 h-6 border rounded cursor-pointer p-0"
                                      />
                                      <input
                                        type="text"
                                        value={(tempConfig as any)[t.key]}
                                        onChange={(e) =>
                                          setTempConfig((prev) => ({
                                            ...prev,
                                            [t.key]: e.target.value,
                                          }))
                                        }
                                        className="w-20 h-6 border rounded text-[10px] text-center font-mono"
                                      />
                                    </div>
                                  </div>
                                  <div className="flex justify-between items-center text-[9px] px-1">
                                    <span className="text-muted-foreground">
                                      Tương phản: {ratio}:1
                                    </span>
                                    {pass ? (
                                      <span className="text-emerald-600 font-extrabold flex items-center gap-0.5">
                                        <Check className="w-2.5 h-2.5" /> WCAG
                                        AA Đạt
                                      </span>
                                    ) : (
                                      <span className="text-amber-600 font-extrabold flex items-center gap-0.5">
                                        <AlertTriangle className="w-2.5 h-2.5" />{" "}
                                        Cảnh báo (kém)
                                      </span>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* 1.8. Cự ly & Lưới bố cục (Spacing & Layout Grid) */}
                <div className="border border-slate-200 rounded-lg overflow-hidden bg-slate-50/50 dark:bg-slate-900/50">
                  <button
                    type="button"
                    onClick={() => setShowAdvancedLayout(!showAdvancedLayout)}
                    className="w-full h-11 px-4 text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center justify-between hover:bg-slate-100/50 transition-colors"
                  >
                    <span>
                      1.8 Spacing & Cự ly bố cục (Spacing & Sidebar Options)
                    </span>
                    <span className="text-muted-foreground">
                      {showAdvancedLayout ? "▼ Thu gọn" : "▲ Mở rộng"}
                    </span>
                  </button>

                  {showAdvancedLayout && (
                    <div className="p-4 border-t border-slate-200 space-y-4 bg-white dark:bg-slate-950 text-xs">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <label className="font-bold text-slate-700 block">
                            Hệ số giãn cách (Spacing Scale)
                          </label>
                          <select
                            value={tempConfig.spacingMultiplier.toString()}
                            onChange={(e) =>
                              setTempConfig((prev) => ({
                                ...prev,
                                spacingMultiplier: parseFloat(e.target.value),
                              }))
                            }
                            className="w-full h-9 border rounded px-2"
                          >
                            <option value="0.75">Siêu gọn (0.75x)</option>
                            <option value="1">Cân bằng (1.0x)</option>
                            <option value="1.25">Rộng rãi (1.25x)</option>
                          </select>
                        </div>

                        <div className="space-y-1.5">
                          <label className="font-bold text-slate-700 block">
                            Độ rộng lưới tối đa (Container Max Width)
                          </label>
                          <select
                            value={tempConfig.containerMaxWidth}
                            onChange={(e) =>
                              setTempConfig((prev) => ({
                                ...prev,
                                containerMaxWidth: e.target.value,
                              }))
                            }
                            className="w-full h-9 border rounded px-2"
                          >
                            <option value="1280px">
                              Laptop tiêu chuẩn (1280px)
                            </option>
                            <option value="1440px">Laptop rộng (1440px)</option>
                            <option value="1600px">
                              Màn hình lớn (1600px)
                            </option>
                            <option value="100%">
                              (Full Width) Tràn màn hình
                            </option>
                          </select>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label className="font-bold text-slate-700 block">
                          Chế độ Sidebar
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          {[
                            { key: "Pinned", label: "Ghim cố định (Pinned)" },
                            {
                              key: "Floating",
                              label:
                                "Sidebar Thả nổi / Phủ lên (Floating overlay)",
                            },
                          ].map((opt) => (
                            <button
                              key={opt.key}
                              type="button"
                              onClick={() =>
                                setTempConfig((prev) => ({
                                  ...prev,
                                  sidebarPin: opt.key as any,
                                }))
                              }
                              className={`h-9 rounded border flex items-center justify-center font-semibold cursor-pointer ${
                                tempConfig.sidebarPin === opt.key
                                  ? "border-primary bg-primary/5 text-primary shadow-sm"
                                  : "border-slate-200 hover:border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* 1.9 Tinh chỉnh linh kiện (Component-Level Customization) */}
                <div className="border border-slate-200 rounded-lg overflow-hidden bg-slate-50/50 dark:bg-slate-900/50">
                  <button
                    type="button"
                    onClick={() =>
                      setShowAdvancedComponents(!showAdvancedComponents)
                    }
                    className="w-full h-11 px-4 text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center justify-between hover:bg-slate-100/50 transition-colors"
                  >
                    <span>1.9 Tinh chỉnh chi tiết nút, icon và bảng biểu</span>
                    <span className="text-muted-foreground">
                      {showAdvancedComponents ? "▼ Thu gọn" : "▲ Mở rộng"}
                    </span>
                  </button>

                  {showAdvancedComponents && (
                    <div className="p-4 border-t border-slate-200 space-y-4 bg-white dark:bg-slate-950 text-xs">
                      {/* Button style */}
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <label className="font-bold text-slate-700 block">
                            Bo góc nút riêng (Button Radius)
                          </label>
                          <select
                            value={tempConfig.buttonRadius}
                            onChange={(e) =>
                              setTempConfig((prev) => ({
                                ...prev,
                                buttonRadius: e.target.value as any,
                              }))
                            }
                            className="w-full h-9 border rounded px-2 bg-white text-slate-800"
                          >
                            <option value="Sắc cạnh">Sắc cạnh</option>
                            <option value="Hơi bo">Hơi bo</option>
                            <option value="Mặc định">Đồng bộ Card</option>
                            <option value="Bo nhiều">Bo nhiều</option>
                            <option value="Tròn (Pill)">
                              Bo tròn hoàn toàn (Pill)
                            </option>
                          </select>
                        </div>
                        <div className="space-y-1.5">
                          <label className="font-bold text-slate-700 block">
                            Hiệu ứng đổ bóng nút (Button Shadow)
                          </label>
                          <select
                            value={tempConfig.buttonShadow}
                            onChange={(e) =>
                              setTempConfig((prev) => ({
                                ...prev,
                                buttonShadow: e.target.value as any,
                              }))
                            }
                            className="w-full h-9 border rounded px-2 bg-white text-slate-800"
                          >
                            <option value="Không shadow">Không shadow</option>
                            <option value="Shadow nhẹ">Shadow nhẹ</option>
                            <option value="Shadow nổi">Shadow nổi</option>
                            <option value="Shadow phát quang (glow)">
                              Phát quang màu chủ đạo (glow)
                            </option>
                          </select>
                        </div>
                      </div>

                      {/* New Button Color & Size Settings */}
                      <div className="grid grid-cols-3 gap-4">
                        <div className="space-y-1.5">
                          <label className="font-bold text-slate-700 block">
                            Cỡ nút bấm (Button Size)
                          </label>
                          <select
                            value={
                              tempConfig.buttonSize || "Mặc định (Standard)"
                            }
                            onChange={(e) =>
                              setTempConfig((prev) => ({
                                ...prev,
                                buttonSize: e.target.value as any,
                              }))
                            }
                            className="w-full h-9 border rounded px-2 bg-white text-slate-800"
                          >
                            <option value="Nhỏ (Compact)">
                              Nhỏ gọn (Compact)
                            </option>
                            <option value="Mặc định (Standard)">
                              Cân bằng (Standard)
                            </option>
                            <option value="Lớn (Spacious)">
                              Rộng rãi (Spacious)
                            </option>
                          </select>
                        </div>
                        <div className="space-y-1.5">
                          <label className="font-bold text-slate-700 block flex items-center justify-between">
                            <span>Màu nền nút chính</span>
                            {tempConfig.buttonBgColor && (
                              <button
                                type="button"
                                className="text-[10px] text-red-500 font-bold hover:underline"
                                onClick={() =>
                                  setTempConfig((prev) => ({
                                    ...prev,
                                    buttonBgColor: "",
                                  }))
                                }
                              >
                                Xóa
                              </button>
                            )}
                          </label>
                          <div className="flex gap-1.5 items-center">
                            <input
                              type="color"
                              value={tempConfig.buttonBgColor || "#0f172a"}
                              onChange={(e) => {
                                const newBg = e.target.value;
                                setTempConfig((prev) => {
                                  const contrastColor = getContrastColor(newBg);
                                  return {
                                    ...prev,
                                    buttonBgColor: newBg,
                                    buttonTextColor:
                                      prev.buttonTextColor || contrastColor,
                                  };
                                });
                              }}
                              className="w-9 h-9 p-0.5 border rounded cursor-pointer"
                            />
                            <input
                              type="text"
                              value={tempConfig.buttonBgColor}
                              placeholder="Mặc định (Primary)"
                              onChange={(e) =>
                                setTempConfig((prev) => ({
                                  ...prev,
                                  buttonBgColor: e.target.value,
                                }))
                              }
                              className="flex-1 h-9 border rounded px-2 text-[11px] bg-white text-slate-800"
                            />
                          </div>
                        </div>
                        <div className="space-y-1.5">
                          <label className="font-bold text-slate-700 block flex items-center justify-between">
                            <span>Màu chữ nút chính</span>
                            {tempConfig.buttonTextColor && (
                              <button
                                type="button"
                                className="text-[10px] text-red-500 font-bold hover:underline"
                                onClick={() =>
                                  setTempConfig((prev) => ({
                                    ...prev,
                                    buttonTextColor: "",
                                  }))
                                }
                              >
                                Xóa
                              </button>
                            )}
                          </label>
                          <div className="flex gap-1.5 items-center">
                            <input
                              type="color"
                              value={tempConfig.buttonTextColor || "#ffffff"}
                              onChange={(e) =>
                                setTempConfig((prev) => ({
                                  ...prev,
                                  buttonTextColor: e.target.value,
                                }))
                              }
                              className="w-9 h-9 p-0.5 border rounded cursor-pointer"
                            />
                            <div className="flex-1 flex flex-col gap-0.5">
                              <input
                                type="text"
                                value={tempConfig.buttonTextColor}
                                placeholder="Mặc định (Trắng)"
                                onChange={(e) =>
                                  setTempConfig((prev) => ({
                                    ...prev,
                                    buttonTextColor: e.target.value,
                                  }))
                                }
                                className="w-full h-9 border rounded px-2 text-[11px] bg-white text-slate-800"
                              />
                            </div>
                          </div>
                          {tempConfig.buttonBgColor && (
                            <div className="text-[10px] text-slate-500 flex gap-1 items-center mt-0.5">
                              <span>Khuyên dùng:</span>
                              <button
                                type="button"
                                className="font-bold underline text-blue-600 hover:text-blue-800"
                                onClick={() => {
                                  const rec = getContrastColor(
                                    tempConfig.buttonBgColor,
                                  );
                                  setTempConfig((prev) => ({
                                    ...prev,
                                    buttonTextColor: rec,
                                  }));
                                }}
                              >
                                {getContrastColor(tempConfig.buttonBgColor) ===
                                "#ffffff"
                                  ? "Màu Trắng (#FFF)"
                                  : "Màu Tối (#0F)"}
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Icon style */}
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <label className="font-bold text-slate-700 block">
                            Kiểu Icon (Icon style)
                          </label>
                          <select
                            value={tempConfig.iconStyle}
                            onChange={(e) =>
                              setTempConfig((prev) => ({
                                ...prev,
                                iconStyle: e.target.value as any,
                              }))
                            }
                            className="w-full h-9 border rounded px-2"
                          >
                            <option value="Outline">
                              Outline (Nét vẽ thanh mảnh)
                            </option>
                            <option value="Filled">
                              Filled (Tô khối nhẹ chuyên nghiệp)
                            </option>
                          </select>
                        </div>
                        <div className="space-y-1.5">
                          <label className="font-bold text-slate-700 block">
                            Kích thước icon mặc định (Icon Size)
                          </label>
                          <select
                            value={tempConfig.iconSize}
                            onChange={(e) =>
                              setTempConfig((prev) => ({
                                ...prev,
                                iconSize: e.target.value as any,
                              }))
                            }
                            className="w-full h-9 border rounded px-2"
                          >
                            <option value="Nhỏ (14px)">Nhỏ (14px)</option>
                            <option value="Vừa (16px)">Vừa (16px)</option>
                            <option value="Lớn (18px)">Lớn (18px)</option>
                          </select>
                        </div>
                      </div>

                      {/* Table style */}
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <label className="font-bold text-slate-700 block">
                            Viền bảng biểu (Table borders)
                          </label>
                          <select
                            value={tempConfig.tableBorders}
                            onChange={(e) =>
                              setTempConfig((prev) => ({
                                ...prev,
                                tableBorders: e.target.value as any,
                              }))
                            }
                            className="w-full h-9 border rounded px-2"
                          >
                            <option value="Có viền">Có viền phân cột</option>
                            <option value="Không viền">
                              Không viền (Bảng thoáng)
                            </option>
                          </select>
                        </div>
                        <div className="space-y-1.5">
                          <label className="font-bold text-slate-700 block">
                            Dòng xen kẽ (Zebra Stripe)
                          </label>
                          <select
                            value={tempConfig.tableZebra}
                            onChange={(e) =>
                              setTempConfig((prev) => ({
                                ...prev,
                                tableZebra: e.target.value as any,
                              }))
                            }
                            className="w-full h-9 border rounded px-2"
                          >
                            <option value="Không Zebra">Đơn màu nền</option>
                            <option value="Zebra (Dòng xen kẽ)">
                              Bật dòng chẵn lẻ xen kẽ
                            </option>
                          </select>
                        </div>
                      </div>
                    </div>
                  )}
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
                        onClick={() =>
                          setTempConfig((prev) => ({
                            ...prev,
                            themeMode: mode,
                          }))
                        }
                        className={`h-10 px-2 rounded-lg border flex items-center justify-center gap-1.5 text-xs font-semibold cursor-pointer transition-all ${
                          tempConfig.themeMode === mode
                            ? "border-primary bg-primary/5 text-primary shadow-sm"
                            : "border-slate-200 hover:border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        {mode === "Sáng" && <Sun className="h-3.5 w-3.5" />}
                        {mode === "Tối" && <Moon className="h-3.5 w-3.5" />}
                        {mode === "Hệ thống" && (
                          <Monitor className="h-3.5 w-3.5" />
                        )}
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
                        onClick={() =>
                          setTempConfig((prev) => ({
                            ...prev,
                            animations: opt,
                          }))
                        }
                        className={`h-10 px-3 text-xs font-semibold rounded-lg border flex items-center justify-between cursor-pointer transition-all ${
                          tempConfig.animations === opt
                            ? "border-primary bg-primary/5 text-primary shadow-sm"
                            : "border-slate-200 hover:border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        <span>{opt}</span>
                        {tempConfig.animations === opt && (
                          <Check className="h-3.5 w-3.5 text-primary" />
                        )}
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
                          onClick={() =>
                            setTempConfig((prev) => ({
                              ...prev,
                              language: lang,
                            }))
                          }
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
                        onClick={() =>
                          setTempConfig((prev) => ({
                            ...prev,
                            numberFormat: fmt,
                          }))
                        }
                        className={`h-10 px-2 rounded-lg border flex flex-col justify-center items-center cursor-pointer transition-all ${
                          tempConfig.numberFormat === fmt
                            ? "border-primary bg-primary/5 text-primary shadow-sm"
                            : "border-slate-200 hover:border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        <span className="text-xs font-bold">
                          {fmt === "VN" ? "Việt Nam (VN)" : "Quốc tế (US)"}
                        </span>
                        <span className="text-[9px] text-muted-foreground mt-0.5">
                          {fmt === "VN" ? "1.234,56" : "1,234.56"}
                        </span>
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
                    onChange={(e) =>
                      setTempConfig((prev) => ({
                        ...prev,
                        autoRefresh: e.target.value as any,
                      }))
                    }
                    className="w-full h-10 px-3 border border-slate-200 rounded-lg bg-white text-xs font-semibold focus:ring-1 focus:ring-accent"
                  >
                    {refreshRates.map((rate) => (
                      <option key={rate} value={rate}>
                        {rate === "Tắt"
                          ? "Không tự động làm mới"
                          : `Tự động tải lại sau ${rate}`}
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
                    {["Toàn hệ thống", "Báo cáo BOD & Wiki", "Chỉ Báo cáo BOD"].map((scope) => (
                      <button
                        key={scope}
                        type="button"
                        onClick={() =>
                          setTempConfig((prev) => ({
                            ...prev,
                            scopeFontFamily: scope as any,
                          }))
                        }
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
                    {["Toàn hệ thống", "Báo cáo BOD & Wiki", "Chỉ Báo cáo BOD"].map((scope) => (
                      <button
                        key={scope}
                        type="button"
                        onClick={() =>
                          setTempConfig((prev) => ({
                            ...prev,
                            scopeFontSize: scope as any,
                          }))
                        }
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
                    {["Toàn hệ thống", "Báo cáo BOD & Wiki", "Chỉ Báo cáo BOD"].map((scope) => (
                      <button
                        key={scope}
                        type="button"
                        onClick={() =>
                          setTempConfig((prev) => ({
                            ...prev,
                            scopePrimaryColor: scope as any,
                          }))
                        }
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
                    {["Toàn hệ thống", "Báo cáo BOD & Wiki", "Chỉ Báo cáo BOD"].map((scope) => (
                      <button
                        key={scope}
                        type="button"
                        onClick={() =>
                          setTempConfig((prev) => ({
                            ...prev,
                            scopeTableDensity: scope as any,
                          }))
                        }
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
                    {["Toàn hệ thống", "Báo cáo BOD & Wiki", "Chỉ Báo cáo BOD"].map((scope) => (
                      <button
                        key={scope}
                        type="button"
                        onClick={() =>
                          setTempConfig((prev) => ({
                            ...prev,
                            scopeBorderRadius: scope as any,
                          }))
                        }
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

                {/* 4.6. Phạm vi Nút bấm */}
                <div className="space-y-2">
                  <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
                    Áp dụng Nút bấm (Colors, Radius, Shadows, Size)
                  </label>
                  <div className="flex gap-2">
                    {["Toàn hệ thống", "Báo cáo BOD & Wiki", "Chỉ Báo cáo BOD"].map((scope) => (
                      <button
                        key={scope}
                        type="button"
                        onClick={() =>
                          setTempConfig((prev) => ({
                            ...prev,
                            scopeButtonStyles: scope as any,
                          }))
                        }
                        className={`flex-1 h-10 px-2 text-xs font-semibold rounded-lg border cursor-pointer transition-all ${
                          tempConfig.scopeButtonStyles === scope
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

              {/* Phân mục 5: Trợ năng và Tốc độ hiệu ứng */}
              <div className="border-l-4 border-red-500 pl-3 py-1 bg-red-50/50 dark:bg-red-950/20 rounded-r-lg pt-4 border-t border-slate-100">
                <span className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-widest font-heading">
                  5. Hỗ trợ trợ năng & Tiện ích
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="space-y-2">
                  <label className="font-bold text-slate-700 block">
                    Chế độ tương phản cao (High Contrast)
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setTempConfig((prev) => ({
                        ...prev,
                        highContrast: !prev.highContrast,
                      }))
                    }
                    className={`w-full h-10 px-3 font-semibold rounded-lg border flex items-center justify-between cursor-pointer ${
                      tempConfig.highContrast
                        ? "border-primary bg-primary/5 text-primary shadow-sm"
                        : "border-slate-200 hover:border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <span>
                      {tempConfig.highContrast ? "Đã bật" : "Đang tắt"}
                    </span>
                    {tempConfig.highContrast && (
                      <Check className="h-3.5 w-3.5 text-primary" />
                    )}
                  </button>
                </div>

                <div className="space-y-2">
                  <label className="font-bold text-slate-700 block">
                    Tốc độ hiệu ứng chuyển động
                  </label>
                  <select
                    value={tempConfig.animationSpeed}
                    onChange={(e) =>
                      setTempConfig((prev) => ({
                        ...prev,
                        animationSpeed: e.target.value as any,
                      }))
                    }
                    className="w-full h-10 border rounded px-2"
                  >
                    <option value="Tắt">Tắt chuyển động (Reduce Motion)</option>
                    <option value="0.5x">Hiệu ứng nhanh (0.5x)</option>
                    <option value="1x">Tốc độ tiêu chuẩn (1x)</option>
                    <option value="1.5x">Hiệu ứng mượt/chậm (1.5x)</option>
                  </select>
                </div>
              </div>

              {/* Governance: Export/Import & Version History */}
              <div className="border-l-4 border-red-500 pl-3 py-1 bg-red-50/50 dark:bg-red-950/20 rounded-r-lg pt-4 border-t border-slate-100">
                <span className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-widest font-heading">
                  6. Quản trị & Đồng bộ cấu hình
                </span>
              </div>

              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleExportJSON}
                    className="h-10 text-xs font-semibold flex items-center justify-center gap-1.5 border-slate-200"
                  >
                    <Download className="w-4 h-4" />
                    Xuất Theme JSON (Export)
                  </Button>
                  <div className="relative">
                    <input
                      type="file"
                      accept=".json"
                      onChange={handleImportJSON}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full h-10 text-xs font-semibold flex items-center justify-center gap-1.5 border-slate-200 pointer-events-none"
                    >
                      <Upload className="w-4 h-4" />
                      Nhập Theme JSON (Import)
                    </Button>
                  </div>
                </div>

                {/* Revisions dropdown list */}
                {historyList.length > 0 && (
                  <div className="space-y-2 border border-slate-100 p-3 rounded">
                    <label className="font-bold text-slate-600 block flex items-center gap-1">
                      <History className="w-3.5 h-3.5" /> Lịch sử cấu hình (Tối
                      đa 10 phiên bản)
                    </label>
                    <div className="max-h-28 overflow-y-auto space-y-1 pr-1">
                      {historyList.map((version) => (
                        <div
                          key={version.id}
                          className="flex justify-between items-center bg-slate-50 dark:bg-slate-900 p-1.5 rounded border border-slate-100/50"
                        >
                          <span className="text-[10px] text-slate-600">
                            {version.name}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRestoreVersion(version.config)}
                            className="text-[10px] text-primary hover:underline font-bold"
                          >
                            Xem thử lại
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Action Buttons Footer */}
              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                {hasBackup && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleRevertBackup}
                    className="h-11 px-4 text-xs font-semibold border-amber-200 text-amber-600 hover:bg-amber-50 flex items-center gap-1.5 rounded-lg"
                  >
                    <Undo2 className="w-4 h-4" />
                    Khôi phục cấu hình trước đó
                  </Button>
                )}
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

              {/* Diff Preview mode buttons */}
              <div className="flex bg-slate-200/80 dark:bg-slate-800 rounded p-0.5 text-[9px] font-bold">
                <button
                  type="button"
                  onClick={() => setPreviewMode("After")}
                  className={`px-2 py-1 rounded transition-colors ${previewMode === "After" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600"}`}
                >
                  Mới
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode("Before")}
                  className={`px-2 py-1 rounded transition-colors ${previewMode === "Before" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600"}`}
                >
                  Cũ
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode("Compare")}
                  className={`px-2 py-1 rounded transition-colors ${previewMode === "Compare" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600"}`}
                >
                  Song song
                </button>
              </div>
            </div>

            {/* Split diff preview container or standard box */}
            <div className="grid grid-cols-1 gap-4">
              {previewMode === "Compare" ? (
                <div className="grid grid-cols-2 gap-3 overflow-x-auto">
                  {/* Before Side */}
                  <div
                    className="border border-slate-200 p-3 shadow-xs bg-white text-slate-800 rounded transition-all"
                    style={{
                      fontFamily: currentSavedPreview.fontFamily,
                      fontSize: currentSavedPreview.fontSize,
                      borderRadius: currentSavedPreview.borderRadius,
                    }}
                  >
                    <span className="text-[8px] uppercase tracking-widest text-amber-500 font-extrabold block border-b pb-1 mb-2">
                      Cấu hình cũ
                    </span>
                    <h3
                      className="font-bold leading-tight text-slate-900"
                      style={{ fontSize: "1.1em" }}
                    >
                      SCM (Sample)
                    </h3>
                    <table className="w-full mt-2 border-collapse text-[0.8em] text-left">
                      <thead>
                        <tr className="border-b border-slate-100 font-bold uppercase">
                          <th
                            style={{ padding: currentSavedPreview.cellPadding }}
                          >
                            SKU
                          </th>
                          <th
                            style={{ padding: currentSavedPreview.cellPadding }}
                            className="text-right"
                          >
                            Tồn
                          </th>
                        </tr>
                      </thead>
                      <tbody className="font-medium">
                        <tr>
                          <td
                            style={{ padding: currentSavedPreview.cellPadding }}
                          >
                            24026
                          </td>
                          <td
                            style={{ padding: currentSavedPreview.cellPadding }}
                            className="text-right font-black"
                          >
                            24,00
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  {/* After Side */}
                  <div
                    className={`border p-3 shadow-xs rounded transition-all ${
                      tempConfig.themeMode === "Tối"
                        ? "bg-slate-950 text-slate-100 border-slate-800"
                        : "bg-white text-slate-800 border-slate-200"
                    }`}
                    style={{
                      fontFamily: preview.fontFamily,
                      fontSize: preview.fontSize,
                      borderRadius: preview.borderRadius,
                    }}
                  >
                    <span className="text-[8px] uppercase tracking-widest text-emerald-500 font-extrabold block border-b pb-1 mb-2">
                      Cấu hình mới
                    </span>
                    <h3
                      className={`font-bold leading-tight ${tempConfig.themeMode === "Tối" ? "text-white" : "text-slate-900"}`}
                      style={{ fontSize: "1.1em" }}
                    >
                      SCM (Sample)
                    </h3>
                    <table className="w-full mt-2 border-collapse text-[0.8em] text-left">
                      <thead>
                        <tr className="border-b border-slate-100 font-bold uppercase">
                          <th style={{ padding: preview.cellPadding }}>SKU</th>
                          <th
                            style={{ padding: preview.cellPadding }}
                            className="text-right"
                          >
                            Tồn
                          </th>
                        </tr>
                      </thead>
                      <tbody className="font-medium">
                        <tr>
                          <td style={{ padding: preview.cellPadding }}>
                            24026
                          </td>
                          <td
                            style={{ padding: preview.cellPadding }}
                            className="text-right font-black"
                          >
                            24,00
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <div
                  className={`border border-slate-200/80 p-5 shadow-sm overflow-x-auto transition-all ${
                    (previewMode === "Before"
                      ? config.themeMode
                      : tempConfig.themeMode) === "Tối"
                      ? "bg-slate-950 text-slate-100 border-slate-800"
                      : "bg-white text-slate-800 border-slate-200"
                  }`}
                  style={{
                    fontFamily:
                      previewMode === "Before"
                        ? currentSavedPreview.fontFamily
                        : preview.fontFamily,
                    fontSize:
                      previewMode === "Before"
                        ? currentSavedPreview.fontSize
                        : preview.fontSize,
                    borderRadius:
                      previewMode === "Before"
                        ? currentSavedPreview.borderRadius
                        : preview.borderRadius,
                  }}
                >
                  <div className="flex justify-between items-center border-b pb-2 mb-2 border-slate-100/50">
                    <h3
                      className={`font-bold leading-tight ${(previewMode === "Before" ? config.themeMode : tempConfig.themeMode) === "Tối" ? "text-white" : "text-slate-900"}`}
                      style={{ fontSize: "1.2em" }}
                    >
                      SCM Unified Workspace (Sample)
                    </h3>
                    <span className="text-[9px] uppercase tracking-widest font-black text-slate-400">
                      {previewMode === "Before"
                        ? "Bản gốc chưa sửa"
                        : "Bản cấu hình mới"}
                    </span>
                  </div>

                  <p className="text-slate-400 font-medium text-[0.85em] mt-1">
                    Dự báo & chốt PO tuần này
                  </p>

                  {/* Sample Table */}
                  <table className="w-full mt-4 border-collapse text-[0.9em] text-left">
                    <thead>
                      <tr className="border-b border-slate-100 text-[0.85em] text-slate-500 font-bold uppercase tracking-wider">
                        <th
                          style={{
                            padding:
                              previewMode === "Before"
                                ? currentSavedPreview.cellPadding
                                : preview.cellPadding,
                          }}
                        >
                          SKU
                        </th>
                        <th
                          style={{
                            padding:
                              previewMode === "Before"
                                ? currentSavedPreview.cellPadding
                                : preview.cellPadding,
                          }}
                          className="text-right"
                        >
                          Tồn thực tế
                        </th>
                        <th
                          style={{
                            padding:
                              previewMode === "Before"
                                ? currentSavedPreview.cellPadding
                                : preview.cellPadding,
                          }}
                          className="text-center"
                        >
                          Trạng thái
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50 dark:divide-slate-900 font-medium">
                      <tr>
                        <td
                          style={{
                            padding:
                              previewMode === "Before"
                                ? currentSavedPreview.cellPadding
                                : preview.cellPadding,
                          }}
                          className="font-bold"
                        >
                          24026 DYZV
                        </td>
                        <td
                          style={{
                            padding:
                              previewMode === "Before"
                                ? currentSavedPreview.cellPadding
                                : preview.cellPadding,
                          }}
                          className="text-right font-black"
                        >
                          {(previewMode === "Before"
                            ? config.numberFormat
                            : tempConfig.numberFormat) === "VN"
                            ? "24,00"
                            : "24.00"}
                        </td>
                        <td
                          style={{
                            padding:
                              previewMode === "Before"
                                ? currentSavedPreview.cellPadding
                                : preview.cellPadding,
                          }}
                          className="text-center"
                        >
                          <span className="bg-emerald-50 text-emerald-700 text-[0.8em] font-extrabold px-2 py-0.5 rounded border border-emerald-100 uppercase tracking-wide">
                            CÂN BẰNG
                          </span>
                        </td>
                      </tr>
                      <tr>
                        <td
                          style={{
                            padding:
                              previewMode === "Before"
                                ? currentSavedPreview.cellPadding
                                : preview.cellPadding,
                          }}
                          className="font-bold"
                        >
                          17111 KUBOTA
                        </td>
                        <td
                          style={{
                            padding:
                              previewMode === "Before"
                                ? currentSavedPreview.cellPadding
                                : preview.cellPadding,
                          }}
                          className="text-right font-black"
                        >
                          {(previewMode === "Before"
                            ? config.numberFormat
                            : tempConfig.numberFormat) === "VN"
                            ? "2,00"
                            : "2.00"}
                        </td>
                        <td
                          style={{
                            padding:
                              previewMode === "Before"
                                ? currentSavedPreview.cellPadding
                                : preview.cellPadding,
                          }}
                          className="text-center"
                        >
                          <span className="bg-rose-50 text-rose-700 text-[0.8em] font-extrabold px-2 py-0.5 rounded border border-rose-100 uppercase tracking-wide">
                            KHẨN CẤP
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
                          (previewMode === "Before"
                            ? config.themeMode
                            : tempConfig.themeMode) === "Tối"
                            ? "bg-slate-900 border-slate-800 text-slate-300"
                            : ""
                        }`}
                        style={{
                          borderRadius: `calc(${previewMode === "Before" ? currentSavedPreview.borderRadius : preview.borderRadius} * 0.75)`,
                        }}
                      />
                      <button
                        type="button"
                        className="h-9 px-4 text-[0.85em] font-extrabold text-white shadow-sm flex items-center justify-center transition-opacity"
                        style={{
                          backgroundColor:
                            previewMode === "Before"
                              ? currentSavedPreview.primaryColor
                              : preview.primaryColor,
                          borderRadius: `calc(${previewMode === "Before" ? currentSavedPreview.borderRadius : preview.borderRadius} * 0.75)`,
                        }}
                      >
                        Duyệt & Gửi ERP
                      </button>
                    </div>
                  </div>

                  {/* Bottom advice info */}
                  <p className="text-[0.8em] text-slate-400 italic mt-6 leading-relaxed border-t border-slate-100 dark:border-slate-800 pt-3">
                    * Giao diện và kích thước chữ trên hộp xem thử này (và toàn
                    bộ hệ thống thực tế bên dưới) đang co giãn và áp dụng phông
                    chữ động theo thời gian thực khi bạn tương tác với các nút
                    cấu hình bên trái!
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
