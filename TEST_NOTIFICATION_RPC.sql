-- Test notification system end-to-end

-- Step 1: Get your device fingerprint from browser console
-- Run this in browser: console.log(await import('@/utils/deviceDetection').then(m => m.generateDeviceFingerprint()))

-- Step 2: Get a real wiki post ID
SELECT id, title FROM public.company_wiki_posts WHERE is_public = true LIMIT 3;

-- Step 3: Test mark as read (replace YOUR_FINGERPRINT and POST_ID)
SELECT public.mark_notification_read(
  '53b4f852-1fed-410e-91c9-cdde9866a003'::UUID,  -- Replace with real post ID
  'test_device_123'  -- Replace with your device fingerprint
);

-- Step 4: Check if record was created
SELECT * FROM public.wiki_notification_reads
ORDER BY read_at DESC
LIMIT 5;

-- Step 5: Test get unread IDs (should NOT include the post you just marked)
SELECT * FROM public.get_unread_notification_ids('test_device_123');

-- Step 6: Count unread
SELECT COUNT(*) as unread_count 
FROM public.get_unread_notification_ids('test_device_123');
