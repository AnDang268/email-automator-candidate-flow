# 🚨 IMMEDIATE FIXES - CV Storage & Candidate Data

## 🎯 **Vấn đề phát hiện:**
1. **Storage bucket missing**: Code dùng `candidate-files` nhưng docs nói `candidates-cvs` 
2. **Candidate data loading**: Có infrastructure nhưng không hiển thị data
3. **Compilation errors**: AppConfigPage.tsx có lỗi undefined variables

---

## 🔧 **FIX 1: Tạo Storage Bucket**

### Bước 1: Vào Supabase Dashboard
```
https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf/storage/buckets
```

### Bước 2: Tạo bucket mới
- **Name**: `candidate-files` (theo code hiện tại)
- **Public**: ✅ **YES**
- **File size limit**: 50MB
- **Allowed MIME types**: `application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document`

### Bước 3: Setup RLS policies
```sql
-- Allow authenticated users to read CVs
CREATE POLICY "Authenticated users can view CVs"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'candidate-files');

-- Allow authenticated users to upload CVs  
CREATE POLICY "Authenticated users can upload CVs"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'candidate-files');

-- Allow authenticated users to update/delete own uploads
CREATE POLICY "Users can manage their CVs"
ON storage.objects FOR UPDATE, DELETE
TO authenticated
USING (bucket_id = 'candidate-files');
```

---

## 🔧 **FIX 2: Debug Candidate Data**

### Kiểm tra trong browser console:
1. Mở dev server: `npm run dev`
2. Vào `http://localhost:8082/talent-pool`
3. Mở DevTools → Console
4. Tìm logs:
   ```
   🔍 CandidateService: Fetching candidates with applications...
   ✅ CandidateService: Fetched candidates: X
   🔍 TalentPool: Starting paginated data fetch...
   📊 TalentPool: Paginated result: {...}
   ```

### Kiểm tra Network tab:
1. DevTools → Network
2. Filter: `XHR/Fetch`
3. Refresh page
4. Tìm request tới `/rest/v1/candidates`
5. Check response có data không

---

## 🔧 **FIX 3: Compilation Errors**

### AppConfigPage.tsx cần fix:
```typescript
// Thiếu state definitions:
const [saving, setSaving] = useState(false);
const [configSummary, setConfigSummary] = useState<{
  total: number;
  active: number;
  inactive: number;
}>({ total: 0, active: 0, inactive: 0 });
```

---

## 🧪 **TESTING STEPS**

### 1. Test Storage
```bash
# Run storage check
node check-cv-storage.js
```

### 2. Test Candidate Loading
1. Open: `http://localhost:8082/talent-pool`
2. Check console for errors
3. Verify Network requests succeed
4. Check if pagination works

### 3. Test CV Import
1. Go to Import Candidates
2. Try uploading a PDF
3. Should now work with bucket created

---

## 📋 **CHECKLIST**

- [ ] ✅ Created `candidate-files` bucket in Supabase
- [ ] ✅ Applied RLS policies for bucket
- [ ] ✅ Fixed AppConfigPage.tsx compilation errors
- [ ] ✅ Verified candidate data loads in TalentPool
- [ ] ✅ Tested CV upload functionality
- [ ] ✅ Confirmed no console errors

---

## 🚀 **Next Steps After Fixes**

1. **Bulk Operations**: Complete AppConfigPage.tsx implementation
2. **UI Consistency**: Apply bulk patterns to remaining tabs
3. **Performance**: Add proper error boundaries
4. **Documentation**: Update storage docs for consistency