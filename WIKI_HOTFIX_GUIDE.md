# 🔥 WIKI HOTFIX - Apply Now

## Vấn đề gặp phải:
1. ❌ Migration lỗi: `column p.requires_acknowledgment does not exist`
2. ❌ Checkbox bulk select block UI 1147ms (INP issue)
3. ❌ Hình ảnh trong Wiki không hiển thị đúng
4. ❌ Badge "Cần xác nhận" không xuất hiện

## ✅ Đã fix:
- Migration column name: `requires_acknowledgment` → `require_acknowledge`
- Checkbox performance optimization (INP < 200ms)
- Image rendering với prose styles
- Badge hiển thị đúng

---

## 📦 APPLY MIGRATION (Supabase)

### Option 1: Via Supabase Dashboard (RECOMMENDED)

1. **Open Supabase SQL Editor:**
   ```
   https://supabase.com/dashboard/project/[YOUR_PROJECT_ID]/sql/new
   ```

2. **Copy và paste toàn bộ file:**
   ```
   APPLY_WIKI_ANALYTICS_HOTFIX.sql
   ```

3. **Click "RUN" button** ▶️

4. **Verify:**
   ```sql
   -- Should return data without error
   SELECT * FROM wiki_post_analytics LIMIT 5;
   SELECT * FROM wiki_post_view_details LIMIT 10;
   ```

### Option 2: Via CLI (Nếu có Supabase CLI)

```powershell
# Link project (if not linked)
npx supabase link --project-ref YOUR_PROJECT_REF

# Apply migration
Get-Content APPLY_WIKI_ANALYTICS_HOTFIX.sql | npx supabase db query

# Or direct execute
npx supabase db execute --file APPLY_WIKI_ANALYTICS_HOTFIX.sql
```

---

## 🚀 DEPLOY FRONTEND

### Push code lên production:

```powershell
# Already committed, just push
git push origin test-wiki-production

# Or merge to main and deploy
git checkout main
git merge test-wiki-production
git push origin main
```

### Vercel sẽ auto-deploy (5-10 phút)

Check deployment:
```
https://vercel.com/andang268/email-automator-candidate-flow
```

---

## 🧪 TESTING CHECKLIST

### 1. Migration Applied Successfully
- [ ] Run `SELECT * FROM wiki_post_analytics LIMIT 5;` - No errors
- [ ] Run `SELECT * FROM wiki_post_view_details LIMIT 10;` - Returns data

### 2. WikiAdmin Performance
- [ ] Go to `/wiki/admin`
- [ ] Try select multiple checkboxes quickly
- [ ] Should feel instant (no lag)
- [ ] Open DevTools → Performance → Check INP < 200ms

### 3. Bulk Operations
- [ ] Select 5-10 posts
- [ ] Click "Xuất bản" - should work
- [ ] Click "Xóa" - should work (except protected posts)
- [ ] All operations smooth, no blocking

### 4. Image Rendering
- [ ] Create/edit wiki post
- [ ] Upload image in rich text editor
- [ ] Save and view post
- [ ] Image should render properly with rounded corners
- [ ] No layout issues

### 5. "Cần xác nhận" Badge
- [ ] Create post with "Yêu cầu xác nhận đã đọc" = ON
- [ ] Save and go to `/wiki` list
- [ ] Badge "📝 Cần xác nhận" should show
- [ ] Click post → should see "Xác nhận đã đọc" section

---

## 🐛 Troubleshooting

### Migration fails với "table already exists"
```sql
-- Drop và recreate
DROP VIEW IF EXISTS wiki_post_analytics CASCADE;
DROP VIEW IF EXISTS wiki_post_view_details CASCADE;
-- Then run full migration again
```

### Checkbox vẫn lag
- Hard refresh browser: `Ctrl+Shift+R`
- Clear cache và reload
- Check Network tab - ensure new JS bundle loaded

### Image không hiển thị
- Check console errors
- Verify image URL accessible
- Check Supabase Storage permissions

### Badge không hiển thị
- Check post có `require_acknowledge = true` trong database
- Hard refresh browser
- Check component props trong DevTools

---

## 📊 Expected Results

### Before Fix:
- ❌ Migration error: `column does not exist`
- ❌ Checkbox lag: 1147ms INP
- ❌ Images broken/misaligned
- ❌ No "Cần xác nhận" badge

### After Fix:
- ✅ Migration succeeds
- ✅ Checkbox instant: <200ms INP
- ✅ Images render beautifully
- ✅ Badge shows correctly

---

## 🎯 Next Steps

1. **Apply migration** via Supabase dashboard
2. **Push code** to production (already committed)
3. **Wait for Vercel deploy** (5-10 mins)
4. **Test all features** using checklist above
5. **Monitor** console/errors for 24h

---

## 📞 Need Help?

- Migration errors → Check Supabase logs
- Frontend errors → Check browser console
- Performance issues → Check DevTools Performance tab

**File này:** `APPLY_WIKI_ANALYTICS_HOTFIX.sql` (đã tạo)
**Commit:** `25c3cb1` - "fix: Wiki system hotfixes"
