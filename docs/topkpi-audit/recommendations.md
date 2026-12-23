# Đề xuất Tối ưu (Bước 5 — Bổ sung tính năng thiếu)

| STT | Vấn đề / Điểm thiếu | Giải pháp đề xuất | Lợi ích | Công sức | Ưu tiên |
| :---: | :--- | :--- | :--- | :---: | :---: |
| 1 | **B4 thiếu chế độ `Diagram` vẽ mũi tên Nhân–Quả** (`SCR-010`) | Thêm toggle `Strategy / Diagram` dùng SVG connector nối giữa 4 tầng BSC. | Trực quan hóa chuỗi nhân–quả đúng chuẩn TopKPI. | Trung bình | **Cao** |
| 2 | **Thiếu cảnh báo `KPI không đạt 3 kỳ liên tiếp`** (`SCR-018`) | Thêm widget cảnh báo trên tab `Tổng quát` quét dữ liệu `bod_quarterly_tasks` / KPI theo quý. | Phát hiện sớm KPI trượt mục tiêu hoặc quá hạn báo cáo. | Nhỏ | **Cao** |
| 3 | **B8 thiếu cột `Ngân sách` & `Người phụ trách` từ `employees`** (`SCR-014`) | Bổ sung 2 cột vào bảng B8, dùng Combobox tìm kiếm từ `employees`. | Đồng bộ quản lý dự án & ngân sách trên 1 màn hình. | Nhỏ | **Trung bình** |
| 4 | **Thiếu luồng `Xét duyệt báo cáo KPI`** (`SCR-016`) | Thêm trạng thái `Chờ duyệt / Đã duyệt / Từ chối` ở màn hình Báo cáo Quý. | Kiểm soát chất lượng số liệu trước khi chốt báo cáo BOD. | Lớn | **Trung bình** |
| 5 | **Thiếu tiện ích `Copy dữ liệu sang năm mới`** (`SCR-038`) | Thêm nút `Sao chép từ năm trước` trong `Thiết lập BSC` (copy B1–B7 sang năm mới). | Giảm 80% thời gian nhập liệu đầu năm. | Nhỏ | **Thấp** |
