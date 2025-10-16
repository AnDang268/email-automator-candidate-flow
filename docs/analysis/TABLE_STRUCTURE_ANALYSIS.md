# Table Structure Analysis & Google Sheet Standardization

## Mục tiêu
1. Phân tích cấu trúc 4 tables chính: `basic_assets`, `user_resources`, `contracts`, `network_devices`
2. Đề xuất chuẩn hóa Google Sheet columns
3. Thiết kế chức năng Import/Export trên từng màn hình

---

## 1. BASIC_ASSETS Table

### Cấu trúc hiện tại (Good ✅)
```sql
basic_assets (
  -- Core fields
  asset_code VARCHAR UNIQUE NOT NULL,      -- LAPTOP-001, MOBILE-001
  asset_name TEXT NOT NULL,                 -- Lenovo Thinkpad T450
  category VARCHAR NOT NULL,                -- COMPUTER, MOBILE, PRINTER, CAMERA
  subcategory VARCHAR,                      -- LAPTOP, DESKTOP
  department VARCHAR NOT NULL,              -- Sales, IT, HR
  assigned_to VARCHAR,                      -- Tên người dùng

  -- Device specs
  manufacturer TEXT,                        -- Lenovo, Dell, HP
  model TEXT,                               -- Thinkpad T450
  serial_number TEXT,
  cpu TEXT,                                 -- Core i5 5300U @ 2.30Ghz
  ram TEXT,                                 -- 8GB
  storage TEXT,                             -- 256GB SSD
  color VARCHAR,                            -- xanh tím, đen xám

  -- Status & condition
  status VARCHAR DEFAULT 'ACTIVE',          -- ACTIVE, MAINTENANCE, RETIRED
  condition VARCHAR DEFAULT 'GOOD',         -- NEW, EXCELLENT, GOOD, FAIR, POOR

  -- Purchase info
  purchase_date DATE,
  purchase_price NUMERIC,
  supplier TEXT,

  -- Warranty
  warranty_start_date DATE,
  warranty_end_date DATE,
  warranty_provider TEXT,

  -- Maintenance
  last_maintenance_date DATE,
  next_maintenance_date DATE,

  -- Other
  notes TEXT,
  photo_url TEXT,
  qr_code TEXT
)
```

### Google Sheet Template cho Basic Assets

#### Sheet: "Laptops/PC Import Template"
```
| Asset Code | Asset Name | Department | Assigned To | Manufacturer | Model | CPU | RAM | Storage | Status | Condition | Purchase Date | Purchase Price | Supplier | Warranty End | Notes |
|------------|------------|------------|-------------|--------------|-------|-----|-----|---------|--------|-----------|---------------|----------------|----------|--------------|-------|
| LAPTOP-001 | Lenovo Thinkpad T450 | Sales | Nguyễn Văn A | Lenovo | T450 | Core i5 5300U | 8GB | 256GB SSD | ACTIVE | GOOD | 2023-01-15 | 15000000 | FPT Shop | 2026-01-15 | Thay pin mới 2024 |
```

**Columns (16 cột chính):**
1. `Asset Code` → `asset_code` (auto-generate hoặc manual)
2. `Asset Name` → `asset_name` (required)
3. `Department` → `department` (required, dropdown: Sales, IT, HR, Marketing...)
4. `Assigned To` → `assigned_to`
5. `Manufacturer` → `manufacturer`
6. `Model` → `model`
7. `CPU` → `cpu`
8. `RAM` → `ram`
9. `Storage` → `storage`
10. `Status` → `status` (dropdown: ACTIVE, MAINTENANCE, RETIRED)
11. `Condition` → `condition` (dropdown: NEW, EXCELLENT, GOOD, FAIR, POOR)
12. `Purchase Date` → `purchase_date` (YYYY-MM-DD)
13. `Purchase Price` → `purchase_price` (number)
14. `Supplier` → `supplier`
15. `Warranty End` → `warranty_end_date` (YYYY-MM-DD)
16. `Notes` → `notes`

#### Sheet: "Mobiles Import Template"
```
| Asset Code | Asset Name | Department | Assigned To | Manufacturer | Model | RAM/Storage | Color | IMEI | Status | Condition | Purchase Date | Notes |
```

**Columns (13 cột):**
- Same as Laptops nhưng thay CPU/RAM/Storage → `RAM/Storage` (4GB/64GB)
- Thêm: `Color` → `color`, `IMEI` → `imei`

#### Sheet: "Printers Import Template"
```
| Asset Code | Asset Name | Department | Location | Manufacturer | Model | IP Address | Print Type | Status | Purchase Date | Notes |
```

**Columns (11 cột):**
- Bỏ: CPU, RAM, Storage (không cần cho printer)
- Thêm: `IP Address` → `ip_address`, `Print Type` (Laser/Inkjet/Multifunction)

---

## 2. USER_RESOURCES Table

### Cấu trúc hiện tại (Good ✅)
```sql
user_resources (
  -- Employee info
  employee_id VARCHAR NOT NULL,             -- EMP-001
  employee_name TEXT NOT NULL,              -- Nguyễn Văn A
  department VARCHAR NOT NULL,              -- Sales
  position TEXT,                            -- Sales Executive

  -- Resource info
  resource_type VARCHAR NOT NULL,           -- EMAIL_ACCOUNT, SOFTWARE_LICENSE, SIM_CARD
  resource_name TEXT NOT NULL,              -- Gmail Account, MISA License
  resource_description TEXT,

  -- Access credentials
  username VARCHAR,
  email_assigned TEXT,
  password TEXT,
  access_level VARCHAR,                     -- READ, WRITE, ADMIN

  -- Software license specific
  license_key TEXT,
  software_version VARCHAR,
  license_type VARCHAR,                     -- SUBSCRIPTION, PERPETUAL

  -- SIM card specific
  phone_number VARCHAR,
  imei VARCHAR,
  carrier TEXT,                             -- Viettel, Vinaphone
  data_plan TEXT,                           -- 150k/tháng

  -- Dates
  allocated_date DATE NOT NULL,
  expiry_date DATE,
  activation_date DATE,

  -- Status
  status VARCHAR DEFAULT 'ACTIVE',          -- ACTIVE, EXPIRED, REVOKED

  -- Costs
  monthly_cost NUMERIC,
  annual_cost NUMERIC,

  -- Other
  notes TEXT
)
```

### Google Sheet Template cho User Resources

#### Sheet: "SIM Cards Import Template"
```
| Employee ID | Employee Name | Department | Phone Number | Carrier | Data Plan | Monthly Cost | Status | Allocated Date | Expiry Date | Notes |
|-------------|---------------|------------|--------------|---------|-----------|--------------|--------|----------------|-------------|-------|
| EMP-SA-001 | Nguyễn Văn A | Sales | 0971809780 | Viettel | 150k/tháng | 150000 | ACTIVE | 2024-01-01 | 2025-12-31 | |
```

**Columns (11 cột):**
1. `Employee ID` → `employee_id` (auto-generate hoặc manual)
2. `Employee Name` → `employee_name` (required)
3. `Department` → `department` (required)
4. `Phone Number` → `phone_number` (required)
5. `Carrier` → `carrier` (Viettel, Vinaphone, Mobiphone)
6. `Data Plan` → `data_plan`
7. `Monthly Cost` → `monthly_cost` (number)
8. `Status` → `status` (dropdown: ACTIVE, INACTIVE, EXPIRED)
9. `Allocated Date` → `allocated_date` (YYYY-MM-DD)
10. `Expiry Date` → `expiry_date` (YYYY-MM-DD)
11. `Notes` → `notes`

#### Sheet: "Email Accounts Import Template"
```
| Employee ID | Employee Name | Department | Email Address | Password | Recovery Email | Registered Phone | Status | Allocated Date | Notes |
```

**Columns (9 cột):**
- Focus on email-specific fields

#### Sheet: "Software Licenses Import Template"
```
| Employee ID | Employee Name | Department | Software Name | License Key | License Type | Version | Status | Allocated Date | Expiry Date | Notes |
```

**Columns (11 cột):**
- Focus on software license fields

---

## 3. CONTRACTS Table

### Cấu trúc hiện tại (Good ✅)
```sql
contracts (
  -- Core info
  contract_number VARCHAR UNIQUE NOT NULL,  -- CON-001, DOMAIN-001
  contract_title TEXT NOT NULL,             -- Google Workspace Subscription
  contract_type VARCHAR NOT NULL,           -- SERVICE, DOMAIN, HOSTING
  counterparty_name TEXT NOT NULL,          -- Google, Mắt Bão

  -- Financial
  contract_value NUMERIC,
  currency VARCHAR DEFAULT 'VND',
  payment_schedule VARCHAR,                 -- MONTHLY, YEARLY

  -- Dates
  start_date DATE,
  end_date DATE,
  auto_renewal BOOLEAN DEFAULT false,
  renewal_notice_days INT DEFAULT 30,

  -- Access (for software/hosting)
  admin_url TEXT,
  admin_username TEXT,
  admin_password TEXT,

  -- Domain specific
  dns_config TEXT,
  nameservers ARRAY,
  ip_addresses ARRAY,

  -- Status
  status VARCHAR DEFAULT 'ACTIVE',          -- ACTIVE, EXPIRED, CANCELLED
  days_until_expiry INT,
  alert_status VARCHAR,                     -- NONE, WARNING, CRITICAL

  -- Department
  department VARCHAR NOT NULL,

  -- Other
  notes TEXT,
  attachment_urls ARRAY
)
```

### Google Sheet Template cho Contracts

#### Sheet: "Software Subscriptions Import Template"
```
| Contract Number | Contract Title | Contract Type | Vendor | Monthly/Annual Cost | Currency | Start Date | End Date | Auto Renewal | Admin URL | Admin Username | Admin Password | Status | Department | Notes |
|-----------------|----------------|---------------|--------|---------------------|----------|------------|----------|--------------|-----------|----------------|----------------|--------|------------|-------|
| SW-001 | Google Workspace | SOFTWARE_SUBSCRIPTION | Google | 1200000 | VND | 2024-01-01 | 2025-12-31 | YES | admin.google.com | admin@company.com | *** | ACTIVE | IT | 12 users |
```

**Columns (14 cột):**
1. `Contract Number` → `contract_number` (auto-generate)
2. `Contract Title` → `contract_title` (required)
3. `Contract Type` → `contract_type` (dropdown: SOFTWARE_SUBSCRIPTION, SERVICE, DOMAIN, HOSTING)
4. `Vendor` → `counterparty_name` (required)
5. `Contract Value` → `contract_value` (number)
6. `Currency` → `currency` (VND, USD)
7. `Start Date` → `start_date` (YYYY-MM-DD)
8. `End Date` → `end_date` (YYYY-MM-DD, required)
9. `Auto Renewal` → `auto_renewal` (YES/NO)
10. `Admin URL` → `admin_url`
11. `Admin Username` → `admin_username`
12. `Admin Password` → `admin_password`
13. `Status` → `status` (ACTIVE, EXPIRED)
14. `Department` → `department`
15. `Notes` → `notes`

#### Sheet: "Domains Import Template"
```
| Contract Number | Domain Name | Registrar | Start Date | End Date | Renewal Cost | Auto Renewal | DNS Servers | IP Addresses | Admin URL | Admin Username | Status | Notes |
```

**Columns (12 cột):**
- Focus on domain-specific fields

---

## 4. NETWORK_DEVICES Table

### Cấu trúc hiện tại (Good ✅)
```sql
network_devices (
  -- Location & Network
  location TEXT NOT NULL,                   -- Văn phòng, Kho
  ip_address TEXT NOT NULL,                 -- 192.168.11.1
  subnet_mask TEXT,
  gateway TEXT,
  dns_servers ARRAY,

  -- Admin access
  admin_url TEXT,
  admin_username TEXT NOT NULL,
  admin_password TEXT NOT NULL,
  admin_port INT DEFAULT 80,

  -- WiFi config
  wifi_name TEXT NOT NULL,                  -- Company WiFi
  wifi_password TEXT NOT NULL,
  wifi_ssid TEXT,
  wifi_channel INT,
  wifi_band VARCHAR,                        -- 2.4GHz, 5GHz
  wifi_security VARCHAR,                    -- WPA2, WPA3

  -- ISP info
  isp_provider TEXT NOT NULL,               -- FPT, VNPT
  service_package TEXT,
  bandwidth_download VARCHAR,
  bandwidth_upload VARCHAR,

  -- Device info
  device_type VARCHAR DEFAULT 'ROUTER',     -- ROUTER, SWITCH, MODEM
  device_model TEXT,
  manufacturer TEXT,
  serial_number TEXT,

  -- Status
  status VARCHAR DEFAULT 'ACTIVE',

  -- Costs
  monthly_cost NUMERIC,
  annual_cost NUMERIC,

  -- Maintenance
  last_maintenance_date DATE,
  next_maintenance_date DATE,

  -- Other
  notes TEXT
)
```

### Google Sheet Template cho Network Devices

#### Sheet: "Network Devices Import Template"
```
| Location | Device Type | IP Address | Subnet Mask | Gateway | Admin Username | Admin Password | WiFi Name | WiFi Password | ISP Provider | Service Package | Bandwidth | Status | Notes |
|----------|-------------|------------|-------------|---------|----------------|----------------|-----------|---------------|--------------|-----------------|-----------|--------|-------|
| Văn phòng | ROUTER | 192.168.11.1 | 255.255.255.0 | 192.168.11.1 | admin | Admin@123 | Company WiFi | wifi@2024 | FPT | Business 100Mbps | 100/100 | ACTIVE | |
```

**Columns (13 cột):**
1. `Location` → `location` (required)
2. `Device Type` → `device_type` (ROUTER, SWITCH, MODEM)
3. `IP Address` → `ip_address` (required)
4. `Subnet Mask` → `subnet_mask`
5. `Gateway` → `gateway`
6. `Admin Username` → `admin_username` (required)
7. `Admin Password` → `admin_password` (required)
8. `WiFi Name` → `wifi_name` (required)
9. `WiFi Password` → `wifi_password` (required)
10. `ISP Provider` → `isp_provider` (required)
11. `Service Package` → `service_package`
12. `Bandwidth` → bandwidth (100/100 Mbps)
13. `Status` → `status`
14. `Notes` → `notes`

---

## 5. Đề xuất cải thiện cấu trúc table

### 5.1. KHÔNG cần thay đổi ✅

Cấu trúc hiện tại đã tốt:
- ✅ Đầy đủ fields cho mỗi use case
- ✅ Enums/constraints rõ ràng
- ✅ Support multiple asset types trong 1 table
- ✅ Có fields cho maintenance, warranty, costs
- ✅ Có history tracking (asset_history table riêng)

### 5.2. Một số lưu ý nhỏ (Optional)

#### A. Thêm validation functions
```sql
-- Function kiểm tra định dạng phone number
CREATE OR REPLACE FUNCTION is_valid_phone(phone TEXT)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN phone ~ '^[0-9]{10,11}$';
END;
$$ LANGUAGE plpgsql;

-- Function kiểm tra định dạng IP address
CREATE OR REPLACE FUNCTION is_valid_ip(ip TEXT)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN ip ~ '^(\d{1,3}\.){3}\d{1,3}$';
END;
$$ LANGUAGE plpgsql;
```

#### B. Thêm indexes cho search performance
```sql
-- Already have unique indexes on:
-- - asset_code
-- - contract_number

-- Recommend adding:
CREATE INDEX idx_basic_assets_department ON basic_assets(department);
CREATE INDEX idx_basic_assets_assigned_to ON basic_assets(assigned_to);
CREATE INDEX idx_basic_assets_category ON basic_assets(category);
CREATE INDEX idx_contracts_end_date ON contracts(end_date);
CREATE INDEX idx_user_resources_employee_id ON user_resources(employee_id);
```

#### C. Thêm computed columns (Optional)
```sql
-- Đã có: days_until_expiry (contracts)
-- Có thể thêm:
ALTER TABLE basic_assets ADD COLUMN age_in_months INT GENERATED ALWAYS AS (
  EXTRACT(MONTH FROM AGE(CURRENT_DATE, purchase_date))
) STORED;
```

---

## 6. Chức năng Import/Export trên UI

### 6.1. Assets Manager Screen

**Export Template:**
```typescript
function exportAssetsTemplate(category: 'LAPTOP' | 'MOBILE' | 'PRINTER') {
  const columns = getColumnsForCategory(category)
  const csvHeader = columns.join(',')
  const csvContent = `${csvHeader}\n`

  downloadCSV(`${category}_import_template.csv`, csvContent)
}
```

**Import Data:**
```typescript
function importAssets(file: File, category: string) {
  // 1. Parse CSV
  const data = parseCSV(file)

  // 2. Validate columns
  validateColumns(data, requiredColumns[category])

  // 3. Validate data
  const errors = validateData(data)
  if (errors.length > 0) {
    showErrors(errors)
    return
  }

  // 4. Transform to DB format
  const records = data.map(row => ({
    asset_code: row['Asset Code'] || generateAssetCode(),
    asset_name: row['Asset Name'],
    category: category,
    department: row['Department'],
    // ... map all fields
  }))

  // 5. Bulk insert
  await supabase.from('basic_assets').insert(records)

  // 6. Show success
  showToast(`Imported ${records.length} ${category}s successfully`)
}
```

### 6.2. Resources Manager Screen

Same pattern cho SIMs, Email accounts, Software licenses

### 6.3. Contracts Manager Screen

Same pattern cho Software subscriptions, Domains

### 6.4. Network Devices Manager Screen

Same pattern cho Routers, Modems

---

## 7. Google Sheet Standardization

### Tạo Google Sheet mới với tabs:

1. **"README"** - Instructions
2. **"Laptops_Template"** - 16 columns
3. **"Mobiles_Template"** - 13 columns
4. **"Printers_Template"** - 11 columns
5. **"SIMCards_Template"** - 11 columns
6. **"EmailAccounts_Template"** - 9 columns
7. **"SoftwareLicenses_Template"** - 11 columns
8. **"Contracts_Software_Template"** - 15 columns
9. **"Contracts_Domains_Template"** - 12 columns
10. **"NetworkDevices_Template"** - 14 columns

Mỗi template có:
- Row 1: Column headers (English names matching DB fields)
- Row 2: Data types & format hints
- Row 3: Example data
- Row 4+: Empty rows for data entry

### Data Validation Rules:
- Dropdown lists cho: Status, Condition, Department, Category
- Date format: YYYY-MM-DD
- Number format: No commas, decimals ok
- Required fields: Highlighted in yellow

---

## 8. Next Steps

### Phase 1: UI Implementation ⏳
1. Tạo Import/Export buttons trên mỗi màn hình manager
2. Implement CSV parser với validation
3. Implement bulk insert logic
4. Add error handling & user feedback

### Phase 2: Google Sheet ⏳
1. Tạo Google Sheet template với 10 tabs
2. Add data validation rules
3. Add example data
4. Share link với team

### Phase 3: Testing ⏳
1. Test import với sample data
2. Test validation rules
3. Test error cases
4. User acceptance testing

---

**Kết luận:**
- ✅ Cấu trúc table hiện tại đã tốt, không cần thay đổi lớn
- ✅ Google Sheet templates cần standardize theo columns của DB
- ✅ Import/Export function cần implement trên từng màn hình UI
- ✅ Focus vào validation & user experience
