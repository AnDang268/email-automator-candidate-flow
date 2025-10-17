# 🎯 FINAL ARCHITECTURE FIX PLAN

## 🗃️ DATABASE STRUCTURE (ĐÚNG)

### ✅ 1. COMPANY_INFO table (mới tạo)
```sql
CREATE TABLE company_info (
  id SERIAL PRIMARY KEY,
  company_name TEXT NOT NULL,
  company_full_name TEXT,
  address TEXT,
  branch_address TEXT,
  tax_code TEXT,
  phone TEXT,
  email TEXT,
  website TEXT,
  logo_url TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

### ✅ 2. COMPANY_CONTACTS table (chỉ employee)
```sql
-- Giữ nguyên structure, XÓA company_* fields
ALTER TABLE company_contacts
DROP COLUMN company_name,
DROP COLUMN company_full_name,
DROP COLUMN company_address,
DROP COLUMN company_branch_address,
DROP COLUMN company_tax_code,
DROP COLUMN company_phone,
DROP COLUMN company_email,
DROP COLUMN company_website,
DROP COLUMN company_logo_url;
```

### ✅ 3. DEPARTMENTS table (đã có)
- Đã fix với button

### ✅ 4. INTERVIEWERS management
- **Chỉ dùng company_contacts** với `can_be_interviewer = true`
- **Xóa table interviewers** để tránh confusion

## 🔧 IMPLEMENTATION PLAN

### Phase 1: Tạo company_info table
1. Tạo table mới
2. Migration data từ company_contacts
3. Update companyInfoService để đọc từ table mới

### Phase 2: Clean company_contacts
1. Xóa company_* columns
2. Chỉ giữ employee data

### Phase 3: Fix interviewer logic
1. Chỉ dùng company_contacts
2. Xóa table interviewers
3. Update service để đọc từ 1 source

## 📋 SERVICES UPDATE

### companyInfoService.ts
```typescript
// FROM: company_contacts table (company_* fields)
// TO: company_info table
async getCompanyInfo() {
  const { data } = await supabase
    .from('company_info')  // <-- NEW TABLE
    .select('*')
    .eq('is_active', true)
    .single();
}
```

### companyContactsService.ts
```typescript
// UNCHANGED: Vẫn đọc từ company_contacts
// Chỉ employee data
async getInterviewers() {
  return supabase
    .from('company_contacts')
    .select('*')
    .eq('can_be_interviewer', true);
}
```

## 🎯 RESULT ARCHITECTURE

1. **Company Info** → `company_info` table (riêng biệt)
2. **HR/Interviewers** → `company_contacts` table (chỉ employees)
3. **Departments** → `departments` table (đã fix)
4. **Templates** → Không cần sửa, chỉ fix data source

## ✅ BENEFITS

- **Clean separation**: Company vs Employee data
- **Single source**: Interviewer chỉ từ company_contacts
- **Proper CRUD**: Mỗi entity có table riêng
- **No template changes**: Chỉ fix backend data source