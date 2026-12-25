# Portal BOD Report: Danh sách cần cải thiện và cần làm (Thiết lập BSC B1–B8)

> Bản tổng hợp từ khảo sát thực tế `https://portal.kienthanhtin.com/bod-report` (lưu ngày 2026-12-23).

## Trạng thái đã xử lý trong code (`main`)
- **A4**: Đã cập nhật tỷ trọng mặc định B7 thành **40% – 25% – 20% – 15%**.
- **A6**: Đã đổi nhãn `Thiết lập BSC (B1–B7)` và mô tả `Bước 1 → Bước 7` thành **`B1–B8`**.
- **B3**: Đã chuyển thanh tab `B1–B8` sang `flex overflow-x-auto` (`whitespace-nowrap shrink-0`) để không chồng chữ.
- **D1**: Đã thêm thanh điều hướng `← Quay lại` / `Bước X / 8` / `Tiếp theo →` ở cuối mỗi bước.
- **D2 (B6 Validation)**: Tô đỏ tức thì các ô `Min / Ngưỡng / Target / Max` nếu sai thứ tự `Min ≤ Ngưỡng ≤ Target ≤ Max`.
- **C1 (B8)**: Đã bổ sung cột `Người phụ trách` (query từ `employees`), `Hạn`, `Trạng thái`, `Ngân sách (VNĐ)`, thẻ `Trễ tiến độ`, `Tổng ngân sách`, cảnh báo `Dưới ngưỡng` và tabs vai trò ở B8.
- **E1 (B4 Diagram)**: Đã bổ sung chế độ `Diagram` 4 tầng Nhân – Quả, vẽ đường cong Bezier SVG nét đứt có mũi tên, panel chi tiết KPI khi click thẻ, và chặn nối sai theo 4 nguyên tắc `TailieuBSC.pdf` (tr. 41–44).
- **E2 (B5 Xương cá)**: Đã đồng bộ **15 con cá** chuẩn Toppion (UI + SQL seed `20261224000001_bsc_fishbone_toppion_seed.sql`), chọn phòng ban động từ `departments`, thêm nút `+ KPI` và nút xóa nhánh `CSF`.
- **Single Source of Truth (`src/utils/bscScoring.ts`)**: Đã tách bộ hàm thuần `getBscPeriodConfig`, `calcKpiProgress`, `calcBscSummary` theo năm/quý.

## Việc cần làm tiếp (Ưu tiên 0–30 ngày)
1. **A1–A3**: Đồng bộ 1 nguồn tính điểm duy nhất giữa `Tổng quát`, `BSC & KPI`, `B8`, và `Tra cứu công thức` (gắn ngày tính & nhãn phạm vi).
2. **A5, B1, B2**: Rút gọn header 1 dòng ở màn hình ~1040px, hiển thị tiêu đề theo công ty/năm đang chọn, và thêm fallback cho Logo.
3. **C2, C4, C8**: Bổ sung cột `Định nghĩa KPI`, `Loại báo cáo`, mốc 3 năm ở B3, và bộ lọc `KPI ngoại lệ` ở B6.
