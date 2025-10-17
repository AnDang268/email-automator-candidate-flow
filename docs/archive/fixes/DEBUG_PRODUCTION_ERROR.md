# Debug Production Error - Assets & Contracts Page

## 🐛 Vấn Đề

Trang Assets và Contracts hiển thị lỗi:
```
"Đã xảy ra lỗi - Ứng dụng đã gặp lỗi không mong muốn"
```

## 🔍 Cách Tìm Lỗi Thực Sự

### Method 1: Check Browser Console (RECOMMENDED)

1. **Mở trang lỗi:**
   - Assets: https://hrflow.kienthanhtin.com/assets
   - Contracts: https://hrflow.kienthanhtin.com/contracts

2. **Mở DevTools (F12)**

3. **Click tab "Console"** (KHÔNG PHẢI "Issues")

4. **Tìm lỗi đỏ:**
   - Scroll xuống console
   - Tìm dòng màu đỏ
   - Expand các error messages
   - Copy toàn bộ error stack trace

5. **Common errors to look for:**
   ```
   ❌ TypeError: Cannot read property 'X' of undefined
   ❌ ReferenceError: X is not defined
   ❌ ChunkLoadError: Loading chunk X failed
   ❌ NetworkError: Failed to fetch
   ❌ 404 Not Found: /rest/v1/table_name
   ❌ 403 Forbidden: RLS policy violation
   ```

### Method 2: Check Network Tab

1. **Open DevTools → Network tab**

2. **Refresh page (F5)**

3. **Look for RED requests** (failed)

4. **Click on failed request:**
   - Check "Response" tab
   - Check "Preview" tab
   - Copy error message

5. **Common network errors:**
   ```
   ❌ 404: Table/endpoint không tồn tại
   ❌ 401: Authentication failed
   ❌ 403: Permission denied (RLS)
   ❌ 500: Server error
   ❌ CORS error
   ```

### Method 3: Enable Development Mode Locally

Nếu muốn xem chi tiết error trên production build:

1. **Tạm thời sửa ErrorBoundary.tsx:**
   ```typescript
   // Line 75 - Change from:
   const isDevMode = import.meta.env.MODE === 'development';

   // To:
   const isDevMode = true; // TEMPORARY: Force show error details
   ```

2. **Build và deploy:**
   ```bash
   npm run build
   git add .
   git commit -m "temp: enable error details in production"
   git push
   ```

3. **Sau khi debug xong, NHỚ REVERT:**
   ```bash
   git revert HEAD
   git push
   ```

## 🔧 Common Fixes

### Fix 1: Table Không Tồn Tại

**Error:**
```
relation "table_name" does not exist
```

**Fix:**
1. Check table exists in Supabase:
   - Dashboard → Table Editor
   - SQL Editor: `SELECT * FROM table_name LIMIT 1;`

2. If table missing, run migration:
   - Open: database/migrations/
   - Find relevant migration file
   - Run in Supabase SQL Editor

### Fix 2: RLS Policy Issue

**Error:**
```
permission denied for table X
new row violates row-level security policy
```

**Fix:**
1. Check RLS policies:
   ```sql
   SELECT * FROM pg_policies WHERE tablename = 'table_name';
   ```

2. Grant permissions:
   ```sql
   -- For basic_assets
   GRANT ALL ON basic_assets TO authenticated;

   -- For contracts
   GRANT ALL ON contracts TO authenticated;
   ```

3. Create policy:
   ```sql
   CREATE POLICY "policy_name"
     ON table_name
     FOR ALL
     TO authenticated
     USING (true)
     WITH CHECK (true);
   ```

### Fix 3: Import/Module Error

**Error:**
```
Cannot find module '@/path/to/module'
ChunkLoadError: Loading chunk failed
```

**Fix:**
1. Check file exists:
   ```bash
   ls src/path/to/module.tsx
   ```

2. Check import path is correct

3. Rebuild:
   ```bash
   rm -rf dist node_modules/.vite
   npm install
   npm run build
   ```

### Fix 4: Environment Variables

**Error:**
```
undefined is not an object
Cannot read property of undefined
```

**Fix:**
1. Check .env variables are set:
   ```bash
   cat .env | grep VITE_SUPABASE
   ```

2. In Vercel, check Environment Variables:
   - Dashboard → Settings → Environment Variables
   - Ensure all VITE_* variables are set

## 📋 Debug Checklist

- [ ] Checked Browser Console for errors
- [ ] Checked Network tab for failed requests
- [ ] Verified tables exist in database
- [ ] Checked RLS policies are correct
- [ ] Verified environment variables are set
- [ ] Tried clearing browser cache (Ctrl+Shift+Delete)
- [ ] Tried incognito/private mode
- [ ] Checked Vercel deployment logs

## 🆘 If Still Stuck

Run these diagnostics and send results:

```bash
# Check basic_assets table
npx tsx scripts/quick-check-notifications.ts

# Check database connection
npm run db:verify-notifications
```

Then in browser console:
```javascript
// Check Supabase connection
console.log('Supabase URL:', import.meta.env.VITE_SUPABASE_URL);
console.log('User:', (await supabase.auth.getUser()).data.user?.email);

// Check basic_assets access
const { data, error } = await supabase.from('basic_assets').select('count');
console.log('basic_assets:', { data, error });

// Check contracts access
const { data: contracts, error: contractsErr } = await supabase.from('contracts').select('count');
console.log('contracts:', { data: contracts, error: contractsErr });
```

Send all console output to dev team.

---

**Last Updated:** 2025-10-10
**Status:** Debugging in progress
