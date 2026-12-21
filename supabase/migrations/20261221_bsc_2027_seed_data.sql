-- Seed sample data for BSC 2027 inherited from Toppion Steps 1-3 (Công ty TNHH Kiên Thành Tín)

INSERT INTO public.bsc_fishbone_nodes (year, company_code, perspective, objective_title, csf_title, department_code, kpi_title)
VALUES
  (2027, 'CTY', 'Tài chính', 'Tăng doanh thu thuần & sản phẩm mới', 'CSF-1: Mở rộng kênh Công nghiệp & OEM với 3.500+ mã sẵn hàng', 'Kinh doanh', 'Doanh thu thuần 2027 đạt 150 tỷ'),
  (2027, 'CTY', 'Khách hàng', 'Phát triển tệp khách hàng nhà máy', 'CSF-2: Khác biệt hóa bằng chất lượng kiểm định & phân phối chính hãng', 'Kinh doanh', 'Phát triển 10 KH công nghiệp mới'),
  (2027, 'CTY', 'Quy trình nội bộ', 'Số hóa CRM & Tự động hóa quy trình', 'CSF-3: Đồng bộ dữ liệu CRM - Kế toán - Kho theo thời gian thực', 'IT', 'CRM đáp ứng 100% yêu cầu & Tự động hóa 30% quy trình'),
  (2027, 'CTY', 'Học hỏi & Phát triển', 'Nâng cao năng lực dự án & nhân lực', 'CSF-4: Chuẩn hóa đội ngũ quản trị dự án chuyển đổi số', 'IT', 'Hoàn thành 5 dự án lớn & Tuyển dụng đạt 90%');

INSERT INTO public.bsc_kpi_definitions (year, department_code, perspective, objective_title, kpi_name, unit, kpi_type, min_val, acceptable_val, target_val, max_val, data_provider_dept, frequency, calc_method, notes)
VALUES
  (2027, 'Kinh doanh', 'Tài chính', 'Tăng doanh thu thuần', 'Doanh thu thuần 2027', 'Tỷ đồng', 'positive', 100, 120, 150, 180, 'Kế toán', 'Quý', 'Lũy kế', 'Kế thừa từ SO1'),
  (2027, 'Kinh doanh', 'Khách hàng', 'Mở rộng kênh công nghiệp', 'Số KH nhà máy mới', 'KH', 'positive', 4, 6, 10, 15, 'Kinh doanh', 'Quý', 'Lũy kế', 'Kế thừa từ SO1/ST1'),
  (2027, 'IT', 'Quy trình nội bộ', 'Tự động hóa quy trình', 'Tỷ lệ sai lệch tồn kho LotNo', '%', 'negative', 10, 5, 2, 0.5, 'Kho & IT', 'Tháng', 'Trung bình', 'KPI Ngược (càng thấp càng tốt)');

INSERT INTO public.bsc_weight_allocations (year, department_code, perspective, objective_title, kpi_name, weight_pct)
VALUES
  (2027, 'IT', 'Tài chính', 'Kiểm soát chi phí IT', 'IT-1: Kiểm soát chi phí IT', 5),
  (2027, 'IT', 'Khách hàng', 'Nâng cao trải nghiệm nội bộ & đại lý', 'IT-2: Cải tiến CRM', 20),
  (2027, 'IT', 'Quy trình nội bộ', 'Tự động hóa & Số hóa vận hành', 'IT-3/IT-4: App Kho & Mua hàng', 45),
  (2027, 'IT', 'Học hỏi & Phát triển', 'Đào tạo AI & Năng lực đội ngũ', 'IT-5/IT-6: LDP & Đào tạo AI', 30);
