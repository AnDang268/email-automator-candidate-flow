-- Fill default template info for legacy printing logs
UPDATE public.printing_logs
SET
  template_name = 'Mẫu mặc định',
  label_width = 35,
  label_height = 22
WHERE template_name IS NULL;
