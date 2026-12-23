# Data Model & Ma trận Phân quyền (Bước 4)

## 1. Thực thể chính & Quan hệ (Đã thấy trên giao diện)
1. **Organization / Department (`departments`)**: Tổ chức / Phòng ban (`Tổ chức` TreeSelect ở header, cột phòng ban ở B7).
2. **Employee (`employees`)**: Nhân sự phụ trách KPI, người duyệt, người thực hiện Action Plan.
3. **Period / Stage (`bsc_periods`)**: Giai đoạn (VD: `Giai đoạn 1: 01/2024 - 12/2028`) và Năm tài chính (`2026`, `2027`).
4. **Assessment (`bsc_assessments`)**: Đánh giá B1 (`Tổng quan` & `Chi tiết`), Điểm mạnh, Lợi thế cạnh tranh, KSF & VRIO.
5. **SWOT & Strategy (`bsc_swot_items`, `bsc_strategies`)**: Điểm S/W/O/T → Tổ hợp `SO/WO/ST/WT` → Trạng thái `selected` (B3) → `expectedOutcomes`.
6. **Strategy Map (`bsc_map_objectives`)**: Mục tiêu theo 4 phương diện BSC, phân biệt `scope`: `Thành phần` (`SCR-009`) và `Công ty` (`SCR-010`).
7. **Fishbone (`bsc_fishbones`)**: 1 Mục tiêu Công ty = 1 Con cá → CSF (xương lớn) → KPI + Phòng ban (xương nhỏ).
8. **KPI Measure (`bsc_kpis` / `KpiMeasureRow`)**: `min`, `acceptable`, `target`, `max`, `actual`, `unit`, `direction` (`Xuôi/Ngược`), `frequency`, `calcMethod`, `providerDept`.
9. **Weight Allocation (`bsc_weights`)**: Tỉ trọng 4 phương diện (VD: `40/25/20/15`) và phân bổ theo phòng ban.
10. **Action Plan (`bod_quarterly_tasks` / `SCR-014`)**: Dự án / đầu việc WBS gắn với KPI, `owner`, `budget`, `status` (`Chưa bắt đầu`, `Đang triển khai`, `Đã hoàn thành`, `Trễ tiến độ`).
11. **KPI Report & Approval (`SCR-015`, `SCR-016`)**: Kỳ báo cáo, `actual`, trạng thái (`Chưa báo cáo` → `Chờ duyệt` → `Đã duyệt` / `Không duyệt`).

## 2. Ma trận Vai trò × Màn hình × Hành động
| Vai trò | Triển Khai BSC (`SCR-004`→`014`) | Báo Cáo KPI (`SCR-015`) | Xét duyệt (`SCR-016`) | Thiết Lập (`SCR-020`→`043`) |
| :--- | :---: | :---: | :---: | :---: |
| **Admin** *(Đã thấy)* | Xem, Thêm, Sửa, Xóa, Lưu | Xem, Báo cáo | Xem, Duyệt / Từ chối | Toàn quyền CRUD & Cấu hình |
| **Quản lý** *(Chưa kiểm chứng)* | Xem / Cập nhật phòng ban | Báo cáo KPI phụ trách | Duyệt cấp phòng ban | Không cấu hình toàn cục |
| **Nhân viên** *(Chưa kiểm chứng)* | Xem | Báo cáo KPI phụ trách | Chỉ xem trạng thái | Không truy cập |
