# 📊 Complete Excel-to-Database Column Mapping Analysis

**Generated:** 2025-10-01
**Analyst Role:** Business Analyst
**Purpose:** Comprehensive mapping cho 15 sheets với future-proofing recommendations

---

## 📑 Table of Contents

- [CONTRACTS (4 sheets)](#contracts-4-sheets)
- [BASIC_ASSETS (8 sheets)](#basic_assets-8-sheets)
- [USER_RESOURCES (3 sheets)](#user_resources-3-sheets)
- [Missing Database Columns](#missing-database-columns)
- [Data Quality Issues](#data-quality-issues)
- [Future Recommendations](#future-recommendations)

---

## CONTRACTS (4 sheets)

### Sheet 01: Internet, vien thong → `contracts`

**Excel Structure:**
```
Row 1: Empty (title row)
Row 2: Headers
Row 3+: Data
```

**Excel Columns (0-indexed):**
- Col 0: Location (Văn phòng)
- Col 1: IP Address
- Col 2: Username Admin
- Col 3: Pass Admin
- Col 4: Wifi SSID
- Col 5: Pass Wifi
- Col 6: Nhà mạng (Provider) ⚠️ REQUIRED
- Col 7: Gói cước (Package/Payment Terms)
- Col 8: Ghi chú (Notes)
- Col 9-11: Extra info (Vigor router, URLs)

**Database Mapping:**
| DB Field | Excel Column | Transform | Notes |
|----------|--------------|-----------|-------|
| contract_number | - | Generate: NET-{timestamp}-{random} | Auto-generated |
| contract_title | 0, 6 | Concat: "{location} - {provider}" | Generated from data |
| counterparty_name | 6 | Required | Provider name |
| location | 0 | - | Office location |
| department | - | Default: 'IT' | Fixed value |
| contract_type | - | Default: 'SERVICE' | Fixed value |
| status | - | Default: 'ACTIVE' | Fixed value |
| payment_terms | 7 | - | Package info |
| notes | 8 | - | Additional notes |
| admin_username | 2 | - | ⚠️ Store as-is for now |
| admin_password | 3 | - | ⚠️ **MUST ENCRYPT** via app |
| ip_addresses | 1 | Array: [col1] | Store as TEXT[] |

**Missing in Database (recommend add):**
- `wifi_ssid` TEXT - Column 4
- `wifi_password` TEXT (encrypted) - Column 5
- `router_model` TEXT - From notes (Col 9-11)
- `router_admin_url` TEXT - From notes

**Row Validator:**
```javascript
return row[6] && row[6] !== 'Nhà mạng'; // Skip header and empty provider
```

**Data Quality Issues:**
- ⚠️ Passwords stored in plain text in Excel
- ℹ️ Some rows have extra columns for router info (inconsistent structure)
- ⚠️ No end_date provided (contracts never expire?)

---

### Sheet 02: Email Tflexvn → `contracts`

**Excel Structure:**
```
Row 1: Title
Row 2: Header in Vietnamese
Row 3+: Data
```

**Excel Columns:**
- Col 0: No (STT)
- Col 1: Department (Phòng ban)
- Col 2: Current User (includes multi-line contact info)
- Col 3: Email address ⚠️ REQUIRED
- Col 4: Mật khẩu mặc định (Password)
- Col 5: Sdt đăng ký (Phone registered)
- Col 6: Email khôi phục (Recovery email)
- Col 7: Ghi chú (Notes - has expiry date!)

**Database Mapping:**
| DB Field | Excel Column | Transform | Notes |
|----------|--------------|-----------|-------|
| contract_number | - | Generate: EMAIL-{timestamp}-{index} | |
| contract_title | 3 | Use email as title | |
| counterparty_name | - | Default: 'Email Provider' | |
| department | 1 | - | |
| contract_type | - | Default: 'SERVICE' | |
| status | - | Default: 'ACTIVE' | |
| notes | 2, 5, 6, 7 | Concat all | Include user, phone, recovery email |
| admin_password | 4 | - | ⚠️ **ENCRYPT** |
| end_date | 7 | Parse date from notes | Format: DD/MM/YYYY |

**Missing in Database:**
- `assigned_user` TEXT - Column 2 (who uses this email)
- `recovery_email` TEXT - Column 6
- `registered_phone` TEXT - Column 5

**Row Validator:**
```javascript
return row[3] && row[3].includes('@'); // Valid email required
```

**Data Quality Issues:**
- ⚠️ Multi-line data in "Current User" column (hard to parse)
- ⚠️ Expiry date buried in notes column (should be separate)
- ℹ️ No clear contract provider (just generic "Email Provider")

---

### Sheet 05: Website Domain → `contracts`

**Excel Structure:**
```
Row 1: Header
Row 2+: Data
```

**Excel Columns:**
- Col 0: STT (No)
- Col 1: Nội dung (Domain/Content) ⚠️ REQUIRED
- Col 2: Nhà cung cấp (Provider)
- Col 3: Thời hạn (Expiry date)
- Col 4: Trạng thái (Status)
- Col 5: Note (IPs, URLs)

**Database Mapping:**
| DB Field | Excel Column | Transform | Notes |
|----------|--------------|-----------|-------|
| contract_number | - | Generate: WEB-{timestamp}-{random} | |
| contract_title | 1 | Truncate 100 chars | Domain name |
| counterparty_name | 2 | - | Provider |
| contract_type | - | Default: 'DOMAIN' | |
| department | - | Default: 'IT' | |
| status | 4 | Map to enum | Need mapping |
| end_date | 3 | Parse date | Format: DD/MM/YYYY |
| notes | 5 | - | IPs and URLs |
| ip_addresses | 5 | Extract IPs | Parse from notes |

**Missing in Database:**
- `dns_servers` TEXT[] - From notes
- `nameservers` TEXT[] - From notes

**Row Validator:**
```javascript
return row[1] && row[1] !== 'Nội dung'; // Skip header
```

**Data Quality Issues:**
- ⚠️ IPs mixed with URLs in notes (need parsing)
- ⚠️ Status values not standardized (free text)
- ℹ️ Some domains have multiple IPs

---

### Sheet 06: Misa Amis → `contracts`

**Excel Structure:**
```
Row 1-2: Headers with metadata
Row 3: Column headers
Row 4+: Data
```

**Excel Columns:**
- Col 0: Stt
- Col 1: Phòng ban (Department)
- Col 2: Họ và tên (Full name)
- Col 3: Email TK (Account email) ⚠️ REQUIRED
- Col 4: Password
- Col 5-8: Module permissions (online counts)
- Col 9: Ghi chú (Notes)

**Database Mapping:**
| DB Field | Excel Column | Transform | Notes |
|----------|--------------|-----------|-------|
| contract_number | - | Generate: MISA-{timestamp}-{index} | |
| contract_title | 2 | "Misa Amis - {name}" | |
| counterparty_name | - | Default: 'MISA' | |
| department | 1 | - | |
| contract_type | - | Default: 'SERVICE' | |
| status | - | Default: 'ACTIVE' | |
| notes | 1, 2, 3 | Concat: "Dept: {}, User: {}, Email: {}" | |
| admin_password | 4 | - | ⚠️ **ENCRYPT** |

**Missing in Database (recommend add to contracts or separate table):**
- `module_permissions` JSONB - Cols 5-8 (which modules user can access)
- `concurrent_users_limit` INTEGER - From header row

**Row Validator:**
```javascript
return row[3] && row[3] !== 'Email' && row[3].includes('@'); // Valid email
```

**Data Quality Issues:**
- ℹ️ This is really USER-level data, not contract-level
- 💡 **RECOMMENDATION:** Consider separate table `misa_user_permissions`
- ⚠️ Module permissions in separate columns (hard to query)

---

## BASIC_ASSETS (8 sheets)

### Sheet 03: Server → `basic_assets`

**Excel Structure:**
```
Row 1: Google Drive link
Row 2+: Data (no clear header!)
```

**Excel Columns:**
- Col 0: Server name/description
- Col 1: Username
- Col 2: Password/ID format
- Col 3: Notes (purpose)

**Database Mapping:**
| DB Field | Excel Column | Transform | Notes |
|----------|--------------|-----------|-------|
| asset_code | - | Generate: SRV-{timestamp}-{random} | |
| asset_name | 0 | - | Server name |
| category | - | Default: 'SERVER' | |
| department | - | Default: 'IT' | |
| status | - | Default: 'ACTIVE' | |
| admin_username | 1 | - | |
| admin_password | 2 | Parse | ⚠️ **ENCRYPT**, format varies |
| notes | 3 | - | Purpose |

**Missing in Database:**
- All good! Server table has needed fields

**Row Validator:**
```javascript
return row[0] && !row[0].includes('http'); // Skip header row with URL
```

**Data Quality Issues:**
- 🚨 **CRITICAL:** No header row! Hard to parse
- ⚠️ Password format inconsistent: "ID - pass" or just password
- ℹ️ Very minimal data (only 2-3 servers)

---

### Sheet 04: Tài sản số (DIGITAL_ASSET) → `basic_assets`

**Excel Structure:**
```
Row 1-2: Headers
Row 3: Column headers
Row 4+: Data
```

**Excel Columns:**
- Col 0: No
- Col 1: Company
- Col 2: Description
- Col 3: Account (username)
- Col 4: Status
- Col 5: Notes

**Database Mapping:**
| DB Field | Excel Column | Transform | Notes |
|----------|--------------|-----------|-------|
| asset_code | - | Generate: DIG-{timestamp}-{random} | |
| asset_name | 1, 2 | Concat: "{company} - {description}" | |
| category | - | Default: 'DIGITAL_ASSET' | |
| department | - | Default: 'IT' | |
| status | 4 | Map to enum | |
| admin_username | 3 | - | Account name |
| description | 2 | - | |
| supplier | 1 | - | Company providing service |
| notes | 5 | - | |

**Row Validator:**
```javascript
return row[1] && row[1] !== 'Company'; // Skip header
```

**Data Quality Issues:**
- ⚠️ "Account" could be username or account number (ambiguous)
- ℹ️ Status field not standardized

---

### Sheet 08: Email KTT → `user_resources`

**Note:** This is actually USER resources, not assets!

**Excel Columns:**
- Col 0: No
- Col 1: Department
- Col 2: Current User
- Col 3: Email address ⚠️ REQUIRED
- Col 4: Mật khẩu mặc định (Password)
- Col 5: Sdt đăng ký (Phone)
- Col 6: Email khôi phục (Recovery email)
- Col 7: Ghi chú (Notes)

**Database Mapping (user_resources table):**
| DB Field | Excel Column | Transform | Notes |
|----------|--------------|-----------|-------|
| resource_id | - | Generate: EMAIL-{timestamp}-{index} | |
| resource_type | - | Default: 'EMAIL_ACCOUNT' | |
| resource_name | 3 | Email as name | |
| employee_name | 2 | - | |
| department | 1 | - | |
| username | 3 | - | Email address |
| password | 4 | - | ⚠️ **ENCRYPT** |
| status | - | Default: 'ACTIVE' | |
| notes | 5, 6, 7 | Concat | Phone, recovery, notes |

**Missing in user_resources:**
- `recovery_email` TEXT
- `registered_phone` TEXT

**Row Validator:**
```javascript
return row[3] && row[3] !== 'Email address' && row[3].includes('@');
```

---

### Sheet 09: Laptops, PC (COMPUTER) → `basic_assets`

**Excel Columns:**
- Col 0: No
- Col 1: Department
- Col 2: Current user
- Col 3: Item name ⚠️ REQUIRED
- Col 4: Specifications
- Col 5: Status
- Col 6: Notes

**Database Mapping:**
| DB Field | Excel Column | Transform | Notes |
|----------|--------------|-----------|-------|
| asset_code | - | Generate: PC-{timestamp}-{random} | |
| asset_name | 3 | - | |
| category | - | Default: 'COMPUTER' | |
| department | 1 | - | |
| assigned_to | 2 | - | Current user |
| status | 5 | Map to enum | |
| notes | 4, 6 | Concat specs + notes | |

**Missing in Database (recommend add):**
- Parse specifications into: `cpu`, `ram`, `storage`, `os` from Col 4

**Row Validator:**
```javascript
return row[3] && row[3] !== 'Item name';
```

**Data Quality Issues:**
- ℹ️ Specifications as free text (should parse: "Intel i5, 8GB RAM, 256GB SSD")
- ⚠️ No serial numbers!

---

### Sheet 10: Mobiles → `basic_assets`

**Excel Columns:**
- Col 0: No
- Col 1: Department
- Col 2: Current user
- Col 3: Item name (model)
- Col 4: Specifications
- Col 5: Màu sắc (Color)
- Col 6: Status
- Col 7: Notes

**Database Mapping:**
| DB Field | Excel Column | Transform | Notes |
|----------|--------------|-----------|-------|
| asset_code | - | Generate: MOB-{timestamp}-{random} | |
| asset_name | 3 | - | Model name |
| category | - | Default: 'MOBILE' | |
| department | 1 | - | |
| assigned_to | 2 | - | |
| model | 3 | - | |
| status | 6 | Map | |
| notes | 4, 5, 7 | Concat specs, color, notes | |

**Missing in Database:**
- `color` TEXT - Col 5
- `imei` TEXT - Should be captured!
- `phone_number` TEXT - Should be linked!

**Row Validator:**
```javascript
return row[3] && row[3] !== 'Item name';
```

**Data Quality Issues:**
- 🚨 **CRITICAL:** No IMEI numbers (required for asset tracking!)
- ⚠️ No phone numbers (mobiles should have SIM cards)
- 💡 **RECOMMENDATION:** Link to sheet 11 (SIMs)

---

### Sheet 11: SIMs → `user_resources`

**Excel Columns:**
- Col 0: Stt
- Col 1: Phòng ban (Department)
- Col 2: Người sử dụng hiện tại (Current user)
- Col 3: Số thuê bao (Phone number) ⚠️ REQUIRED
- Col 4: Loại thuê bao (Subscription type)
- Col 5: Nhà mạng (Carrier)
- Col 6: Gói cước tháng (Monthly package)
- Col 7: Ghi chú (Notes)

**Database Mapping:**
| DB Field | Excel Column | Transform | Notes |
|----------|--------------|-----------|-------|
| resource_id | - | Generate: SIM-{timestamp}-{index} | |
| resource_type | - | Default: 'SIM_CARD' | |
| resource_name | 3 | "SIM - {phone}" | |
| employee_name | 2 | - | |
| department | 1 | - | |
| phone_number | 3 | - | ⚠️ Format validation |
| carrier | 5 | - | Viettel, Vinaphone, etc |
| data_plan | 6 | - | Monthly package |
| status | - | Default: 'ACTIVE' | |
| notes | 4, 7 | Concat type + notes | |

**Missing in Database:**
- `subscription_type` TEXT - Col 4 (prepaid/postpaid)

**Row Validator:**
```javascript
return row[3] && row[3] !== 'Số thuê bao' && /^[0-9]{9,11}$/.test(row[3]);
```

**Data Quality Issues:**
- ⚠️ Phone format inconsistent (with/without country code)
- ℹ️ No link to mobile device (should reference sheet 10)

---

### Sheet 12: Thiết bị phòng họp (MEETING_EQUIPMENT) → `basic_assets`

**Excel Columns:**
- Col 0: No
- Col 1: Department (always "Phòng họp")
- Col 2: Item name ⚠️ REQUIRED
- Col 3: Specifications
- Col 4: Status
- Col 5: Notes

**Database Mapping:**
| DB Field | Excel Column | Transform | Notes |
|----------|--------------|-----------|-------|
| asset_code | - | Generate: MTG-{timestamp}-{random} | |
| asset_name | 2 | - | |
| category | - | Default: 'MEETING_EQUIPMENT' | |
| department | 1 | Default: 'IT' or parse | |
| status | 4 | Map | |
| model | 3 | Extract brand/model | |
| notes | 3, 5 | Concat specs + notes | |
| location | - | Default: 'Meeting Room' | Should add! |

**Missing in Database:**
- `location` should be explicit (which meeting room?)

**Row Validator:**
```javascript
return row[2] && row[2] !== 'Item name';
```

---

### Sheet 13: Printers → `basic_assets`

**Excel Columns:**
- Col 0: No
- Col 1: Department
- Col 2: Current user
- Col 3: Item name ⚠️ REQUIRED
- Col 4: Specifications
- Col 5: Status
- Col 6: Notes

**Database Mapping:**
| DB Field | Excel Column | Transform | Notes |
|----------|--------------|-----------|-------|
| asset_code | - | Generate: PRT-{timestamp}-{random} | |
| asset_name | 3 | - | |
| category | - | Default: 'PRINTER' | |
| department | 1 | - | |
| assigned_to | 2 | - | |
| model | 4 | Parse | Extract brand/model |
| status | 5 | Map | |
| notes | 6 | - | |

**Missing in Database:**
- `ip_address` TEXT - Printers usually have IPs!
- `serial_number` TEXT - Important for support

**Row Validator:**
```javascript
return row[3] && row[3] !== 'Item name';
```

**Data Quality Issues:**
- ⚠️ No IP addresses (printers should be network connected)
- ⚠️ No serial numbers

---

### Sheet 14: Camera → `basic_assets`

**Excel Columns:**
- Col 0: No
- Col 1: Department
- Col 2: Item name
- Col 3: Specifications (includes login credentials!)
- Col 4: Status
- Col 5: Notes

**Database Mapping:**
| DB Field | Excel Column | Transform | Notes |
|----------|--------------|-----------|-------|
| asset_code | - | Generate: CAM-{timestamp}-{random} | |
| asset_name | 2 | - | |
| category | - | Default: 'CAMERA' | |
| department | 1 | Default: 'IT' | |
| status | 4 | Map | |
| admin_username | 3 | Parse from specs | Extract email/username |
| admin_password | 3 | Parse from specs | ⚠️ **ENCRYPT** |
| notes | 5 | - | |

**Missing in Database:**
- `app_name` TEXT - "Hik connect app"
- `rtsp_url` TEXT - For streaming

**Row Validator:**
```javascript
return row[2] && row[2] !== 'Item name';
```

**Data Quality Issues:**
- ⚠️ Credentials mixed with specifications (hard to parse)
- ℹ️ Camera app login should be separate field

---

### Sheet 15: Ấn Mua thiết bị (OTHER) → `basic_assets`

**Excel Columns:**
- Col 0: STT
- Col 1: Sản phẩm (Product) ⚠️ REQUIRED
- Col 2: SL (Quantity)
- Col 3: Cấp (Assigned to count)
- Col 4: (Assigned person names)
- Col 5: (Date)
- Col 6: (Notes)
- Col 7: (Supplier)

**Database Mapping:**
| DB Field | Excel Column | Transform | Notes |
|----------|--------------|-----------|-------|
| asset_code | - | Generate: OTH-{timestamp}-{random} | |
| asset_name | 1 | - | |
| category | - | Default: 'OTHER' | |
| department | - | Default: 'IT' | |
| assigned_to | 4 | - | |
| quantity | 2 | Parse int | **Multiple items!** |
| supplier | 7 | - | |
| purchase_date | 5 | Parse date | |
| notes | 6 | - | |
| status | - | Derive from assigned | If assigned → ACTIVE |

**Missing in Database:**
- **CRITICAL:** Database assumes 1 asset = 1 record
- This sheet has **MULTIPLE QUANTITIES** per row!

**Row Validator:**
```javascript
return row[1] && row[1] !== 'Sản phẩm';
```

**Data Quality Issues:**
- 🚨 **CRITICAL:** Quantity column means we need to split rows!
- 💡 **SOLUTION:** Insert {quantity} separate records with unique asset_codes
- ⚠️ Assigned person names in one column (multiple people)

---

### Sheet 07: Workspace → `user_resources`

**Excel Columns:**
- Col 0: No
- Col 1: Department
- Col 2: Current User
- Col 3: Email address ⚠️ REQUIRED
- Col 4: Password
- Col 5: Drive Storage
- Col 6: Notes (includes renewal date!)

**Database Mapping:**
| DB Field | Excel Column | Transform | Notes |
|----------|--------------|-----------|-------|
| resource_id | - | Generate: WS-{timestamp}-{index} | |
| resource_type | - | Default: 'CLOUD_SERVICE' | |
| resource_name | 3 | "Google Workspace - {email}" | |
| employee_name | 2 | - | |
| department | 1 | - | |
| username | 3 | - | |
| password | 4 | - | ⚠️ **ENCRYPT** |
| status | - | Default: 'ACTIVE' | |
| expiry_date | 6 | Parse from notes | Format: DD/MM/YYYY |
| notes | 5, 6 | Concat storage + notes | |

**Missing in Database:**
- `storage_limit` TEXT - Col 5 (30GB/user)
- `supplier` TEXT - From notes (Clever Group)

**Row Validator:**
```javascript
return row[3] && row[3].includes('@');
```

**Data Quality Issues:**
- ⚠️ Renewal date buried in notes (should be separate)
- ℹ️ Storage info as text (should parse: "30GB")

---

## Missing Database Columns Summary

### `contracts` table - Additions needed:

```sql
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS wifi_ssid TEXT;
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS wifi_password TEXT; -- encrypted
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS router_model TEXT;
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS router_admin_url TEXT;
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS assigned_user TEXT; -- For email accounts
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS recovery_email TEXT;
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS registered_phone TEXT;
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS dns_servers TEXT[];
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS module_permissions JSONB; -- For MISA
```

### `basic_assets` table - Additions needed:

```sql
ALTER TABLE basic_assets ADD COLUMN IF NOT EXISTS color TEXT; -- For mobiles
ALTER TABLE basic_assets ADD COLUMN IF NOT EXISTS quantity INTEGER DEFAULT 1; -- For bulk items
ALTER TABLE basic_assets ADD COLUMN IF NOT EXISTS app_name TEXT; -- For camera apps
ALTER TABLE basic_assets ADD COLUMN IF NOT EXISTS rtsp_url TEXT; -- For cameras
```

### `user_resources` table - Additions needed:

```sql
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS recovery_email TEXT;
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS registered_phone TEXT;
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS subscription_type TEXT; -- For SIMs
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS storage_limit TEXT; -- For cloud services
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS supplier TEXT; -- Service provider
```

---

## Data Quality Issues (Summary)

### 🚨 CRITICAL Issues

1. **Sheet 15 (Ấn Mua):** Quantity column means multiple assets per row
   - **Impact:** Cannot import directly
   - **Solution:** Split rows by quantity before import

2. **Sheet 10 (Mobiles):** No IMEI numbers captured
   - **Impact:** Cannot track stolen/lost devices
   - **Solution:** Add IMEI field and enforce capture

3. **Sheet 03 (Server):** No header row
   - **Impact:** Hard to parse programmatically
   - **Solution:** Manual column mapping or update Excel

### ⚠️ HIGH Priority

4. **Passwords everywhere:** Plain text in Excel
   - **Impact:** Security risk
   - **Solution:** Encrypt during import, mark Excel as confidential

5. **Dates buried in notes:** No standardized date columns
   - **Impact:** Cannot query/alert on expiry
   - **Solution:** Extract dates during import, add to proper fields

6. **No serial numbers:** For printers, computers
   - **Impact:** Cannot track warranty/support
   - **Solution:** Enforce serial number capture going forward

### ℹ️ MEDIUM Priority

7. **Status values inconsistent:** Free text vs enums
   - **Impact:** Cannot filter reliably
   - **Solution:** Map to standard enum values

8. **Specifications as text:** Hard to query/compare
   - **Impact:** Cannot search "all computers with 16GB RAM"
   - **Solution:** Parse into structured fields (cpu, ram, etc)

---

## Future Recommendations

### 1. Relationship Tracking

**Problem:** Mobiles and SIMs are separate but should be linked

**Solution:** Add relationship table:
```sql
CREATE TABLE asset_relationships (
  id UUID PRIMARY KEY,
  parent_asset_id UUID REFERENCES basic_assets(id),
  child_resource_id UUID REFERENCES user_resources(id),
  relationship_type VARCHAR(50), -- 'MOBILE_HAS_SIM', 'COMPUTER_HAS_LICENSE'
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW()
);
```

### 2. Asset Lifecycle Events

**Problem:** No history of asset changes (who used laptop before?)

**Solution:** Add audit table:
```sql
CREATE TABLE asset_history (
  id UUID PRIMARY KEY,
  asset_id UUID REFERENCES basic_assets(id),
  event_type VARCHAR(50), -- 'ASSIGNED', 'RETURNED', 'TRANSFERRED', 'REPAIRED'
  from_user TEXT,
  to_user TEXT,
  event_date DATE,
  notes TEXT,
  created_by UUID REFERENCES auth.users(id)
);
```

### 3. Bulk Import Support

**Problem:** Sheet 15 has quantity column (1 row = N assets)

**Solution:** Import preprocessing:
```typescript
if (row.quantity > 1) {
  for (let i = 0; i < row.quantity; i++) {
    insertRow({
      ...row,
      asset_code: `${prefix}-${timestamp}-${i}`,
      notes: `${row.notes} (${i+1}/${row.quantity})`
    });
  }
}
```

### 4. Excel Template Updates

**Recommendations for future Excel updates:**
- ✅ Add header row to ALL sheets (especially Server)
- ✅ Separate credentials columns (don't mix with specs)
- ✅ Add dedicated date columns (don't bury in notes)
- ✅ Add serial number columns for all hardware
- ✅ Standardize status values (dropdown list)
- ✅ Add IMEI column for mobiles
- ✅ Add IP address column for network devices

---

## Next Steps

1. **Create migration SQL** for missing columns → `DATABASE_ENHANCEMENTS.sql`
2. **Generate import configs** for all 15 sheets → `IMPORT_CONFIGS_COMPLETE.json`
3. **Implement special handlers:**
   - Quantity splitter for Sheet 15
   - Password encryption for all sheets
   - Date parser for notes columns
4. **Add data validators:**
   - Email format validation
   - Phone number format (Vietnam: 10-11 digits)
   - IP address format
   - Enum value mapping
5. **Test import** with updated configs
6. **Document cleanup process** for future Excel updates

---

**Analysis Complete!** ✅

Next: Generate implementation files (SQL migrations, JSON configs, import engine updates)
