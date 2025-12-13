# Test Notification System on Production

## ✅ What's Already Deployed
- Table `wiki_notification_reads` with RLS policies
- RPC functions: `mark_notification_read()`, `get_unread_notification_ids()`
- Service: `wikiNotificationReadService.ts`
- UI: Notification bell with dropdown

## 🧪 Test Steps

### 1. Open Browser Console
```
F12 → Console tab
```

### 2. Check Device Fingerprint
```javascript
// Paste in console:
const fingerprint = await import('/src/utils/deviceDetection.js').then(m => m.generateDeviceFingerprint());
console.log('Fingerprint:', fingerprint);
```

### 3. Test Get Unread IDs
```javascript
// Get Supabase client
const supabase = window.supabase;

// Test RPC
const { data, error } = await supabase.rpc('get_unread_notification_ids', {
  p_device_fingerprint: fingerprint
});

console.log('Unread posts:', data?.length, 'Error:', error);
console.log('Post IDs:', data);
```

### 4. Test Mark as Read
```javascript
// Get first post ID
const postId = data[0];

// Mark as read
const result = await supabase.rpc('mark_notification_read', {
  p_post_id: postId,
  p_device_fingerprint: fingerprint
});

console.log('Mark result:', result);
```

### 5. Verify Count Decreased
```javascript
// Get unread again
const { data: newData } = await supabase.rpc('get_unread_notification_ids', {
  p_device_fingerprint: fingerprint
});

console.log('New count:', newData?.length); // Should be 1 less
```

## 🐛 Expected Issues

### Issue 1: Count doesn't update in UI
**Symptom**: Badge still shows 4 even after marking read  
**Cause**: `setUnreadNotificationIds()` not called after RPC success  
**Fix**: Need to reload page or add state update logic

### Issue 2: RPC returns error
**Symptom**: `error` object in response  
**Check**: 
- Migration applied? Run `VERIFY_NOTIFICATION_SYSTEM.sql`
- RLS policies correct?
- Function exists?

### Issue 3: Fingerprint mismatch
**Symptom**: Mark as read succeeds but still shows as unread  
**Cause**: Different fingerprint between page load and click  
**Fix**: Store fingerprint in localStorage

## 🔧 Quick Fix for Production

If notification not working, user can:
1. Refresh page → Count reloads
2. Click "Xóa lịch sử" → Clear all reads
3. Mark all as read via SQL:

```sql
-- Manual mark all as read (replace fingerprint)
INSERT INTO wiki_notification_reads (post_id, device_fingerprint)
SELECT id, 'YOUR_FINGERPRINT_HERE'
FROM company_wiki_posts
WHERE is_public = true
ON CONFLICT DO NOTHING;
```

## 📝 Next Steps

1. Test with above console commands
2. Share results (what worked, what failed)
3. Add proper debug logging if needed
4. Create hotfix PR with fixes
