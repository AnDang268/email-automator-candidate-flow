# Software License Management — Flow & Implementation Guide

> **Module:** Tài sản IT + User Resources
> **Version:** v1.0 · 15/03/2026
> **Scope:** Quản lý gói License/SaaS trong hệ thống 2 module hiện có — không tạo màn hình mới

---

## Tổng quan

Gói license (Google Workspace, ChatGPT, Adobe...) được quản lý **trong bảng `assets` hiện có**, thêm `asset_type = 'software_license'`. Không tạo bảng hay module mới.

```
assets (type=software_license)  ←── IT mua, nhập kho
         │
         │ asset_id FK
         ▼
user_resources                   ←── IT/HR cấp phát cho từng NV
```

---

## I. Thay đổi Schema

### 1.1 Bảng `assets` — thêm fields cho Software License

```sql
-- Thêm type mới vào constraint hiện có
-- (nếu có CHECK constraint trên category/type thì update lại)
ALTER TABLE assets
  ADD COLUMN IF NOT EXISTS total_seats        integer,
  ADD COLUMN IF NOT EXISTS used_seats_cache   integer GENERATED ALWAYS AS (NULL) STORED, -- computed bên dưới
  ADD COLUMN IF NOT EXISTS renew_date         date,
  ADD COLUMN IF NOT EXISTS billing_cycle      text CHECK (billing_cycle IN ('monthly','yearly','one_time','free')),
  ADD COLUMN IF NOT EXISTS vendor             text,
  ADD COLUMN IF NOT EXISTS plan_name          text,
  ADD COLUMN IF NOT EXISTS admin_email        text,
  ADD COLUMN IF NOT EXISTS auto_renew         boolean DEFAULT true,
  ADD COLUMN IF NOT EXISTS seat_alert_threshold integer DEFAULT 2;

-- Tất cả nullable — không ảnh hưởng data hardware hiện có
```

> **Lưu ý:** `warranty_expiry` (bảo hành phần cứng) và `renew_date` (gia hạn license) là 2 field khác nhau.
> - Hardware → dùng `warranty_expiry`
> - Software License → dùng `renew_date`
> - Form tự ẩn/hiện theo `asset_type`

### 1.2 Bảng `user_resources` — đã có `asset_id` FK

```sql
-- Kiểm tra FK đã có chưa
-- user_resources.asset_id → assets.id

-- Nếu chưa có:
ALTER TABLE user_resources
  ADD COLUMN IF NOT EXISTS asset_id uuid REFERENCES assets(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_ur_asset_id
  ON user_resources(asset_id)
  WHERE asset_id IS NOT NULL;
```

### 1.3 View: `used_seats` realtime

```sql
-- View tính số seat đang dùng realtime — không lưu, tính từ user_resources
CREATE OR REPLACE VIEW assets_with_seats AS
SELECT
  a.*,
  COALESCE(u.used_seats, 0)                                    AS used_seats,
  CASE
    WHEN a.total_seats IS NULL THEN NULL                       -- unlimited
    ELSE a.total_seats - COALESCE(u.used_seats, 0)
  END                                                           AS available_seats,
  CASE
    WHEN a.total_seats IS NULL                       THEN 'unlimited'
    WHEN COALESCE(u.used_seats,0) >= a.total_seats  THEN 'full'
    WHEN COALESCE(u.used_seats,0) >= a.total_seats
         - COALESCE(a.seat_alert_threshold, 2)      THEN 'low'
    ELSE 'ok'
  END                                                           AS seat_status
FROM assets a
LEFT JOIN (
  SELECT   asset_id, COUNT(*) AS used_seats
  FROM     user_resources
  WHERE    status = 'active'
    AND    asset_id IS NOT NULL
  GROUP BY asset_id
) u ON u.asset_id = a.id;
```

### 1.4 Trigger: sync `expiry_date` khi IT gia hạn

```sql
-- Khi IT update renew_date trong assets → tự sync expiry_date của tất cả NV đang dùng gói đó
CREATE OR REPLACE FUNCTION sync_license_renew_to_users()
RETURNS trigger AS $$
BEGIN
  IF NEW.asset_type = 'software_license'
     AND NEW.renew_date IS DISTINCT FROM OLD.renew_date THEN

    UPDATE user_resources
    SET    expiry_date = NEW.renew_date,
           updated_at  = now()
    WHERE  asset_id = NEW.id
      AND  status   = 'active';

  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_sync_license_renew
  AFTER UPDATE ON assets
  FOR EACH ROW
  EXECUTE FUNCTION sync_license_renew_to_users();
```

---

## II. Flow chi tiết

### Flow 1 — IT mua gói license mới

```
IT nhận hóa đơn Google Workspace 25 seats
        │
        ▼
Vào: Module Tài sản IT → Thêm tài sản
        │
        ├── Chọn loại = "Software License"   ← type mới
        │         → Form ẩn: Serial, Vị trí, Bảo hành
        │         → Form hiện: Seats, Vendor, Renew date, Billing cycle
        │
        ├── Điền thông tin:
        │     name          = "Google Workspace Business Standard"
        │     vendor        = "Google"
        │     plan_name     = "Business Standard"
        │     total_seats   = 25
        │     cost_per_seat = 6       (USD)
        │     billing_cycle = yearly
        │     purchase_date = 01/01/2026
        │     renew_date    = 01/01/2027
        │     invoice_ref   = "INV-2026-GWS"
        │     admin_email   = "it@kienthantin.com"
        │     auto_renew    = true
        │     status        = available
        │
        └── Lưu → INSERT INTO assets (asset_type='software_license', ...)
```

**Kết quả trong bảng `assets`:**

| field | value |
|-------|-------|
| `id` | `uuid-gws-001` |
| `asset_type` | `software_license` |
| `name` | Google Workspace Business Standard |
| `total_seats` | 25 |
| `renew_date` | 2027-01-01 |
| `billing_cycle` | yearly |
| `status` | available |
| `used_seats` _(computed)_ | 0 |
| `available_seats` _(computed)_ | 25 |

---

### Flow 2 — IT/HR cấp phát cho nhân viên

```
HR onboard Nguyễn Văn An → cần email công ty
        │
        ▼
Vào: Module User Resources → Cấp phát tài nguyên mới
        │
        ├── Chọn nhân viên = Nguyễn Văn An
        │
        ├── Chọn loại = "Tài khoản Email"
        │
        ├── Chọn từ kho (asset_id):
        │     Dropdown lọc assets WHERE asset_type = 'software_license'
        │     Hiển thị: "Google Workspace · 25 seats · còn 25"
        │
        │     ⚠️  Nếu available_seats = 0 → disable option + hiện cảnh báo:
        │         "Hết seat — liên hệ IT mua thêm"
        │
        ├── Điền thêm:
        │     resource_name  = "Gmail công ty"
        │     username       = "an.nv@kienthantin.com"
        │     expiry_date    = (tự lấy từ assets.renew_date = 2027-01-01)
        │     mfa_enabled    = false  (IT sẽ bật sau khi bàn giao)
        │
        └── Xác nhận → INSERT INTO user_resources (asset_id='uuid-gws-001', ...)
                     → used_seats tự tăng: 0 → 1
```

**Kết quả trong `user_resources`:**

| field | value |
|-------|-------|
| `id` | `uuid-ur-001` |
| `employee_id` | `uuid-an` |
| `asset_id` | `uuid-gws-001` ← FK về assets |
| `resource_type` | `email` |
| `resource_name` | Gmail công ty |
| `username` | an.nv@kienthantin.com |
| `expiry_date` | 2027-01-01 _(sync từ asset)_ |
| `status` | active |

**Sau khi cấp phát 18 người:**

```sql
-- assets_with_seats view trả về:
used_seats      = 18
available_seats = 7
seat_status     = 'ok'   -- chuyển 'low' khi còn ≤ 2
```

---

### Flow 3 — IT gia hạn hàng năm

```
Ngày 01/12/2026 — hệ thống cảnh báo "Google Workspace hết hạn trong 31 ngày"
        │
        ▼
Vào: Module Tài sản IT → Tìm "Google Workspace" → Sửa
        │
        ├── Cập nhật:
        │     renew_date   = 01/01/2028   ← đổi từ 2027
        │     invoice_ref  = "INV-2027-GWS"
        │     (total_seats có thể tăng lên 30 nếu mua thêm)
        │
        └── Lưu → UPDATE assets SET renew_date = '2028-01-01' WHERE id = 'uuid-gws-001'
                 → TRIGGER trg_sync_license_renew kích hoạt
                 → UPDATE user_resources SET expiry_date = '2028-01-01'
                    WHERE asset_id = 'uuid-gws-001' AND status = 'active'
                 → 18 records tự cập nhật — không làm gì thêm
```

---

### Flow 4 — NV nghỉ việc (offboard)

```
NV Nguyễn Văn An nghỉ việc
        │
        ▼
HR vào User Resources → Thu hồi tài nguyên của An
        │
        ├── UPDATE user_resources
        │     SET status = 'recalled', recalled_at = now()
        │     WHERE employee_id = 'uuid-an'
        │
        └── used_seats tự giảm: 18 → 17
            available_seats tự tăng: 7 → 8
            IT thấy ngay có seat trống khi cấp cho NV mới
```

---

### Flow 5 — Mua thêm seats (nâng gói)

```
ChatGPT Team còn 1 seat → IT mua thêm 5 seats
        │
        ▼
Vào: Module Tài sản IT → Tìm "ChatGPT Team" → Sửa
        │
        └── total_seats = 15   (từ 10 → 15)
            invoice_ref = "INV-2026-OAI-ADD"
            → available_seats tự tăng: 1 → 6
```

---

## III. Thay đổi UI

### 3.1 Form "Thêm / Sửa Tài sản" — Dynamic fields

```
Khi asset_type = 'hardware':
  HIỆN: serial_number, warranty_expiry, physical_location, custodian_id
  ẨN:   total_seats, renew_date, billing_cycle, vendor, plan_name, admin_email

Khi asset_type = 'software_license':
  HIỆN: total_seats, renew_date, billing_cycle, vendor, plan_name, admin_email, auto_renew
  ẨN:   serial_number, warranty_expiry, physical_location
  ĐỔI:  "Số lượng" → "Tổng số seats"
        "Ngày bảo hành" → "Ngày gia hạn"
        "Giá mua" → "Giá / seat / chu kỳ"
```

### 3.2 Bảng danh sách tài sản — cột mới cho Software License

| Cột | Hardware | Software License |
|-----|----------|-----------------|
| Số lượng | `1 / 11 dùng` | `18 / 25 seats` |
| Hết hạn | `warranty_expiry` | `renew_date` |
| Tình trạng | New/Good/Fair/Bad | badge seat_status |

**Badge seat_status:**
- 🟢 `ok` — còn nhiều seat
- 🟡 `low` — còn ≤ `seat_alert_threshold` (default 2)
- 🔴 `full` — hết seat, không cấp được
- ♾️ `unlimited` — không giới hạn seat

### 3.3 Form "Cấp phát tài nguyên" — Tab Thông tin cơ bản

```
Khi resource_type = email / app / cloud / license:
  Thêm field: "Chọn từ kho" (dropdown)
    → Query: SELECT * FROM assets_with_seats
             WHERE asset_type = 'software_license'
               AND status = 'available'
             ORDER BY name
    → Hiển thị: "Google Workspace · còn 7 seats"
    → Disable nếu available_seats = 0
    → Khi chọn: tự điền expiry_date = asset.renew_date

Khi resource_type = hardware:
  Thêm field: "Chọn thiết bị" (dropdown)
    → Query: SELECT * FROM assets
             WHERE asset_type != 'software_license'
               AND status = 'available'
```

### 3.4 Stat card trên Dashboard Tài sản IT

```
Thêm stat card: "Gói SaaS sắp gia hạn"
  Query: SELECT COUNT(*) FROM assets
         WHERE asset_type = 'software_license'
           AND renew_date BETWEEN now() AND now() + interval '30 days'

Thêm stat card: "Gói hết seat"
  Query: SELECT COUNT(*) FROM assets_with_seats
         WHERE asset_type = 'software_license'
           AND seat_status = 'full'
```

---

## IV. Cảnh báo & Notifications

```
Cảnh báo 1 — Sắp hết seat
  Điều kiện: seat_status = 'low' (available ≤ seat_alert_threshold)
  Hiển thị:  Badge vàng trên row tài sản
  Action:    Nút "Mua thêm seats"

Cảnh báo 2 — Hết seat hoàn toàn
  Điều kiện: seat_status = 'full'
  Hiển thị:  Badge đỏ, disable nút cấp phát từ gói này
  Action:    Nút "Mua thêm seats" (highlight đỏ)

Cảnh báo 3 — Sắp gia hạn
  Điều kiện: renew_date trong 30 ngày tới
  Hiển thị:  Stat card dashboard + badge trên row
  Action:    Nút "Gia hạn ngay"

Cảnh báo 4 — Đã hết hạn
  Điều kiện: renew_date < today AND status = 'active'
  Hiển thị:  Badge đỏ "Hết hạn", user_resources liên quan cũng cảnh báo
  Action:    Nút "Gia hạn ngay" (urgent)
```

---

## V. Migration data cũ

```sql
-- Nếu hiện tại đang lưu ChatGPT/Gmail trực tiếp trong user_resources
-- mà chưa có record trong assets → tạo asset record trước rồi gắn FK

-- Bước 1: Tạo asset record cho từng gói
INSERT INTO assets (
  asset_type, name, vendor, plan_name,
  total_seats, billing_cycle, renew_date,
  status, custodian_id
) VALUES
  ('software_license', 'Google Workspace Business Standard',
   'Google', 'Business Standard', 25, 'yearly', '2027-01-01', 'available', '<it_admin_id>'),
  ('software_license', 'ChatGPT Team',
   'OpenAI', 'Team', 10, 'monthly', '2026-04-01', 'available', '<it_admin_id>'),
  ('software_license', 'Adobe Creative Cloud All Apps',
   'Adobe', 'All Apps', 5, 'yearly', '2026-03-20', 'available', '<it_admin_id>')
RETURNING id, name;

-- Bước 2: Gắn asset_id vào user_resources hiện có
-- (chạy từng gói, kiểm tra trước với SELECT)
UPDATE user_resources
SET asset_id = '<uuid-gws>'
WHERE resource_type IN ('email', 'account')
  AND (resource_name ILIKE '%google%' OR resource_name ILIKE '%gmail%' OR resource_name ILIKE '%workspace%')
  AND asset_id IS NULL;

UPDATE user_resources
SET asset_id = '<uuid-chatgpt>'
WHERE resource_name ILIKE '%chatgpt%'
  AND asset_id IS NULL;

-- Bước 3: Verify
SELECT
  a.name           AS license_name,
  a.total_seats,
  COUNT(ur.id)     AS linked_users,
  a.total_seats - COUNT(ur.id) AS remaining
FROM assets a
LEFT JOIN user_resources ur
  ON ur.asset_id = a.id AND ur.status = 'active'
WHERE a.asset_type = 'software_license'
GROUP BY a.id, a.name, a.total_seats
ORDER BY a.name;
```

---

## VI. Tóm tắt thay đổi cần làm

### Backend / Database
- [ ] `ALTER TABLE assets` — thêm 8 columns (total_seats, renew_date, billing_cycle, vendor, plan_name, admin_email, auto_renew, seat_alert_threshold)
- [ ] Tạo view `assets_with_seats` — computed used_seats / available_seats / seat_status
- [ ] Tạo trigger `trg_sync_license_renew` — sync expiry_date khi gia hạn
- [ ] Thêm index `idx_ur_asset_id` trên user_resources
- [ ] Migration data cũ (section V)

### Frontend — Module Tài sản IT
- [ ] Thêm `software_license` vào dropdown loại tài sản
- [ ] Dynamic fields trong form: ẩn/hiện theo asset_type
- [ ] Đổi label cột "Số lượng" / "Hết hạn" theo asset_type
- [ ] Thêm badge `seat_status` trên danh sách
- [ ] Thêm 2 stat cards: "Sắp gia hạn" + "Hết seat"

### Frontend — Module User Resources
- [ ] Form cấp phát: thêm dropdown "Chọn từ kho" khi type = email/app/cloud/license
- [ ] Dropdown filter: chỉ hiện assets có available_seats > 0
- [ ] Khi chọn asset: tự fill `expiry_date` từ `asset.renew_date`
- [ ] Hiển thị seat bar realtime trong form

---

> **CTY TNHH KIÊN THÀNH TÍN** · IT Department · Software License Flow v1.0 · 15/03/2026
