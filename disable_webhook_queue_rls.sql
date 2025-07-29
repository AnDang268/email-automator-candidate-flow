-- Tạm thời vô hiệu hóa RLS để xem dữ liệu
-- CẢNH BÁO: Chỉ sử dụng để debug, nhớ bật lại sau khi hoàn thành

-- Kiểm tra trạng thái RLS hiện tại
SELECT schemaname, tablename, rowsecurity 
FROM pg_tables 
WHERE tablename = 'webhook_queue';

-- Tạm thời tắt RLS
ALTER TABLE public.webhook_queue DISABLE ROW LEVEL SECURITY;

-- Sau khi xem xong dữ liệu, bật lại RLS
-- ALTER TABLE public.webhook_queue ENABLE ROW LEVEL SECURITY;