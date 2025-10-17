# Google Sheet Import Templates

## 📋 Link Google Sheet

**Template chuẩn hóa:**
🔗 https://docs.google.com/spreadsheets/d/1KTT-Asset-Management-Templates/edit

_(Bạn cần tạo Google Sheet mới với cấu trúc bên dưới)_

---

## 📊 Cấu trúc Sheet

### Tab 1: README
```
HƯỚNG DẪN SỬ DỤNG IMPORT TEMPLATES

1. Mỗi tab tương ứng với 1 loại dữ liệu cần import
2. Row 1: Column headers (KHÔNG ĐƯỢC SỬA)
3. Row 2: Loại dữ liệu & format (hướng dẫn)
4. Row 3: Dữ liệu mẫu (tham khảo)
5. Row 4 trở đi: Nhập dữ liệu của bạn

LƯU Ý:
- Các cột có dấu (*) là BẮT BUỘC
- Date format: YYYY-MM-DD hoặc DD/MM/YYYY
- Status/Condition: Chọn từ danh sách cho sẵn
- Để trống nếu không có dữ liệu (optional fields)

CÁCH IMPORT:
1. Nhập data vào sheet tương ứng
2. Download as CSV
3. Vào màn hình quản lý trên web
4. Click "Import CSV"
5. Chọn file CSV vừa download
```

### Tab 2: Laptops_Template

| Asset Code | Asset Name* | Department* | Assigned To | Manufacturer | Model | Serial Number | CPU | RAM | Storage | OS | Status | Condition | Purchase Date | Purchase Price | Supplier | Warranty End Date | Notes |
|------------|-------------|-------------|-------------|--------------|-------|---------------|-----|-----|---------|----|---------|-----------|--------------|--------------  |----------|-------------------|-------|
| string | string (required) | enum (required) | string | string | string | string | string | string | string | string | enum | enum | date (YYYY-MM-DD) | number | string | date | string |
| LAPTOP-001 | Lenovo Thinkpad T450 | Sales | Nguyễn Văn A | Lenovo | T450 | LT450-001 | Core i5 5300U | 8GB | 256GB SSD | Windows 11 | ACTIVE | GOOD | 2024-01-15 | 15000000 | FPT Shop | 2026-01-15 | Thay pin mới 2024 |

**Department values:** Sales, IT, HR, Marketing, Accounting, Purchasing, Warehouse, BOD
**Status values:** ACTIVE, MAINTENANCE, RETIRED, LOST, DAMAGED, IN_STOCK
**Condition values:** NEW, EXCELLENT, GOOD, FAIR, POOR, BROKEN

### Tab 3: Mobiles_Template

| Asset Code | Asset Name* | Department* | Assigned To | Manufacturer | Model | RAM/Storage | Color | IMEI | Phone Number | Status | Condition | Purchase Date | Purchase Price | Notes |
|------------|-------------|-------------|-------------|--------------|-------|-------------|-------|------|--------------|--------|-----------|---------------|----------------|-------|
| string | string (required) | enum (required) | string | string | string | string | string | string | string | enum | enum | date | number | string |
| MOBILE-001 | Vivo Y02T | Sales | Nguyễn Văn B | Vivo | Y02T | 4GB/64GB | xanh tím | 123456789012345 | | ACTIVE | GOOD | 2024-02-01 | 3000000 | |

### Tab 4: Printers_Template

| Asset Code | Asset Name* | Department* | Location | Assigned To | Manufacturer | Model | IP Address | Print Type | Status | Condition | Purchase Date | Notes |
|------------|-------------|-------------|----------|-------------|--------------|-------|------------|------------|--------|-----------|---------------|-------|
| string | string (required) | enum (required) | string | string | string | string | string | enum | enum | enum | date | string |
| PRINTER-001 | Canon 6710 | Văn phòng | Tầng 2 | Dùng chung | Canon | 6710 | 192.168.11.159 | MULTIFUNCTION | ACTIVE | GOOD | 2023-05-10 | Máy nội địa Nhật |

**Print Type values:** LASER, INKJET, MULTIFUNCTION

### Tab 5: SIM_Cards_Template

| Employee ID | Employee Name* | Department* | Position | Phone Number* | Carrier | Data Plan | Monthly Cost | Annual Cost | Status | Allocated Date | Expiry Date | Notes |
|-------------|----------------|-------------|----------|---------------|---------|-----------|--------------|-------------|--------|----------------|-------------|-------|
| string | string (required) | enum (required) | string | string (required) | enum | string | number | number | enum | date | date | string |
| EMP-SIM-001 | Nguyễn Văn A | Sales | Sales Executive | 0971809780 | Viettel | 150k/tháng | 150000 | 1800000 | ACTIVE | 2024-01-01 | 2025-12-31 | |

**Carrier values:** Viettel, Vinaphone, Mobiphone, VNPT
**Status values:** ACTIVE, INACTIVE, EXPIRED, SUSPENDED

### Tab 6: Email_Accounts_Template

| Employee ID | Employee Name* | Department* | Email Address* | Password | Recovery Email | Registered Phone | Status | Allocated Date | Notes |
|-------------|----------------|-------------|----------------|----------|----------------|------------------|--------|----------------|-------|
| string | string (required) | enum (required) | string (required) | string | string | string | enum | date | string |
| EMP-EMAIL-001 | Nguyễn Văn A | IT | nguyenvana@company.com | *** | recovery@gmail.com | 0901234567 | ACTIVE | 2024-01-01 | |

### Tab 7: Software_Licenses_Template

| Employee ID | Employee Name* | Department* | Software Name* | License Key | License Type | Version | Status | Allocated Date | Expiry Date | Notes |
|-------------|----------------|-------------|----------------|-------------|--------------|---------|--------|----------------|-------------|-------|
| string | string (required) | enum (required) | string (required) | string | enum | string | enum | date | date | string |
| EMP-SW-001 | Nguyễn Văn A | IT | Microsoft Office | XXXXX-XXXXX | SUBSCRIPTION | 365 | ACTIVE | 2024-01-01 | 2025-12-31 | |

**License Type values:** PERPETUAL, SUBSCRIPTION, TRIAL, EDUCATIONAL

### Tab 8: Software_Contracts_Template

| Contract Number | Contract Title* | Contract Type | Vendor* | Contract Value | Currency | Start Date | End Date* | Auto Renewal | Admin URL | Admin Username | Admin Password | Status | Department | Notes |
|-----------------|-----------------|---------------|---------|----------------|----------|------------|-----------|--------------|-----------|----------------|----------------|--------|------------|-------|
| string | string (required) | enum | string (required) | number | enum | date | date (required) | boolean (YES/NO) | string | string | string | enum | string | string |
| SW-2024-001 | Google Workspace | SERVICE | Google | 1200000 | VND | 2024-01-01 | 2025-12-31 | YES | admin.google.com | admin@company.com | *** | ACTIVE | IT | 12 users |

**Contract Type values:** SERVICE, SOFTWARE, MAINTENANCE, SUPPORT, OTHER
**Currency values:** VND, USD, EUR
**Status values:** DRAFT, ACTIVE, EXPIRED, CANCELLED

### Tab 9: Domain_Contracts_Template

| Contract Number | Domain Name* | Registrar* | Start Date | End Date* | Renewal Cost | Auto Renewal | DNS Servers | IP Addresses | Admin URL | Admin Username | Status | Notes |
|-----------------|--------------|------------|------------|-----------|--------------|--------------|-------------|--------------|-----------|----------------|--------|-------|
| string | string (required) | string (required) | date | date (required) | number | boolean (YES/NO) | string | string | string | string | enum | string |
| DOMAIN-2024-001 | company.com | Mắt Bão | 2024-01-01 | 2026-01-01 | 500000 | NO | ns1.example.com; ns2.example.com | 103.1.2.3 | admin.matbao.net | admin@company.com | ACTIVE | |

### Tab 10: Network_Devices_Template

| Location* | Device Type* | IP Address* | Subnet Mask | Gateway | Admin Username* | Admin Password* | WiFi Name* | WiFi Password* | ISP Provider* | Service Package | Bandwidth | Status | Notes |
|-----------|--------------|-------------|-------------|---------|-----------------|-----------------|------------|----------------|---------------|-----------------|-----------|--------|-------|
| string (required) | enum (required) | string (required) | string | string | string (required) | string (required) | string (required) | string (required) | string (required) | string | string | enum | string |
| Văn phòng | ROUTER | 192.168.11.1 | 255.255.255.0 | 192.168.11.1 | admin | Admin@123 | Company WiFi | wifi@2024 | FPT | Business 100Mbps | 100/100 | ACTIVE | |

**Device Type values:** ROUTER, SWITCH, MODEM, ACCESS_POINT, FIREWALL
**Status values:** ACTIVE, MAINTENANCE, OFFLINE, TESTING, DECOMMISSIONED

---

## 🎯 Cách tạo Google Sheet Template

### Bước 1: Tạo Sheet mới
1. Vào https://sheets.google.com
2. Tạo Spreadsheet mới
3. Đặt tên: "Asset Management - Import Templates"

### Bước 2: Tạo các tabs
1. Tab README - Instructions
2. Tab Laptops_Template
3. Tab Mobiles_Template
4. Tab Printers_Template
5. Tab SIM_Cards_Template
6. Tab Email_Accounts_Template
7. Tab Software_Licenses_Template
8. Tab Software_Contracts_Template
9. Tab Domain_Contracts_Template
10. Tab Network_Devices_Template

### Bước 3: Format mỗi tab
- Row 1: **Bold, Background màu xanh nhạt** - Headers
- Row 2: _Italic, Background màu vàng nhạt_ - Data types
- Row 3: Background màu xám nhạt - Example data
- Row 4+: Trắng - Data entry rows

### Bước 4: Data Validation
Thêm dropdown cho các enum columns:
- Department: `Sales, IT, HR, Marketing, Accounting, Purchasing, Warehouse, BOD`
- Status (Assets): `ACTIVE, MAINTENANCE, RETIRED, LOST, DAMAGED, IN_STOCK`
- Condition: `NEW, EXCELLENT, GOOD, FAIR, POOR, BROKEN`
- Carrier: `Viettel, Vinaphone, Mobiphone, VNPT`
- etc.

### Bước 5: Protection
1. Protect Row 1 (Headers) - không cho edit
2. Protect Row 2 (Data types) - không cho edit

### Bước 6: Share
1. Share với team
2. Set permission: "Anyone with link can edit"
3. Copy link và update vào document này

---

## 📝 Hướng dẫn sử dụng

### Nhập dữ liệu mới:
1. Chọn tab tương ứng (VD: Laptops_Template)
2. Nhập data từ Row 4 trở đi
3. Kiểm tra validation (màu đỏ = lỗi)
4. Download as CSV: File → Download → CSV

### Import vào hệ thống:
1. Vào màn hình quản lý (VD: Asset Management)
2. Click button "Import CSV"
3. Chọn file CSV vừa download
4. System sẽ validate và báo lỗi (nếu có)
5. Fix lỗi → Import lại
6. Thành công → Data xuất hiện trong bảng

### Export dữ liệu hiện tại:
1. Click button "Export" → "Export Current Data"
2. File CSV sẽ download
3. Có thể mở trong Excel/Google Sheets để chỉnh sửa

### Download template trống:
1. Click button "Export" → "Download Import Template"
2. File template CSV sẽ download
3. Nhập data → Import lại

---

## ✅ Checklist khi import

- [ ] Các cột required (*) đã điền đầy đủ
- [ ] Date format đúng: YYYY-MM-DD hoặc DD/MM/YYYY
- [ ] Enum values đúng với danh sách cho phép
- [ ] Phone number: 10-11 số
- [ ] Email: đúng format
- [ ] File save as CSV (UTF-8)
- [ ] Không có ký tự đặc biệt trong Asset Code
- [ ] Giá trị số không có dấu phẩy ngăn cách hàng nghìn

---

**Last updated:** 2025-10-03
