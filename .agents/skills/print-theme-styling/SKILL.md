---
name: print-theme-styling
description: Hướng dẫn cấu hình font in ấn động và co giãn kích thước font-size tỷ lệ tương thích giữa Times New Roman và Montserrat (Dynamic Print Font Styling & Word Export Co-scaling).
---

# Dynamic Print Font Styling & Word Export Co-scaling

Tài liệu này đúc kết quy chuẩn in ấn động và cơ chế tự động co giãn kích thước font-size khi thay đổi font-family hệ thống (từ Times New Roman sang Montserrat hoặc ngược lại) trong dự án **Email Automator Candidate Flow**.

---

## 1. Vấn đề & Giải pháp (Problem & Solution)

### Vấn đề
- **Montserrat** là font sans-serif hiện đại nhưng có kích thước hiển thị (x-height và chiều rộng ký tự) lớn hơn đáng kể so với **Times New Roman** ở cùng một giá trị `font-size`.
- Nếu giữ nguyên font size tĩnh khi chuyển đổi font, các biểu mẫu chuẩn A4 (như biên bản bàn giao, biên bản thu hồi) và tài liệu xuất Word (.doc) sẽ bị vỡ layout, tràn trang, hoặc chữ quá to gây mất thẩm mỹ.
- Khi tải file Word qua HTML Blob, trình duyệt không thể truy cập các CSS Variables động của ứng dụng, làm mất định dạng font nếu máy khách không cài sẵn font Montserrat.

### Giải pháp
- Xây dựng một helper động [printTheme.ts](file:///d:/Document/SOURCE/email-automator-candidate-flow/src/utils/printTheme.ts) để đọc cấu hình theme hiện hành từ `localStorage` (`bod-report-theme-config`).
- Tự động mapping font-family và bộ font-size co giãn tỷ lệ tương ứng (Montserrat nhỏ hơn Times New Roman từ 1pt - 2pt).
- Xuất chuỗi nhúng Google Font (`fontLink`) trực tiếp vào mã HTML xuất Word để đảm bảo hiển thị đồng nhất.

---

## 2. Bảng Co giãn Font-Size Tương thích (Co-scaling Mapping Table)

| Vai trò phần tử | Times New Roman (Active) | Montserrat (Active) | Mô tả |
| :--- | :--- | :--- | :--- |
| **Title** | `13pt` | `11pt` | Quốc hiệu, tiêu ngữ, tên loại văn bản chính |
| **Subtitle** | `12pt` | `10pt` | Tên cơ quan, phụ lục, tiêu đề phần tham dự |
| **Body** | `11.5pt` | `9.5pt` | Nội dung chính, đoạn văn bản thông tin |
| **TableHeader** | `10.5pt` | `9.0pt` | Tiêu đề cột của các bảng biểu |
| **TableCell** | `9.5pt` | `8.5pt` | Giá trị dữ liệu chi tiết trong bảng biểu |
| **Footer** | `10.0pt` | `8.5pt` | Dòng ghi chú trang, phân trang in ấn |
| **Small** | `8.5pt` | `8.0pt` | Thông tin ISO, mã tài liệu, email, website nhỏ |

---

## 3. Cách Sử dụng Helper `getPrintTheme`

Hàm `getPrintTheme()` tự động phát hiện font-family hiện hành trong cài đặt thiết kế và trả về một object chứa cấu hình in ấn:

```typescript
import { getPrintTheme } from "@/utils/printTheme";

// Trong component của bạn:
const theme = getPrintTheme();
// Trả về:
// {
//   fontFamily: "'Montserrat', sans-serif" | "Times New Roman, serif",
//   fontLink: string (Google Font link tag cho Montserrat),
//   sizes: { title, subtitle, body, tableHeader, tableCell, footer, small }
// }
```

### 3.1. Áp dụng cho JSX render (A4 Print Preview)
Nhúng trực tiếp font-family và kích thước chữ động vào các thẻ JSX thông qua thuộc tính `style`:

```tsx
<div
  ref={componentRef}
  style={{
    fontFamily: theme.fontFamily,
    fontSize: theme.sizes.body,
  }}
>
  <h1 style={{ fontSize: theme.sizes.title, fontWeight: "bold" }}>
    BIÊN BẢN BÀN GIAO TÀI SẢN
  </h1>
  <table style={{ fontSize: theme.sizes.tableCell }}>
    ...
  </table>
</div>
```

### 3.2. Áp dụng cho Word Export (.doc via HTML Blob)
Khi tạo HTML content xuất file Word, nhúng `theme.fontLink` vào thẻ `<head>` và sử dụng biến CSS nội dòng:

```typescript
const handleDownloadWord = () => {
  const theme = getPrintTheme();
  
  const htmlContent = `
    <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
      <head>
        <meta charset='utf-8'>
        ${theme.fontLink}
        <style>
          body {
            font-family: ${theme.fontFamily};
            font-size: ${theme.sizes.body};
            line-height: 1.3;
          }
          h1 { font-size: ${theme.sizes.title}; }
          td { font-size: ${theme.sizes.tableCell}; }
        </style>
      </head>
      <body>
        ...
      </body>
    </html>
  `;
  
  // Tiến hành tải xuống Blob...
};
```

---

## 4. Kỹ thuật CSS Phòng thủ khi In ấn (Defensive CSS for Print)

- Tránh sử dụng Tailwind utility classes tĩnh như `text-sm`, `text-lg` trong các cấu trúc in ấn A4 vì chúng tự động biên dịch thành `rem` tương đối và chịu ảnh hưởng bởi kích thước font mặc định của trình duyệt/hệ điều hành.
- Sử dụng các đơn vị `pt` (Points) cho in ấn A4 vì `pt` là đơn vị vật lý chuẩn của máy in và MS Word.
- Luôn bọc style phân trang in ấn bằng tag `<style>` inside JSX:
  ```css
  @media print {
    @page { 
      size: A4; 
      margin: 10mm 15mm 15mm 15mm; 
    }
    .print-footer {
      position: fixed;
      bottom: 0;
      font-size: ${theme.sizes.footer};
      font-family: ${theme.fontFamily};
    }
  }
  ```
