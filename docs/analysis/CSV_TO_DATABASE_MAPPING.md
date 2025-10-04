# CSV to Database Mapping Analysis

## Mục tiêu
Import dữ liệu ban đầu từ 15 file CSV vào database. Sau khi import xong, file CSV sẽ chỉ để tham khảo. Mỗi màn hình quản lý sẽ có chức năng Export/Import riêng.

## 1. Sheet 01: Internet & Viễn thông → `network_devices` table

### CSV Structure (sheet_01_Internet_vien_thong.csv)
```
Headers: [empty], IP, Username Admin, Pass Admin, Wifi, Pass Wifi, Nhà mạng, Gói cước, Ghi chú
Row 2: Văn phòng, 192.168.11.1, [empty], [empty], "Kien Thanh Tin Co., Ltd.", ktt@2024, FPT, SGAAW2021, ...
Row 3: [empty], [empty], admin, Admin@123, Modem VNPT (vp), [empty], VNPT, kienthanhtin, ...
```

### Mapping to `network_devices`
| CSV Column | DB Column | Transformation | Notes |
|------------|-----------|----------------|-------|
| Column 1 | `location` | Direct | "Văn phòng", "Kho" |
| IP | `ip_address` | Direct | |
| Username Admin | `admin_username` | Direct | Required field |
| Pass Admin | `admin_password` | Direct | Required field |
| Wifi | `wifi_name` | Direct | Required field |
| Pass Wifi | `wifi_password` | Direct | Required field |
| Nhà mạng | `isp_provider` | Direct | FPT, VNPT, etc. |
| Gói cước | `service_package` | Direct | SGAAW2021, kienthanhtin |
| Ghi chú | `notes` | Direct | |

### Data Quality Issues
- ❌ Row 2: Missing `admin_username`, `admin_password` - CANNOT import (required fields)
- ❌ Row 3: Missing `ip_address`, `wifi_name`, `wifi_password` - CANNOT import
- ✅ Rows 8-12: Has login info but is service account, not network device - SKIP (wrong entity type)

**Action**: Only valid network device records should be imported. Service account rows (FPT app, VNPT ebill) should go to `contracts` table instead.

---

## 2. Sheet 09: Laptops/PC → `basic_assets` table

### CSV Structure (sheet_09_Laptops_PC.csv)
```
Headers: No, Department, Current user, Item name, Specifications, Status, Notes
Row 7: 1, Sales, "Pending... (SE2, HL)", Lenovo Thinkpad T450, "CPU: Core i5...\nRAM: 8GB", Tốt, ...
```

### Mapping to `basic_assets`
| CSV Column | DB Column | Transformation | Notes |
|------------|-----------|----------------|-------|
| No | - | SKIP | Auto-generated in DB |
| Department | `department` | Direct | Sales, Accounting, etc. |
| Current user | `assigned_to` | Direct | Employee name |
| Item name | `asset_name` | Direct | "Lenovo Thinkpad T450" |
| Item name | `model` | Extract | "Lenovo Thinkpad T450" → model |
| Item name | `manufacturer` | Extract | "Lenovo" |
| Specifications | `cpu` | Parse | Extract "CPU: ..." line |
| Specifications | `ram` | Parse | Extract "RAM: ..." line |
| Status | `condition` | Map | "Tốt" → "GOOD" |
| Notes | `notes` | Direct | |
| - | `asset_code` | Generate | "LAPTOP-001", "LAPTOP-002", etc. |
| - | `category` | Set | "COMPUTER" |

### Parsing Functions Needed
```typescript
function parseSpecs(specs: string) {
  const cpu = specs.match(/CPU:\s*([^\n]+)/)?.[1] || null;
  const ram = specs.match(/RAM:\s*([^\n]+)/)?.[1] || null;
  return { cpu, ram };
}

function extractManufacturer(itemName: string): string {
  // "Lenovo Thinkpad T450" → "Lenovo"
  // "Dell Latitude E5470" → "Dell"
  // "HP Probook 650 G1" → "HP"
  const match = itemName.match(/^(Lenovo|Dell|HP|Acer|Mac)/i);
  return match ? match[1] : 'Unknown';
}

function mapStatus(vietnameseStatus: string): string {
  const statusMap = {
    'Tốt': 'GOOD',
    'Like new': 'EXCELLENT',
    'bình thường': 'FAIR'
  };
  return statusMap[vietnameseStatus] || 'GOOD';
}
```

---

## 3. Sheet 10: Mobiles → `basic_assets` table

### CSV Structure (sheet_10_Mobiles.csv)
```
Headers: No, Department, Current user, Item name, Specifications, Màu sắc, Status, Notes
Row 4: 1, Sales, "Sales Pending...", Smartphone Vivo Y02T, 4GB/64GB, xanh tím, [empty], [empty]
```

### Mapping to `basic_assets`
| CSV Column | DB Column | Transformation | Notes |
|------------|-----------|----------------|-------|
| No | - | SKIP | |
| Department | `department` | Direct | |
| Current user | `assigned_to` | Direct | |
| Item name | `asset_name` | Direct | "Smartphone Vivo Y02T" |
| Item name | `model` | Extract | "Vivo Y02T" |
| Item name | `manufacturer` | Extract | "Vivo" |
| Specifications | `ram` + `storage` | Parse | "4GB/64GB" → ram=4GB, storage=64GB |
| Màu sắc | `color` | Direct | NEW column added in migration |
| Status | `condition` | Map | |
| Notes | `notes` | Direct | |
| - | `asset_code` | Generate | "MOBILE-001", "MOBILE-002", etc. |
| - | `category` | Set | "MOBILE" |

### Parsing Functions
```typescript
function parseMobileSpecs(specs: string) {
  // "4GB/64GB" → { ram: "4GB", storage: "64GB" }
  const match = specs.match(/(\d+GB)\/(\d+GB)/);
  if (match) {
    return { ram: match[1], storage: match[2] };
  }
  return { ram: null, storage: null };
}
```

---

## 4. Sheet 11: SIMs → `user_resources` table

### CSV Structure (sheet_11_SIMs.csv)
```
Headers: Stt, Phòng ban, Người sử dụng hiện tại, Số thuê bao, Loại thuê bao, Nhà mạng, Gói cước tháng, Ghi chú
Row 4: 1, Marketing, Phạm Võ Thanh Duy, 097 1809 780, di động, Viettel, "SIM trả sau 120k/tháng...", ...
```

### Mapping to `user_resources`
| CSV Column | DB Column | Transformation | Notes |
|------------|-----------|----------------|-------|
| Phòng ban | `department` | Direct | |
| Người sử dụng hiện tại | `employee_name` | Direct | |
| Số thuê bao | `phone_number` | Direct | |
| Loại thuê bao | - | SKIP | "di động" / "máy bàn" |
| Nhà mạng | `carrier` | Direct | Viettel, Vinaphone, VNPT |
| Gói cước tháng | `data_plan` | Direct | |
| Ghi chú | `notes` | Direct | |
| - | `employee_id` | Generate | "EMP-001", etc. |
| - | `resource_type` | Set | "SIM_CARD" |
| - | `resource_name` | Generate | "SIM {phone_number}" |
| - | `status` | Set | "ACTIVE" |
| - | `allocated_date` | Set | CURRENT_DATE |

---

## Summary of Import Strategy

### Tables to Import
1. ✅ `basic_assets` - Laptops (Sheet 09), Mobiles (Sheet 10), Cameras (Sheet 14), Printers (Sheet 13)
2. ✅ `user_resources` - SIMs (Sheet 11), Email accounts (Sheet 02, 08), Software licenses (Sheet 06, 07)
3. ✅ `contracts` - Internet (Sheet 01 - service accounts), Domains (Sheet 05), Servers (Sheet 03)
4. ✅ `network_devices` - Internet (Sheet 01 - physical devices only)

### Tables NOT to Import
- `applications` - Ứng tuyển ứng viên (không liên quan)
- `candidates` - Ứng viên (không liên quan)
- `email_templates` - Template mail (quản lý riêng)
- `profiles` - User accounts (quản lý riêng)

### Import Order (due to foreign keys)
1. No dependencies first
2. Then tables with FKs

### Data Normalization Rules
1. **Asset Codes**: Auto-generate format `{CATEGORY}-{NUMBER}` (e.g., "LAPTOP-001")
2. **Employee IDs**: Generate from employee names if not exists
3. **Dates**: Default to CURRENT_DATE if not provided
4. **Status**: Map Vietnamese → English enums
5. **Empty fields**: Skip if optional, reject if required

### Validation Rules
- Required fields must not be null/empty
- Phone numbers: clean formatting (remove spaces/dashes)
- IP addresses: validate format
- Enums: must match database constraints
- Duplicate check: asset_code, phone_number, contract_number must be unique

---

## Next Steps
1. ✅ Analyze remaining CSV files (Sheet 02-08, 12-15)
2. Create normalized import data structure
3. Write import script with validation
4. Test import on sample data
5. Execute full import
6. Verify data integrity
