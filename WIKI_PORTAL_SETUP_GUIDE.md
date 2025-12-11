# 📚 Wiki Portal Setup Guide

## ✅ What's Been Completed

### Backend Foundation
- ✅ Database migration created: `supabase/migrations/20251211000000_create_company_wiki_portal.sql`
- ✅ Service layer: `src/services/wikiPortalService.ts` (extends BaseService)
- ✅ 3 tables: `company_wiki_posts`, `wiki_post_acknowledgments`, `wiki_post_views`
- ✅ RLS policies: Public read (anon), Admin full access
- ✅ Helper functions: slug generation, view tracking
- ✅ Sample data: 3 demo posts

### Frontend Components
- ✅ Public wiki list: `src/pages/Wiki/WikiList.tsx`
- ✅ Public wiki detail: `src/pages/Wiki/WikiDetail.tsx`
- ✅ Admin interface: `src/pages/Wiki/WikiAdmin.tsx`
- ✅ Routes added to App.tsx:
  - `/wiki` - Public list (no auth)
  - `/wiki/:slug` - Public detail page
  - `/wiki/admin` - Admin panel (protected)

## 🚀 Setup Steps (PowerShell)

### Step 1: Apply Database Migration
```powershell
# Push migration to remote Supabase
npx supabase db push

# OR apply manually via Supabase Dashboard
# Copy content from: supabase/migrations/20251211000000_create_company_wiki_portal.sql
# Paste into: Supabase Dashboard → SQL Editor → New Query → Run
```

### Step 2: Create Storage Bucket
```powershell
# Go to Supabase Dashboard → Storage
# Click "Create a new bucket"
# Bucket name: company-documents
# Public bucket: ✅ Yes (for public PDF access)
# File size limit: 50MB
# Allowed MIME types: application/pdf, image/png, image/jpeg, image/webp
```

**Manual RLS Policy for Storage:**
```sql
-- Allow public read access to company-documents bucket
CREATE POLICY "company_documents_public_read"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'company-documents');

-- Allow authenticated users to upload (admin only via app logic)
CREATE POLICY "company_documents_authenticated_upload"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'company-documents');

-- Allow authenticated users to update their uploads
CREATE POLICY "company_documents_authenticated_update"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'company-documents');

-- Allow authenticated users to delete
CREATE POLICY "company_documents_authenticated_delete"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'company-documents');
```

### Step 3: Install Dependencies (Optional - for Rich Text Editor)
```powershell
# Install Emoji Picker (REQUIRED for WikiAdmin)
npm install @emoji-mart/data @emoji-mart/react

# Optional: Rich text editor (future enhancement)
npm install @tiptap/react @tiptap/starter-kit @tiptap/extension-image
```

### Step 4: Test the System
```powershell
# Start dev server
npm run dev

# Navigate to:
# - http://localhost:8080/wiki (public list)
# - http://localhost:8080/wiki/chinh-sach-nghi-phep (demo post)
# - http://localhost:8080/wiki/admin (admin panel - requires login)
```

## 📋 Features Overview

### Public Wiki Portal (`/wiki`)
- ✅ **No authentication required** - Accessible to anyone
- ✅ **Category filtering** - 8 categories (policy, regulation, announcement, etc.)
- ✅ **Search** - Full-text search across title, summary, tags
- ✅ **Featured posts** - Highlighted posts at top
- ✅ **Mobile responsive** - Touch-friendly (44px targets)
- ✅ **View tracking** - Separates public vs internal views

### Wiki Detail Page (`/wiki/:slug`)
- ✅ **PDF viewer** - Embedded PDF rendering
- ✅ **Rich content** - Sanitized HTML display
- ✅ **Acknowledgment** - Authenticated users can confirm reading
- ✅ **Share button** - Native share API with clipboard fallback
- ✅ **Important alerts** - Highlighted for critical documents
- ✅ **Meta info** - Author, publish date, view count, tags

### Admin Panel (`/wiki/admin`)
- ✅ **CRUD operations** - Create, edit, delete posts
- ✅ **File uploads** - PDF documents and cover images
- ✅ **Emoji picker** - Custom icons for each post
- ✅ **Tag management** - Add/remove tags
- ✅ **Publication control** - Public/draft status toggle
- ✅ **Feature flags** - Featured, important, requires acknowledgment
- ✅ **Date settings** - Effective date, expiry date

## 🗂️ Database Schema

### company_wiki_posts
```sql
- id: UUID PRIMARY KEY
- title: TEXT NOT NULL
- slug: TEXT UNIQUE (auto-generated from title)
- content: JSONB (stores {html: "..."} or block-based content)
- category: VARCHAR(50) (policy/regulation/announcement/etc)
- icon_emoji: TEXT (e.g., "📄", "📋")
- tags: TEXT[] (array of tags)
- is_public: BOOLEAN (controls visibility)
- is_featured: BOOLEAN (show at top)
- is_important: BOOLEAN (show alert banner)
- requires_acknowledgment: BOOLEAN (force user confirmation)
- pdf_url: TEXT (Supabase Storage URL)
- cover_image_url: TEXT (Supabase Storage URL)
- published_at: TIMESTAMPTZ
- effective_date: DATE
- expiry_date: DATE
- author_id: UUID (references auth.users)
- view_count_public: INTEGER (views from anon users)
- view_count_internal: INTEGER (views from authenticated users)
- created_at: TIMESTAMPTZ
- updated_at: TIMESTAMPTZ
```

### wiki_post_acknowledgments
```sql
- id: UUID PRIMARY KEY
- post_id: UUID (references company_wiki_posts)
- user_id: UUID (references auth.users)
- acknowledged_at: TIMESTAMPTZ
- UNIQUE(post_id, user_id)
```

### wiki_post_views
```sql
- id: UUID PRIMARY KEY
- post_id: UUID (references company_wiki_posts)
- user_id: UUID (NULL for anonymous)
- viewed_at: TIMESTAMPTZ
- ip_address: TEXT
- user_agent: TEXT
```

## 🔒 Security Considerations

### RLS Policies
✅ **Public Read**: Anonymous users can read posts where `is_public = true`
✅ **Admin Full Access**: Admin role has unrestricted CRUD
✅ **Authenticated Acknowledgments**: Only logged-in users can acknowledge
✅ **View Tracking**: Anonymous tracking allowed for analytics

### Content Sanitization
✅ **DOMPurify**: All user-generated HTML is sanitized before rendering
✅ **Allowed Tags**: Limited to safe HTML tags (p, h1-h6, ul, ol, li, a, img, etc.)
✅ **XSS Protection**: No `<script>` tags or dangerous attributes

## 📱 Mobile Optimization

- ✅ Touch targets: 44px minimum (mobile), 40px (desktop)
- ✅ Responsive grid: 1 column (mobile), 2 columns (desktop)
- ✅ Mobile-first design with Tailwind breakpoints
- ✅ Sticky header on detail pages
- ✅ Bottom padding for safe area

## 🎯 Usage Examples

### Creating a New Policy Document
1. Navigate to `/wiki/admin` (admin login required)
2. Click "Tạo tài liệu mới"
3. Fill in:
   - Title: "Chính sách làm việc từ xa"
   - Category: "Chính sách"
   - Icon: 🏠
   - Content: HTML content
   - Upload PDF (optional)
   - Upload cover image (optional)
   - Toggle "Công khai" to publish
4. Click "Lưu"
5. Public can now access at `/wiki/chinh-sach-lam-viec-tu-xa`

### Tracking Who Read Important Documents
1. Create post with "Yêu cầu xác nhận đã đọc" enabled
2. Users visit `/wiki/your-slug`
3. If logged in, they see "Tôi đã đọc và hiểu" button
4. Click confirms acknowledgment → saved to `wiki_post_acknowledgments`
5. Admin can query table to see who acknowledged

### Public Access (No Login)
```
Visit: http://localhost:8080/wiki
- Browse all public posts
- Filter by category
- Search by keyword
- Click post → read full content + PDF
- No login required
```

## 🐛 Troubleshooting

### Issue: Migration fails with "relation already exists"
**Solution**: Tables may have been created. Check with:
```sql
SELECT * FROM company_wiki_posts LIMIT 1;
```
If exists, skip migration or manually drop tables first.

### Issue: PDF upload fails
**Check**:
1. Storage bucket "company-documents" exists
2. Bucket is public or has RLS policies
3. File size < 50MB
4. MIME type is `application/pdf`

### Issue: Emoji picker not working
**Solution**: Install emoji-mart dependencies:
```powershell
npm install @emoji-mart/data @emoji-mart/react
```

### Issue: Content not displaying
**Check**:
1. Post has `is_public = true`
2. Post has `published_at` timestamp
3. Content is valid JSON: `{"html": "<p>Content</p>"}`

## 📦 Future Enhancements

### Phase 2 (Optional)
- [ ] Rich text editor (Tiptap) instead of HTML textarea
- [ ] Version history for posts
- [ ] Comments/feedback on posts
- [ ] Download statistics
- [ ] Email notifications for new posts
- [ ] Scheduled publishing
- [ ] Multi-language support
- [ ] Advanced search with filters

### Phase 3 (Optional)
- [ ] Wiki navigation sidebar
- [ ] Breadcrumbs for nested categories
- [ ] Print-friendly layout
- [ ] Export to PDF
- [ ] Accessibility improvements (ARIA labels)

## 📚 Reference Files

**Migration**: `supabase/migrations/20251211000000_create_company_wiki_portal.sql`
**Service**: `src/services/wikiPortalService.ts`
**Components**:
- `src/pages/Wiki/WikiList.tsx`
- `src/pages/Wiki/WikiDetail.tsx`
- `src/pages/Wiki/WikiAdmin.tsx`

**Routes**:
- Public: `/wiki`, `/wiki/:slug`
- Admin: `/wiki/admin`

## ✅ Testing Checklist

- [ ] Migration applied successfully
- [ ] Storage bucket created with RLS policies
- [ ] Can create new wiki post via admin panel
- [ ] Can upload PDF document
- [ ] Can upload cover image
- [ ] Public can access `/wiki` without login
- [ ] Public can view post detail
- [ ] Authenticated user can acknowledge post
- [ ] View count increments on page view
- [ ] Search works correctly
- [ ] Category filtering works
- [ ] Emoji picker opens and selects emoji
- [ ] Delete post confirmation works
- [ ] Mobile responsive layout displays correctly

---

**Setup Time Estimate**: 15-20 minutes
**Last Updated**: 2025-12-11
