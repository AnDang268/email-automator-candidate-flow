# Hướng dẫn Import Templates vào Google Sheets

## 🔗 Link Google Sheet của bạn

https://docs.google.com/spreadsheets/d/1HbIT2XE1G0CqYowNwEmCvUjYLY-QK6wtweIu3-agWJM/edit?usp=sharing

---

## 📋 Cách Import từng sheet

### Bước 1: Tạo các Sheet tabs

1. Mở Google Sheet
2. Tạo 10 tabs với tên:
   - `README`
   - `Laptops_Template`
   - `Mobiles_Template`
   - `Printers_Template`
   - `SIM_Cards_Template`
   - `Email_Accounts_Template`
   - `Software_Licenses_Template`
   - `Software_Contracts_Template`
   - `Domain_Contracts_Template`
   - `Network_Devices_Template`

### Bước 2: Import từng CSV file

**Cách 1: Import thủ công (Recommended)**

Với mỗi tab:

1. Click vào tab (VD: `Laptops_Template`)
2. File → Import → Upload
3. Chọn file CSV tương ứng (VD: `02_Laptops_Template.csv`)
4. Import location: **Replace current sheet**
5. Separator type: **Comma**
6. Click **Import data**

**Cách 2: Copy/Paste**

1. Mở file CSV bằng Excel hoặc text editor
2. Select all → Copy
3. Vào Google Sheet tab tương ứng
4. Click cell A1
5. Paste (Ctrl+V)
6. Chọn "Split text to columns" nếu được hỏi

### Bước 3: Format Headers

Với mỗi sheet (trừ README):

**Row 1 (Headers):**

- Font: **Bold**
- Background: `#4A86E8` (Xanh dương nhạt)
- Text color: White
- Freeze row: View → Freeze → 1 row

**Row 2 (Data types):**

- Font: _Italic_
- Background: `#FFF2CC` (Vàng nhạt)
- Text size: 9pt

**Row 3 (Example data):**

- Background: `#F3F3F3` (Xám nhạt)

### Bước 4: Add Data Validation

**Sheet: Laptops_Template**

- Column C (Department): Data validation → List: `Sales,IT,HR,Marketing,Accounting,Purchasing,Warehouse,BOD`
- Column L (Status): List: `ACTIVE,MAINTENANCE,RETIRED,LOST,DAMAGED,IN_STOCK`
- Column M (Condition): List: `NEW,EXCELLENT,GOOD,FAIR,POOR,BROKEN`

**Sheet: Mobiles_Template**

- Column C (Department): Same as above
- Column K (Status): `ACTIVE,MAINTENANCE,RETIRED,LOST,DAMAGED,IN_STOCK`
- Column L (Condition): `NEW,EXCELLENT,GOOD,FAIR,POOR,BROKEN`

**Sheet: Printers_Template**

- Column C (Department): `Sales,IT,HR,Marketing,Accounting,Purchasing,Warehouse,BOD,Văn phòng,Kho`
- Column I (Print Type): `LASER,INKJET,MULTIFUNCTION`
- Column J (Status): `ACTIVE,MAINTENANCE,RETIRED`
- Column K (Condition): `NEW,EXCELLENT,GOOD,FAIR,POOR,BROKEN`

**Sheet: SIM_Cards_Template**

- Column C (Department): `Sales,IT,HR,Marketing,Accounting,Purchasing,Warehouse,BOD`
- Column F (Carrier): `Viettel,Vinaphone,Mobiphone,VNPT`
- Column J (Status): `ACTIVE,INACTIVE,EXPIRED,SUSPENDED`

**Sheet: Email_Accounts_Template**

- Column C (Department): `Sales,IT,HR,Marketing,Accounting,Purchasing,Warehouse,BOD`
- Column H (Status): `ACTIVE,INACTIVE,SUSPENDED`

**Sheet: Software_Licenses_Template**

- Column C (Department): `Sales,IT,HR,Marketing,Accounting,Purchasing,Warehouse,BOD`
- Column F (License Type): `PERPETUAL,SUBSCRIPTION,TRIAL,EDUCATIONAL`
- Column H (Status): `ACTIVE,INACTIVE,EXPIRED`

**Sheet: Software_Contracts_Template**

- Column C (Contract Type): `SERVICE,SOFTWARE,MAINTENANCE,SUPPORT,OTHER`
- Column F (Currency): `VND,USD,EUR`
- Column I (Auto Renewal): `YES,NO`
- Column M (Status): `DRAFT,ACTIVE,EXPIRED,CANCELLED`

**Sheet: Domain_Contracts_Template**

- Column G (Auto Renewal): `YES,NO`
- Column L (Status): `ACTIVE,EXPIRED,CANCELLED`

**Sheet: Network_Devices_Template**

- Column B (Device Type): `ROUTER,SWITCH,MODEM,ACCESS_POINT,FIREWALL`
- Column M (Status): `ACTIVE,MAINTENANCE,OFFLINE,TESTING,DECOMMISSIONED`

### Bước 5: Protect Headers

Protect Row 1 và Row 2 để không ai edit nhầm:

1. Select Row 1-2
2. Right click → Protect range
3. Set permissions: **Only you**
4. Done

### Bước 6: Share Settings

1. Click "Share" button
2. Change access: **Anyone with the link**
3. Role: **Editor** (để team có thể nhập data)
4. Copy link

---

## ✅ Checklist hoàn thành

- [ ] Tạo đủ 10 tabs với đúng tên
- [ ] Import 10 CSV files vào đúng tabs
- [ ] Format headers (row 1: bold blue, row 2: italic yellow, row 3: gray)
- [ ] Freeze row 1 trên tất cả sheets
- [ ] Add data validation dropdowns cho các enum columns
- [ ] Protect row 1-2 trên tất cả sheets
- [ ] Set share permission: Anyone with link can edit
- [ ] Test download 1 sheet as CSV
- [ ] Update link vào `GOOGLE_SHEET_TEMPLATE.md`

---

## 🎨 Color Reference

| Element            | Background Color   | Text Color |
| ------------------ | ------------------ | ---------- |
| Headers (Row 1)    | `#4A86E8` (Blue)   | White      |
| Data types (Row 2) | `#FFF2CC` (Yellow) | Black      |
| Example (Row 3)    | `#F3F3F3` (Gray)   | Black      |
| Data rows          | White              | Black      |

---

## 🔧 Troubleshooting

**Q: CSV không import đúng columns?**
A: Đảm bảo separator type là "Comma" khi import

**Q: Data validation không hoạt động?**
A: Apply cho toàn bộ column từ row 4 đến row 1000 (VD: C4:C1000)

**Q: Làm sao để user không xóa headers?**
A: Protect range cho row 1-2, set permission "Only you"

**Q: Export CSV có bị lỗi font tiếng Việt?**
A: Khi download, chọn File → Download → CSV, encoding sẽ tự động là UTF-8

---

## 📝 Notes

- Sau khi setup xong, file CSV templates ở folder này chỉ để backup
- Mọi thay đổi data nên làm trực tiếp trên Google Sheets
- Google Sheets sẽ tự động save history, có thể restore version cũ nếu cần
- Recommend tạo thêm 1 tab "CHANGELOG" để track các thay đổi lớn

---

**Setup by:** Claude AI
**Last updated:** 2025-10-03
