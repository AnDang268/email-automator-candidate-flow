# 🔍 PHÂN TÍCH TÁCH BẢNG COMPANY_INFO

## 📊 HIỆN TRẠNG

### company_contacts table hiện tại:
```sql
-- EMPLOYEE DATA (giữ lại)
full_name, position_title, email, phone, extension
department_id, can_be_hr_contact, can_be_interviewer
employee_code, is_active, sort_order

-- COMPANY DATA (chuyển sang company_info)
company_name, company_full_name, company_address
company_branch_address, company_tax_code, company_phone
company_email, company_website, company_logo_url
```

## 🎯 SAU KHI TÁCH

### 1. company_info table (mới):
```sql
CREATE TABLE company_info (
  id SERIAL PRIMARY KEY,
  company_name TEXT,
  company_full_name TEXT,
  address TEXT,
  branch_address TEXT,
  tax_code TEXT,
  phone TEXT,
  email TEXT,
  website TEXT,
  logo_url TEXT
);
```

### 2. company_contacts table (clean):
```sql
-- CHỈ EMPLOYEE DATA
full_name, position_title, email, phone, extension
department_id, can_be_hr_contact, can_be_interviewer
employee_code, is_active, sort_order
```

## 💡 TÁC ĐỘNG CODE

### ✅ KHÔNG CẦN SỬA:

#### Email Templates:
- Template files: KHÔNG ĐỔI
- Variables: {{companyName}}, {{companyPhone}} - KHÔNG ĐỔI
- UI components: KHÔNG ĐỔI

#### Interviewer UI:
- Vẫn dùng company_contacts table
- Vẫn filter can_be_interviewer = true
- CRUD vẫn như cũ

### 🔧 CẦN SỬA (MINIMAL):

#### companyInfoService.ts:
```typescript
// OLD (1 line):
.from('company_contacts')

// NEW (1 line):
.from('company_info')
```

#### Migration:
1. Tạo company_info table
2. Copy company_* data từ company_contacts
3. Drop company_* columns từ company_contacts

## 📋 STEP-BY-STEP PLAN

### Phase 1: Tạo company_info table
```sql
-- 1. Create table
CREATE TABLE company_info AS
SELECT DISTINCT
  company_name, company_full_name, company_address,
  company_branch_address, company_tax_code,
  company_phone, company_email, company_website, company_logo_url
FROM company_contacts WHERE is_active = true LIMIT 1;
```

### Phase 2: Update service (1 line change)
```typescript
// companyInfoService.ts line 46:
.from('company_info')  // ← CHỈ SỬA DÒNG NÀY
```

### Phase 3: Clean company_contacts
```sql
-- Drop company columns
ALTER TABLE company_contacts
DROP COLUMN company_name,
DROP COLUMN company_full_name,
-- ... (all company_* columns)
```

## ✅ KẾT QUẢ

### Company Info:
- ✅ Templates: KHÔNG ĐỔI
- ✅ Services: SỬA 1 DÒNG
- ✅ UI: KHÔNG ĐỔI

### Interviewer Management:
- ✅ Vẫn từ company_contacts
- ✅ CRUD không đổi
- ✅ UI không đổi

### Benefits:
- 🎯 Clean separation: Company vs Employee
- 🎯 No template changes
- 🎯 Minimal code changes
- 🎯 No UI changes needed

## 🚨 ANSWER TO QUESTIONS:

**Q: Có sửa email_templates & code servers ko?**
**A: KHÔNG - chỉ sửa 1 dòng trong companyInfoService.ts**

**Q: UI interviewer lúc này sẽ lấy bảng nào?**
**A: VẪN company_contacts table (chỉ employee data)**