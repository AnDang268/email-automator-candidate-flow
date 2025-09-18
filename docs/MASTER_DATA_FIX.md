# 🔧 Hướng dẫn sửa lỗi Master Data

## Vấn đề đã phát hiện:
1. ❌ **runtime.lastError** - Lỗi từ Chrome extension (không ảnh hưởng chức năng)
2. ❌ **Master data không load được** - Thiếu bảng hoặc RLS policies
3. ❌ **Không thể save dữ liệu mới** - Lỗi permissions
4. ❌ **Frontend code có lỗi** - Function reference và duplicate tabs

## Các lỗi đã sửa:

### 1. ✅ Frontend Code Fixes
- **Sửa function reference**: `runDatabaseDiagnostic` → `handleDatabaseDiagnostic`
- **Xóa duplicate tab**: Bỏ TabsContent trùng lặp với value="sources"
- **Cải thiện error handling**: Array.isArray checks và safe rendering

### 2. ✅ Database Schema
- **Tạo script SQL**: `scripts/fix-master-data-tables.sql` 
- **Migration mới**: `supabase/migrations/20250909040000_fix_master_data_production.sql`
- **Bảng cần thiết**:
  - `candidate_sources` - Nguồn ứng viên
  - `gender_options` - Tùy chọn giới tính  
  - `location_options` - Địa điểm

### 3. ✅ RLS Policies
Đã tạo policies cho phép:
- **Read access**: Tất cả authenticated users
- **Full access**: Service role và admin users
- **Admin emails**: `nhansu@kienthanhtin.com`, `it@kienthanhtin.com`

## Cách sửa trên Production:

### Phương pháp 1: Chạy SQL Script trực tiếp
1. Truy cập Supabase Dashboard → SQL Editor
2. Copy nội dung từ `scripts/fix-master-data-tables.sql`
3. Paste và Execute

### Phương pháp 2: Qua Supabase CLI (nếu có quyền)
```bash
npx supabase db push
```

### Phương pháp 3: Thủ công tạo bảng
```sql
-- 1. Tạo bảng candidate_sources
CREATE TABLE IF NOT EXISTS public.candidate_sources (
  id SERIAL PRIMARY KEY,
  code VARCHAR(50) UNIQUE NOT NULL,
  label VARCHAR(255) NOT NULL,
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Enable RLS
ALTER TABLE public.candidate_sources ENABLE ROW LEVEL SECURITY;

-- 3. Tạo policy đơn giản
CREATE POLICY "Enable read access for authenticated users" ON public.candidate_sources
FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Enable full access for admin users" ON public.candidate_sources
FOR ALL USING (
  (auth.jwt() ->> 'email')::text = ANY(ARRAY['nhansu@kienthanhtin.com', 'it@kienthanhtin.com'])
);

-- 4. Insert dữ liệu mẫu
INSERT INTO public.candidate_sources (code, label, description, is_active, sort_order) VALUES
('WEBSITE', 'Trang web công ty', 'Ứng viên nộp đơn qua website công ty', true, 1),
('LINKEDIN', 'LinkedIn', 'Tìm kiếm và tuyển dụng qua LinkedIn', true, 2),
('JOB_PORTAL', 'Cổng việc làm', 'VietnamWorks, TopCV, JobStreet', true, 3),
('REFERRAL', 'Giới thiệu', 'Nhân viên hiện tại giới thiệu ứng viên', true, 4),
('OTHER', 'Khác', 'Các nguồn khác', true, 99)
ON CONFLICT (code) DO NOTHING;
```

## Kiểm tra sau khi sửa:

### 1. Test trên localhost
```bash
npm run dev
# Truy cập: http://localhost:8082/master-data
```

### 2. Test trên production
```
https://hrflow.kienthanhtin.com/master-data
```

### 3. Các chức năng cần test:
- ✅ Load danh sách nguồn ứng viên
- ✅ Thêm mới nguồn ứng viên
- ✅ Sửa nguồn ứng viên
- ✅ Xóa nguồn ứng viên
- ✅ Load gender options
- ✅ Load location options

## Runtime Error (Chrome Extension)

⚠️ **Lỗi `runtime.lastError: The message port closed before a response was received`** là từ Chrome extension, **KHÔNG ảnh hưởng** đến chức năng ứng dụng.

### Cách tắt lỗi này:
1. **Tắt extension**: Disable browser extensions tạm thời
2. **Incognito mode**: Chạy Chrome ở chế độ ẩn danh
3. **Firefox/Edge**: Thử browser khác
4. **Clear console**: F12 → Console → Clear

## Commit Changes

Để deploy các thay đổi:

```bash
# 1. Add files
git add .

# 2. Commit với message rõ ràng
git commit -m "🔧 FIX: Master data functionality
- Fix function reference error (runDatabaseDiagnostic)
- Remove duplicate sources TabsContent
- Add comprehensive SQL fix script
- Create new migration for production
- Improve error handling and array safety
- Add proper RLS policies for master data tables"

# 3. Push to deploy (nếu có auto-deploy)
git push origin main
```

## File Changes Summary:

### Modified:
- ✅ `src/pages/ImprovedMasterDataManagement.tsx` - Fixed function reference & duplicate tab

### Added:
- ✅ `scripts/fix-master-data-tables.sql` - Comprehensive database fix
- ✅ `scripts/run-master-data-fix.cjs` - Node script to run fixes  
- ✅ `supabase/migrations/20250909040000_fix_master_data_production.sql` - Production migration
- ✅ `MASTER_DATA_FIX.md` - This documentation

---

🎯 **Kết quả mong đợi**: 
- Master data page load được dữ liệu
- Có thể thêm/sửa/xóa nguồn ứng viên, giới tính, địa điểm
- Runtime error vẫn hiện nhưng không ảnh hưởng chức năng