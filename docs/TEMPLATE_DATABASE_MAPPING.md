# Template → Database Mapping

## Tổng quan

16 CSV Templates được map vào **3 bảng chính** trong database:
- **basic_assets** - Tài sản vật chất (bao gồm cả thiết bị mạng)
- **user_resources** - Tài nguyên người dùng (emails, licenses, SIMs)
- **contracts** - Hợp đồng dịch vụ

### Migration Status

✅ **Đã consolidate:**
- `network_devices` → merged vào `basic_assets` (category='NETWORK_DEVICE')
- `assets` → merged vào `basic_assets`

📊 **Kết quả:** Database được tối ưu từ **5 tables → 3 tables**

**Migration scripts:**
- [merge-network-devices-to-basic-assets.sql](../database/migrations/merge-network-devices-to-basic-assets.sql)
- [merge-assets-to-basic-assets.sql](../database/migrations/merge-assets-to-basic-assets.sql)
- [check-database-data.sql](../scripts/check-database-data.sql)

---

## 1. BASIC_ASSETS (Tài sản)

### Template 02: Laptops
- **Table**: `basic_assets`
- **Category**: `COMPUTER`
- **Fields**: asset_code, asset_name, manufacturer, model, serial_number, cpu, ram, storage, assigned_to, purchase_date, status, condition

### Template 03: Mobiles
- **Table**: `basic_assets`
- **Category**: `MOBILE`
- **Fields**: asset_code, asset_name, manufacturer, model, serial_number, imei, phone_number, color, assigned_to, purchase_date, status

### Template 04: Printers
- **Table**: `basic_assets`
- **Category**: `PRINTER`
- **Fields**: asset_code, asset_name, manufacturer, model, serial_number, ip_address, location, is_network_printer, toner_model, status

### Template 12: Server
- **Table**: `basic_assets`
- **Category**: `SERVER`
- **Fields**: asset_code, asset_name, hostname, ip_address, admin_username, admin_password, location, notes

### Template 14: Meeting Room Equipment
- **Table**: `basic_assets`
- **Category**: `MEETING_EQUIPMENT`
- **Fields**: asset_code, asset_name, description, location, status, condition, notes

### Template 15: Camera System
- **Table**: `basic_assets`
- **Category**: `CAMERA`
- **Fields**: asset_code, asset_name, ip_address, rtsp_url, app_name, admin_username, admin_password, location, recording_enabled

### Template 16: Purchase Plan
- **Table**: `basic_assets`
- **Category**: Varies (COMPUTER, MOBILE, OTHER)
- **Status**: `PLANNED` (chưa mua)
- **Fields**: asset_code, asset_name, description, purchase_price, notes, assigned_to

---

## 2. USER_RESOURCES (Resource)

### Template 05: SIM Cards
- **Table**: `user_resources`
- **Resource Type**: `SIM_CARD`
- **Fields**: resource_name, phone_number, carrier, data_plan, employee_name, department, allocated_date, monthly_cost, status

### Template 06: Email Accounts (General)
- **Table**: `user_resources`
- **Resource Type**: `EMAIL_ACCOUNT`
- **Fields**: resource_name (email), username, password, recovery_email, registered_phone, employee_name, department, allocated_date

### Template 07: Software Licenses (MISA AMIS)
- **Table**: `user_resources`
- **Resource Type**: `SOFTWARE_LICENSE`
- **Fields**: resource_name, license_key, employee_name, permissions (modules), department, allocated_date, expiry_date

### Template 11: Email Tflexvn
- **Table**: `user_resources`
- **Resource Type**: `EMAIL_ACCOUNT`
- **Fields**: resource_name (email), username, password, recovery_email, department, notes

### Template 13: Email KTT
- **Table**: `user_resources`
- **Resource Type**: `EMAIL_ACCOUNT`
- **Fields**: resource_name (email), username, password, recovery_email, registered_phone, employee_name, department

---

## 3. CONTRACTS (Hợp đồng)

### Template 08: Software Contracts
- **Table**: `contracts`
- **Contract Type**: `SERVICE`
- **Fields**: contract_number, contract_title, counterparty_name, start_date, end_date, contract_value, payment_schedule, admin_url, admin_username, admin_password, status

### Template 09: Domain Contracts
- **Table**: `contracts`
- **Contract Type**: `DOMAIN`
- **Fields**: contract_number, contract_title (domain name), counterparty_name (registrar), start_date, end_date, contract_value, admin_url, admin_username, admin_password, dns_servers

---

## 4. NETWORK DEVICES (Merged vào basic_assets)

### Template 10: Network Devices
- **Table**: `basic_assets` ✅ (đã merge từ `network_devices`)
- **Category**: `NETWORK_DEVICE`
- **Subcategory**: device_type (ROUTER, SWITCH, ACCESS_POINT, MODEM, FIREWALL, GATEWAY)
- **Fields**: asset_code (auto-generated RTR-001, SWT-001...), asset_name, location, ip_address, mac_address, manufacturer, model, wifi_name (stored in notes), admin_password, monthly_cost, status

**Note**: WiFi credentials và network config được lưu trong field `notes` của basic_assets

---

## Thống kê

- **Total Templates**: 16
- **basic_assets**: 8 templates ✅ (Laptops, Mobiles, Printers, Server, Meeting Room, Camera, Purchase Plan, Network Devices)
- **user_resources**: 5 templates (SIM Cards, Email Accounts x3, Software Licenses)
- **contracts**: 2 templates (Software Contracts, Domain Contracts)
- **Cần import configs**: 15 (trừ README)

### Database Table Summary

| Table | Templates | Total Records (estimated) |
|-------|-----------|--------------------------|
| `basic_assets` | 8 | ~57 assets (17 laptops + 11 mobiles + 7 printers + 5 servers + 6 meeting equipment + 5 cameras + 5 purchase plans + 4 network devices) |
| `user_resources` | 5 | ~84 resources (15 SIMs + 12 general emails + 32 licenses + 5 Tflexvn emails + 22 KTT emails) |
| `contracts` | 2 | ~16 contracts (14 software + 2 domains) |
| **TOTAL** | **15** | **~157 records** |

---

## UI Pages

### 1. Asset Management Page ✅
- **Table**: `basic_assets` only (đã merge network_devices)
- **Categories**:
  - Computer (Laptops)
  - Mobile (Phones)
  - Printer
  - Server
  - Camera
  - Meeting Equipment
  - Network Device (Routers, Switches, Access Points)
  - Other (Purchase Plans)

### 2. User Resource Management Page
- **Table**: `user_resources`
- **Resource Types**:
  - Email Account (General, Tflexvn, KTT)
  - SIM Card
  - Software License (MISA AMIS, others)

### 3. Contract Management Page
- **Table**: `contracts`
- **Contract Types**:
  - Service (Software subscriptions)
  - Domain (Domain registrations)

---

## Migration Instructions

### Chạy migration theo thứ tự:

1. **Kiểm tra data hiện tại:**
   ```bash
   psql -f scripts/check-database-data.sql
   ```

2. **Merge network_devices vào basic_assets:**
   ```bash
   psql -f database/migrations/merge-network-devices-to-basic-assets.sql
   ```

3. **Merge assets vào basic_assets:**
   ```bash
   psql -f database/migrations/merge-assets-to-basic-assets.sql
   ```

4. **Verify migration:**
   ```bash
   psql -f scripts/check-database-data.sql
   ```

5. **Sau khi verify thành công, có thể drop old tables:**
   ```sql
   -- CẢNH BÁO: Chỉ chạy sau khi đã verify kỹ!
   DROP TABLE network_devices CASCADE;
   DROP TABLE assets CASCADE;
   ```

### Backup tables được tạo:
- `network_devices_backup_20251004`
- `assets_backup_20251004`
