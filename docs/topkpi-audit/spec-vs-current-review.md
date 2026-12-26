# Review & Đối chiếu: `portal-bsc-b1-b8-spec.md` vs Hiện trạng Dự án (`main`)

## 1. Các hạng mục ĐÃ CÓ trong dự án (Spec ghi là thiếu / lỗi cũ)
- **Tên tab & mô tả `B1–B8`**: Đã đổi từ `B1–B7` sang `B1–B8` và thêm thanh `Quay lại / Tiếp theo` cuối mỗi bước.
- **B4 Bản đồ Chiến lược (Sơ đồ React Flow)**: Đã dựng xong bằng `@xyflow/react` (`StrategyMapCanvas.tsx`) với 4 làn, kéo thả, kéo/bấm nối cạnh cong nét đứt màu tím có mũi tên, chặn nối sai theo 4 nguyên tắc `TailieuBSC.pdf` (không tự nối, không nối xuống/cùng làn, không vượt quá 2 bậc, không trùng), `Zoom / Fit View` và phím `Delete`.
- **B4 Thành phần**: Đã tách sub-tab theo từng Chiến lược từ B3 (`Chiến lược 1 (SO)`, `Chiến lược 2 (WO)`, `Tất cả`).
- **B5 Mô hình Xương cá**: Đã đồng bộ đủ **15 con cá**, gộp nhiều KPI trên cùng 1 nhánh CSF, chọn Phòng ban (`departments`) + Nhân viên (`employees`), nút `IPOO`, nút `+ KPI`, nút xóa CSF.
- **B6 & B7**: Đã đồng bộ đủ **15 mục tiêu / 15 KPI** khớp B4–B5, tô đỏ ngay khi sai thứ tự `Min ≤ Ngưỡng ≤ Target ≤ Max`, cột phòng ban động ở B7 (chỉ hiện phòng ban có gắn KPI ở B5/B6), nút `Mở rộng / Thu nhỏ tất cả`, và nút `Lưu B5–B7 (DB)`.
- **B8 Action Plan**: Đã có 5 thẻ tổng, tabs vai trò (`Tất cả / Việc phụ trách / Việc đã giao / Việc hỗ trợ`), cột `Người phụ trách`, `Hạn`, `Trạng thái`, `Ngân sách (VNĐ)`, cảnh báo `Dưới ngưỡng`.
- **Tách dữ liệu theo năm (`QuarterlyDashboard`)**: Đã sửa để `Năm 2027` chưa có báo cáo Quý hiện trạng thái trống `0.0%`, không lọt số liệu `2026`.
- **Bộ hàm tính điểm theo năm/quý**: Đã tạo `src/utils/bscScoring.ts`.

## 2. Các điểm MỚI trong Spec & Mockup cần bổ sung (dự án CHƯA có)
| Hạng mục | Nội dung trong Spec / Mockup mới | Đề xuất triển khai |
| :--- | :--- | :--- |
| **1. Thanh bước có chấm trạng thái (`StatusDot`)** | Mỗi tab B1–B8 có chấm Xanh (hợp lệ) / Vàng (cảnh báo) / Xám (chưa làm), nút `Lưu *` báo chưa lưu. | Thêm chấm trạng thái tự động tính từ dữ liệu hiện tại của từng bước B1–B8. |
| **2. B2 gắn chip nguồn SWOT (`S1, O2`)** | Mỗi chiến lược TOWS gắn chip khóa ngoại tới dòng S/W/O/T, cảnh báo khi xóa dòng SWOT đang dùng. | Bổ sung multi-select chọn mã `S1..O1` trên mỗi chiến lược B2. |
| **3. B3 mốc 3 năm (`2027–2029`)** | Bảng nhỏ 3 cột năm (`2027`, `2028`, `2029`) cho từng kết quả chiến lược. | Bổ sung bảng 3 cột năm vào mỗi kết quả ở B3. |
| **4. B6 thêm 3 cột + cố định 3 cột đầu** | Thêm `Định nghĩa`, `Người phụ trách`, `Loại báo cáo (Tự động/Nhập tay)` và lọc `KPI ngoại lệ`. | Bổ sung 3 cột này vào bảng B6 và sticky 3 cột đầu. |
| **5. B8 nút `+ Tạo dự án` & `Báo cáo nhanh`** | Thêm nút `Tạo dự án` mỗi dòng KPI và modal `Báo cáo nhanh` cho BOD. | Bổ sung modal `Tạo dự án` & `Báo cáo nhanh` ở B8. |
| **6. Đa người dùng & Lịch sử lưu** | Hiển thị `"N người đang mở"`, `HistoryDrawer` (ai sửa, lúc nào, cũ/mới), chọn công ty (`KTT / Tflex`). | Làm ở giai đoạn 2 (sau khi chốt B1–B8). |
