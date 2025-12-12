# Wiki View Tracking System

## 📊 Tổng quan

Hệ thống tracking lượt xem Wiki Portal để hiển thị badge "MỚI" (New) cho các bài viết chưa đọc.

## 🗄️ Database Schema: `wiki_post_views`

### Cấu trúc bảng

```sql
CREATE TABLE public.wiki_post_views (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Reference to wiki post
  post_id UUID NOT NULL REFERENCES public.company_wiki_posts(id) ON DELETE CASCADE,
  
  -- User tracking (authenticated users)
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- Timestamp when viewed
  viewed_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Session tracking (for anonymous users - currently not implemented)
  session_id TEXT,
  
  -- Constraints
  CONSTRAINT unique_user_post_view UNIQUE NULLS NOT DISTINCT (post_id, user_id, session_id),
  CONSTRAINT check_viewer CHECK (user_id IS NOT NULL OR session_id IS NOT NULL)
);
```

### Các tiêu chí tracking

| Trường | Loại | Mô tả | Bắt buộc |
|--------|------|-------|----------|
| `id` | UUID | Primary key, auto-generated | ✅ |
| `post_id` | UUID | ID của bài viết Wiki | ✅ |
| `user_id` | UUID | ID của user (từ Supabase Auth) | ⚠️ (hoặc session_id) |
| `viewed_at` | TIMESTAMPTZ | Thời điểm xem (timezone-aware) | ✅ Auto |
| `session_id` | TEXT | Session ID cho anonymous users | ❌ (chưa dùng) |

### Indexes

```sql
-- Fast lookup by post_id
CREATE INDEX idx_wiki_post_views_post_id ON wiki_post_views(post_id);

-- Fast lookup by user_id (only if not null)
CREATE INDEX idx_wiki_post_views_user_id ON wiki_post_views(user_id) WHERE user_id IS NOT NULL;

-- Fast lookup by session_id (only if not null)
CREATE INDEX idx_wiki_post_views_session_id ON wiki_post_views(session_id) WHERE session_id IS NOT NULL;
```

## 🔒 RLS Policies

### 1. Insert Policy (Track Views)

```sql
CREATE POLICY "Users can track their own views" ON wiki_post_views
FOR INSERT
WITH CHECK (
  auth.uid() = user_id -- User can only insert their own view record
);
```

### 2. Select Policy (Read Own Views)

```sql
CREATE POLICY "Users can see their own views" ON wiki_post_views
FOR SELECT
USING (
  auth.uid() = user_id -- User can only see their own view history
);
```

### 3. Delete Policy (Admin Only)

```sql
CREATE POLICY "Admins can delete view history" ON wiki_post_views
FOR DELETE
USING (
  EXISTS (
    SELECT 1 FROM user_permissions
    WHERE user_id = auth.uid()
    AND (role = 'super_admin' OR role = 'admin')
  )
);
```

## 🔄 Workflow

### 1. Khi user vào WikiDetail page:

```typescript
// src/pages/Wiki/WikiDetail.tsx (line ~148)
const loadPost = async (postSlug: string) => {
  const result = await wikiPortalService.getPostBySlug(postSlug);
  
  if (result.success && result.data) {
    setPost(result.data);
    
    // ✅ Automatically mark as viewed (async, non-blocking)
    wikiPostViewsService.markAsViewed(result.data.id);
  }
};
```

### 2. Service ghi nhận view:

```typescript
// src/services/wikiPostViewsService.ts (line ~36)
async markAsViewed(postId: string): Promise<ServiceResult<void>> {
  const { data: { user } } = await supabase.auth.getUser();
  
  if (!user) {
    // ❌ Anonymous users: No tracking (future enhancement)
    return;
  }

  // ✅ Upsert view record
  const { error } = await supabase
    .from('wiki_post_views')
    .upsert({
      post_id: postId,
      user_id: user.id,
      viewed_at: new Date().toISOString()
    }, {
      onConflict: 'post_id,user_id',
      ignoreDuplicates: false // ✅ Update viewed_at if already exists
    });
}
```

### 3. Khi load WikiList:

```typescript
// src/pages/Wiki/WikiList.tsx (line ~90)
useEffect(() => {
  loadPosts();
  
  // ✅ Load user's view history
  loadViewedPosts();
}, []);

const loadViewedPosts = async () => {
  const result = await wikiPostViewsService.getViewedPostIds();
  if (result.success && result.data) {
    setViewedPostIds(result.data); // Array of post IDs user has viewed
  }
};
```

### 4. Hiển thị badge "MỚI":

```typescript
// WikiList.tsx (line ~470)
{!viewedPostIds.includes(post.id) && (
  <span className="absolute -top-2 -right-2 z-10 
                   bg-gradient-to-r from-pink-500 to-red-500 
                   text-white text-xs font-bold px-3 py-1 
                   rounded-full shadow-lg shadow-pink-300/50 
                   animate-pulse">
    MỚI
  </span>
)}
```

## 📈 Statistics & Analytics

### Get view count per post:

```sql
SELECT 
  p.title,
  COUNT(DISTINCT v.user_id) AS unique_viewers,
  COUNT(*) AS total_views
FROM company_wiki_posts p
LEFT JOIN wiki_post_views v ON p.id = v.post_id
GROUP BY p.id, p.title
ORDER BY total_views DESC;
```

### Get most popular posts (last 7 days):

```sql
SELECT 
  p.title,
  COUNT(*) AS views_last_7_days
FROM wiki_post_views v
JOIN company_wiki_posts p ON v.post_id = p.id
WHERE v.viewed_at >= NOW() - INTERVAL '7 days'
GROUP BY p.id, p.title
ORDER BY views_last_7_days DESC
LIMIT 10;
```

### Get user reading history:

```sql
SELECT 
  p.title,
  p.category,
  v.viewed_at
FROM wiki_post_views v
JOIN company_wiki_posts p ON v.post_id = p.id
WHERE v.user_id = 'USER_UUID_HERE'
ORDER BY v.viewed_at DESC;
```

## 🛡️ Privacy & GDPR

### User data stored:

- ✅ **User ID** (UUID from Supabase Auth)
- ✅ **Timestamp** (when they viewed)
- ❌ **NO** IP addresses
- ❌ **NO** device fingerprints
- ❌ **NO** geographic location

### Data retention:

- Views are **permanent** (no auto-deletion)
- Admin can clear view history via WikiAdmin panel
- When user account deleted → views auto-deleted (CASCADE)
- When post deleted → views auto-deleted (CASCADE)

## 🔧 Admin Functions

### Clear all view history:

```typescript
// WikiAdmin.tsx (line ~420)
const handleClearViewHistory = async () => {
  const result = await wikiPostViewsService.clearViewHistory();
  // ✅ Deletes ALL view records (requires admin role)
};
```

### Clear views for specific post:

```sql
DELETE FROM wiki_post_views
WHERE post_id = 'POST_UUID_HERE';
```

## 🚀 Future Enhancements

### 1. Anonymous User Tracking (Session-based)

Currently **NOT implemented**. To enable:

```typescript
// Generate session ID (browser fingerprint or localStorage)
const sessionId = localStorage.getItem('wiki_session_id') || generateSessionId();

await supabase
  .from('wiki_post_views')
  .upsert({
    post_id: postId,
    session_id: sessionId, // ✅ Track anonymous users
    viewed_at: new Date().toISOString()
  });
```

### 2. Read Progress Tracking

Track how much of the document user has read:

```typescript
interface WikiPostView {
  scroll_percentage: number; // 0-100
  time_spent_seconds: number; // Total time on page
}
```

### 3. Device Tracking (Optional)

```typescript
interface WikiPostView {
  device_type: 'mobile' | 'tablet' | 'desktop';
  browser: string;
  os: string;
}
```

## ❓ FAQ

**Q: Tại sao anonymous users không được track?**  
A: Hiện tại chỉ track authenticated users để đơn giản. Session-based tracking sẽ được implement sau.

**Q: Nếu user xem lại bài viết cũ thì sao?**  
A: `viewed_at` sẽ được cập nhật với timestamp mới nhất (upsert with `ignoreDuplicates: false`).

**Q: Badge "MỚI" sẽ biến mất khi nào?**  
A: Ngay khi user click vào WikiDetail page, service gọi `markAsViewed()` và badge sẽ biến mất ở lần load kế tiếp.

**Q: Có thể tracking theo thiết bị không?**  
A: Hiện tại KHÔNG. System chỉ track theo `user_id`. Nếu user đăng nhập trên 2 thiết bị, view sẽ được merge.

**Q: Tracking có ảnh hưởng đến performance không?**  
A: KHÔNG. `markAsViewed()` chạy async, không block UI. Index được tối ưu cho fast lookup.

## 📝 Migration Files

- **Primary**: `supabase/migrations/20251212000001_create_wiki_post_views.sql`
- **RLS Policies**: Included in same migration
- **Indexes**: Partial indexes for NULL-safe queries

## 🔗 Related Files

- **Service**: `src/services/wikiPostViewsService.ts`
- **WikiList**: `src/pages/Wiki/WikiList.tsx` (lines 88-102, 470-480)
- **WikiDetail**: `src/pages/Wiki/WikiDetail.tsx` (lines 145-155)
- **WikiAdmin**: `src/pages/Wiki/WikiAdmin.tsx` (lines 418-428)
