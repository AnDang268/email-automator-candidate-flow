# Review & Đối chiếu Hoàn chỉnh (26/12/2026) — `portal-bsc-b1-b8-spec` vs Hiện trạng Dự án (`main` · `978b0314`)

## 1. Các quyết định đã chốt bởi CEO (26/12/2026)
1. **Phạm vi công ty**: Mỗi công ty (`KTT`, `Tflex`) có bộ B1–B8 và phân quyền riêng, dữ liệu tách biệt hoàn toàn theo `(company_code, year)`.
2. **B4 Bản đồ Chiến lược**: Mũi tên đi từ dưới lên trên (Học hỏi → Quy trình → Khách hàng → Tài chính), tối đa 2 bậc, không nối cùng làn, không nối xuống.
3. **B6 Chỉ tiêu & B7 Tỷ trọng**: Nhập theo **Năm**, rã cấp con **Quý (Q1–Q4)** và **Tháng (T1–T12)** (`Năm › Quý › Tháng`); nút `Chia tự động` từ năm xuống quý/tháng.
4. **B7 Ngưỡng kiểm tra**: Mặc định theo tài liệu BSC (`50 điểm` cho 1 phương diện chính, `70 điểm` cho 2 phương diện chính, lệch trung bình phòng ban `±5` so với công ty) — **BOD cấu hình được** theo công ty & năm.
5. **Phân quyền & Luồng duyệt**: Vòng đời `Nháp → Chờ duyệt → Đã duyệt → Đã khóa`. BOD **comment** (không sửa trực tiếp nội dung) và **duyệt/trả lại/khóa năm** (1 cấp mặc định, cấu hình tối đa 3 cấp). Trưởng bộ phận đề xuất chỉ tiêu B6 và nhập số thực tế.

## 2. Hiện trạng triển khai trên `main` (`978b0314`)

| Bước / Hạng mục | Đã hoàn thành trên `main` | Cần bổ sung tiếp (Phase 2 theo Spec 26/12) |
| :--- | :--- | :--- |
| **Khung chung B1–B8** | Tab `B1–B8`, `StatusDot`, `Lưu B5–B8 (DB) *`, chọn `KTT / TFLEX` + `Năm`, `HistoryDrawer`, stepper `Quay lại / Tiếp theo`. | Trạng thái vòng đời `Nháp → Chờ duyệt → Đã duyệt → Đã khóa` & Realtime Presence (`N người đang mở`). |
| **B1 Đánh giá** | 2 chế độ `Tổng quan / Chi tiết (VRIO)`, gợi ý 7S, lưu DB `bsc_assessments`. | — |
| **B2 SWOT & TOWS** | Ma trận 2×2 có mã `S1..T2`, cảnh báo khi xóa SWOT đang dùng, chip nguồn SWOT trên từng chiến lược TOWS, lưu DB `bsc_swot_items`. | — |
| **B3 Kết quả** | Chọn chiến lược (`Chọn / ✓ Đã chọn`), bảng **mốc 3 năm (`2027–2029`)** cho từng kết quả, Gợi ý AI. | — |
| **B4 Bản đồ** | `Thành phần` tách sub-tab từng chiến lược B3, `Tổng hợp → Công ty`, **Sơ đồ React Flow (`StrategyMapCanvas.tsx`)** đủ 4 làn + 4 luật nối `TailieuBSC.pdf`. | Nút xuất ảnh PNG trực tiếp từ canvas (`html-to-image`) + lưu tọa độ nút/cạnh vào bảng riêng `strategy_map_node` / `strategy_map_edge`. |
| **B5 Xương cá** | Đủ 15 con cá, 4 thẻ thống kê phương diện (lọc), ô `Tìm KPI / Mục tiêu`, gộp nhiều KPI trên 1 CSF, chọn Phòng ban + Nhân viên, nút `IPOO`, lưu DB `bsc_fishbone_nodes`. | Cảnh báo vàng nhánh CSF rỗng (`0 KPI: cần thêm`) & lịch sử riêng từng mục tiêu. |
| **B6 Đo lường** | 15 mục tiêu / 15 KPI, **sticky 3 cột đầu**, cột `Định nghĩa`, `Người phụ trách`, `Loại báo cáo`, lọc `KPI ngoại lệ`, tô đỏ ngay khi sai Min–Max, **Lưu & Tải DB `bsc_kpi_measures`**. | Cây rã cấp con **`Năm › Quý (Q1–Q4) › Tháng (T1–T12)`** + nút `Chia tự động` + form riêng `KPI ngoại lệ`. |
| **B7 Tỷ trọng** | Cột phòng ban động, `Mở rộng / Thu nhỏ`, `Chia đều (25%)`, **dòng `Tổng cộng` cố định đáy bảng**, **Lưu DB `bsc_weight_allocations`**. | Cấu hình động 3 ngưỡng (`50 / 70 / ±5`) bởi BOD + rã cấp con Quý/Tháng dưới mỗi KPI. |
| **B8 Action Plan** | 6 thẻ tổng, 3 tab vai trò, nút `+ Tạo dự án` mỗi dòng KPI, `Báo cáo nhanh`, bảng `Danh sách dự án đã tạo`, **Lưu & Tải DB `bsc_action_projects`**. | Nâng cấp ngăn kéo Tạo dự án đủ 3 tab (**Thông tin / Cột Kanban / Lịch sử**) & lưới **Báo cáo nhanh theo ngày (01–31)**. |

## 3. Migrations Supabase liên quan
- `supabase/migrations/20261224000001_bsc_fishbone_toppion_seed.sql`
- `supabase/migrations/20261225000001_sync_toppion_departments.sql`
- `supabase/migrations/20261226000001_bsc_b6_b8_persistence.sql`
