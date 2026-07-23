---
name: pdf-html-export
description: Hướng dẫn xuất báo cáo PDF độ phân giải cao từ HTML/CSS sử dụng jsPDF và html2canvas, khắc phục lỗi cuộn trang (overflow-x-auto) và hướng trang in (landscape/portrait).
---

# Hướng dẫn xuất báo cáo PDF độ phân giải cao từ HTML/CSS

Tài liệu này lưu trữ các giải pháp kỹ thuật cốt lõi và các bước xử lý lỗi thường gặp khi xuất giao diện web (bảng biểu phức tạp, dashboard) sang định dạng PDF chất lượng cao dùng cặp thư viện `html2canvas` và `jsPDF`.

---

## 1. Khắc phục lỗi hướng trang in (Orientation) của jsPDF

### Triệu chứng:

File PDF xuất ra luôn ở khổ dọc (Portrait) dù đã thiết lập cấu hình là khổ ngang (Landscape) hoặc A3/A4 ngang.

### Nguyên nhân:

Một số phiên bản `jsPDF` không nhận dạng đầy đủ hoặc bị lỗi khi truyền tham số dưới dạng đối tượng cấu hình (object options):

```tsx
// ❌ TRÁNH DÙNG (Dễ lỗi trên các phiên bản cũ/cụ thể)
new jsPDF({
  orientation: "landscape",
  unit: "mm",
  format: "a3",
});
```

### Giải pháp:

Luôn sử dụng cú pháp truyền tham số vị trí cổ điển (positional arguments) để đảm bảo độ tương thích tuyệt đối:

```tsx
//  NÊN DÙNG (Chuẩn tương thích cao)
const pdf = new jsPDF(
  pdfOrientation, // "landscape" | "portrait"
  "mm", // Đơn vị đo lường
  pdfFormat, // Khổ giấy: "a3", "a4" hoặc kích thước tùy chỉnh [width, height]
);
```

---

## 2. Khắc phục lỗi cắt cụt cột (Clipping) do Thuộc tính Cuộn (Overflow)

### Triệu chứng:

Bảng biểu có nhiều cột (ví dụ bảng BSC/KPI) hiển thị đầy đủ trên màn hình nhưng khi xuất PDF thì bị cắt đứt ở giữa (ví dụ chỉ hiện đến cột Ghi chú, mất cột Kết quả và Điểm).

### Nguyên nhân:

`html2canvas` phân tích trực tiếp các class của DOM. Nếu một container có class cuộn ngang như `.overflow-x-auto`, `.overflow-y-auto` của Tailwind, `html2canvas` sẽ tự động cắt ảnh chụp đúng bằng chiều rộng hiển thị trực quan (clientWidth) và bỏ qua các thuộc tính CSS ghi đè như `overflow: visible !important`.

### Giải pháp (DOM Manipulation tạm thời):

Trước khi gọi `html2canvas` chụp màn hình, ta tạm thời loại bỏ toàn bộ các class giới hạn cuộn và đặt inline style thành `visible`. Sau khi chụp xong, khôi phục lại trạng thái ban đầu của DOM:

```tsx
// 1. Lưu và tạm ẩn thuộc tính cuộn
const originalStyles: {
  el: any;
  className: string;
  styleOverflow: string;
  styleOverflowX: string;
}[] = [];
const overflowElms = element.querySelectorAll(
  ".overflow-x-auto, .overflow-y-auto, [class*='overflow-']",
);

overflowElms.forEach((el: any) => {
  originalStyles.push({
    el,
    className: el.className,
    styleOverflow: el.style.overflow,
    styleOverflowX: el.style.overflowX,
  });

  // Xóa các class giới hạn và ép hiển thị tràn
  el.classList.remove(
    "overflow-x-auto",
    "overflow-y-auto",
    "overflow-auto",
    "overflow-hidden",
  );
  el.style.overflow = "visible";
  el.style.overflowX = "visible";
});

try {
  // 2. Chụp màn hình qua html2canvas
  const canvas = await html2canvas(element, {
    scale: 2, // Đảm bảo độ nét khi in
    backgroundColor: "#ffffff",
    useCORS: true,
    logging: false,
  });

  // Xử lý vẽ canvas vào PDF...
} finally {
  // 3. KHÔI PHỤC trạng thái DOM ban đầu
  originalStyles.forEach((item) => {
    if (item.el) {
      item.el.className = item.className;
      item.el.style.overflow = item.styleOverflow;
      item.el.style.overflowX = item.styleOverflowX;
    }
  });
}
```

---

## 3. Thiết lập Môi trường vẽ in chất lượng cao (Print Canvas)

Để bản in không phụ thuộc vào kích thước màn hình thiết bị của người dùng (Responsive viewport):

- Tạo một class CSS in chuyên dụng (Ví dụ: `.pdf-print-mode`).
- Ép kích thước khung vẽ cố định Full HD (`width: 1920px !important`, `height: auto !important`) khi in để các biểu đồ, thẻ card giãn nở hết cỡ và dàn trang đồng đều.
- Sử dụng thuộc tính ẩn in (`.print-hidden`) cho các nút bấm hành động, thanh công cụ tìm kiếm, bộ lọc...
