# Template → Database Mapping

## Tổng quan

16 CSV Templates được map vào **3 bảng chính** trong database:
- **basic_assets** - Tài sản vật chất
- **user_resources** - Tài nguyên người dùng (emails, licenses, SIMs)
- **contracts** - Hợp đồng dịch vụ
- **network_devices** - Thiết bị mạng (bảng riêng)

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

## 4. NETWORK_DEVICES (Thiết bị mạng - Bảng riêng)

### Template 10: Network Devices
- **Table**: `network_devices`
- **Fields**: location, ip_address, admin_username, admin_password, wifi_name, wifi_password, isp_provider, service_package, device_type, monthly_cost, installation_date, status

---

## Thống kê

- **Total Templates**: 16
- **basic_assets**: 7 templates (Laptops, Mobiles, Printers, Server, Meeting Room, Camera, Purchase Plan)
- **user_resources**: 5 templates (SIM Cards, Email Accounts x3, Software Licenses)
- **contracts**: 2 templates (Software Contracts, Domain Contracts)
- **network_devices**: 1 template (Network Devices)
- **Cần import configs**: 15 (trừ README)

---

## UI Pages

### 1. Asset Management Page
- Hiển thị: basic_assets + network_devices
- Categories: Computer, Mobile, Printer, Server, Camera, Meeting Equipment, Network Device

### 2. User Resource Management Page
- Hiển thị: user_resources
- Resource Types: Email Account, SIM Card, Software License

### 3. Contract Management Page
- Hiển thị: contracts
- Contract Types: Software Service, Domain Registration
