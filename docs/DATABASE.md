# Database Documentation

**Tài liệu toàn diện về Database Schema, Import/Export, Migration, và 16 CSV Templates**

## 📑 Table of Contents

1. [Schema Overview](#schema-overview)
2. [3 Main Tables](#3-main-tables)
3. [16 CSV Templates Mapping](#16-csv-templates-mapping)
4. [Import/Export System](#import-export-system)
5. [Migration Guide](#migration-guide)
6. [Data Classification](#data-classification)

---

## Schema Overview

### Database Structure: 5 tables → 3 tables ✅

**BEFORE Migration:**
- ❌ `assets` (duplicate)
- ❌ `basic_assets`
- ❌ `network_devices`
- ✅ `user_resources`
- ✅ `contracts`

**AFTER Migration:**
- ✅ `basic_assets` (consolidated - all physical assets)
- ✅ `user_resources` (user-assigned resources)
- ✅ `contracts` (service contracts)

### Migration Status
✅ Completed: `network_devices` + `assets` merged → `basic_assets`
📦 Backups: `network_devices_backup_20251004`, `assets_backup_20251004`

---

## 3 Main Tables

### 1. **basic_assets** - Tài sản vật chất

**Categories (8 types):**
- `COMPUTER` - Laptops, PCs
- `MOBILE` - Smartphones
- `PRINTER` - Printers
- `SERVER` - Servers
- `CAMERA` - Camera systems
- `MEETING_EQUIPMENT` - Meeting room equipment
- `NETWORK_DEVICE` - Routers, Switches, APs (merged from network_devices)
- `OTHER` - Purchase plans, misc

**Key Fields:**
- `asset_code` (PK, auto-generated: LAPTOP-001, RTR-001)
- `asset_name`, `category`, `subcategory`
- `manufacturer`, `model`, `serial_number`
- `assigned_to`, `department`, `location`
- `status` (ACTIVE, MAINTENANCE, RETIRED, etc.)
- `condition` (NEW, EXCELLENT, GOOD, FAIR, POOR, BROKEN)
- `purchase_date`, `purchase_price`
- Hardware specs: `cpu`, `ram`, `storage`, `gpu`
- Network: `ip_address`, `mac_address`, `hostname`
- Security: `admin_password`, `pin_code`
- Warranty: `warranty_start_date`, `warranty_end_date`
- Financial: `monthly_cost`, `annual_cost`

**Estimated: ~57 records**

---

### 2. **user_resources** - Tài nguyên người dùng

**Resource Types (3 types):**
- `EMAIL_ACCOUNT` - Email accounts
- `SIM_CARD` - SIM cards & mobile plans
- `SOFTWARE_LICENSE` - Software licenses (MISA, Office, etc.)

**Key Fields:**
- `id` (PK UUID)
- `employee_id`, `employee_name`, `department`
- `resource_type`, `resource_name`
- `username`, `password`, `email_assigned`
- `phone_number`, `imei`, `carrier` (for SIMs)
- `license_key`, `software_version` (for licenses)
- `allocated_date`, `expiry_date`
- `status` (ACTIVE, INACTIVE, EXPIRED, REVOKED)
- `monthly_cost`, `annual_cost`

**Estimated: ~84 records**

---

### 3. **contracts** - Hợp đồng dịch vụ

**Contract Types (2 types):**
- `SERVICE` - Software subscriptions (Microsoft, Zoom, etc.)
- `DOMAIN` - Domain registrations

**Key Fields:**
- `id` (PK UUID)
- `contract_number`, `contract_title`
- `contract_type`, `counterparty_name`
- `start_date`, `end_date`, `contract_value`
- `payment_schedule` (MONTHLY, QUARTERLY, YEARLY)
- `admin_url`, `admin_username`, `admin_password`
- `dns_servers`, `nameservers` (for domains)
- `status` (ACTIVE, EXPIRED, CANCELLED, PENDING_RENEWAL)
- `auto_renewal`, `renewal_notice_days`

**Estimated: ~16 records**

---

## 16 CSV Templates Mapping

### Templates → Database Tables

| # | Template Name | Table | Type/Category | Records |
|---|---------------|-------|---------------|---------|
| 02 | Laptops | `basic_assets` | COMPUTER | 17 |
| 03 | Mobiles | `basic_assets` | MOBILE | 11 |
| 04 | Printers | `basic_assets` | PRINTER | 7 |
| 05 | SIM Cards | `user_resources` | SIM_CARD | 15 |
| 06 | Email Accounts | `user_resources` | EMAIL_ACCOUNT | 12 |
| 07 | Software Licenses | `user_resources` | SOFTWARE_LICENSE | 32 |
| 08 | Software Contracts | `contracts` | SERVICE | 14 |
| 09 | Domain Contracts | `contracts` | DOMAIN | 2 |
| 10 | Network Devices | `basic_assets` | NETWORK_DEVICE | 4 |
| 11 | Email Tflexvn | `user_resources` | EMAIL_ACCOUNT | 5 |
| 12 | Server | `basic_assets` | SERVER | 5 |
| 13 | Email KTT | `user_resources` | EMAIL_ACCOUNT | 22 |
| 14 | Meeting Room Equipment | `basic_assets` | MEETING_EQUIPMENT | 6 |
| 15 | Camera System | `basic_assets` | CAMERA | 5 |
| 16 | Purchase Plan | `basic_assets` | OTHER (status=PLANNED) | 5 |

**Total: 15 templates → 157 records across 3 tables**

### Template Details

#### basic_assets Templates (8)

**02_Laptops_Template.csv**
- Fields: Asset Code, Name, Manufacturer, Model, Serial Number, CPU, RAM, Storage, Assigned To, Department, Purchase Date, Status
- Example: LAPTOP-001, Lenovo Thinkpad T450, Lenovo, T450, SN123, i5-5300U, 8GB, 256GB SSD, Nguyễn Văn A, IT, 2020-01-15, ACTIVE

**03_Mobiles_Template.csv**
- Fields: Asset Code, Name, Manufacturer, Model, IMEI, Phone Number, Color, Assigned To, Status
- Example: MOBILE-001, Vivo Y02T, Vivo, Y02T, 123456789012345, 0912345678, Black, Sales Team, ACTIVE

**10_Network_Devices_Template.csv**
- Fields: Asset Code, Device Type, Location, IP Address, WiFi Name, Admin User, Admin Password, ISP Provider, Monthly Cost
- Example: RTR-001, ROUTER, Office Floor 1, 192.168.1.1, Office-WiFi, admin, Kh0iNguyenAn@, Viettel, 500000

#### user_resources Templates (5)

**05_SIM_Cards_Template.csv**
- Fields: Phone Number, Carrier, Data Plan, Employee Name, Department, Monthly Cost, Status
- Example: 0886861800, Vinaphone, SME149, Nguyễn Văn A, Sales, 149000, ACTIVE

**06_Email_Accounts_Template.csv**
- Fields: Email, Username, Password, Recovery Email, Department, Status
- Example: user@company.com, user, Pass123, backup@company.com, IT, ACTIVE

**07_Software_Licenses_Template.csv**
- Fields: Software Name, License Key, Employee Name, Modules/Permissions, Department, Expiry Date
- Example: MISA AMIS, KEY123, Nguyễn Văn A, "Kế toán, CRM", Accounting, 2025-12-31

#### contracts Templates (2)

**08_Software_Contracts_Template.csv**
- Fields: Contract Number, Title, Vendor, Start Date, End Date, Value, Payment Schedule, Admin URL, Status
- Example: SW-001, Microsoft 365 Business, Microsoft, 2024-01-01, 2025-01-01, 30000000, YEARLY, portal.office.com, ACTIVE

**09_Domain_Contracts_Template.csv**
- Fields: Contract Number, Domain Name, Registrar, Start Date, End Date, Value, Admin URL, DNS Servers
- Example: DOM-001, kienthanhtin.com, GoDaddy, 2024-01-01, 2025-01-01, 500000, godaddy.com, ns1.godaddy.com;ns2.godaddy.com

---

## Import/Export System

### Features

✅ **CSV Import with Validation**
- UTF-8 BOM support
- Required field validation
- Enum value validation
- Date format conversion (DD/MM/YYYY → YYYY-MM-DD)
- Phone number validation
- Duplicate detection
- Batch insert (100 records/chunk)
- Error reporting by row & field

✅ **CSV Export**
- Export current data from tables
- Download template files (pre-filled headers)
- Supports all 16 template types

✅ **Auto-Code Generation**
- LAPTOP-001, LAPTOP-002, ...
- MOBILE-001, MOBILE-002, ...
- RTR-001 (Router), SWT-001 (Switch), ...

### Import Configs

**Location:** `src/config/importConfigs.ts`

**Available Configs:**
- `laptopImportConfig` (18 columns)
- `mobileImportConfig` (15 columns)
- `printerImportConfig` (13 columns)
- `simCardImportConfig` (13 columns)
- `emailAccountImportConfig` (10 columns)
- `softwareLicenseImportConfig` (12 columns)
- `softwareContractImportConfig` (15 columns)
- `domainContractImportConfig` (13 columns)
- `networkDeviceImportConfig` (14 columns)

**Column Mapping Example:**
```typescript
{
  csvHeader: "Manufacturer",
  dbField: "manufacturer",
  required: true,
  type: "string"
},
{
  csvHeader: "Status",
  dbField: "status",
  required: true,
  type: "enum",
  enumValues: ["ACTIVE", "MAINTENANCE", "RETIRED"]
}
```

### Components

**ImportButton.tsx** - CSV import dialog
- File upload (drag & drop)
- Validation preview
- Progress tracking
- Error display

**ExportButton.tsx** - Export dropdown
- Export Current Data
- Download Import Template

**csvUtils.ts** - Core utilities
- `parseCSVFile()` - Parse with UTF-8 BOM
- `validateAndTransformData()` - Validate & transform
- `generateCSVTemplate()` - Generate template
- `exportToCSV()` - Export data

### Google Sheets Integration

**Templates Location:** `docs/google-sheet-templates/`

**Google Sheet URL:** https://docs.google.com/spreadsheets/d/1HbIT2XE1G0CqYowNwEmCvUjYLY-QK6wtweIu3-agWJM/edit

**Tabs (16):**
1. README
2. Laptops (17 records)
3. Mobiles (11 records)
4. Printers (7 records)
5. SIM Cards (15 records)
6. Email Accounts (12 records)
7. Software Licenses (32 MISA users)
8. Software Contracts (14 contracts)
9. Domain Contracts (2 domains)
10. Network Devices (4 devices)
11. Email Tflexvn (5 accounts)
12. Server (5 servers)
13. Email KTT (22 accounts)
14. Meeting Room Equipment (6 items)
15. Camera System (5 systems)
16. Purchase Plan (5 items)

---

## Migration Guide

### ✅ Migration Completed (2025-10-04)

**What was done:**
1. ✅ Merged `network_devices` → `basic_assets` (category='NETWORK_DEVICE')
2. ✅ Merged `assets` → `basic_assets`
3. ✅ Dropped redundant tables
4. ✅ Created backup tables

### Quick Migration (If needed to re-run)

**Method 1: Automated Script**
```bash
# Windows
set DB_PASSWORD=your_password && npm run db:migrate:simple

# Linux/Mac
DB_PASSWORD="your_password" npm run db:migrate:simple
```

**Method 2: Via Supabase Client**
```bash
npx tsx scripts/migrate-via-supabase.ts
```

**Method 3: Manual via Dashboard**
1. Go to https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf/sql/new
2. Run scripts in order:
   - `database/migrations/merge-network-devices-to-basic-assets.sql`
   - `database/migrations/merge-assets-to-basic-assets.sql`
3. Drop old tables:
   ```sql
   DROP TABLE network_devices CASCADE;
   DROP TABLE assets CASCADE;
   ```

### Rollback (If needed)

```bash
DB_PASSWORD="your_password" npm run db:rollback
```

Or manually:
```sql
-- Restore from backups
DROP TABLE IF EXISTS network_devices CASCADE;
CREATE TABLE network_devices AS SELECT * FROM network_devices_backup_20251004;

DROP TABLE IF EXISTS assets CASCADE;
CREATE TABLE assets AS SELECT * FROM assets_backup_20251004;

-- Clean up basic_assets
DELETE FROM basic_assets WHERE category = 'NETWORK_DEVICE';
```

### Migration Scripts

**check-database-data.sql** - Verify data distribution
- Count records by category/type
- Check overlapping data
- Generate summary report

**merge-network-devices-to-basic-assets.sql**
- Add NETWORK_DEVICE category
- Migrate network_devices → basic_assets
- Auto-generate asset codes (RTR-001, SWT-001...)
- Store WiFi credentials in notes
- Create backup table

**merge-assets-to-basic-assets.sql**
- Merge duplicate assets table
- Handle overlapping records
- Update foreign key references
- Create backup table

---

## Data Classification

### Asset Categories

**COMPUTER**
- Laptops, Desktops, Workstations
- Fields: CPU, RAM, Storage, GPU, OS

**MOBILE**
- Smartphones, Tablets
- Fields: IMEI, Phone Number, Color

**PRINTER**
- Network Printers, Local Printers
- Fields: IP Address, Toner Model, Monthly Page Limit

**SERVER**
- Physical Servers, Virtual Machines
- Fields: Hostname, IP, Admin Credentials

**CAMERA**
- Security Cameras, CCTV Systems
- Fields: IP, RTSP URL, Recording Settings

**MEETING_EQUIPMENT**
- Projectors, TVs, Audio Systems
- Fields: Location, Specifications

**NETWORK_DEVICE**
- Routers, Switches, Access Points, Modems, Firewalls
- Fields: IP, MAC, WiFi Config, ISP Provider

### Resource Types

**EMAIL_ACCOUNT**
- Corporate Emails, Team Emails
- Fields: Email, Password, Recovery Email

**SIM_CARD**
- Mobile SIMs, Data Plans
- Fields: Phone, Carrier, Data Plan, Monthly Cost

**SOFTWARE_LICENSE**
- MISA AMIS, Microsoft 365, Adobe, etc.
- Fields: License Key, Modules, Expiry Date

### Contract Types

**SERVICE**
- Software Subscriptions
- Payment: MONTHLY, QUARTERLY, YEARLY

**DOMAIN**
- Domain Registrations
- DNS Config, Nameservers

### Status Values

**Asset Status:**
- ACTIVE, MAINTENANCE, RETIRED, LOST, DAMAGED, DISPOSED, TRANSFERRED, RESERVED, IN_STOCK, PLANNED

**Asset Condition:**
- NEW, EXCELLENT, GOOD, FAIR, POOR, BROKEN

**Resource Status:**
- ACTIVE, INACTIVE, EXPIRED, REVOKED, PENDING, SUSPENDED

**Contract Status:**
- DRAFT, ACTIVE, EXPIRED, CANCELLED, COMPLETED, PENDING_RENEWAL

---

## Related Documentation

- [Import/Export Guide](IMPORT_GUIDE.md) - Detailed import/export instructions
- [API Reference](API.md) - Database API endpoints
- [Architecture](ARCHITECTURE.md) - System architecture & data flow
- [Security](SECURITY.md) - RLS policies & data protection

---

**Last Updated:** 2025-10-04
**Migration Status:** ✅ Completed
**Total Records:** ~157 across 3 tables
