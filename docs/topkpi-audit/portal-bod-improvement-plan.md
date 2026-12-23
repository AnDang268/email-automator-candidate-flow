# Portal BOD Report: Danh sách cần cải thiện và cần làm (Thiết lập BSC B1–B8)

> Bản tổng hợp từ khảo sát thực tế `https://portal.kienthanhtin.com/bod-report` (lưu ngày 2026-12-23).

## Trạng thái đã xử lý trong code (`main`)
- **A4**: Đã cập nhật tỷ trọng mặc định B7 thành **40% – 25% – 20% – 15%** (2 phương diện chính = 65%–70%+ tùy chỉnh).
- **A6**: Đã đổi nhãn `Thiết lập BSC (B1–B7)` và mô tả `Bước 1 → Bước 7` thành **`B1–B8`**.
- **B3**: Đã chuyển thanh tab `B1–B8` sang `flex overflow-x-auto` (`whitespace-nowrap shrink-0`) để không chồng chữ.
- **D1**: Đã thêm thanh điều hướng `← Quay lại` / `Bước X / 8` / `Tiếp theo →` ở cuối mỗi bước.
- **C1**: Đã bổ sung cột `Người phụ trách` (query từ `employees`), `Hạn`, `Trạng thái`, `Ngân sách (VNĐ)`, thẻ `Trễ tiến độ`, `Tổng ngân sách` và tabs vai trò ở B8.
- **E1**: Đã bổ sung chế độ `Diagram` 4 tầng Nhân – Quả ở B4.

## Việc cần làm tiếp (Ưu tiên 0–30 ngày)
1. **A1–A3**: Đồng bộ 1 nguồn tính điểm duy nhất giữa `Tổng quát`, `BSC & KPI`, `B8`, và `Tra cứu công thức` (gắn ngày tính & nhãn phạm vi).
2. **A5, B1, B2**: Rút gọn header 1 dòng ở màn hình ~1040px, hiển thị tiêu đề theo công ty/năm đang chọn, và thêm fallback cho Logo.
3. **C2, C4, C8**: Bổ sung cột `Định nghĩa KPI`, `Loại báo cáo`, mốc 3 năm ở B3, và bộ lọc `KPI ngoại lệ` ở B6.
