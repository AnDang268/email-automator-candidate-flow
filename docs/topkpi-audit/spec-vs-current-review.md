# Review & Hiện trạng BSC B1–B8 (Bản chốt cuối 26/12/2026 · `main`)

## 1. Toàn bộ hạng mục ĐÃ HOÀN THÀNH & LƯU DB SUPABASE
- **Database Supabase (`gfsokdunlgahmjdarwaf`)**: Đã chạy thành công 4 migration (`bsc_b6_b8_persistence`, `sync_toppion_departments`, `bsc_fishbone_toppion_seed`, `ensure_bsc_weight_allocations`, `bsc_phase2_full`) tạo đủ các bảng có RLS: `bsc_fishbone_nodes`, `bsc_kpi_measures`, `bsc_weight_allocations`, `bsc_action_projects`, `strategy_map_nodes`, `strategy_map_edges`, `bsc_kpi_period_targets`, `bsc_kpi_exceptions`, `bsc_weight_config`, `bsc_workflow_states`, `bsc_bod_comments`, `bsc_project_kanban_columns`, `bsc_daily_quick_reports`.
- **UI & Trạng thái tương tác (cập nhật 26/12)**:
  - `src/components/bod-report/bsc-interactive.css`: Đồng bộ màu chủ đạo `#1E6FE0` / `#E8F0FC` theo mockup, thêm hiệu ứng hover cho nút/tab/select/dòng bảng (`#F0F5FD`), và viền `:focus-visible` (`3px solid #1E6FE0`) khi bấm hoặc điều hướng bàn phím.
- **Khung chung B1–B8**:
  - Tab `B1–B8`, chấm trạng thái `StatusDot` (Xanh / Vàng / Xám), chọn `KTT / TFLEX` + `Năm`, nút `Lưu B5–B8 (DB) *`, `HistoryDrawer`, vòng đời `Nháp → Chờ duyệt → Đã duyệt → Đã khóa` (`bsc_workflow_states`) và `BOD Comment` drawer (`bsc_bod_comments`).
- **B1–B3**:
  - B1: `Tổng quan / Chi tiết (VRIO)`, gợi ý 7S, lưu `bsc_assessments`.
  - B2: SWOT 2×2 có mã `S1..T2`, cảnh báo khi xóa SWOT đang dùng, chip nguồn SWOT trên chiến lược TOWS, lưu `bsc_swot_items`.
  - B3: Chọn chiến lược (`Chọn / ✓ Đã chọn`), bảng mốc 3 năm (`2027–2029`) cho từng kết quả.
- **B4 Bản đồ Chiến lược**:
  - `Thành phần` tách sub-tab từng chiến lược B3, `Tổng hợp → Công ty`, sơ đồ React Flow (`StrategyMapCanvas.tsx`) đủ 4 làn + 4 luật nối `TailieuBSC.pdf`, `zIndex` chuẩn (cạnh không bị che), cảnh báo mục tiêu mồ côi `findOrphans()` (NT2), nút `Xuất PNG`, và lưu liên kết vào `strategy_map_edges`.
- **B5 Mô hình Xương cá**:
  - 15 con cá, 4 thẻ thống kê phương diện (lọc), ô `Tìm KPI / Mục tiêu`, gộp nhiều KPI trên cùng 1 CSF, chọn Phòng ban (`departments`) + Nhân viên (`employees`), nút `IPOO`, lưu `bsc_fishbone_nodes`.
- **B6 Đo lường & Chỉ tiêu**:
  - 15 mục tiêu / 15 KPI, **sticky 3 cột đầu**, cột `Định nghĩa`, `Người phụ trách`, `Loại báo cáo`, validate cả **KPI xuôi & KPI ngược**, rã dòng con **Quý 1–Quý 4** + nút **`Chia tự động`**, modal **`+ Khai báo KPI ngoại lệ`** (`bsc_kpi_exceptions`), lưu & tải DB `bsc_kpi_measures` & `bsc_kpi_period_targets`.
- **B7 Phân bổ Tỷ trọng**:
  - Cột phòng ban động, `Mở rộng / Thu nhỏ`, `Chia đều (25%)`, dòng `Tổng cộng` cố định đáy bảng, **thanh cấu hình 3 ngưỡng động BOD (`50 / 70 / ±5`)** lưu `bsc_weight_config`, lưu `bsc_weight_allocations`.
- **B8 Kế hoạch Hành động**:
  - 6 thẻ tổng, 3 tab vai trò, nút `+ Tạo dự án` mỗi dòng KPI với **2 tab (`Thông tin` & `Danh sách cột Kanban`)**, nút `Báo cáo nhanh`, bảng `Danh sách dự án đã tạo`, lưu & tải DB `bsc_action_projects`.
