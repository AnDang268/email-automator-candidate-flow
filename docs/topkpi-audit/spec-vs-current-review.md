# Review & Đối chiếu: `portal-bsc-b1-b8-spec.md` (cập nhật 26/12) vs Hiện trạng Dự án (`main` · `48bb275e`)

## 1. Các hạng mục ĐÃ HOÀN THÀNH 100% trên `main`
- **Khung chung B1–B8 (`StepShell`)**:
  - Đổi tên tab & mô tả `B1–B8`, thanh `← Quay lại / Tiếp theo →` cuối mỗi bước.
  - Bộ chọn công ty (`KTT / Tflex`), `Năm thiết kế`, `Giai đoạn`.
  - **Chấm trạng thái (`StatusDot`)** Xanh / Vàng / Xám trên từng tab B1–B8.
  - Nút **`Lưu B5–B7 (DB) *`** báo thay đổi chưa lưu + ngăn kéo **`Lịch sử` (`HistoryDrawer`)**.
- **B2 SWOT & TOWS**:
  - Gắn mã `S1..T2` trên từng dòng SWOT, cảnh báo xác nhận khi xóa dòng đang được chiến lược TOWS sử dụng.
  - Bật/tắt **chip nguồn SWOT** trực tiếp trên từng chiến lược TOWS.
- **B3 Kết quả chiến lược**:
  - Bổ sung bảng **mốc mục tiêu 3 năm (`2027`, `2028`, `2029`)** cho từng kết quả chiến lược.
  - Giữ nút `Chọn / ✓ Đã chọn`, `Gợi ý`, `Copy Prompt AI`.
- **B4 Bản đồ Chiến lược (Strategy & Diagram)**:
  - Tách sub-tab theo từng chiến lược từ B3 trong `Thành phần`.
  - Dựng xong sơ đồ **React Flow (`@xyflow/react`)** trong `StrategyMapCanvas.tsx` với 4 làn, kéo thả, nối cạnh cong nét đứt có mũi tên, chặn nối sai theo 4 nguyên tắc `TailieuBSC.pdf`, `Zoom / Fit View`, phím `Delete`.
- **B5 Mô hình Xương cá (cập nhật 26/12)**:
  - Đủ **15 con cá**, gộp nhiều KPI trên cùng 1 CSF, chọn Phòng ban (`departments`) + Nhân viên (`employees`), nút `IPOO`, `+ KPI`, xóa CSF.
  - Dải **4 thẻ thống kê phương diện** (bấm để lọc) + ô **`Tìm KPI / Mục tiêu`**.
- **B6 Đo lường & Chỉ tiêu**:
  - Đồng bộ đủ **15 mục tiêu / 15 KPI** khớp B4–B5.
  - **Cố định (sticky) 3 cột đầu** (`Phương diện`, `Mục tiêu`, `KPI`), tô đỏ ngay khi sai thứ tự `Min ≤ Ngưỡng ≤ Chỉ tiêu ≤ Max`.
  - Thêm 3 cột: **`Định nghĩa`**, **`Người phụ trách`** (`employees`), **`Loại báo cáo`** (`Báo cáo nhập tay / Báo cáo tự động`) + nút lọc **`KPI ngoại lệ`**.
- **B7 Phân bổ Tỷ trọng (cập nhật 26/12)**:
  - Cột phòng ban động (chỉ hiện phòng ban có gắn KPI ở B5/B6), `Mở rộng / Thu nhỏ tất cả`, nút **`Chia đều (25%)`**.
  - **Dòng `Tổng cộng (4 phương diện)` cố định ở đáy bảng** báo xanh/đỏ ngay khi `= 100%` hoặc `≠ 100%`.
  - Nút `Lưu B5–B7 (DB)` ghi xuống `bsc_fishbone_nodes` & `bsc_weight_allocations`.
- **B8 Kế hoạch Hành động (cập nhật 26/12)**:
  - Đủ **6 thẻ tổng**: `Tổng dự án / KPI`, `Tổng ngân sách`, `Hoàn thành`, `Chưa bắt đầu`, `Đang triển khai`, `Trễ tiến độ`.
  - Tabs vai trò (`Tất cả / Việc phụ trách / Việc đã giao / Việc hỗ trợ`), cột `Người phụ trách`, `Hạn`, `Trạng thái`, `Ngân sách (VNĐ)`, cảnh báo `Dưới ngưỡng`.
  - Nút **`+ Tạo dự án`** mỗi dòng KPI (kèm modal), nút **`Báo cáo nhanh`** cho BOD, và **bảng Danh sách dự án đã tạo** bên dưới.
- **Tách dữ liệu theo năm & công thức tính điểm**:
  - `QuarterlyDashboard.tsx`: hiện trạng thái trống `0.0%` khi chọn `Năm 2027` chưa có dữ liệu Quý.
  - `src/utils/bscScoring.ts`: bộ hàm tính điểm thuần theo năm/quý.

## 2. Các mục còn lại ở Giai đoạn 2 (Backend nâng cao / chờ chốt quy trình)
- **Realtime Presence (`"N người đang mở"`)** qua Supabase Realtime Channel & optimistic locking (`version`).
- **Luồng duyệt / khóa năm** (`locked` read-only mode) theo phân quyền Admin / BOD.
- **Lưu dự án B8 xuống bảng riêng** (`bsc_action_projects`) trên Supabase khi chốt cấu trúc bảng.
