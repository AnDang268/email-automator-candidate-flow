# Data Classification & Table Mapping - FINAL

## Mục tiêu
Phân loại chính xác dữ liệu từ 15 file CSV và map vào đúng table trong database.

## Nguyên tắc phân loại

### 1. `basic_assets` table
**MỤC ĐÍCH**: Quản lý tài sản **vật lý** (tangible assets)
**TIÊU CHÍ**: Có thể cầm nắm được, có vị trí vật lý, có thể di chuyển

**BÁO GỒM:**
- ✅ Laptops, PC (Sheet 09)
- ✅ Mobile phones (Sheet 10)
- ✅ Printers (Sheet 13)
- ✅ Cameras - phần cứng (Sheet 14)
- ✅ Meeting equipment (Sheet 12)

**KHÔNG BAO GỒM:**
- ❌ Software subscriptions (Canva, ChatGPT, Office 365...)
- ❌ Email accounts
- ❌ SIM cards
- ❌ App accounts (camera apps, NAS, etc.)

---

### 2. `user_resources` table
**MỤC ĐÍCH**: Quản lý tài nguyên/tài khoản được **cấp phát cho nhân viên**
**TIÊU CHÍ**: Có thể assign cho user, có username/email

**BAO GỒM:**
- ✅ SIM cards (Sheet 11)
- ✅ Email accounts (Sheet 02, 07, 08)
- ✅ Software licenses assigned to users (MISA users - Sheet 06)
- ✅ Camera app accounts (Sheet 14 - app accounts)
- ✅ Individual software subscriptions

**KHÔNG BAO GỒM:**
- ❌ Physical devices
- ❌ Company-wide software contracts
- ❌ Domain registrations

---

### 3. `contracts` table
**MỤC ĐÍCH**: Quản lý hợp đồng/dịch vụ **theo subscription**
**TIÊU CHÍ**: Có ngày gia hạn, có nhà cung cấp, phải thanh toán định kỳ

**BAO GỒM:**
- ✅ Internet/Telecom services (Sheet 01 - service contracts)
- ✅ Domain registrations (Sheet 05)
- ✅ Company-wide software subscriptions (Sheet 04):
  - Google Workspace (company-wide)
  - Microsoft 365 (company-wide)
  - ZOOM Pro
  - ChatGPT Enterprise
  - Canva Pro (company account)
  - Power BI
  - etc.
- ✅ Server hosting (Sheet 03)
- ✅ MISA AMIS software contract (Sheet 06 - company contract)

**KHÔNG BAO GỒM:**
- ❌ Individual user accounts
- ❌ Physical devices
- ❌ SIM cards

---

### 4. `network_devices` table
**MỤC ĐÍCH**: Quản lý thiết bị **hạ tầng mạng**
**TIÊU CHÍ**: Có IP address, phục vụ toàn văn phòng, không assign cho user cá nhân

**BAO GỒM:**
- ✅ Routers, Modems (Sheet 01 - physical devices)
- ✅ Switches, Access Points
- ✅ Network printers (if has IP)
- ✅ NAS devices

**KHÔNG BAO GỒM:**
- ❌ User laptops/phones
- ❌ Desktop printers không có network

---

## Chi tiết phân loại từng Sheet

### Sheet 01: Internet & Viễn thông
**2 loại data khác nhau trong 1 sheet:**

#### Part 1: Service Contracts → `contracts`
```
Row 2: Văn phòng, FPT, SGAAW2021
→ contracts: Internet service contract
  - contract_type: INTERNET
  - counterparty_name: FPT
  - contract_title: "Internet FPT - Văn phòng"
```

#### Part 2: Physical Devices → `network_devices`
```
Row 2: IP 192.168.11.1, WiFi name, password
→ network_devices: Router/Modem
  - device_type: ROUTER
  - ip_address: 192.168.11.1
  - wifi_name: ...
```

---

### Sheet 02: Email Tflexvn → `user_resources`
```
resource_type: EMAIL_ACCOUNT
resource_name: {email}
employee_name: {Current User}
department: {Department}
```

---

### Sheet 04: Tài sản số → `contracts` (company subscriptions)
**Company-wide software:**
- Microsoft 365 Family → CONTRACT (subscription)
- Google Workspace → CONTRACT
- ZOOM Pro → CONTRACT
- ChatGPT Enterprise → CONTRACT
- Canva Pro → CONTRACT
- Power BI → CONTRACT
- etc.

**Format:**
```typescript
{
  contract_type: 'SOFTWARE_SUBSCRIPTION',
  contract_title: 'Microsoft 365 Family - 6 users',
  counterparty_name: 'Microsoft',
  end_date: '2025-10-28',
  monthly_cost: ...,
  notes: 'admin: nguyenngocnhu.ktt@outlook.com'
}
```

---

### Sheet 05: Website & Domain → `contracts`
```
contract_type: DOMAIN
contract_title: "Domain kienthanhtin.com"
counterparty_name: "Mắt Bão"
end_date: "2026-07-02"
```

---

### Sheet 06: MISA AMIS
**2 phần:**

#### Part 1: Company Contract → `contracts`
```
contract_type: SOFTWARE_LICENSE
contract_title: "MISA AMIS - 17 concurrent users"
```

#### Part 2: User Accounts → `user_resources`
```
Mỗi user (row 5-35):
resource_type: SOFTWARE_LICENSE
resource_name: "MISA AMIS - {email}"
employee_name: {Họ và tên}
```

---

### Sheet 07: Google Workspace → `user_resources`
```
Mỗi email account:
resource_type: EMAIL_ACCOUNT
resource_name: {email @kienthanhtin.com}
department: {Department}
```

---

### Sheet 09: Laptops/PC → `basic_assets`
```
category: COMPUTER
subcategory: LAPTOP / DESKTOP
department: {Department}
assigned_to: {Current user}
```

---

### Sheet 10: Mobiles → `basic_assets`
```
category: MOBILE
manufacturer: Vivo / Oppo
model: Y02T, etc.
color: {Màu sắc}
```

---

### Sheet 11: SIMs → `user_resources`
```
resource_type: SIM_CARD
phone_number: {Số thuê bao}
carrier: {Nhà mạng}
data_plan: {Gói cước}
```

---

### Sheet 13: Printers → `basic_assets`
```
category: PRINTER
subcategory: LASER / INKJET / MULTIFUNCTION
model: Canon 6710, Epson L18050, HP...
ip_address: 192.168.11.159 (if has network)
```

---

### Sheet 14: Camera
**2 phần:**

#### Part 1: Camera Hardware → `basic_assets`
```
Row 12 (Văn phòng): 5 camera
Row 13 (Kho): 18 camera
→ basic_assets
  category: CAMERA
  location: Văn phòng / Kho
```

#### Part 2: Camera Apps → `user_resources`
```
Row 4: Hik connect app
Row 9: iVMS-4200 software
→ user_resources
  resource_type: SOFTWARE_LICENSE
  resource_name: "Hik connect app"
  email_assigned: "it01.ktt@gmail.com"
```

---

## Summary - Tổng số records dự kiến

### basic_assets (~50 records)
- 25 Laptops/PC
- 11 Mobiles
- 5 Printers
- 5 Meeting equipment
- 4 Camera systems

### user_resources (~50 records)
- 15 SIM cards
- 12 Email accounts (Workspace)
- 5 Email accounts (Tflexvn)
- 30 MISA user licenses
- 5 Camera app accounts

### contracts (~15 records)
- 2 Internet services
- 2 Domains
- 1 Google Workspace contract
- 1 Microsoft 365 contract
- 1 MISA AMIS contract
- 1 ZOOM contract
- 1 ChatGPT contract
- 6 other software subscriptions

### network_devices (~5 records)
- 2 Routers/Modems (office + warehouse)
- 1 NAS
- 2 Network printers

---

## Import Strategy

### Bước 1: Clean dữ liệu sai
Chạy `clean-and-reimport.sql` để xóa data đã import sai vào `basic_assets`

### Bước 2: Import theo thứ tự
1. `contracts` - No dependencies
2. `network_devices` - No dependencies
3. `basic_assets` - No dependencies
4. `user_resources` - No dependencies

### Bước 3: Verify
- Check counts in each table
- Check data quality (no nulls in required fields)
- Check duplicates

---

## Next Steps

1. ✅ Clean database (run SQL script)
2. ⏳ Create corrected import script
3. ⏳ Test import
4. ⏳ Run full import
5. ⏳ Verify results
