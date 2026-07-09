-- =========================================================================
-- SCRIPT NẠP CẤU TRÚC BSC - KPI & KẾ HOẠCH HÀNH ĐỘNG IT 2026 VÀO SUPABASE
-- ĐÃ TÍCH HỢP TRIGGER TỰ ĐỘNG HOÀN THÀNH BÁO CÁO (TASK CHA) KHI TẤT CẢ TASK CON ĐẠT 100%
-- =========================================================================

-- 1. TẠO TRIGGER TỰ ĐỘNG ĐỒNG BỘ TRẠNG THÁI BÁO CÁO CHA TỪ CÁC TASK CON
CREATE OR REPLACE FUNCTION public.sync_report_status_from_tasks()
RETURNS TRIGGER AS $$
DECLARE
  v_total_tasks INT;
  v_completed_tasks INT;
BEGIN
  -- Đếm tổng số task của báo cáo
  SELECT COUNT(*) INTO v_total_tasks 
  FROM public.bod_quarterly_tasks 
  WHERE report_id = COALESCE(NEW.report_id, OLD.report_id);

  -- Đếm số task đã hoàn thành (COMPLETED)
  SELECT COUNT(*) INTO v_completed_tasks 
  FROM public.bod_quarterly_tasks 
  WHERE report_id = COALESCE(NEW.report_id, OLD.report_id) 
    AND status = 'COMPLETED';

  -- Nếu có task và tất cả task đã hoàn thành, tự động cập nhật báo cáo cha thành 'COMPLETED'
  IF v_total_tasks > 0 AND v_total_tasks = v_completed_tasks THEN
    UPDATE public.bod_quarterly_reports 
    SET status = 'COMPLETED', updated_at = NOW(),
        summary = COALESCE(summary, 'Hệ thống tự động: Đã hoàn thành 100% các đầu việc hành động trong quý.')
    WHERE id = COALESCE(NEW.report_id, OLD.report_id)
      AND status != 'COMPLETED';
  ELSE
    -- Nếu có task chưa hoàn thành và báo cáo đang ở trạng thái 'COMPLETED', chuyển lại về 'DRAFT'
    UPDATE public.bod_quarterly_reports 
    SET status = 'DRAFT', updated_at = NOW()
    WHERE id = COALESCE(NEW.report_id, OLD.report_id)
      AND status = 'COMPLETED';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Gắn trigger vào bảng bod_quarterly_tasks
DROP TRIGGER IF EXISTS trigger_sync_report_status_from_tasks ON public.bod_quarterly_tasks;
CREATE TRIGGER trigger_sync_report_status_from_tasks
AFTER INSERT OR UPDATE OR DELETE ON public.bod_quarterly_tasks
FOR EACH ROW EXECUTE FUNCTION public.sync_report_status_from_tasks();


-- =========================================================================
-- 2. NẠP DỮ LIỆU KHỞI TẠO (KHUNG BÁO CÁO & PHÒNG BAN)
-- =========================================================================
DO $$
DECLARE
  v_manager_id UUID;
  v_q1_report_id UUID;
  v_q2_report_id UUID;
  v_q3_report_id UUID;
  v_q4_report_id UUID;
  v_dept_code TEXT := 'IT';
BEGIN
  -- Đảm bảo phòng ban IT và CTY tồn tại
  IF NOT EXISTS (SELECT 1 FROM public.departments WHERE code = 'IT') THEN
    INSERT INTO public.departments (code, name) VALUES ('IT', 'Phòng IT');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.departments WHERE code = 'CTY') THEN
    INSERT INTO public.departments (code, name) VALUES ('CTY', 'Công ty');
  END IF;

  -- Lấy manager_id từ bảng profiles (nếu có)
  SELECT id INTO v_manager_id FROM public.profiles LIMIT 1;

  -- Tạo khung báo cáo các quý cho phòng IT ở trạng thái DRAFT
  -- Báo cáo Q1/2026
  SELECT id INTO v_q1_report_id FROM public.bod_quarterly_reports 
  WHERE department_id = v_dept_code AND year = 2026 AND quarter = 1 LIMIT 1;
  IF v_q1_report_id IS NULL THEN
    INSERT INTO public.bod_quarterly_reports (department_id, manager_id, year, quarter, status)
    VALUES (v_dept_code, v_manager_id, 2026, 1, 'DRAFT')
    RETURNING id INTO v_q1_report_id;
  ELSE
    UPDATE public.bod_quarterly_reports SET status = 'DRAFT', summary = NULL, challenges = NULL, solutions = NULL WHERE id = v_q1_report_id;
  END IF;

  -- Báo cáo Q2/2026
  SELECT id INTO v_q2_report_id FROM public.bod_quarterly_reports 
  WHERE department_id = v_dept_code AND year = 2026 AND quarter = 2 LIMIT 1;
  IF v_q2_report_id IS NULL THEN
    INSERT INTO public.bod_quarterly_reports (department_id, manager_id, year, quarter, status)
    VALUES (v_dept_code, v_manager_id, 2026, 2, 'DRAFT')
    RETURNING id INTO v_q2_report_id;
  ELSE
    UPDATE public.bod_quarterly_reports SET status = 'DRAFT', summary = NULL, challenges = NULL, solutions = NULL WHERE id = v_q2_report_id;
  END IF;

  -- Báo cáo Q3/2026
  SELECT id INTO v_q3_report_id FROM public.bod_quarterly_reports 
  WHERE department_id = v_dept_code AND year = 2026 AND quarter = 3 LIMIT 1;
  IF v_q3_report_id IS NULL THEN
    INSERT INTO public.bod_quarterly_reports (department_id, manager_id, year, quarter, status)
    VALUES (v_dept_code, v_manager_id, 2026, 3, 'DRAFT')
    RETURNING id INTO v_q3_report_id;
  ELSE
    UPDATE public.bod_quarterly_reports SET status = 'DRAFT', summary = NULL, challenges = NULL, solutions = NULL WHERE id = v_q3_report_id;
  END IF;

  -- Báo cáo Q4/2026
  SELECT id INTO v_q4_report_id FROM public.bod_quarterly_reports 
  WHERE department_id = v_dept_code AND year = 2026 AND quarter = 4 LIMIT 1;
  IF v_q4_report_id IS NULL THEN
    INSERT INTO public.bod_quarterly_reports (department_id, manager_id, year, quarter, status)
    VALUES (v_dept_code, v_manager_id, 2026, 4, 'DRAFT')
    RETURNING id INTO v_q4_report_id;
  ELSE
    UPDATE public.bod_quarterly_reports SET status = 'DRAFT', summary = NULL, challenges = NULL, solutions = NULL WHERE id = v_q4_report_id;
  END IF;

  -- Xóa các tasks cũ tránh trùng lặp khi chạy lại script
  DELETE FROM public.bod_quarterly_tasks WHERE report_id IN (v_q1_report_id, v_q2_report_id, v_q3_report_id, v_q4_report_id);

  -- =========================================================================
  -- 3. NẠP NHIỆM VỤ CHI TIẾT MAPPED (KHỞI TẠO 0% / TODO)
  -- =========================================================================
  
  -- === KPI 4: Nâng cao hiệu quả hoạt động mua hàng (Forecast App) ===
  -- Quý 1
  INSERT INTO public.bod_quarterly_tasks (report_id, title, description, progress, status, priority) VALUES
    (v_q1_report_id, '1.1 Thu thập dữ liệu lịch sử', '[KPI 4 - Dự báo mua hàng] Đầu ra: các file nhập xuất tồn liên quan đến lịch sử (file excel, csv). Phụ trách: IT & PP & Vendor.', 0, 'TODO', 'HIGH'),
    (v_q1_report_id, '1.2 Thiết kế và xây dựng kho dữ liệu để dự báo', '[KPI 4 - Dự báo mua hàng] Đầu ra: cấu trúc kho dữ liệu với các bảng chính/phụ, thủ tục tự động nạp dữ liệu hoàn chỉnh (database). Phụ trách: IT & Vendor.', 0, 'TODO', 'HIGH');
  
  -- Quý 2
  INSERT INTO public.bod_quarterly_tasks (report_id, title, description, progress, status, priority) VALUES
    (v_q2_report_id, '1.3 Phát triển mô hình và thuật toán dự báo', '[KPI 4 - Dự báo mua hàng] Đầu ra: mô hình học máy với độ chính xác >= 80% trên dữ liệu kiểm tra. Phụ trách: IT & Vendor.', 0, 'TODO', 'CRITICAL'),
    (v_q2_report_id, '1.4 Xây dựng thủ tục lưu trữ cho lập kế hoạch nhu cầu', '[KPI 4 - Dự báo mua hàng] Đầu ra: bộ thủ tục với tham số đầu vào XML, xuất kết quả dự báo. Phụ trách: IT & Vendor.', 0, 'TODO', 'HIGH'),
    (v_q2_report_id, '1.5 Tạo báo cáo để hiển thị kế hoạch', '[KPI 4 - Dự báo mua hàng] Đầu ra: bảng điều khiển tương tác với các chỉ số chính xác dự báo, chênh lệch nhu cầu, yêu cầu nguyên vật liệu. Phụ trách: IT & Vendor.', 0, 'TODO', 'MEDIUM'),
    (v_q2_report_id, '1.6 Kiểm thử người dùng và đào tạo nhóm lập kế hoạch', '[KPI 4 - Dự báo mua hàng] Đầu ra: tài liệu đào tạo, 100% nhân viên lập kế hoạch được đào tạo, hệ thống được chấp nhận. Phụ trách: IT & PP.', 0, 'TODO', 'MEDIUM');

  -- === KPI 3: Vận hành Kho (App Kho / Tem LotNo) ===
  -- Quý 1
  INSERT INTO public.bod_quarterly_tasks (report_id, title, description, progress, status, priority) VALUES
    (v_q1_report_id, '2.1 Giải pháp dán tem LotNo + Mã hàng', '[KPI 3 - Quản lý Kho] Đầu ra: gen code mã hàng + số lô, dán lên thùng hàng để scan. Phụ trách: IT + Kho.', 0, 'TODO', 'CRITICAL'),
    (v_q1_report_id, '2.2 Xây dựng thủ tục lưu trữ cho theo dõi lô hàng', '[KPI 3 - Quản lý Kho] Đầu ra: thủ tục quản lý số lô: tạo mới, cập nhật, truy vết, báo cáo. Phụ trách: Kho.', 0, 'TODO', 'HIGH'),
    (v_q1_report_id, '2.3 Đào tạo nhân viên kho sử dụng APP', '[KPI 3 - Quản lý Kho] Đầu ra: nhân viên kho được đào tạo và biết sử dụng (5 người) và có thể training lại. Phụ trách: Quản lý Kho.', 0, 'TODO', 'MEDIUM'),
    (v_q1_report_id, '2.4 Chạy và giám sát giai đoạn & nghiệm thu', '[KPI 3 - Quản lý Kho] Đầu ra: hệ thống hoạt động với bảng điều khiển giám sát. Phụ trách: Nhóm vận hành (Kho, IT, Kế toán, Sales).', 0, 'TODO', 'HIGH');

  -- === KPI 2: CRM ===
  -- Quý 1
  INSERT INTO public.bod_quarterly_tasks (report_id, title, description, progress, status, priority) VALUES
    (v_q1_report_id, '3.1 Kiểm tra hiện trạng CRM và xác định thiếu sót', '[KPI 2 - CRM] Đầu ra: làm việc với bộ phận Sale online, để check các hạng mục. Phụ trách: IT.', 0, 'TODO', 'MEDIUM'),
    (v_q1_report_id, '3.2 Bổ sung các thông tin và mapping theo flow', '[KPI 2 - CRM] Đầu ra: check kết quả khi xuất dữ liệu cho Team Sale online. Phụ trách: IT.', 0, 'TODO', 'MEDIUM'),
    (v_q1_report_id, '3.3 Tùy chỉnh giao diện CRM để thu thập mã lý do', '[KPI 2 - CRM] Đầu ra: form CRM cập nhật với dropdown/mã lý do theo cấp. Phụ trách: IT.', 0, 'TODO', 'HIGH');

  -- === KPI 6: Automation & N8N ===
  -- Quý 1
  INSERT INTO public.bod_quarterly_tasks (report_id, title, description, progress, status, priority) VALUES
    (v_q1_report_id, '4.1 Xác định top 5 cơ hội tự động hóa phù hợp', '[KPI 6 - Automation] Đầu ra: danh sách ưu tiên với flow thực hiện, điểm nỗ lực. Phụ trách: IT.', 0, 'TODO', 'MEDIUM');
  
  -- Quý 2
  INSERT INTO public.bod_quarterly_tasks (report_id, title, description, progress, status, priority) VALUES
    (v_q2_report_id, '4.2 Khảo sát nhu cầu và chuẩn bị kế hoạch chuyển đổi triển khai Automation sang Q3', '[KPI 6 - Automation] Triển khai dời sang Q3. Q2 tập trung khảo sát luồng nghiệp vụ. Phụ trách: IT.', 0, 'TODO', 'HIGH'),
    (v_q2_report_id, '4.3 Nghiên cứu công cụ và chuẩn bị tài liệu hướng dẫn sử dụng N8N', '[KPI 6 - Automation] Chuẩn bị tài liệu đào tạo N8N. Phụ trách: IT.', 0, 'TODO', 'MEDIUM');
  
  -- Quý 3
  INSERT INTO public.bod_quarterly_tasks (report_id, title, description, progress, status, priority) VALUES
    (v_q3_report_id, '4.4 Thiết kế, cấu hình và triển khai 6 luồng automation tự động hóa do IT và team cùng phối hợp xác định', '[KPI 6 - Automation] Đầu ra: 6 luồng automation vận hành chính thức. Phụ trách: IT.', 0, 'TODO', 'HIGH'),
    (v_q3_report_id, '4.5 Soạn thảo và hoàn thiện tài liệu hướng dẫn sử dụng N8N', '[KPI 6 - Automation] Đầu ra: Bộ tài liệu hướng dẫn sử dụng N8N hoàn thành. Phụ trách: IT.', 0, 'TODO', 'MEDIUM'),
    (v_q3_report_id, '4.6 Tổ chức 3 lớp hướng dẫn thực hành về N8N cho nhân sự các phòng ban', '[KPI 6 - Automation] Đầu ra: 4 buổi đào tạo (Q1, Q2, Q3, Q4) >= 30% nhân viên có thể tự quy trình đơn giản. Phụ trách: IT.', 0, 'TODO', 'MEDIUM');

END $$;
