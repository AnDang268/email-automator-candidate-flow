# Cấu trúc dữ liệu BSC/KPI (trích từ file mẫu 08*IT_BSC*-\_KPI_2026.xlsx)

File gốc gồm nhiều sheet: `CTY` (mục tiêu công ty), các sheet `<ngày> meeting
note` (biên bản họp — không phải dữ liệu KPI chuẩn hoá, chỉ tham khảo), và
sheet theo từng phòng ban, ví dụ `IT` (mục tiêu IT 2026).

Mỗi sheet BSC chuẩn (CTY, IT, và tương tự cho các phòng khác) có khối tiêu đề
hành chính (mã tài liệu, lần ban hành, ngày ban hành, trang) rồi đến bảng
chính với các cột:

```
Mục tiêu (nhóm viễn cảnh) | STT | Mục tiêu cụ thể | KPI | Công thức đo | ĐVT
| Tỷ trọng | Chỉ tiêu Năm | Q1 | Q2 | Q3 | Q4 | Trách nhiệm | Ghi chú
```

4 viễn cảnh BSC luôn xuất hiện theo thứ tự: **Tài chính → Khách hàng →
Quy trình nội bộ → Học hỏi & Phát triển**. Tổng "Tỷ trọng" toàn sheet = 1.

## Ví dụ thật — Sheet CTY (Mục tiêu công ty 2026)

| Viễn cảnh        | Mục tiêu                                   | KPI                                         | ĐVT          | Tỷ trọng | Chỉ tiêu năm |
| ---------------- | ------------------------------------------ | ------------------------------------------- | ------------ | -------- | ------------ |
| Tài chính        | Doanh thu thuần                            | Tổng doanh thu thuần                        | Tỷ đồng      | 0.40     | 137          |
| Tài chính        | Tăng tỷ lệ lợi nhuận                       | Tỷ lệ LN/doanh thu                          | %            | —        | 15           |
| Tài chính        | Tăng doanh thu SP mới                      | Doanh thu SP mới (<12 tháng thương mại hoá) | Tỷ đồng      | 0.05     | 8            |
| Khách hàng       | Quyền phân phối chính thức (Michelin, NTN) | Số nhãn hàng đạt yêu cầu                    | Số nhãn hàng | 0.05     | 2            |
| Khách hàng       | Tăng DT bình quân/khách hàng               | Tỷ lệ tăng DT bình quân theo kênh           | %            | —        | —            |
| Khách hàng       | Phát triển kênh công nghiệp                | Số KH mới nhóm nhà máy                      | Số KH        | 0.05     | 8            |
| Khách hàng       | Tăng chất lượng SP kênh nhà máy            | Tỷ lệ SP đạt chuẩn/tổng SP giao             | %            | —        | —            |
| Quy trình nội bộ | Cải tiến hệ thống CRM                      | % tính năng thực tế/yêu cầu                 | %            | 0.05     | 1            |
| Quy trình nội bộ | Tăng tự động hoá quy trình                 | % quy trình tự động hoá                     | %            | 0.10     | 0.3          |
| Học hỏi & PT     | Nâng cao năng lực Leaders                  | Số Leaders có IDP + đào tạo                 | Số lượng     | 0.10     | 5            |
| Học hỏi & PT     | Nâng cao năng lực triển khai DA            | Số DA triển khai thành công                 | Số lượng     | 0.10     | 5            |
| Học hỏi & PT     | Đáp ứng nhân lực                           | % tuyển mới đạt thử việc/kế hoạch           | %            | 0.10     | 0.9          |

Trách nhiệm ví dụ: "P. Kinh doanh, Mkt và Mua hàng", "P. Kế toán và tất cả",
"P. Mua hàng", "P.Kinh doanh", "Phòng HCNS và tất cả", "P. Cung ứng".

## Ví dụ thật — Sheet IT (Mục tiêu IT 2026)

| Viễn cảnh        | Mục tiêu                                 | KPI                                                 | ĐVT       | Tỷ trọng | Chỉ tiêu                  | Ghi chú                                                                               |
| ---------------- | ---------------------------------------- | --------------------------------------------------- | --------- | -------- | ------------------------- | ------------------------------------------------------------------------------------- |
| Tài chính        | Kiểm soát hiệu quả chi phí IT            | Chi phí ngoài ngân sách ≤ 5%                        | %         | 0.05     | 0.05 (5%)                 | Công thức: (CP thực tế − CP ngân sách)/CP ngân sách × 100. Tách ổn định vs đầu tư mới |
| Khách hàng       | Cải tiến hệ thống CRM                    | % tính năng thực tế/yêu cầu 2026                    | %         | 0.20     | 1 (100%)                  | ZNS Zalo, cổng đặt hàng NPP, email marketing tự động, báo cáo CSKH                    |
| Quy trình nội bộ | Nâng cao hiệu quả quản lý & vận hành Kho | Launching APP kho đúng hạn                          | Thời gian | 0.20     | Q3 (hạn tháng 6/Q3)       | Phối hợp IT & Kho                                                                     |
| Quy trình nội bộ | Nâng cao hiệu quả mua hàng               | Hoàn thành APP dự báo mua hàng & PP đưa vào sử dụng | Ứng dụng  | 0.25     | 1 (Q4)                    | Có phát sinh chi phí APP                                                              |
| Học hỏi & PT     | Nâng cao kỹ năng phân tích ML            | Số khoá học hoàn thành                              | Khoá học  | 0.05     | 1                         | Dùng phân tích APP & project                                                          |
| Học hỏi & PT     | Nâng cao năng lực Automation (N8N)       | ≥3 sessions đào tạo + số Automation triển khai      | Số buổi   | 0.25     | 3 sessions / 6 automation | IT không thay thế nghiệp vụ phòng ban; KPI điều chỉnh theo mức phối hợp của phòng ban |

Tổng tỷ trọng IT: 0.05+0.20+0.20+0.25+0.05+0.25 = **1.00** ✓ (dùng để kiểm tra
tính hợp lệ khi đọc 1 sheet phòng ban mới — nếu tổng khác 1, báo cho người
dùng, đừng tự sửa số).

## Ghi chú xử lý khi đọc sheet mới (phòng ban khác: Sales, Kế toán, Kho, HR, PP...)

- Không phải KPI nào cũng có đủ 4 cột Q1–Q4; nhiều KPI chỉ có "Chỉ tiêu Năm"
  hoặc chỉ có target ở đúng 1 quý (vd "Launching đúng Q3" → chỉ điền ở cột Q3).
- Cột "Tỷ trọng" và "Chỉ tiêu" có thể trống ở một số dòng phụ (KPI tham khảo,
  chưa chốt) — không tự suy diễn số, giữ nguyên trạng thái "chưa có chỉ tiêu"
  và nêu rõ trong báo cáo.
- Sheet `meeting note` (vd `02.03.26 meeting note`, `10.03.26 meeting note`)
  chứa ghi chú thảo luận, đề xuất thay đổi công thức/chỉ tiêu — dùng để tham
  khảo bối cảnh (vd lý do đổi tỷ trọng, chỉ tiêu tạm thời) chứ không dùng làm
  nguồn số liệu KPI chính thức.
