import React, { useState, useEffect } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Save, RotateCcw, Check, HelpCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export interface ThemeConfig {
  fontFamily: string;
  baseFontSize: string;
  borderRadius: string;
  primaryColor: string;
  tableDensity: string;
}

export const DEFAULT_THEME_CONFIG: ThemeConfig = {
  fontFamily: "Outfit",
  baseFontSize: "13px",
  borderRadius: "Mặc định",
  primaryColor: "Xanh lam",
  tableDensity: "Cân bằng"
};

const STORAGE_KEY = "bod-report-theme-config";

interface ThemeSettingsProps {
  onThemeChange?: (theme: ThemeConfig) => void;
}

export function ThemeSettings({ onThemeChange }: ThemeSettingsProps) {
  const { toast } = useToast();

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
  const fontFamilies = ["Plus Jakarta Sans", "Inter", "Outfit", "Roboto", "System UI"];
  
  const baseFontSizes = [
    { label: "Siêu nhỏ", size: "11px" },
    { label: "Nhỏ", size: "12px" },
    { label: "Chuẩn SCM", size: "13px" },
    { label: "Vừa phải", size: "14px" },
    { label: "Dễ đọc", size: "15px" }
  ];

  const borderRadii = ["Sắc cạnh", "Hơi bo", "Mặc định", "Bo nhiều"];

  const primaryColors = [
    { label: "Xám tối giản", colorClass: "bg-slate-500", hex: "#475569" },
    { label: "Xanh lam", colorClass: "bg-blue-600", hex: "#2563eb" },
    { label: "Xanh lục bảo", colorClass: "bg-emerald-600", hex: "#059669" },
    { label: "Xanh chàm", colorClass: "bg-indigo-600", hex: "#4f46e5" }
  ];

  const tableDensities = ["Siêu nén", "Cân bằng", "Rộng rãi"];

  // Handle Save
  const handleSave = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tempConfig));
      setConfig(tempConfig);
      if (onThemeChange) {
        onThemeChange(tempConfig);
      }
      
      // Dispatch custom event to trigger updates on other tabs immediately
      window.dispatchEvent(new CustomEvent("bod-theme-changed", { detail: tempConfig }));

      toast({
        title: "Lưu giao diện thành công",
        description: "Các tùy chỉnh thiết kế mới đã được áp dụng toàn bộ hệ thống Báo cáo BOD.",
        variant: "default"
      });
    } catch (e) {
      console.error("Failed to save theme config:", e);
      toast({
        title: "Lỗi lưu giao diện",
        description: "Không thể lưu tùy chọn giao diện.",
        variant: "destructive"
      });
    }
  };

  // Handle Reset
  const handleReset = () => {
    setTempConfig(DEFAULT_THEME_CONFIG);
    toast({
      title: "Đã thiết lập lại",
      description: "Nhấp 'Lưu giao diện' để áp dụng lại thiết kế mặc định của hệ thống.",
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
          Giao diện & Thiết kế
        </h2>
        <p className="text-xs text-muted-foreground mt-1">
          Cấu hình phông chữ, kích thước, bo góc và màu sắc giao diện hệ thống.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Configurations Form */}
        <div className="lg:col-span-6 space-y-5 text-left">
          <Card className="border border-border shadow-sm rounded-xl bg-surface">
            <CardContent className="p-6 space-y-6">
              
              {/* 1. Phông chữ */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider block">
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
                      {tempConfig.fontFamily === font && <Check className="h-3.5 w-3.5" />}
                    </button>
                  ))}
                </div>
              </div>

              {/* 2. Kích thước chữ gốc */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider block">
                  Kích thước chữ gốc
                </label>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                  {baseFontSizes.map((item) => (
                    <button
                      key={item.size}
                      type="button"
                      onClick={() => setTempConfig(prev => ({ ...prev, baseFontSize: item.size }))}
                      className={`h-12 px-3 rounded-lg border flex flex-col justify-center text-left cursor-pointer transition-all ${
                        tempConfig.baseFontSize === item.size
                          ? "border-primary bg-primary/5 text-primary shadow-sm"
                          : "border-slate-200 hover:border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      <span className="text-xs font-bold">{item.label}</span>
                      <span className="text-[10px] text-muted-foreground mt-0.5">{item.size}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* 3. Bán kính bo góc */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider block">
                  Bán kính bo góc
                </label>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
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
                      {tempConfig.borderRadius === radius && <Check className="h-3.5 w-3.5" />}
                    </button>
                  ))}
                </div>
              </div>

              {/* 4. Màu sắc chủ đạo */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider block">
                  Màu sắc chủ đạo
                </label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {primaryColors.map((color) => (
                    <button
                      key={color.label}
                      type="button"
                      onClick={() => setTempConfig(prev => ({ ...prev, primaryColor: color.label }))}
                      className={`h-11 px-3 rounded-lg border flex items-center gap-3 text-xs font-semibold cursor-pointer transition-all ${
                        tempConfig.primaryColor === color.label
                          ? "border-primary bg-primary/5 text-primary shadow-sm"
                          : "border-slate-200 hover:border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      <span className={`w-3.5 h-3.5 rounded-full ${color.colorClass} border border-black/10`} />
                      <span className="flex-1 text-left">{color.label}</span>
                      {tempConfig.primaryColor === color.label && <Check className="h-3.5 w-3.5" />}
                    </button>
                  ))}
                </div>
              </div>

              {/* 5. Mật độ hiển thị bảng */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider block">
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
                      {tempConfig.tableDensity === density && <Check className="h-3.5 w-3.5" />}
                    </button>
                  ))}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end gap-3 pt-2 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleReset}
                  className="h-10 px-4 text-xs font-semibold border-slate-200 hover:bg-slate-50 text-slate-600 flex items-center gap-1.5 rounded-lg"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Khôi phục mặc định
                </Button>
                <Button
                  type="button"
                  onClick={handleSave}
                  className="h-10 px-5 text-xs font-semibold text-white shadow-sm flex items-center gap-1.5 rounded-lg"
                  style={{ backgroundColor: preview.primaryColor }}
                >
                  <Save className="w-3.5 h-3.5" />
                  Lưu giao diện
                </Button>
              </div>

            </CardContent>
          </Card>
        </div>

        {/* RIGHT COLUMN: Live Visual Preview */}
        <div className="lg:col-span-6 space-y-4 text-left">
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
              className="bg-white border border-slate-200/80 p-5 shadow-sm text-slate-800 overflow-x-auto transition-all"
              style={{
                fontFamily: preview.fontFamily,
                fontSize: preview.fontSize,
                borderRadius: preview.borderRadius
              }}
            >
              <h3 className="font-bold text-slate-900 leading-tight" style={{ fontSize: '1.2em' }}>
                SCM Unified Workspace (Sample)
              </h3>
              <p className="text-slate-500 font-medium text-[0.85em] mt-1">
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
                <tbody className="divide-y divide-slate-50 font-medium">
                  <tr>
                    <td style={{ padding: preview.cellPadding }} className="font-bold">24026 DYZV</td>
                    <td style={{ padding: preview.cellPadding }} className="text-right font-black">24</td>
                    <td style={{ padding: preview.cellPadding }} className="text-center">
                      <span className="bg-emerald-50 text-emerald-700 text-[0.8em] font-extrabold px-2 py-0.5 rounded border border-emerald-100 uppercase tracking-wide">
                        CÂN BẰNG
                      </span>
                    </td>
                  </tr>
                  <tr>
                    <td style={{ padding: preview.cellPadding }} className="font-bold">17111 KUBOTA</td>
                    <td style={{ padding: preview.cellPadding }} className="text-right font-black">2</td>
                    <td style={{ padding: preview.cellPadding }} className="text-center">
                      <span className="bg-rose-50 text-rose-700 text-[0.8em] font-extrabold px-2 py-0.5 rounded border border-rose-100 uppercase tracking-wide">
                        KHẨN CẤP
                      </span>
                    </td>
                  </tr>
                  <tr>
                    <td style={{ padding: preview.cellPadding }} className="font-bold">RKB 230/600</td>
                    <td style={{ padding: preview.cellPadding }} className="text-right font-black">15</td>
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
                <label className="text-[0.75em] font-bold text-slate-500 uppercase tracking-wider block">
                  Search SKU
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    disabled
                    value="24026 DYZV"
                    className="flex-1 h-9 px-3 text-[0.9em] border border-slate-200 bg-slate-50 text-slate-700 font-semibold focus:outline-none"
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
              <p className="text-[0.8em] text-slate-500 italic mt-6 leading-relaxed border-t border-slate-100 pt-3">
                * Giao diện và kích thước chữ trên hộp xem thử này (và toàn bộ hệ thống thực tế bên dưới) đang co giãn và áp dụng phông chữ động theo thời gian thực khi bạn tương tác với các nút cấu hình bên trái!
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
