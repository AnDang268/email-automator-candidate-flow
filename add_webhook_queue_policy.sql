-- Thêm policy cho phép user hiện tại xem webhook_queue
-- Thay thế 'your_email@domain.com' bằng email của bạn

CREATE POLICY "Allow current user webhook_queue access"
ON public.webhook_queue FOR ALL
TO authenticated
USING (
  (auth.jwt() ->> 'email') = 'your_email@domain.com' OR
  public.is_system_admin()
);

-- Hoặc cho phép tất cả authenticated users (ít bảo mật hơn)
-- CREATE POLICY "Allow all authenticated webhook_queue access"
-- ON public.webhook_queue FOR ALL
-- TO authenticated
-- USING (true);