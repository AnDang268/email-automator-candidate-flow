-- ========================================
-- AUTO-CREATE CALENDAR EVENT FOR WIKI POSTS
-- ========================================
-- Khi wiki post được publish với require_acknowledge=true hoặc is_important=true
-- → Tự động tạo calendar event để nhắc nhở user

-- Step 1: Create function to auto-create calendar event for wiki post
CREATE OR REPLACE FUNCTION public.fn_create_calendar_event_for_wiki_post()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_event_id UUID;
  v_event_title TEXT;
  v_event_description TEXT;
  v_event_date DATE;
  v_event_type VARCHAR(50);
BEGIN
  -- Only create calendar event when:
  -- 1. Post becomes public (published)
  -- 2. Post is important OR requires acknowledgment
  IF NEW.is_public = true 
     AND (OLD.is_public IS NULL OR OLD.is_public = false)
     AND (NEW.is_important = true OR NEW.require_acknowledge = true) THEN
    
    -- Prepare event details
    v_event_title := '📢 ' || NEW.title;
    
    v_event_description := COALESCE(NEW.summary, 'Tài liệu quan trọng trong Wiki công ty');
    
    -- Add wiki link to description
    v_event_description := v_event_description || E'\n\n🔗 Xem chi tiết: /wiki/' || COALESCE(NEW.slug, NEW.id::text);
    
    IF NEW.is_important THEN
      v_event_description := '⚠️ QUAN TRỌNG: ' || v_event_description;
    END IF;
    
    IF NEW.require_acknowledge THEN
      v_event_description := v_event_description || E'\n\n✅ Yêu cầu xác nhận đã đọc';
    END IF;
    
    -- Event date: Use published_at or current date
    v_event_date := COALESCE(NEW.published_at::DATE, CURRENT_DATE);
    
    -- Event type based on wiki category
    v_event_type := CASE NEW.category
      WHEN 'announcement' THEN 'announcement'
      WHEN 'policy' THEN 'company_event'
      WHEN 'regulation' THEN 'company_event'
      ELSE 'meeting'
    END;
    
    -- Insert calendar event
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
      created_by,
      organizer_name,
      notes
    ) VALUES (
      v_event_title,
      v_event_description,
      v_event_type,
      v_event_date,
      v_event_date, -- Single day event
      true, -- All day event
      'Wiki Portal',
      'wiki_post',
      NEW.id,
      'scheduled',
      'public',
      ARRAY['wiki', NEW.category::text, CASE WHEN NEW.is_important THEN 'important' END]::text[],
      NEW.created_by,
      'Wiki System',
      'Auto-created from Wiki post: ' || NEW.title
    )
    RETURNING id INTO v_event_id;
    
    RAISE NOTICE '✅ Created calendar event % for wiki post: %', v_event_id, NEW.title;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Step 2: Create trigger
DROP TRIGGER IF EXISTS trigger_wiki_post_create_calendar_event ON public.company_wiki_posts;
CREATE TRIGGER trigger_wiki_post_create_calendar_event
  AFTER INSERT OR UPDATE OF is_public, is_important, require_acknowledge
  ON public.company_wiki_posts
  FOR EACH ROW
  EXECUTE FUNCTION public.fn_create_calendar_event_for_wiki_post();

-- Step 3: Grant permissions
GRANT EXECUTE ON FUNCTION public.fn_create_calendar_event_for_wiki_post() TO authenticated;
GRANT EXECUTE ON FUNCTION public.fn_create_calendar_event_for_wiki_post() TO service_role;

-- ✅ Migration completed!
-- Test by publishing a wiki post with is_important=true or require_acknowledge=true
-- Check calendar_events table for auto-created event

-- Verify:
-- SELECT * FROM calendar_events WHERE related_entity_type = 'wiki_post' ORDER BY created_at DESC LIMIT 5;
