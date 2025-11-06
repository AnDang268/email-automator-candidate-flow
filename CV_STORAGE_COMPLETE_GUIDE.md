# 📄 CV Storage System - Complete Guide

## 🎯 Tổng quan hệ thống

Hệ thống CV đã được triển khai với **3 cách lưu trữ**:

### 1️⃣ **Auto Upload (Import CV)** - ⭐ **MỚI**
- ✅ **Tự động**: Upload CV khi import PDF/DOCX
- ✅ **Bảo mật**: File lưu trên Supabase Storage 
- ✅ **Ổn định**: Không lo link hết hạn
- ✅ **Thuận tiện**: Vừa import data vừa lưu CV gốc
- ⚠️ **Chi phí**: Tốn storage quota

### 2️⃣ **External URL Mode** 
- ✅ **Nhanh**: Chỉ lưu link, không upload
- ✅ **Tiết kiệm**: Không tốn storage Supabase
- ✅ **Linh hoạt**: Google Drive, Dropbox, website CV
- ⚠️ **Rủi ro**: Link có thể hết hạn hoặc bị xóa

### 3️⃣ **Manual Supabase Upload**
- ✅ **Kiểm soát**: Admin chủ động upload
- ✅ **Bảo mật**: RLS policies kiểm soát quyền truy cập
- ✅ **CDN**: Tốc độ tải nhanh qua Supabase CDN
- ⚠️ **Thủ công**: Cần action từ admin

---

## 🏗️ Kiến trúc đã triển khai

### Database Schema ✅
```sql
-- candidates table (đã có)
cv_url TEXT  -- Link to CV (external hoặc Supabase Storage)

-- app_config table (đã có)
key: 'cv_storage.mode'
value: 'EXTERNAL_URL' | 'SUPABASE_STORAGE'
```

### Supabase Storage ✅
- **Bucket**: `candidates-cvs` (đã tạo)
- **Structure**: `{candidate_id}/original-cv-{timestamp}.pdf`
- **RLS Policies**: Cần apply manual (xem file `setup-cv-storage-policies.sql`)

### Services ✅
- **CVStorageService**: Handle 2 modes, upload/save URLs
- **CVViewerDialog**: Hiển thị CV với PDF viewer + Google Docs fallback

---

## 🚀 Cách sử dụng

### 1. **Import CV với Storage Options** - ⭐ **MỚI NHẤT**
👉 **Dashboard > Import Candidates** hoặc **http://localhost:8082/cv-import-demo**

**3 Tùy chọn lưu trữ:**

#### 🚀 **Auto Upload (Khuyến nghị)**
1. Chọn radio button "Tự động upload lên Supabase Storage"
2. Upload PDF/DOCX CV → Hệ thống tự động:
   - Trích xuất thông tin ứng viên (AI/OCR)
   - Tạo candidate record  
   - **Upload CV gốc lên Supabase Storage**
   - Set `cv_url` = Supabase Storage URL
3. **Kết quả**: Có cả data ứng viên + CV gốc ổn định

#### 🔗 **External URL**
1. Chọn radio button "Lưu link CV từ nguồn ngoài"
2. Nhập URL CV (Google Drive, Dropbox, website)
3. Upload file để extract data → Lưu external URL
4. **Kết quả**: Data ứng viên + link CV (có thể hết hạn)

#### ❌ **No Storage**
1. Chọn radio button "Không lưu CV gốc"
2. Upload file chỉ để extract data
3. **Kết quả**: Chỉ có data ứng viên, không có CV để xem lại

### 2. **Demo Manual Storage**
👉 **http://localhost:8082/cv-storage-demo**

#### **External URL Mode**
1. Chọn "External URL Mode"
2. Nhập Candidate ID 
3. Nhập CV URL (Google Drive, Dropbox, website)
4. Click "Lưu URL" → Lưu vào database
5. Click "Xem CV" → Dialog hiển thị PDF

#### **Supabase Storage Mode**
1. Chọn "Supabase Storage Mode"
2. Nhập Candidate ID
3. Chọn file CV (.pdf, .doc, .docx)
4. Click "Upload CV" → File upload lên Supabase
5. Click "Xem CV" → Dialog hiển thị PDF từ Supabase

### 3. **Add Candidate Manual**
👉 **Dashboard > Add Candidate > CV URL field**
- Nhập trực tiếp external CV URL khi tạo candidate thủ công

---

## 🔧 Setup Production

### 1. Apply RLS Policies
Chạy script sau trong **Supabase Dashboard > SQL Editor**:

```sql
-- File: setup-cv-storage-policies.sql
-- Allow authenticated users to read CVs
CREATE POLICY "Authenticated users can view CVs"
ON storage.objects 
FOR SELECT
TO authenticated
USING (bucket_id = 'candidates-cvs');

-- Allow authenticated users to upload CVs
CREATE POLICY "Authenticated users can upload CVs"
ON storage.objects 
FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'candidates-cvs');

-- Allow service role full access
CREATE POLICY "Service role full access to CVs"
ON storage.objects 
FOR ALL
TO service_role
USING (bucket_id = 'candidates-cvs')
WITH CHECK (bucket_id = 'candidates-cvs');

-- Enable RLS
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;
```

### 2. Configure Storage Mode
Vào **System Admin > CV Storage Settings** để:
- Switch giữa 2 modes
- Xem thống kê CVs
- Kiểm tra bucket status

---

## 🔌 Integration với Import CV

### Trong ImportCandidatesDialog
```typescript
// Sau khi extract candidate data
const cvResult = await cvStorageService.uploadCV(candidateId, file);
if (cvResult.success) {
  // CV đã được lưu vào database (cv_url field)
  console.log('CV saved:', cvResult.data.url);
}
```

### Trong CandidateDetailDialog
```jsx
// Button "Xem CV gốc"
<Button onClick={() => setCvViewerOpen(true)}>
  <Eye className="h-4 w-4" />
  Xem CV gốc
</Button>

// Dialog component
<CVViewerDialog
  candidateId={candidate.id}
  candidateName={candidate.full_name}
  open={cvViewerOpen}
  onOpenChange={setCvViewerOpen}
/>
```

---

## 🧪 Testing Checklist

- [x] ✅ **Bucket exists**: `candidates-cvs` created
- [x] ✅ **Schema fixed**: `cv_url` instead of `resume_url`
- [x] ✅ **CVStorageService**: Handles both modes
- [x] ✅ **CVViewerDialog**: PDF viewer + fallbacks
- [x] ✅ **Demo page**: `/cv-storage-demo` route
- [ ] 🔄 **RLS policies**: Apply in production
- [ ] 🔄 **Import integration**: Test với real CV upload

---

## 🎛️ Admin Controls

### CV Storage Settings Component
- **Path**: `src/components/CVStorageSettings.tsx`
- **Features**:
  - Mode switcher (External URL ↔ Supabase Storage)
  - Storage statistics (total CVs, bucket status)
  - Bucket creation guidance
  - Mode comparison table

### Usage trong System Admin
```jsx
import { CVStorageSettings } from '@/components/CVStorageSettings';

// Trong System Admin tabs
<Tab value="cv-storage">
  <CVStorageSettings />
</Tab>
```

---

## 🔍 Troubleshooting

### Common Issues

1. **"Bucket not found" error**
   - ✅ Fixed: Bucket đã tạo sẵn

2. **"Column not found" error**
   - ✅ Fixed: Schema đã cập nhật (`cv_url`, `value`)

3. **PDF không hiển thị**
   - Check URL có valid không
   - Google Docs viewer fallback sẽ tự động kick in

4. **Upload thất bại**
   - Check RLS policies đã apply chưa
   - Verify file size < 50MB

### Debug Commands
```bash
# Check storage status
node check-cv-storage.js

# Check database schema
node check-schema.js
```

---

## 📊 Current Status

| Component | Status | Notes |
|-----------|--------|-------|
| Storage Bucket | ✅ Ready | `candidates-cvs` created |
| Database Schema | ✅ Fixed | `cv_url` field exists |
| CVStorageService | ✅ Complete | Dual-mode support |
| CVViewerDialog | ✅ Complete | PDF viewer + fallbacks |
| Demo Page | ✅ Live | `/cv-storage-demo` |
| RLS Policies | ⚠️ Manual | Need to apply in production |
| Import Integration | ✅ Complete | 3 storage options UI |
| Storage Options | ✅ Complete | Auto/External/None |
| User Control | ✅ Complete | Full choice in import flow |

---

## 🎯 Demo Routes

- **CV Import với Options**: http://localhost:8082/cv-import-demo  
- **Manual CV Storage**: http://localhost:8082/cv-storage-demo
- **Production Import**: Dashboard > Import Candidates

## 🎯 Next Steps

1. **Apply RLS policies** trong production (file: `setup-cv-storage-policies.sql`)
2. **Test thực tế** với các loại CV files
3. **Monitor storage usage** và optimize nếu cần
4. **User training** về 3 options lưu trữ

**Hệ thống đã hoàn thiện với full user control! 🚀**