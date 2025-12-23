<img src="https://r2cdn.perplexity.ai/pplx-full-logo-primary-dark%402x.png" style="height:64px;margin-right:32px"/>

# lưu thành file .md cho tôi

Nội dung .md như sau, bạn copy lưu thành file `layout-guidelines.md`:

```markdown
# Quy Tắc Thiết Kế Layout Web Chuẩn

Tài liệu tổng hợp các quy tắc thiết kế layout responsive cho màn hình desktop/mobile, dựa trên CSS Grid/Flexbox, 8pt grid system và best practices UI/UX.[web:6][web:12][web:13]

## 1. Kích Thước Viewport & Breakpoints

Thiết kế responsive với các kích thước phổ biến nhất (2025 stats).[web:6][web:13]

| Thiết bị | Viewport Phổ Biến | Breakpoint | Container Max-Width |
|----------|------------------|------------|---------------------|
| Desktop | 1920x1080px (24%) | ≥1200px | 1200-1400px [web:6][web:13] |
| Laptop | 1366x768px (16%) | 1024-1199px | 1140px [web:13] |
| Tablet | 1024x768px | 768-1023px | 960px [web:13] |
| Mobile | 360-414px | ≤767px | 100% viewport [web:9] |

**Quy tắc**: Thiết kế mobile-first, dùng `max-width: 100vw` và media queries.[web:9]

## 2. Container & Spacing System

Sử dụng **8px module** (4,8,12,16,24,32,40,48px) cho margins/paddings để layout đều và thống nhất.[web:7]

- Container chính: `max-width: 1200px; margin: 0 auto; padding: 20-40px sides`.[web:6][web:7]  
- Section spacing: Vertical 48-80px giữa các section; horizontal 16-32px.[web:12]  
- Box padding: 16px sides (desktop), 12px mobile; top/bottom ~20px cho cards.[web:7]  
- Gutters (grid gaps): 16-24px desktop, 8-16px mobile.[web:11]

## 3. Grid System (12 Cột)

CSS Grid/Flexbox với 12 columns để chia layout linh hoạt.[web:11]

```

.container {
display: grid;
grid-template-columns: repeat(12, 1fr);
gap: 24px; /* gutter */
max-width: 1200px;
margin: 0 auto;
}
.col-6 { grid-column: span 6; } /* 50% width */

```

Phân bổ thường dùng:[web:11][web:8]

- Sidebar: `col-3` (25%)  
- Main content: `col-9` (75%)  
- Cards: `col-4` / `col-6` / `col-12` tùy breakpoint  

## 4. Căn Chỉnh (Alignment) Chi Tiết

Bảng tổng hợp các kiểu căn chỉnh chính cho layout.[web:17][web:15]

| Loại | Thuộc tính CSS | Ứng dụng | Giá trị |
|------|----------------|----------|---------|
| Ngang | `justify-content` | Menu, hàng button | `space-between`, `center`, `space-around` [web:17] |
| Dọc | `align-items` | Cards, text | `baseline`, `center`, `stretch` [web:17] |
| Text | `text-align` | Paragraph, heading | `left`, `justify`, `center` [web:15] |
| Center block | `margin: 0 auto` | Hình, container | Căn giữa theo chiều ngang [web:23] |

Baseline grid cho text:[web:12]

- Line-height base: khoảng 1.5–1.6 (thường ~24px cho 16px font).  
- Toàn bộ text và spacing nên là bội số của 4–8px.  

## 5. Box Model & Typography

Thiết lập box model chuẩn và hệ thống chữ.[web:12][web:8]

```

* {
box-sizing: border-box; /* padding + border nằm trong width */
}

body {
font-size: 16px;      /* 1rem base */
line-height: 1.6;
}

```

Hierarchy đề xuất:[web:8]

- H1: 48px (3rem), line-height ~1.2  
- H2: 32px (2rem)  
- Body: 16px (1rem)  
- Small: 14px  

## 6. Responsive Rules

Quy tắc cơ bản khi xuống mobile.[web:13][web:9]

```

@media (max-width: 768px) {
.container {
padding: 12px;
gap: 16px;
}
.col-12 {
grid-column: span 12; /* Stack all */
}
}

```

- Touch targets: tối thiểu 44x44px cho nút.[web:9]  
- Min font-size: 16px trên mobile để dễ đọc.[web:9]  
- Hình ảnh: `max-width: 100%; height: auto;` để không tràn.[web:9]

## 7. Testing Checklist

Checklist kiểm tra nhanh trước khi release layout.[web:13][web:9]

- [ ] Test ở 360px, 768px, 1024px, 1366px, 1920px (DevTools).  
- [ ] Tạm bật: `outline: 1px solid rgba(0,0,255,0.2)` cho blocks để check grid.  
- [ ] Kiểm tra baseline: các dòng text quan trọng thẳng hàng.  
- [ ] Toàn bộ spacing dùng bội số 8px.  
- [ ] Contrast text–background ≥4.5:1 (accessibility).[web:9]
```

