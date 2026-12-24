-- Seed B5 Fishbone Nodes from Toppion (15 Company Objectives - Công ty TNHH Kiên Thành Tín)
DELETE FROM public.bsc_fishbone_nodes WHERE year = 2027 AND company_code = 'KTT';

INSERT INTO public.bsc_fishbone_nodes (year, company_code, perspective, objective_title, csf_title, department_code, kpi_title) VALUES
  -- Tài chính (4 con cá)
  (2027, 'KTT', 'Tài chính', '1. Tổng doanh thu 135 tỷ', 'Doanh thu Đại lý: 108,4 tỷ', 'SA', 'Doanh số MK1, MK2, SE1, SE2, HCM, HL, CT, N'),
  (2027, 'KTT', 'Tài chính', '1. Tổng doanh thu 135 tỷ', 'Doanh thu Đại lý: 108,4 tỷ', 'PP,SA', 'Doanh số Michelin Premium'),
  (2027, 'KTT', 'Tài chính', '1. Tổng doanh thu 135 tỷ', 'Doanh thu nhà máy OEM', 'SA', 'Doanh số nhà máy OEM: 3 tỷ'),
  (2027, 'KTT', 'Tài chính', '1. Tổng doanh thu 135 tỷ', 'Bán lẻ & Online: 5,6 tỷ', 'SA', 'Doanh số bán lẻ (4,1 tỷ) & E-com KTT/YAMATACHI (1,5 tỷ)'),
  (2027, 'KTT', 'Tài chính', '1. Tổng doanh thu 135 tỷ', 'Doanh thu Nhà máy sản xuất', 'SA', 'Doanh số NM viên nén (12 tỷ) & NM khác (6 tỷ)'),
  (2027, 'KTT', 'Tài chính', '2. Tăng doanh thu từ khách hàng mới 16,2 tỷ', 'Doanh thu KH mới đại lý: 7,6 tỷ', 'SA,Marketing', 'Doanh thu KH mới theo 8 vùng & Michelin Premium'),
  (2027, 'KTT', 'Tài chính', '2. Tăng doanh thu từ khách hàng mới 16,2 tỷ', 'Doanh thu Nhà máy sản xuất mới: 2,6 tỷ', 'SA,Marketing', 'Doanh thu NM viên nén MỚI (1,8 tỷ) & NM khác MỚI (0,8 tỷ)'),
  (2027, 'KTT', 'Tài chính', '2. Tăng doanh thu từ khách hàng mới 16,2 tỷ', 'Doanh thu nhà máy OEM mới: 2 tỷ', 'SA,Marketing', 'Doanh thu nhà máy gia công lắp ráp MỚI: 2 tỷ'),
  (2027, 'KTT', 'Tài chính', '3. Tăng lợi nhuận thêm 2% so với năm trước', 'Tối ưu hóa chi phí bán hàng, Marketing & vận hành', 'FA,SA', 'Tỷ suất lợi nhuận ròng'),
  (2027, 'KTT', 'Tài chính', '4. Các sản phẩm ROLECO đóng góp 2,7 tỷ vào tổng doanh thu', 'ROLECO Đại lý (2 tỷ), Nhà máy (0,5 tỷ), Bán lẻ (0,2 tỷ)', 'SA,Marketing', 'Doanh thu sản phẩm ROLECO toàn kênh'),

  -- Khách hàng (3 con cá)
  (2027, 'KTT', 'Khách hàng', '5. Tăng tổng số khách hàng mới phát sinh giao dịch: 1967 khách hàng', 'Số lượng KH mới Đại lý (350), NM (115), Bán lẻ (1502)', 'SA,Marketing', 'Số lượng SQL & Tỷ lệ chuyển đổi theo kênh'),
  (2027, 'KTT', 'Khách hàng', '6. Tăng sự hài lòng của khách hàng', 'Sự hài lòng Đại lý, Nhà máy SX, OEM & Bán lẻ', 'SA,PP,WH,QC', 'Tỷ lệ phản hồi <1h (60%), Tỷ lệ giữ chân & Tái mua'),
  (2027, 'KTT', 'Khách hàng', '7. 10% khách hàng đại lý có mua sản phẩm ROLECO', 'Mở rộng độ phủ ROLECO tại hệ thống đại lý', 'SA,Marketing', 'Tỷ lệ đại lý phát sinh đơn ROLECO'),

  -- Quy trình nội bộ (3 con cá)
  (2027, 'KTT', 'Quy trình nội bộ', '8. Tối ưu hóa chuỗi cung ứng', 'Tư vấn giải pháp cung ứng tốc độ & Hợp đồng đáp ứng 100%', 'PP,SA,WH,QC', 'Tỷ lệ giải pháp cung ứng được chấp thuận (80%) & OTD'),
  (2027, 'KTT', 'Quy trình nội bộ', '9. Tối ưu hóa quy trình đánh giá và giải pháp kỹ thuật', 'Tư vấn kỹ thuật <48h & Kiểm định chất lượng QC', 'PP,SA,QC,DA', 'Tỷ lệ giải pháp kỹ thuật chấp thuận (50%) & Hồ sơ kỹ thuật'),
  (2027, 'KTT', 'Quy trình nội bộ', '10. Đảm bảo công tác thực thi xuất sắc cho mô hình kinh doanh đa kênh', 'Marketing, Chuyển đổi <2h, Mua hàng, Kho vận, Tài chính, AI/Tự động hóa', 'SA,PP,WH,FA,DA,IT,HR', 'Tỷ lệ công việc tự động hóa & SLA đa kênh'),

  -- Học hỏi & Phát triển (5 con cá)
  (2027, 'KTT', 'Học hỏi & Phát triển', '11. Phát triển năng lực kỹ thuật', 'Dữ liệu kỹ thuật, Công cụ kiểm định, Đào tạo & Tuyển dụng kỹ thuật', 'PP,SA,QC,HR,DA', 'Tỷ lệ tài liệu kỹ thuật & Nhân sự kỹ thuật đạt chuẩn'),
  (2027, 'KTT', 'Học hỏi & Phát triển', '12. Phát triển năng lực cung ứng đa dạng sản phẩm tốc độ và tối ưu chi phí', 'Mở rộng danh mục NCC & Ứng dụng dữ liệu dự báo', 'PP,DA', 'Số lượng NCC mới & Tỷ lệ NCC phát sinh giao dịch'),
  (2027, 'KTT', 'Học hỏi & Phát triển', '13. Xây dựng văn hóa doanh nghiệp theo giá trị cốt lõi', 'Ngôi nhà văn hóa, Ấn phẩm, Truyền thông & Lãnh đạo hình mẫu', 'HR', 'Chỉ số thấm nhuần văn hóa & Môi trường làm việc'),
  (2027, 'KTT', 'Học hỏi & Phát triển', '14. Nâng cao năng lực đội ngũ', 'Nguồn nhân lực, Lộ trình phát triển, Gắn kết & Chính sách động lực', 'HR', 'Tỷ lệ đáp ứng khung năng lực & Hoàn thành kế hoạch đào tạo'),
  (2027, 'KTT', 'Học hỏi & Phát triển', '15. Đào tạo kiến thức danh mục sản phẩm, ứng dụng, lợi thế sản phẩm ROLECO', 'Đào tạo sản phẩm ROLECO cho đội ngũ kinh doanh & kỹ thuật', 'HR,SA', 'Tỷ lệ nhân sự hoàn thành đào tạo ROLECO');
