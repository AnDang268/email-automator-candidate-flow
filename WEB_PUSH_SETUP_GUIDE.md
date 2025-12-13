# 🔔 Web Push Notifications cho Wiki - Setup Guide

## 📱 Tổng Quan

Hệ thống thông báo đẩy (Push Notifications) cho phép users nhận thông báo **ngay cả khi đóng trình duyệt** khi có Wiki mới quan trọng.

### Hoạt động như thế nào:

```
Admin tạo Wiki mới (is_important=true) →
Database Trigger → Push Notification Queue →
Service Worker → 📱 Mobile/Desktop Notification
```

### Tính năng chính:

- ✅ Thông báo ngay cả khi đóng browser
- ✅ Hoạt động trên mobile + desktop
- ✅ Tự động mở Wiki khi click notification
- ✅ Hỗ trợ anonymous + authenticated users
- ✅ Quản lý subscriptions trong database

---

## 🚀 Setup Instructions

### Bước 1: Apply Database Migration

**Mở Supabase SQL Editor:**
```
https://supabase.com/dashboard/project/YOUR_PROJECT/sql/new
```

**Copy file này và run:**
```
supabase/migrations/20251213000004_create_web_push_system.sql
```

**Tạo 3 tables:**
1. `push_subscriptions` - Lưu subscription của users
2. `push_notification_queue` - Queue notifications cần gửi
3. Trigger `trigger_wiki_push_notification` - Auto-queue khi tạo Wiki mới

### Bước 2: Generate VAPID Keys

**Install web-push library:**
```bash
npm install -g web-push
```

**Generate keys:**
```bash
web-push generate-vapid-keys
```

**Output:**
```
Public Key: BEl62iUYgUivxIkv69yViEuiBIa...
Private Key: tUyJqr-L...
```

### Bước 3: Update Environment Variables

**Frontend (.env):**
```bash
VITE_VAPID_PUBLIC_KEY=<your-public-key>
```

**Backend (Supabase Edge Functions hoặc n8n):**
```bash
VAPID_PRIVATE_KEY=<your-private-key>
VAPID_SUBJECT=mailto:your-email@company.com
```

### Bước 4: Update Service

**File:** `src/services/webPushService.ts`

Replace line 19:
```typescript
const VAPID_PUBLIC_KEY = 'YOUR_VAPID_PUBLIC_KEY_HERE';
```

With:
```typescript
const VAPID_PUBLIC_KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY || 'YOUR_VAPID_PUBLIC_KEY_HERE';
```

### Bước 5: Add Component to Settings Page

**File:** Bất kỳ settings page nào (e.g., `/settings` or `/profile`)

```tsx
import PushNotificationSettings from '@/components/PushNotificationSettings';

// In component:
<PushNotificationSettings />
```

### Bước 6: Deploy Service Worker

File `public/service-worker.js` sẽ tự động serve khi deploy.

**Verify:** Visit `https://your-app.vercel.app/service-worker.js`

---

## 🔧 Backend Push Sender (n8n Workflow)

Để thực sự **GỬI** push notifications, cần backend service xử lý queue.

### Option 1: n8n Webhook (RECOMMENDED)

**Create n8n workflow:**

1. **Trigger:** Supabase Database Trigger
   - Table: `push_notification_queue`
   - Event: `INSERT`
   - Condition: `status = 'pending'`

2. **Action:** HTTP Request Node
   ```json
   {
     "method": "POST",
     "url": "https://fcm.googleapis.com/fcm/send",
     "headers": {
       "Authorization": "key={{$env.VAPID_PRIVATE_KEY}}",
       "Content-Type": "application/json"
     },
     "body": {
       "notification": {
         "title": "{{$json.payload.title}}",
         "body": "{{$json.payload.body}}",
         "icon": "{{$json.payload.icon}}",
         "data": "{{$json.payload}}"
       },
       "to": "{{$json.subscription.endpoint}}"
     }
   }
   ```

3. **Update Status:** Supabase Update Node
   ```sql
   UPDATE push_notification_queue
   SET status = 'sent', sent_at = NOW()
   WHERE id = '{{$json.id}}'
   ```

### Option 2: Supabase Edge Function

**File:** `supabase/functions/send-push/index.ts`

```typescript
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import webpush from 'npm:web-push'

serve(async (req) => {
  // Get pending notifications from queue
  const { data: pending } = await supabase
    .from('push_notification_queue')
    .select('*, subscription:push_subscriptions(*)')
    .eq('status', 'pending')
    .limit(100)

  for (const notif of pending) {
    try {
      await webpush.sendNotification(
        notif.subscription,
        JSON.stringify(notif.payload),
        {
          vapidDetails: {
            subject: Deno.env.get('VAPID_SUBJECT'),
            publicKey: Deno.env.get('VAPID_PUBLIC_KEY'),
            privateKey: Deno.env.get('VAPID_PRIVATE_KEY')
          }
        }
      )

      await supabase
        .from('push_notification_queue')
        .update({ status: 'sent', sent_at: new Date() })
        .eq('id', notif.id)
    } catch (error) {
      console.error('Push failed:', error)
    }
  }

  return new Response('OK')
})
```

**Deploy:**
```bash
npx supabase functions deploy send-push
```

**Schedule cron:**
```sql
SELECT cron.schedule(
  'send-push-notifications',
  '* * * * *', -- Every minute
  $$
  SELECT net.http_post(
    url:='https://YOUR_PROJECT.supabase.co/functions/v1/send-push',
    headers:='{"Content-Type": "application/json", "Authorization": "Bearer YOUR_ANON_KEY"}'::jsonb
  ) AS request_id;
  $$
);
```

---

## 🧪 Testing

### Test 1: Subscribe to Push

1. Vào Settings page
2. Click "Bật thông báo đẩy"
3. Cho phép permission khi browser hỏi
4. ✅ Verify subscription saved:
   ```sql
   SELECT * FROM push_subscriptions ORDER BY created_at DESC LIMIT 1;
   ```

### Test 2: Create Important Wiki Post

1. Vào Admin → Create Wiki Post
2. Set `is_important = true` hoặc `category = announcement`
3. Publish post
4. ✅ Verify queued:
   ```sql
   SELECT * FROM push_notification_queue 
   WHERE status = 'pending' 
   ORDER BY created_at DESC LIMIT 1;
   ```

### Test 3: Receive Notification (Manual Test)

**On same browser:**
```javascript
// Open DevTools Console
navigator.serviceWorker.ready.then((reg) => {
  reg.showNotification('Test Wiki Notification', {
    body: 'Có tài liệu mới: Chính sách nghỉ phép',
    icon: '/logo.png',
    badge: '/badge.png',
    data: { url: '/wiki' }
  });
});
```

✅ Should see notification pop up!

### Test 4: Click Notification

1. Click on notification
2. ✅ Should open/focus wiki page
3. ✅ Notification should close

---

## 📊 Monitoring

### Check Active Subscriptions

```sql
SELECT 
  COUNT(*) as total_subscriptions,
  COUNT(CASE WHEN device_type = 'mobile' THEN 1 END) as mobile,
  COUNT(CASE WHEN device_type = 'desktop' THEN 1 END) as desktop,
  COUNT(CASE WHEN user_id IS NOT NULL THEN 1 END) as authenticated,
  COUNT(CASE WHEN user_id IS NULL THEN 1 END) as anonymous
FROM push_subscriptions;
```

### Check Notification Queue

```sql
SELECT 
  status,
  COUNT(*) as count,
  MAX(created_at) as last_created
FROM push_notification_queue
GROUP BY status;
```

### Check Success Rate

```sql
SELECT 
  DATE(created_at) as date,
  COUNT(*) as total,
  COUNT(CASE WHEN status = 'sent' THEN 1 END) as sent,
  COUNT(CASE WHEN status = 'failed' THEN 1 END) as failed,
  ROUND(100.0 * COUNT(CASE WHEN status = 'sent' THEN 1 END) / COUNT(*), 2) as success_rate
FROM push_notification_queue
WHERE created_at > NOW() - INTERVAL '7 days'
GROUP BY DATE(created_at)
ORDER BY date DESC;
```

---

## 🔒 Security & Privacy

### RLS Policies

- Users chỉ xem được subscriptions của chính họ
- Anonymous users tracked bằng endpoint (unique)
- Push queue chỉ read-only cho authenticated users

### Data Retention

**Auto cleanup old subscriptions:**
```sql
-- Run daily via cron
DELETE FROM push_subscriptions
WHERE last_used_at < NOW() - INTERVAL '90 days'
  OR (last_used_at IS NULL AND created_at < NOW() - INTERVAL '30 days');
```

### GDPR Compliance

Users có thể:
- Xem subscriptions của họ
- Unsubscribe bất kỳ lúc nào
- Delete toàn bộ data khi xóa account (CASCADE)

---

## 🐛 Troubleshooting

### Issue 1: "Push not supported"

**Cause:** Browser không hỗ trợ Web Push API

**Fix:**
- Chrome/Edge: Version 50+
- Firefox: Version 44+
- Safari: Version 16+ (macOS 13+)

### Issue 2: "Permission denied"

**Cause:** User từ chối permission

**Fix:** Hướng dẫn user reset trong browser settings:
- Chrome: `chrome://settings/content/notifications`
- Firefox: `about:preferences#privacy`

### Issue 3: Notifications không xuất hiện

**Debug:**
```javascript
// Check service worker
navigator.serviceWorker.ready.then(reg => console.log('SW ready:', reg));

// Check subscription
navigator.serviceWorker.ready.then(reg => 
  reg.pushManager.getSubscription().then(sub => console.log('Sub:', sub))
);

// Check permission
console.log('Permission:', Notification.permission);
```

### Issue 4: Service Worker không load

**Verify:**
- File `public/service-worker.js` exists
- Served at `/service-worker.js` (not `/public/service-worker.js`)
- Check browser DevTools → Application → Service Workers

---

## 📱 Mobile-Specific Notes

### iOS Safari

- ⚠️ Chỉ hoạt động từ iOS 16.4+ (March 2023)
- ⚠️ Cần "Add to Home Screen" để push hoạt động
- ✅ Sau khi add to home screen → Notification xuất hiện như native app

### Android Chrome

- ✅ Hoạt động native ngay
- ✅ Không cần install PWA
- ✅ Notification hiển thị như app thông thường

### Testing on Mobile

1. Deploy lên production (localhost không hoạt động)
2. Mở trên mobile browser
3. Enable notifications
4. Lock screen
5. Trigger push từ backend
6. ✅ Notification xuất hiện trên lock screen

---

## 🚀 Next Steps

1. ✅ Apply migration
2. ✅ Generate VAPID keys
3. ✅ Update environment variables
4. ✅ Deploy frontend (Vercel auto-deploy)
5. ⏳ Setup backend push sender (n8n or Edge Function)
6. ✅ Test end-to-end
7. 🎉 Users nhận push notifications!

---

**Questions?** Check files:
- `public/service-worker.js` - Service Worker logic
- `src/services/webPushService.ts` - Frontend API
- `src/components/PushNotificationSettings.tsx` - UI component
- `supabase/migrations/20251213000004_create_web_push_system.sql` - Database schema
