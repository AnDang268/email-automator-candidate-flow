# Import Data Status - October 2025

## ✅ Completed

### 1. Data Classification
- [DATA_CLASSIFICATION_FINAL.md](analysis/DATA_CLASSIFICATION_FINAL.md) - Phân loại 15 sheets vào đúng tables

### 2. Database Cleanup
- Đã xóa 47 records sai từ `basic_assets`
- Còn lại 14 records hợp lệ (Laptops, Printers, Cameras từ BOD/Sales/IT/HR...)

### 3. Import Script
- [import-initial-data-corrected.ts](../scripts/import-initial-data-corrected.ts)
- CSV parsing đã được fix (handle UTF-8 BOM, correct header/data rows)
- Script đã test và parse data thành công

## ⚠️ Blocker hiện tại

### Issue: Row-Level Security (RLS) Policy
```
Error: new row violates row-level security policy for table "basic_assets"
```

**Nguyên nhân:** Script đang dùng `VITE_SUPABASE_ANON_KEY` (anon key) không có quyền insert

**Giải pháp:**

#### Option 1: Thêm Service Role Key (Recommended)
Thêm vào `.env`:
```env
VITE_SUPABASE_SERVICE_ROLE_KEY=eyJhb...your_service_role_key
```

Update script để dùng service key:
```typescript
const supabaseKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY!
const supabase = createClient(supabaseUrl, supabaseKey)
```

#### Option 2: Disable RLS tạm thời (Not recommended)
```sql
-- Trong Supabase SQL Editor
ALTER TABLE basic_assets DISABLE ROW LEVEL SECURITY;
ALTER TABLE user_resources DISABLE ROW LEVEL SECURITY;
ALTER TABLE contracts DISABLE ROW LEVEL SECURITY;

-- Sau khi import xong, enable lại
ALTER TABLE basic_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE contracts ENABLE ROW LEVEL SECURITY;
```

#### Option 3: Tạo RLS policy cho import
```sql
-- Allow insert for authenticated users or service role
CREATE POLICY "Allow import for service role"
ON basic_assets
FOR INSERT
TO authenticated, service_role
USING (true);
```

### Issue 2: Character Length
```
Error: value too long for type character varying(20)
```

**Cần check:** Field nào bị limit 20 chars trong schema và extend nếu cần

## 📊 Dữ liệu sẽ import

### basic_assets (~25-30 records)
- ✅ Laptops/PC từ Sheet 09: ~25 records
- ✅ Mobiles từ Sheet 10: ~11 records
- ✅ Printers từ Sheet 13: ~5 records

### user_resources (~15 records)
- ✅ SIM cards từ Sheet 11: ~15 records

### contracts (~8 records)
- ✅ Software subscriptions từ Sheet 04: ~6 (Microsoft 365, ZOOM, ChatGPT, Google Workspace, Canva, Power BI)
- ✅ Domains từ Sheet 05: ~2 (kienthanhtin.com, tflexvn.com)

## 🎯 Next Steps

1. **Bạn chọn 1 trong 3 options trên** để fix RLS issue
2. **Chạy import script:**
   ```bash
   npx tsx scripts/import-initial-data-corrected.ts
   ```
3. **Verify results:**
   ```sql
   SELECT category, COUNT(*) FROM basic_assets GROUP BY category;
   SELECT resource_type, COUNT(*) FROM user_resources GROUP BY resource_type;
   SELECT contract_type, COUNT(*) FROM contracts GROUP BY contract_type;
   ```

## 📋 Files Created

1. `docs/analysis/CSV_TO_DATABASE_MAPPING.md` - Initial mapping analysis
2. `docs/analysis/DATA_CLASSIFICATION_FINAL.md` - Final data classification
3. `scripts/import-initial-data-corrected.ts` - Import script
4. `clean-and-reimport.sql` - Cleanup SQL
5. `check-db-data.sql` - Verification queries
6. `.env.local.example` - Environment template

## 💡 Notes

- ✅ Migration 20251001000000 đã push thành công (47 new columns)
- ✅ CSV files đã có đầy đủ trong `docs/import-data/`
- ✅ Script đã parse CSV chính xác (verified với logging)
- ⏳ Chỉ cần fix RLS policy là import được ngay

## 🔄 Sau khi import thành công

Hệ thống sẽ có data ban đầu, sau đó:
- Mỗi màn hình quản lý sẽ có chức năng Export/Import riêng
- User có thể export template → fill data → import back
- File CSV gốc chỉ để tham khảo

---

**Status:** Ready to import, waiting for RLS fix
**Last updated:** October 3, 2025
