-- CẬP NHẬT DỮ LIỆU KHO
-- Mục tiêu: Chuyển đổi các mã cũ (1111, 66A, KHO 1...) về tên chuẩn "Kho A"
-- "Kho A" là giá trị cột NAME trong bảng inventory_warehouses (theo hình bạn gửi)

-- 1. Chuyển đổi chính
UPDATE public.printing_products
SET warehouse = 'Kho A'
WHERE warehouse IN ('1111', '66A', 'KHO 1', 'Kho 1', 'kho a');

-- 2. Kiểm tra lại kết quả
SELECT warehouse, count(*)
FROM public.printing_products
WHERE warehouse = 'Kho A'
GROUP BY warehouse;
