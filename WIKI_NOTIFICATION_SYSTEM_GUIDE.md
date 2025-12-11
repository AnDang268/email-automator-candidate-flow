# 🔔 Wiki Notification System - Complete Guide

## ✅ Implementation Complete!

Full notification system with **in-app notifications + email alerts** for wiki posts.

---

## 📦 Files Created

### Database Migration (Updated)
✅ `supabase/migrations/20251211000000_create_company_wiki_portal.sql`
- **NEW TABLE**: `wiki_notifications` (in-app notifications)
- **NEW FUNCTIONS**: 
  - `fn_create_wiki_notification_for_all_users()` - Auto-create notifications
  - `fn_mark_wiki_notification_read()` - Mark as read
  - `fn_mark_all_wiki_notifications_read()` - Mark all as read
  - `fn_get_unread_wiki_notification_count()` - Get unread count
- **NEW TRIGGER**: `trigger_create_wiki_notification` - Auto-notify on publish

### Service Layer
✅ `src/services/wikiNotificationService.ts` (350+ lines)
- Extends BaseService pattern
- Methods:
  - `getUserNotifications()` - Get user's notifications
  - `getUnreadCount()` - Badge counter
  - `markAsRead()` - Mark notification as read
  - `markAllAsRead()` - Bulk mark as read
  - `deleteNotification()` - Remove notification
  - `createManualNotification()` - Admin manual notify
  - `sendEmailNotifications()` - Email integration
  - `getNotificationStats()` - Analytics

### UI Component
✅ `src/components/WikiNotificationBell.tsx` (300+ lines)
- Dropdown bell icon with badge
- Real-time unread count
- List of notifications with links
- Mark as read/delete actions
- Auto-refresh every 30 seconds

---

## 🚀 Setup Steps

### 1. Apply Updated Migration
```powershell
# Push updated migration to Supabase
npx supabase db push

# OR apply manually via Dashboard:
# Copy SQL from migration file
# Paste into Supabase Dashboard → SQL Editor → Run
```

**What gets created:**
- `wiki_notifications` table
- 4 helper functions
- 1 auto-trigger (creates notifications when post published)
- RLS policies for user access

### 2. Add WikiNotificationBell to Header

**Option A: Add to OperaStyleSidebar (Recommended)**

Edit `src/components/OperaStyleSidebar.tsx`:

```typescript
// Import at top
import { WikiNotificationBell } from '@/components/WikiNotificationBell';

// Find the user section (usually bottom of sidebar or top-right)
// Add before or after logout button:

<WikiNotificationBell />
```

**Option B: Add to AppLayout Header**

Edit `src/App.tsx` in AppLayout component:

```typescript
import { WikiNotificationBell } from '@/components/WikiNotificationBell';

const AppLayout = ({ children }: { children: React.ReactNode }) => {
  // ... existing code ...
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-gray-100">
      {/* Add notification bell in header */}
      <header className="fixed top-0 right-0 z-50 p-4 flex items-center gap-2">
        <WikiNotificationBell />
        {/* Other header icons */}
      </header>
      
      {/* Rest of layout */}
      <OperaStyleSidebar ... />
      ...
    </div>
  );
};
```

### 3. Test Notification System
```powershell
npm run dev

# Test flow:
# 1. Login as admin
# 2. Go to /wiki/admin
# 3. Create new wiki post
# 4. Toggle "Công khai" (is_public) to true
# 5. Save
# 6. → Notification auto-created for ALL users!
# 7. Check notification bell (red badge should appear)
# 8. Click bell → see notification
# 9. Click notification → mark as read + navigate to post
```

---

## 🎯 Features Overview

### Auto-Notifications (Trigger-Based)
When admin publishes a wiki post (`is_public` = true):
1. **Trigger fires** → `fn_create_wiki_notification_for_all_users()`
2. **Creates notification** for every active user
3. **Badge updates** → Users see unread count
4. **Optional email** → Can send via `sendEmailNotifications()`

### Notification Types
- `new_post` - New wiki document published
- `updated_post` - Existing document updated
- `important_announcement` - Critical document (requires acknowledgment)

### User Actions
- ✅ **View** - Click bell to see dropdown
- ✅ **Read** - Click notification → mark as read + navigate
- ✅ **Delete** - Remove individual notification
- ✅ **Mark all read** - Bulk action

### Email Integration
```typescript
// Manual email send (admin trigger)
await wikiNotificationService.sendEmailNotifications(postId);

// Auto-send on publish (add to WikiAdmin component)
if (postData.is_public && postData.is_important) {
  await wikiNotificationService.sendEmailNotifications(result.data.id);
}
```

---

## 📊 Database Schema

### wiki_notifications Table
```sql
id                UUID PRIMARY KEY
user_id           UUID → auth.users (NULL = broadcast)
post_id           UUID → company_wiki_posts
title             TEXT NOT NULL
message           TEXT
notification_type VARCHAR(50) (new_post/updated_post/important_announcement)
is_read           BOOLEAN DEFAULT false
read_at           TIMESTAMPTZ
email_sent        BOOLEAN DEFAULT false
email_sent_at     TIMESTAMPTZ
email_error       TEXT
created_at        TIMESTAMPTZ
updated_at        TIMESTAMPTZ
```

### RLS Policies
- ✅ **Read Own**: Users can read their notifications
- ✅ **Update Own**: Users can mark as read
- ✅ **Admin Insert**: Only admins create notifications
- ✅ **Admin Delete**: Only admins delete (users can soft-delete via app)

---

## 🔧 API Usage Examples

### Get Unread Count (for Badge)
```typescript
const result = await wikiNotificationService.getUnreadCount();
// result.data = 5
```

### Get User's Notifications
```typescript
const result = await wikiNotificationService.getUserNotifications(20, true);
// Returns 20 most recent (including read)
```

### Mark as Read
```typescript
await wikiNotificationService.markAsRead(notificationId);
```

### Mark All as Read
```typescript
const result = await wikiNotificationService.markAllAsRead();
// result.data = 12 (number of notifications marked)
```

### Send Email Notifications
```typescript
// After publishing important post
const result = await wikiNotificationService.sendEmailNotifications(postId, {
  onlyImportant: true,
  customSubject: '[URGENT] New Company Policy',
  customBody: '<p>Please read immediately...</p>'
});

// result.data = { sent: 45, failed: 2 }
```

### Create Manual Notification (Admin)
```typescript
// Broadcast to all users
await wikiNotificationService.createManualNotification({
  title: 'System Maintenance Notice',
  message: 'Wiki will be down from 2-3 PM',
  type: 'important_announcement'
});

// Send to specific user
await wikiNotificationService.createManualNotification({
  userId: 'user-uuid-here',
  title: 'Personal Message',
  message: 'Your document has been approved'
});
```

---

## 🎨 UI Customization

### Styling the Bell Icon
Edit `src/components/WikiNotificationBell.tsx`:

```typescript
// Change badge color
<Badge variant="destructive" /> // Red (default)
<Badge variant="default" />     // Blue
<Badge className="bg-green-500" /> // Custom color

// Change bell icon size
<Bell className="h-5 w-5" /> // Default
<Bell className="h-6 w-6" /> // Larger
```

### Customizing Notification Display
```typescript
// Show only unread notifications
const result = await wikiNotificationService.getUserNotifications(20, false);
//                                                               limit ^^  ^^^^^ includeRead

// Change notification icon per type
const getNotificationIcon = (type: string) => {
  switch (type) {
    case 'important_announcement': return '🚨';
    case 'updated_post': return '✏️';
    case 'new_post': return '📢';
    default: return '📄';
  }
};
```

### Real-Time Updates (Optional)
For instant notifications without page refresh:

```typescript
// Use Supabase Realtime
useEffect(() => {
  const channel = supabase
    .channel('wiki-notifications')
    .on('postgres_changes', {
      event: 'INSERT',
      schema: 'public',
      table: 'wiki_notifications',
      filter: `user_id=eq.${userId}`
    }, (payload) => {
      // New notification received!
      setUnreadCount(prev => prev + 1);
      toast({ title: '🔔 Thông báo mới', description: payload.new.title });
    })
    .subscribe();

  return () => { channel.unsubscribe(); };
}, [userId]);
```

---

## 🧪 Testing Checklist

### Database Tests
- [ ] Migration applied successfully
- [ ] `wiki_notifications` table exists
- [ ] 4 helper functions created
- [ ] Trigger `trigger_create_wiki_notification` exists

### Auto-Notification Tests
- [ ] Create new wiki post (draft)
- [ ] Toggle `is_public` to true → Save
- [ ] Check database: notifications created for all users
- [ ] Login as different user → see notification

### UI Tests
- [ ] WikiNotificationBell appears in header
- [ ] Badge shows correct unread count
- [ ] Click bell → dropdown opens
- [ ] Click notification → navigates to wiki post
- [ ] Click "Đọc" → marks as read (badge decrements)
- [ ] Click trash icon → deletes notification
- [ ] Click "Đọc tất cả" → marks all as read

### Email Tests
- [ ] Manually trigger `sendEmailNotifications(postId)`
- [ ] Check email inbox
- [ ] Email contains wiki title, summary, link
- [ ] Click link → navigates to wiki post
- [ ] Check database: `email_sent = true`

---

## 🚨 Troubleshooting

### Issue: No notifications created when publishing post
**Check:**
1. Trigger exists: `SELECT * FROM pg_trigger WHERE tgname = 'trigger_create_wiki_notification';`
2. Function exists: `SELECT * FROM pg_proc WHERE proname = 'fn_create_wiki_notification_for_all_users';`
3. Post has `is_public = true` and previous value was `false`

**Fix:**
```sql
-- Re-create trigger
DROP TRIGGER IF EXISTS trigger_create_wiki_notification ON public.company_wiki_posts;
CREATE TRIGGER trigger_create_wiki_notification
  AFTER INSERT OR UPDATE OF is_public
  ON public.company_wiki_posts
  FOR EACH ROW
  EXECUTE FUNCTION public.fn_create_wiki_notification_for_all_users();
```

### Issue: Badge count doesn't update
**Check:**
1. RLS policies allow reading notifications
2. Function `fn_get_unread_wiki_notification_count()` callable by user

**Fix:**
```sql
-- Grant execute permission
GRANT EXECUTE ON FUNCTION public.fn_get_unread_wiki_notification_count() TO authenticated;
```

### Issue: Email not sending
**Check:**
1. Email service configured (SMTP settings)
2. User has valid email in `auth.users`
3. `emailService` imported correctly

**Debug:**
```typescript
// Check email service
import { emailService } from '@/services/emailService';
const testResult = await emailService.sendEmail({
  to: 'test@example.com',
  subject: 'Test',
  html: '<p>Test email</p>'
});
console.log('Email result:', testResult);
```

### Issue: Notification bell not showing
**Check:**
1. Component imported in App.tsx or OperaStyleSidebar
2. User is authenticated
3. No TypeScript/ESLint errors

---

## 📈 Performance Optimization

### Database Indexes (Already Created)
```sql
-- Optimize queries
CREATE INDEX idx_wiki_notifications_user_id ON wiki_notifications(user_id);
CREATE INDEX idx_wiki_notifications_is_read ON wiki_notifications(user_id, is_read);
CREATE INDEX idx_wiki_notifications_created_at ON wiki_notifications(created_at DESC);
```

### Pagination for Large Datasets
```typescript
// Limit notifications per page
const result = await wikiNotificationService.getUserNotifications(20, true);
//                                                                  ^^ limit to 20
```

### Caching Unread Count
```typescript
// Cache in localStorage for 1 minute
const cachedCount = localStorage.getItem('wiki_notification_count');
const cachedTime = localStorage.getItem('wiki_notification_count_time');

if (cachedCount && cachedTime && Date.now() - parseInt(cachedTime) < 60000) {
  setUnreadCount(parseInt(cachedCount));
} else {
  const result = await wikiNotificationService.getUnreadCount();
  setUnreadCount(result.data);
  localStorage.setItem('wiki_notification_count', result.data.toString());
  localStorage.setItem('wiki_notification_count_time', Date.now().toString());
}
```

---

## 🎓 Advanced Features (Future)

### Push Notifications (Browser)
```typescript
// Request permission
const permission = await Notification.requestPermission();
if (permission === 'granted') {
  new Notification('📢 Thông báo mới', {
    body: notification.title,
    icon: '/logo.png'
  });
}
```

### Notification Preferences
Add user settings to control notification types:

```sql
CREATE TABLE user_notification_preferences (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id),
  receive_new_post BOOLEAN DEFAULT true,
  receive_important BOOLEAN DEFAULT true,
  receive_email BOOLEAN DEFAULT true,
  email_frequency VARCHAR(20) DEFAULT 'immediate' -- immediate, daily, weekly
);
```

### Notification Templates
Create email templates for different notification types:

```typescript
const templates = {
  new_post: {
    subject: '📢 Tài liệu mới: {{title}}',
    body: '<h2>{{title}}</h2><p>{{summary}}</p>'
  },
  important_announcement: {
    subject: '⚠️ [QUAN TRỌNG] {{title}}',
    body: '<div style="border: 2px solid red;">{{content}}</div>'
  }
};
```

---

## ✅ Final Checklist

Before production:

- [ ] Migration applied to production database
- [ ] WikiNotificationBell added to header/sidebar
- [ ] Email service configured (SMTP)
- [ ] Tested auto-notification trigger
- [ ] Tested mark as read functionality
- [ ] Tested email sending
- [ ] Performance tested with 100+ notifications
- [ ] Mobile responsive check
- [ ] Real-time updates configured (optional)
- [ ] Notification preferences added (optional)

---

## 📚 Reference Files

**Migration**: `supabase/migrations/20251211000000_create_company_wiki_portal.sql`
**Service**: `src/services/wikiNotificationService.ts`
**Component**: `src/components/WikiNotificationBell.tsx`
**Wiki Portal**: See `WIKI_IMPLEMENTATION_SUMMARY.md`

---

**Implementation Date**: 2025-12-11
**Version**: 1.0.0
**Status**: ✅ Complete - Ready for Integration

---

## 🎉 Quick Start

```powershell
# 1. Apply migration
npx supabase db push

# 2. Add bell to header (edit OperaStyleSidebar.tsx or App.tsx)
import { WikiNotificationBell } from '@/components/WikiNotificationBell';
// Add <WikiNotificationBell /> in header

# 3. Test
npm run dev
# Create wiki post → publish → check bell for notification!
```

Done! 🎊
