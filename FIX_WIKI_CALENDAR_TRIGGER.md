# Hướng dẫn Fix Wiki Calendar Trigger

## Bước 1: Apply Trigger Migration

1. Mở Supabase SQL Editor
2. Copy toàn bộ nội dung file `APPLY_WIKI_CALENDAR_AUTO_CREATE.sql`
3. Paste vào SQL Editor
4. Run (Execute)
5. Đợi Success

## Bước 2: Test Trigger

### Cách 1: Tạo post MỚI từ Draft → Public

1. Tạo wiki post MỚI (Save as Draft)
2. Bật toggle "Quan trọng" (is_important = ON)
3. Click "Xuất bản" (is_public = true)
4. Save
5. Vào Calendar → Phải thấy event mới

### Cách 2: Backfill cho post CŨ

Nếu post đã public rồi thì trigger KHÔNG fire (vì is_public không thay đổi).

Giải pháp: Chạy backfill script

```sql
-- Backfill calendar events cho posts đã public
INSERT INTO public.calendar_events (
  title,
  description,
  event_type,
  start_date,
  end_date,
  all_day,
  location,
  related_entity_type,
  related_entity_id,
  status,
  visibility,
  tags,
  notes
)
SELECT 
  '📢 ' || p.title,
  CASE 
    WHEN p.is_important THEN '⚠️ QUAN TRỌNG: ' || COALESCE(p.summary, 'Tài liệu quan trọng')
    ELSE COALESCE(p.summary, 'Tài liệu quan trọng')
  END || E'\n\n🔗 Xem chi tiết: /wiki/' || COALESCE(p.slug, p.id::text),
  CASE p.category
    WHEN 'announcement' THEN 'announcement'
    WHEN 'policy' THEN 'company_event'
    WHEN 'regulation' THEN 'company_event'
    ELSE 'meeting'
  END,
  COALESCE(p.published_at::DATE, p.created_at::DATE),
  COALESCE(p.published_at::DATE, p.created_at::DATE),
  true,
  'Wiki Portal',
  'wiki_post',
  p.id,
  'scheduled',
  'public',
  ARRAY[p.category, 'wiki']::TEXT[],
  'Auto-generated from wiki post'
FROM company_wiki_posts p
WHERE p.is_public = true
  AND (p.is_important = true OR p.require_acknowledge = true)
  AND NOT EXISTS (
    SELECT 1 FROM calendar_events ce 
    WHERE ce.related_entity_id = p.id 
      AND ce.related_entity_type = 'wiki_post'
  );
```

## Bước 3: Verify

```sql
-- Kiểm tra calendar events của wiki posts
SELECT 
    ce.id,
    ce.title,
    ce.related_entity_type,
    ce.related_entity_id,
    p.title as wiki_title,
    p.is_public,
    p.is_important
FROM calendar_events ce
JOIN company_wiki_posts p ON ce.related_entity_id = p.id
WHERE ce.related_entity_type = 'wiki_post'
ORDER BY ce.created_at DESC;
```

## Tại sao Trigger không fire?

**Trigger CHỈ fire khi:**
- `is_public` thay đổi từ `false` → `true` (hoặc từ NULL → true)
- **VÀ** `is_important = true` hoặc `require_acknowledge = true`

**Trigger KHÔNG fire khi:**
- Post đã public rồi (is_public = true), sau đó bật is_important → is_public không đổi nên trigger không chạy
- Post draft (is_public = false), bật is_important, NHƯNG CHƯA publish → chưa đổi is_public

**Giải pháp:**
- **Post mới**: Draft → Bật Quan trọng → Xuất bản (trigger sẽ fire)
- **Post cũ**: Dùng backfill script ở trên
