# Luồng Nghiệp vụ Đầu-Cuối (Bước 4)

## Luồng 1: Thiết lập Chiến lược BSC (B1 → B7)
1. **B1 (`SCR-004`)**: Admin nhập Đánh giá (`Tổng quan` & `Chi tiết`) → Lưu `Lợi thế cạnh tranh`.
2. **B2 (`SCR-005`, `SCR-006`)**: Nhập SWOT (S/W/O/T) → Tổ hợp chiến lược `SO/WO/ST/WT`.
3. **B3 (`SCR-007`, `SCR-008`)**: Chọn chiến lược ưu tiên (`Đã chọn`) → Nhập `Kết quả chiến lược`.
4. **B4 (`SCR-009`, `SCR-010`)**: Sinh `Bản đồ Chiến lược Thành phần` → Tổng hợp sang `Công ty` (4 trụ cột).
5. **B5 (`SCR-011`)**: Mỗi mục tiêu Công ty → 1 Con cá → Gắn CSF & KPI + Phòng ban (`departments`).
6. **B6 (`SCR-012`)**: Cấu hình 4 ngưỡng (`Min`, `Chấp nhận`, `Target`, `Max`), `Xuôi/Ngược`, `Tần suất`, `Bộ phận cung cấp`.
7. **B7 (`SCR-013`)**: Phân bổ tỉ trọng 4 phương diện (VD: `40/25/20/15`) và theo phòng ban.
- **Chỗ đứt đoạn cần lưu ý**: Nếu B3 không lọc `Đã chọn`, B4 sẽ sinh thừa mục tiêu; B5 phải lọc đúng `scope === "Công ty"`.

## Luồng 2: Thực thi Action Plan & Báo cáo KPI (B8 → Báo Cáo)
1. **B8 (`SCR-014`)**: Từ B6 × B7, xác định KPI có Gap lớn → Tạo đầu việc/dự án WBS, gán người phụ trách & ngân sách → Theo dõi trạng thái (`Chưa bắt đầu → Đang triển khai → Đã hoàn thành / Trễ tiến độ`).
2. **Báo Cáo (`SCR-015`)**: Nhân sự nhập `Thực tế` theo kỳ (`Chưa báo cáo → Chờ duyệt`).
3. **Xét duyệt (`SCR-016`)**: Quản lý duyệt (`Đã duyệt` / `Không duyệt`).
4. **Cảnh báo (`SCR-018`)**: Hệ thống tự động gắn cờ nếu `Không đạt hiệu suất` hoặc `Quá hạn chưa báo cáo` 3 kỳ liên tiếp.

## Luồng 3: Quản trị & Chuyển dữ liệu năm mới
1. **Đơn vị & Công thức (`SCR-037`, `SCR-034`)**: Khai báo đơn vị đo & công thức tính.
2. **Chuyển dữ liệu (`SCR-038`)**: Cuối năm, Admin copy cấu trúc Mục tiêu, Xương cá, Tỉ trọng từ năm cũ sang năm mới.
