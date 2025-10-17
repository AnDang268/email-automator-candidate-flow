# Initial Data Import Guide

## Mục tiêu
Import dữ liệu ban đầu từ 15 file CSV vào database để bắt đầu sử dụng hệ thống.

**Lưu ý quan trọng:**
- Import chỉ chạy 1 lần duy nhất để nạp dữ liệu ban đầu
- Sau khi import xong, file CSV chỉ để tham khảo
- Mỗi màn hình quản lý sẽ có chức năng Export/Import riêng cho việc cập nhật sau này

## Dữ liệu sẽ được import

### 1. Basic Assets (basic_assets table)
- ✅ **Laptops/PC** (sheet_09): ~25 thiết bị
- ✅ **Mobile Phones** (sheet_10): ~11 thiết bị
- ⏳ **Cameras** (sheet_14): Cần xử lý thêm
- ⏳ **Printers** (sheet_13): Cần xử lý thêm

### 2. User Resources (user_resources table)
- ✅ **SIM Cards** (sheet_11): ~15 SIMs
- ✅ **Email Accounts** (sheet_02): Email Tflexvn accounts
- ⏳ **Email KTT** (sheet_08): Cần xử lý thêm
- ⏳ **Software Licenses** (sheet_06, 07): MISA, Workspace

### 3. Contracts (contracts table)
- ✅ **Domains** (sheet_05): kienthanhtin.com, tflexvn.com
- ⏳ **Internet Services** (sheet_01): FPT, VNPT accounts
- ⏳ **Servers** (sheet_03): Server contracts

### 4. Network Devices (network_devices table)
- ⏳ **Routers/Modems** (sheet_01): Physical network devices
- ⏳ **Meeting Equipment** (sheet_12): Meeting room devices

## Chuẩn bị

### 1. Kiểm tra file CSV
Đảm bảo tất cả file CSV đã có trong thư mục `docs/import-data/`:
```bash
ls docs/import-data/
```

Danh sách file cần có:
- sheet_01_Internet_vien_thong.csv
- sheet_02_Email_Tflexvn.csv
- sheet_03_Server.csv
- sheet_04_Tai_san_so.csv
- sheet_05_Website_Domain.csv
- sheet_06_Misa_Amis.csv
- sheet_07_Workspace.csv
- sheet_08_Email_KTT.csv
- sheet_09_Laptops_PC.csv
- sheet_10_Mobiles.csv
- sheet_11_SIMs.csv
- sheet_12_Thiet_bi_phong_hop.csv
- sheet_13_Printers.csv
- sheet_14_Camera.csv
- sheet_15_An_Mua_thiet_bi.csv

### 2. Kiểm tra environment variables
File `.env.local` cần có:
```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
```

### 3. Kiểm tra database migration
Migration `20251001000000_database_enhancements_for_import.sql` phải đã chạy:
```sql
-- Check if new columns exist
SELECT column_name
FROM information_schema.columns
WHERE table_name = 'basic_assets'
  AND column_name IN ('color', 'quantity', 'cpu_cores');
```

Nếu chưa có, chạy migration:
```bash
supabase db push
```

## Chạy Import

### Option 1: Import toàn bộ (Recommended)
```bash
npx tsx scripts/import-initial-data.ts
```

### Option 2: Import từng phần (Debug mode)
Mở file `scripts/import-initial-data.ts` và comment out các function không cần:

```typescript
async function main() {
  // results.laptops = await importLaptops()     // Comment out nếu không muốn import
  // results.mobiles = await importMobiles()      // Comment out nếu không muốn import
  results.sims = await importSIMs()              // Chỉ import SIMs
  // ...
}
```

## Kiểm tra kết quả

### 1. Kiểm tra số lượng records
```sql
-- Laptops/Mobiles
SELECT category, COUNT(*)
FROM basic_assets
GROUP BY category;

-- SIM cards
SELECT resource_type, COUNT(*)
FROM user_resources
WHERE resource_type = 'SIM_CARD'
GROUP BY resource_type;

-- Email accounts
SELECT resource_type, COUNT(*)
FROM user_resources
WHERE resource_type = 'EMAIL_ACCOUNT'
GROUP BY resource_type;

-- Domains
SELECT contract_type, COUNT(*)
FROM contracts
WHERE contract_type = 'DOMAIN'
GROUP BY contract_type;
```

### 2. Kiểm tra data quality
```sql
-- Check for missing required fields
SELECT * FROM basic_assets WHERE asset_code IS NULL;
SELECT * FROM basic_assets WHERE asset_name IS NULL;
SELECT * FROM user_resources WHERE employee_id IS NULL;

-- Check for duplicates
SELECT asset_code, COUNT(*)
FROM basic_assets
GROUP BY asset_code
HAVING COUNT(*) > 1;
```

### 3. Kiểm tra trong UI
- Vào màn hình **Assets Management** → kiểm tra Laptops, Mobiles
- Vào màn hình **Resources Management** → kiểm tra SIMs, Email accounts
- Vào màn hình **Contracts Management** → kiểm tra Domains

## Xử lý lỗi thường gặp

### 1. Error: "duplicate key value violates unique constraint"
**Nguyên nhân:** Đã có dữ liệu trong database
**Giải pháp:**
```sql
-- Xóa dữ liệu cũ (CẢNH BÁO: Mất hết data!)
DELETE FROM basic_assets WHERE created_at >= '2025-10-01';
DELETE FROM user_resources WHERE created_at >= '2025-10-01';
DELETE FROM contracts WHERE created_at >= '2025-10-01';

-- Hoặc truncate toàn bộ (NGUY HIỂM!)
TRUNCATE basic_assets CASCADE;
TRUNCATE user_resources CASCADE;
TRUNCATE contracts CASCADE;
```

### 2. Error: "column does not exist"
**Nguyên nhân:** Migration chưa chạy
**Giải pháp:**
```bash
supabase db push
```

### 3. Error: "violates foreign key constraint"
**Nguyên nhân:** User hoặc Department không tồn tại
**Giải pháp:** Tạm thời set foreign key fields = NULL trong script

### 4. CSV parsing error
**Nguyên nhân:** File CSV có encoding hoặc format không đúng
**Giải pháp:**
- Mở file CSV bằng Excel → Save As → UTF-8 CSV
- Kiểm tra headers có đúng không
- Kiểm tra số lượng columns có đồng nhất không

## Import thủ công (Alternative)

Nếu script không chạy được, có thể import thủ công bằng Supabase UI:

1. Vào Supabase Dashboard → Table Editor
2. Chọn table cần import (basic_assets, user_resources, contracts)
3. Click "Insert" → "Insert row"
4. Hoặc dùng SQL Editor:

```sql
-- Example: Insert laptop manually
INSERT INTO basic_assets (
  asset_code, asset_name, category, department,
  assigned_to, manufacturer, model, cpu, ram,
  status, condition
) VALUES (
  'LAPTOP-001', 'Lenovo Thinkpad T450', 'COMPUTER', 'Sales',
  'Nguyễn Thị Bích Vi', 'Lenovo', 'Thinkpad T450',
  'Core i5 5300U @ 2.30Ghz', '8GB',
  'ACTIVE', 'GOOD'
);
```

## Các bước tiếp theo

Sau khi import thành công:

1. ✅ Verify dữ liệu trong UI
2. ✅ Test chức năng Export/Import trên từng màn hình
3. ✅ Cập nhật thông tin thiếu (ảnh, tài liệu đính kèm, etc.)
4. ✅ Phân quyền cho users
5. ✅ Train users cách sử dụng hệ thống

## Rollback (Nếu cần)

Nếu import sai và cần rollback:

```sql
-- Backup trước khi xóa
CREATE TABLE basic_assets_backup AS SELECT * FROM basic_assets;
CREATE TABLE user_resources_backup AS SELECT * FROM user_resources;
CREATE TABLE contracts_backup AS SELECT * FROM contracts;

-- Xóa dữ liệu import (theo thời gian)
DELETE FROM basic_assets WHERE created_at >= '2025-10-02';
DELETE FROM user_resources WHERE created_at >= '2025-10-02';
DELETE FROM contracts WHERE created_at >= '2025-10-02';

-- Restore từ backup
INSERT INTO basic_assets SELECT * FROM basic_assets_backup;
```

## Contact
Nếu gặp vấn đề, liên hệ IT Support.
