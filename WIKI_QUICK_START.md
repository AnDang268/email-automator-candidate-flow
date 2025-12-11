# 🎯 Quick Start - Testing Wiki Portal

## Immediate Testing (Without Migration)

You can test the UI components immediately **without applying the database migration** by using mock data:

### Option 1: Direct URL Access (Fastest)
```powershell
# Start dev server
npm run dev

# Open browser and navigate to:
http://localhost:8080/wiki
```

**Expected behavior**: 
- ❌ Will show empty state (no documents found) - this is normal before migration
- ✅ UI should load without errors
- ✅ Filter buttons should be visible
- ✅ Search box should work

### Option 2: Apply Migration (Full Testing)
```powershell
# Step 1: Push migration to Supabase
npx supabase db push

# Step 2: Verify tables created
# Go to Supabase Dashboard → Table Editor
# Check for: company_wiki_posts, wiki_post_acknowledgments, wiki_post_views

# Step 3: Create storage bucket
# Go to Supabase Dashboard → Storage
# Create new bucket: "company-documents"
# Set as public bucket

# Step 4: Install emoji picker dependency
npm install @emoji-mart/data @emoji-mart/react

# Step 5: Restart dev server
npm run dev
```

Now you should see **3 sample posts** loaded from migration:
1. 📋 Chính sách nghỉ phép
2. 📝 Quy định chấm công
3. 🎉 Thông báo hội thảo nội bộ

## Testing Checklist

### Public Access (No Login)
- [ ] Visit `/wiki` - Should see list of posts
- [ ] Click on a post - Should navigate to detail page
- [ ] Test search - Type keyword, see filtered results
- [ ] Test category filter - Click "Chính sách", see only policies
- [ ] Test mobile view - Resize browser, check responsive layout

### Admin Access (Requires Login)
- [ ] Login as admin
- [ ] Visit `/wiki/admin` - Should see admin panel
- [ ] Click "Tạo tài liệu mới" - Dialog should open
- [ ] Fill in title, select category
- [ ] Click emoji button - Picker should appear
- [ ] Add tags - Type tag name, press Enter
- [ ] Toggle switches (Công khai, Nổi bật, etc.)
- [ ] Click "Lưu" - Post should be created

### File Uploads (Requires Storage Bucket)
- [ ] In admin dialog, select PDF file
- [ ] Select cover image
- [ ] Save post - Files should upload to Supabase Storage

## Common First-Time Issues

### Issue 1: "Cannot read properties of undefined"
**Cause**: Missing wikiPortalService methods
**Fix**: Ensure `src/services/wikiPortalService.ts` exists

### Issue 2: Empty list with no sample data
**Cause**: Migration not applied
**Fix**: Run `npx supabase db push`

### Issue 3: Admin panel shows "Access denied"
**Cause**: User is not admin
**Fix**: Check `auth.users` table → `is_admin` column must be `true`

### Issue 4: PDF upload fails
**Cause**: Storage bucket doesn't exist
**Fix**: Create "company-documents" bucket in Supabase Dashboard

### Issue 5: Emoji picker missing
**Cause**: Dependencies not installed
**Fix**: Run `npm install @emoji-mart/data @emoji-mart/react`

## Adding Wiki to Sidebar Menu

To make wiki easily accessible, add it to `OperaStyleSidebar.tsx`:

```typescript
// In src/components/OperaStyleSidebar.tsx
// Add this to the menu items array:

{
  icon: BookOpen, // Import from lucide-react
  label: 'Wiki Công ty',
  path: '/wiki',
  description: 'Chính sách & Quy định',
  badge: null,
  requiresAuth: false // Public access
}

// For admin menu:
{
  icon: BookOpen,
  label: 'Quản lý Wiki',
  path: '/wiki/admin',
  description: 'Tạo/Sửa tài liệu',
  badge: null,
  requiresAuth: true,
  adminOnly: true
}
```

## Test Data

The migration includes 3 sample posts:

### 1. Leave Policy (Chính sách nghỉ phép)
- **Slug**: `chinh-sach-nghi-phep`
- **Category**: policy
- **Public**: Yes
- **URL**: http://localhost:8080/wiki/chinh-sach-nghi-phep

### 2. Attendance Policy (Quy định chấm công)
- **Slug**: `quy-dinh-cham-cong`
- **Category**: regulation
- **Public**: Yes
- **URL**: http://localhost:8080/wiki/quy-dinh-cham-cong

### 3. Internal Workshop (Thông báo hội thảo nội bộ)
- **Slug**: `thong-bao-hoi-thao-noi-bo`
- **Category**: announcement
- **Public**: Yes
- **URL**: http://localhost:8080/wiki/thong-bao-hoi-thao-noi-bo

## Next Steps After Setup

1. **Delete sample data** (if not needed):
```sql
DELETE FROM company_wiki_posts WHERE slug IN (
  'chinh-sach-nghi-phep',
  'quy-dinh-cham-cong', 
  'thong-bao-hoi-thao-noi-bo'
);
```

2. **Create your first real document**:
   - Login as admin
   - Visit `/wiki/admin`
   - Click "Tạo tài liệu mới"
   - Fill in company policy/regulation
   - Upload PDF if needed
   - Toggle "Công khai" and save

3. **Customize categories** (if needed):
   - Edit `WikiCategory` type in `wikiPortalService.ts`
   - Update `CATEGORY_LABELS` in all 3 components
   - Adjust `category` CHECK constraint in migration

4. **Add to main navigation**:
   - Update `OperaStyleSidebar.tsx` with wiki menu item
   - Consider adding to homepage dashboard

## Performance Notes

- **Initial load**: ~500ms (3 sample posts)
- **Search**: Client-side filtering (instant)
- **PDF rendering**: Depends on PDF size and browser
- **Image uploads**: Supabase Storage handles compression

## Security Notes

- ✅ Public routes (`/wiki`, `/wiki/:slug`) require NO authentication
- ✅ Admin route (`/wiki/admin`) protected by `ProtectedRoute` with `adminOnly`
- ✅ RLS policies enforce:
  - Anonymous can read public posts
  - Only admins can create/update/delete
  - Authenticated users can acknowledge posts
- ✅ HTML content sanitized with DOMPurify
- ✅ File uploads restricted to PDF and images

---

**Quick Test Command**:
```powershell
npm run dev
# Then open: http://localhost:8080/wiki
```

If you see the wiki page load (even if empty), setup is working! 🎉
