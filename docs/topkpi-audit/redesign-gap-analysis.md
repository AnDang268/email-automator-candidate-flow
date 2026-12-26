# Phân tích Thiết kế lại (Redesign Gap Analysis): TopKPI Mockups vs Portal Hiện tại

> **Nguồn đối chiếu**: 16 mockup chụp trực tiếp từ `https://topkpi.toppion.com.vn` (1600×960, READ-ONLY).

## 1. Bảng đối chiếu Tổng thể (B1–B8 & Báo cáo)

| Bước / Màn hình | Thiết kế Toppion (Mockup) | Hiện trạng Portal (`BscStrategyModule.tsx` / `BODReport`) | Điểm lệch / Cần làm lại |
| :--- | :--- | :--- | :--- |
| **B1: Đánh giá** | 2 chế độ `Tổng quan` (sơ đồ trung tâm *Bức tranh tầm nhìn* + 5 card) & `Chi tiết`. | Đã có 2 tab `Tổng quan / Chi tiết`, KSF & VRIO. | Bổ sung khung sơ đồ trung tâm *Bức tranh tầm nhìn* ở `Tổng quan`. |
| **B2: SWOT & Chiến lược** | Tách 2 màn: SWOT (2×2) → Xây dựng Chiến lược (`SO/WO/ST/WT` gắn tag SWOT). | Gộp 1 tab `B2: SWOT & TOWS` + `AI Phân tích`. | **Giữ nguyên** gộp 1 tab (ít thao tác hơn). |
| **B3: Lựa chọn & Kết quả** | Tách `Lựa chọn` (`[✓] Chọn`) → `Kết quả` (bảng mục tiêu 3 năm `2027–2029`). | Đã có nút `✓ Đã chọn / Chọn` trên B3. | Bổ sung cột/mốc **3 năm (2027–2029)** cho từng kết quả. |
| **B4: Bản đồ Chiến lược** | `Thành phần` (tab từng chiến lược) & `Công ty` (4 làn dọc + `Strategy / Diagram` + vẽ cạnh cong nét đứt). | Đã có `Thành phần / Công ty`, `Strategy / Diagram`, vẽ cạnh Bezier SVG + 4 nguyên tắc `TailieuBSC`. | Bổ sung nút `Căn chỉnh bố cục` & giữ 15 mục tiêu chuẩn. |
| **B5: Mô hình Xương cá** | 15 con cá, 1 CSF chứa nhiều KPI xếp dọc, mỗi KPI chọn Phòng ban + Nhân viên, có `IPOO`, `Tìm kiếm`, `Lịch sử lưu`, `Thống kê`. | Đã có 15 con cá, gộp nhiều KPI trên 1 CSF, chọn Phòng ban + Nhân viên, nút `IPOO`. | Bổ sung thanh `Tìm kiếm`, `Lịch sử lưu`, `Thống kê` nhanh. |
| **B6: Đo lường & Chỉ tiêu** | Bảng 15 cột (`Định nghĩa`, `Đơn vị`, `Xuôi/Ngược`, `Min`, `Ngưỡng`, `Chỉ tiêu`, `Max`, `Bộ phận CC`, `Tần suất`, `Hình thức`, `Loại báo cáo`, `Ghi chú`) + `KPI ngoại lệ`. | Đã có bảng đo lường + tô đỏ sai thứ tự ngưỡng. | Bổ sung cột `Định nghĩa`, `Loại báo cáo`, cố định 3 cột đầu, lọc `KPI ngoại lệ`. |
| **B7: Phân bổ Tỉ trọng** | 4 phương diện thu/mở + **tất cả cột phòng ban động** (`Kế toán`, `Thu mua`, `Kinh doanh`, `Kho vận`, `QC`, `Nhân sự`, `Marketing`, `DA`, `IT`) + `Trung bình`. | Đã có `Mở rộng/Thu nhỏ tất cả`, tỷ trọng 40/25/20/15, nhưng **3 cột phòng ban đang cố định**. | **Render động toàn bộ cột phòng ban** từ `deptCatalog` (`departments`). |
| **B8: Action Plan** | 3 tab (`Việc phụ trách / Đã giao / Hỗ trợ`), 5 thẻ gradient, nút `Báo cáo nhanh`, `+ Tạo dự án`, panel `Việc trong ngày`. | Đã có 3 tab, 5 thẻ, cột `Người phụ trách`, `Hạn`, `Trạng thái`, `Ngân sách`. | Bổ sung modal `+ Tạo dự án` & modal `Báo cáo nhanh` theo ngày. |
| **Báo cáo KPIs & Tổng hợp** | `Báo cáo KPIs` (modal 4 Quý + `Chưa báo cáo → Chờ duyệt → Đã duyệt`), `Thống kê báo cáo`, `KPI không đạt 3 kỳ`, `Tổng hợp`. | Đang nằm ở tab `Quản lý` & `Tổng quát` (`BODReport`). | Đồng bộ 1 nguồn `bscScoring.ts`, thêm cảnh báo `KPI không đạt 3 kỳ` & trạng thái duyệt. |

## 2. Thứ tự triển khai đề xuất
1. **Ngay lập tức**: Sửa **B7** render động toàn bộ cột phòng ban từ `departments` (xóa 3 cột hardcode).
2. **Tiếp theo**: Nâng cấp **B6** (thêm cột `Định nghĩa`, `Loại báo cáo`, lọc `KPI ngoại lệ`) và **B8** (modal `Tạo dự án` & `Báo cáo nhanh`).
3. **Sau cùng**: Đồng bộ `Quản lý` Quý ↔ `B6/B8` qua `bscScoring.ts` và thêm cảnh báo `KPI không đạt 3 kỳ`.
