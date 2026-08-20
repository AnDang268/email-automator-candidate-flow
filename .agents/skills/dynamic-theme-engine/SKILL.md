---
name: dynamic-theme-engine
description: Hướng dẫn tích hợp hệ thống cấu hình giao diện động (Dynamic Theme Customization & Real-time Styling Engine) - bao gồm ánh xạ CSS Variables, đồng bộ trạng thái đa màn hình/tab, chuyển đổi mã màu HSL linh hoạt và kỹ thuật CSS phòng thủ (Defensive CSS).
---

# Dynamic Theme Customization & Real-time Styling Engine

Tài liệu này đúc kết kiến thức từ tính năng **Design Settings (Cấu hình Giao diện)** để tạo ra một Kỹ năng Thiết kế (Skill) tái sử dụng cho các dự án React, Tailwind CSS và Vanilla CSS khác. Nó cho phép người dùng tùy biến sâu giao diện (Fonts, Font Size, Border Radius, Primary Colors, Table Density, Buttons, Accessibility...) trực quan trong thời gian thực mà không cần reload trang.

---

## 1. Kiến trúc cốt lõi (Core Architecture)

Hệ thống hoạt động dựa trên 3 trụ cột chính:
1. **DOM Binding & CSS Variables**: Ánh xạ cấu hình dạng JSON thành các CSS Custom Properties trực tiếp lên phần tử root (`<html>` hoặc `.theme-root`).
2. **Multi-screen Synchronization**: Sử dụng bộ đôi lưu trữ (`localStorage`) và sự kiện tùy chỉnh (`CustomEvent`) để đồng bộ lập tức cấu hình giữa các Tab hoặc các Component độc lập trong ứng dụng.
3. **Defensive Styling Fallbacks**: Thiết lập các quy tắc CSS ghi đè cứng (bằng CSS Variables kết hợp `!important` có chọn lọc) để đảm bảo các component cũ hoặc Tailwind build tĩnh không làm hỏng giao diện động.

---

## 2. Các Bước Triển Khai (Step-by-Step Implementation)

### Bước 1: Khai báo cấu hình `ThemeConfig` và Hằng số Mặc định

Định nghĩa interface để quản lý tất cả các tham số thiết kế có thể cấu hình được.

```typescript
export interface ThemeConfig {
  fontFamily: string;
  baseFontSize: string; // ví dụ: "12px", "13px", "14px"
  borderRadius: string; // ví dụ: "Sắc cạnh", "Hơi bo", "Mặc định", "Bo nhiều"
  primaryColor: string; // tên preset màu hoặc mã hex
  tableDensity: string; // "Siêu nén", "Cân bằng", "Rộng rãi"
  themeMode: "Sáng" | "Tối" | "Hệ thống";
  animations: "Mượt mà" | "Tối giản"; // Tối giản tương ứng với reduced-motion
  highContrast: boolean; // Giao diện độ tương phản cao cho Accessibility

  // Phạm vi áp dụng (Scope Settings - Cho phép áp dụng toàn hệ thống hoặc cục bộ)
  scopeFontFamily: "Toàn hệ thống" | "Cục bộ";
  scopeFontSize: "Toàn hệ thống" | "Cục bộ";
  scopePrimaryColor: "Toàn hệ thống" | "Cục bộ";
  scopeTableDensity: "Toàn hệ thống" | "Cục bộ";
  scopeBorderRadius: "Toàn hệ thống" | "Cục bộ";

  // Chi tiết Typo (Typography Scales)
  h1Size: string;
  h2Size: string;
  bodySize: string;
  captionSize: string;

  // Semantic Colors (Hex Codes)
  colorSuccess: string;
  colorWarning: string;
  colorDanger: string;
  colorBgPage: string;
  colorBgCard: string;
  colorBgHover: string;
  colorTextPrimary: string;
  colorTextSecondary: string;
}

export const DEFAULT_THEME_CONFIG: ThemeConfig = {
  fontFamily: "Montserrat",
  baseFontSize: "13px",
  borderRadius: "Mặc định",
  primaryColor: "Xanh lam",
  tableDensity: "Cân bằng",
  themeMode: "Sáng",
  animations: "Mượt mà",
  highContrast: false,
  scopeFontFamily: "Cục bộ",
  scopeFontSize: "Cục bộ",
  scopePrimaryColor: "Toàn hệ thống",
  scopeTableDensity: "Cục bộ",
  scopeBorderRadius: "Cục bộ",
  h1Size: "32px",
  h2Size: "24px",
  bodySize: "13px",
  captionSize: "11px",
  colorSuccess: "#10b981",
  colorWarning: "#f59e0b",
  colorDanger: "#ef4444",
  colorBgPage: "#f8fafc",
  colorBgCard: "#ffffff",
  colorBgHover: "#f1f5f9",
  colorTextPrimary: "#0f172a",
  colorTextSecondary: "#475569",
};
```

---

### Bước 2: Viết Helper Chuyển Đổi Mã Màu HSL (`hexToHslStr`)

> [!IMPORTANT]
> **Tại sao phải dùng HSL không bọc `hsl(...)`?**
> Khi lưu trữ các biến màu dưới dạng chuỗi các số cách nhau bởi dấu cách (ví dụ: `220 79% 15%`), CSS và Tailwind có thể dễ dàng chèn thêm độ mờ opacity một cách linh hoạt bằng cú pháp: `background: hsl(var(--primary) / 0.15)`.

```typescript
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

  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0, l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      case b: h = (r - g) / d + 4; break;
    }
    h /= 6;
  }
  return `${Math.round(h * 360)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
}
```

---

### Bước 3: Hàm Cập Nhật DOM & CSS Variables (`applyThemeConfigToDOM`)

Hàm này nhận vào object cấu hình và gán trực tiếp các CSS Variables tương ứng lên phần tử `<html>` hoặc root element của ứng dụng.

> [!TIP]
> **Tối ưu INP (Interaction to Next Paint):**
> Việc cập nhật nhiều thuộc tính CSS đồng thời lên DOM có thể gây ra nghẽn luồng render (Style Recalculation). Hãy bao bọc thao tác cập nhật này bên trong `setTimeout` hoặc `requestAnimationFrame` để trả quyền điều khiển về Main Thread nhanh nhất, duy trì chỉ số phản hồi của UI ở mức tối ưu.

```typescript
export const applyThemeConfigToDOM = (config: ThemeConfig) => {
  if (typeof window === "undefined") return;

  // Sử dụng setTimeout để đưa tác vụ cập nhật CSS xuống cuối hàng đợi sự kiện (non-blocking)
  setTimeout(() => {
    const root = window.document.documentElement;

    // 1. Đồng bộ Theme Mode (Light / Dark)
    root.classList.remove("light", "dark");
    if (config.themeMode === "Tối") {
      root.classList.add("dark");
    } else if (config.themeMode === "Sáng") {
      root.classList.add("light");
    } else {
      const systemTheme = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
      root.classList.add(systemTheme);
    }

    // 2. Chuyển đổi và map các Presets
    const fonts: Record<string, string> = {
      "Montserrat": "'Montserrat', sans-serif",
      "Inter": "'Inter', sans-serif",
      "Outfit": "'Outfit', sans-serif",
    };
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

    // Áp dụng CSS variables
    root.style.setProperty("--theme-font-family", fonts[config.fontFamily] || fonts["Montserrat"]);
    root.style.setProperty("--theme-border-radius", radii[config.borderRadius] || radii["Mặc định"]);
    root.style.setProperty("--theme-table-padding", densities[config.tableDensity] || densities["Cân bằng"]);

    // Màu sắc thương hiệu và độ tương phản
    root.style.setProperty("--global-theme-primary", hexToHslStr(config.primaryColor));

    // Áp dụng chi tiết Typography
    root.style.setProperty("--theme-h1-size", config.h1Size);
    root.style.setProperty("--theme-h2-size", config.h2Size);
    root.style.setProperty("--theme-body-size", config.bodySize);
    root.style.setProperty("--theme-caption-size", config.captionSize);

    // Áp dụng Semantic & Surface Colors HSL
    root.style.setProperty("--success-custom", hexToHslStr(config.colorSuccess));
    root.style.setProperty("--warning-custom", hexToHslStr(config.colorWarning));
    root.style.setProperty("--danger-custom", hexToHslStr(config.colorDanger));
    root.style.setProperty("--bg-page-custom-hsl", hexToHslStr(config.colorBgPage));
    root.style.setProperty("--bg-card-custom-hsl", hexToHslStr(config.colorBgCard));
    root.style.setProperty("--bg-hover-custom-hsl", hexToHslStr(config.colorBgHover));
    root.style.setProperty("--text-primary-custom-hsl", hexToHslStr(config.colorTextPrimary));

    // 3. Quản lý Scope (Tắt/Bật class định danh trên root để lọc phạm vi áp dụng trong CSS)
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
    toggleClass("high-contrast", !!config.highContrast);
  }, 0);
};
```

---

### Bước 4: Thiết lập Stylesheet Phòng Thủ (`index.css` hoặc `App.css`)

Kỹ thuật **CSS Phòng thủ (Defensive CSS)** quy định rằng: Chỉ khi class scope tương ứng được kích hoạt trên thẻ `<html>` (ví dụ: `.global-theme-font`), các CSS Variable mới được áp dụng đè lên các style tĩnh bằng từ khóa `!important`. Điều này tránh việc vỡ giao diện ở những khu vực không mong muốn.

```css
/* 1. Global Font Family Override */
html.global-theme-font h1,
html.global-theme-font h2,
html.global-theme-font h3,
html.global-theme-font button,
html.global-theme-font input,
html.global-theme-font select,
html.global-theme-font p,
html.global-theme-font span {
  font-family: var(--theme-font-family, inherit) !important;
}

/* 2. Font Size Scaling Overrides */
html.global-theme-scale .text-xs,
html.global-theme-scale .text-caption {
  font-size: var(--theme-caption-size) !important;
}
html.global-theme-scale .text-sm,
html.global-theme-scale .text-base,
html.global-theme-scale p {
  font-size: var(--theme-body-size) !important;
}
html.global-theme-scale h1 {
  font-size: var(--theme-h1-size) !important;
}
html.global-theme-scale h2 {
  font-size: var(--theme-h2-size) !important;
}

/* 3. Global Primary Color (Tương thích Tailwind HSL) */
html.global-theme-color {
  --primary: var(--global-theme-primary) !important;
  --ring: var(--global-theme-primary) !important;
}

/* 4. Global Table Padding Override */
html.global-theme-density table td,
html.global-theme-density table th {
  padding: var(--theme-table-padding, 8px 12px) !important;
}

/* 5. Global Border Radius Override */
html.global-theme-radius .rounded-xl {
  border-radius: var(--theme-border-radius, 12px) !important;
}
html.global-theme-radius .rounded-lg {
  border-radius: calc(var(--theme-border-radius, 12px) * 0.75) !important;
}

/* 6. Reduced Motion */
html.reduced-motion *,
html.reduced-motion *::before,
html.reduced-motion *::after {
  transition: none !important;
  animation: none !important;
}

/* 7. High Contrast Mode */
html.high-contrast {
  --background: 0 0% 100% !important;
  --foreground: 0 0% 0% !important;
  --border: 0 0% 0% !important;
  --primary: 240 100% 20% !important;
}
```

---

### Bước 5: Đồng Bộ Trạng Thế Đa Màn Hình & Multi-tab (State Sync Engine)

Để khi thay đổi Theme trên Tab "Cài đặt", Tab "Báo cáo" hoặc "Dashboard" cập nhật ngay lập tức mà không cần reload trang:

#### 1. Sự kiện lưu cấu hình (Dispatcher) trong `ThemeSettings.tsx`:
```typescript
const handleSave = (tempConfig: ThemeConfig) => {
  localStorage.setItem("bod-report-theme-config", JSON.stringify(tempConfig));

  // Phát ra sự kiện custom cho toàn bộ window
  window.dispatchEvent(
    new CustomEvent("bod-theme-changed", { detail: tempConfig })
  );
};
```

#### 2. Lắng nghe sự kiện (Receiver) trong `App.tsx` hoặc các Layout Component:
```typescript
import { useEffect, useState } from "react";
import { ThemeConfig, DEFAULT_THEME_CONFIG, applyThemeConfigToDOM } from "./ThemeSettings";

export default function AppLayout() {
  const [themeConfig, setThemeConfig] = useState<ThemeConfig>(() => {
    const saved = localStorage.getItem("bod-report-theme-config");
    return saved ? JSON.parse(saved) : DEFAULT_THEME_CONFIG;
  });

  // Áp dụng giao diện lên DOM khi config state thay đổi
  useEffect(() => {
    applyThemeConfigToDOM(themeConfig);
  }, [themeConfig]);

  // Lắng nghe sự kiện từ các tab/components khác phát ra để đồng bộ lập tức
  useEffect(() => {
    const handleThemeChange = (e: Event) => {
      const customEvent = e as CustomEvent<ThemeConfig>;
      if (customEvent.detail) {
        setThemeConfig(customEvent.detail);
      }
    };
    
    window.addEventListener("bod-theme-changed", handleThemeChange);
    return () => window.removeEventListener("bod-theme-changed", handleThemeChange);
  }, []);

  return (
    <div className="min-h-screen bg-[hsl(var(--bg-page-custom-hsl))] text-[hsl(var(--text-primary-custom-hsl))]">
      {/* Nội dung ứng dụng */}
    </div>
  );
}
```

---

### Bước 6: Cơ chế Backup & Restore (Undo/Redo)

Tạo trải nghiệm chuyên nghiệp bằng cách lưu trữ lịch sử cấu hình (lên tới 10 phiên bản gần nhất) và cung cấp nút "Khôi phục cấu hình trước" (Revert).

```typescript
const BACKUP_KEY = "bod-theme-config-backup";

// Trước khi áp dụng cấu hình mới, hãy ghi lại cấu hình hiện tại làm backup
const saveBackup = (currentConfig: ThemeConfig) => {
  localStorage.setItem(BACKUP_KEY, JSON.stringify(currentConfig));
};

// Khôi phục lại
const handleRevert = () => {
  const backup = localStorage.getItem(BACKUP_KEY);
  if (backup) {
    const parsedBackup = JSON.parse(backup);
    // Lưu lại cấu hình khôi phục vào storage chính
    localStorage.setItem("bod-report-theme-config", backup);
    // Phát sự kiện đồng bộ
    window.dispatchEvent(new CustomEvent("bod-theme-changed", { detail: parsedBackup }));
  }
};
```

---

## 3. Hướng Dẫn Áp Dụng Cho Dự Án Khác

Khi áp dụng hệ thống dynamic styling này vào một dự án mới, hãy tuân thủ quy trình sau:

1. **Copy mã nguồn helper**: Copy file chứa kiểu dữ liệu, `hexToHslStr` và `applyThemeConfigToDOM` vào thư mục `src/lib/theme.ts` hoặc tương đương.
2. **Khai báo CSS**: Copy toàn bộ phần cấu hình lớp ghi đè phòng thủ (`html.global-theme-...`) vào file CSS tổng của dự án (ví dụ `src/index.css` hoặc `src/globals.css`).
3. **Cấu hình Tailwind (Nếu dùng Tailwind)**: Trong file `tailwind.config.ts`, đổi cấu hình màu sắc để trỏ tới biến HSL động thay vì mã màu tĩnh:
   ```typescript
   theme: {
     extend: {
       colors: {
         primary: {
           DEFAULT: "hsl(var(--primary) / <alpha-value>)",
           foreground: "hsl(var(--primary-foreground) / <alpha-value>)",
         },
         background: "hsl(var(--background) / <alpha-value>)",
         foreground: "hsl(var(--foreground) / <alpha-value>)",
       }
     }
   }
   ```
4. **Bọc Layout Component**: Sử dụng hook `useEffect` lắng nghe sự kiện `"bod-theme-changed"` (hoặc đổi tên sự kiện theo tên dự án mới) tại layout cao nhất của trang để tất cả các page-child đều tự động cập nhật style mà không bị gián đoạn.
5. **Đồng bộ Bo góc các Form Controls (Defensive Rounded Borders)**:
   Để tránh việc lệch bo góc giữa các `Input` thông thường và các `SelectTrigger` (thẻ `button` trong Shadcn) gây mất thẩm mỹ trên cùng một form, luôn chèn rule CSS đồng bộ này vào file CSS toàn cục:
   ```css
   .bod-report-theme-root input,
   .bod-report-theme-root select,
   .bod-report-theme-root textarea,
   .bod-report-theme-root button[role="combobox"],
   .bod-report-theme-root button[aria-haspopup="listbox"] {
     border-radius: calc(var(--theme-border-radius, 0.75rem) * 0.5) !important;
   }
   ```
