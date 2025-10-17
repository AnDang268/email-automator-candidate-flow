# 🏢 POSITIONS & COMPANY CONTACTS SYSTEM - KNOWLEDGE BASE

**Updated:** 2025-09-19
**Migration:** `20250919000000_create_positions_and_company_contacts.sql`

## 📋 OVERVIEW

Hệ thống quản lý vị trí tuyển dụng và nhân viên liên hệ, được thiết kế để cung cấp đầy đủ thông tin cho email templates.

## 🗃️ DATABASE STRUCTURE

### 📊 **Bảng `company_contacts`**
Quản lý thông tin nhân viên/liên hệ trong công ty.

```sql
public.company_contacts (
    id UUID PRIMARY KEY,
    employee_code VARCHAR(20) UNIQUE,     -- Mã nhân viên: HR001, IT001
    full_name TEXT NOT NULL,              -- Họ tên đầy đủ
    position_title TEXT NOT NULL,         -- Chức vụ: "Trưởng bộ phận Hành chính – Nhân sự"
    email TEXT NOT NULL,                  -- Email liên hệ
    phone TEXT,                           -- SĐT
    extension TEXT,                       -- Số máy lẻ
    department_id INTEGER REFERENCES departments(id),

    -- Vai trò trong email system
    can_be_hr_contact BOOLEAN,            -- Có thể làm HR contact
    can_be_interviewer BOOLEAN,           -- Có thể phỏng vấn
    can_send_emails BOOLEAN,              -- Có thể gửi email thay công ty

    email_signature_template TEXT,        -- Template chữ ký email
    is_active BOOLEAN,
    sort_order INTEGER,
    created_at, updated_at, created_by, updated_by
)
```

### 📊 **Bảng `positions`**
Quản lý vị trí tuyển dụng với đầy đủ thông tin cho email templates.

```sql
public.positions (
    id UUID PRIMARY KEY,
    position_code VARCHAR(50) UNIQUE,     -- Mã vị trí: MKT001, FIN001
    position_name TEXT NOT NULL,          -- Tên vị trí: "Content Marketing"
    description TEXT,                     -- Mô tả công việc
    requirements TEXT,                    -- Yêu cầu ứng viên
    benefits TEXT,                        -- Phúc lợi

    -- Relationships
    department_id INTEGER REFERENCES departments(id),
    hr_contact_id UUID REFERENCES company_contacts(id),     -- Người HR ký email
    interviewer_id UUID REFERENCES company_contacts(id),    -- Người phỏng vấn

    -- Thông tin công ty (cho email templates)
    company_name TEXT DEFAULT 'CÔNG TY TNHH KIÊN THÀNH TÍN',
    company_full_name TEXT,
    company_address TEXT,
    company_phone TEXT DEFAULT '(028) 3xxx-xxxx',
    company_email TEXT DEFAULT 'nhansu@kienthanhtin.com',
    company_website TEXT DEFAULT 'kienthanhtin.com',
    company_logo_url TEXT,

    -- Thông tin HR (fallback)
    hr_manager_name TEXT DEFAULT 'Trần Thúy Ngọc',
    hr_manager_title TEXT DEFAULT 'Trưởng bộ phận Hành chính – Nhân sự',
    hr_manager_email TEXT DEFAULT 'nhansu@kienthanhtin.com',

    -- Thông tin phỏng vấn
    default_interview_location TEXT,
    interview_duration_minutes INTEGER DEFAULT 60,
    interview_type TEXT CHECK (interview_type IN ('in_person', 'online', 'phone', 'hybrid')),

    -- Thông tin tuyển dụng
    salary_range_min NUMERIC,
    salary_range_max NUMERIC,
    salary_currency TEXT DEFAULT 'VND',
    job_type TEXT CHECK (job_type IN ('full_time', 'part_time', 'contract', 'internship')),
    experience_required TEXT,
    education_required TEXT,

    -- Ưu tiên và trạng thái
    urgent_level TEXT CHECK (urgent_level IN ('low', 'normal', 'high', 'urgent')),
    status TEXT CHECK (status IN ('draft', 'active', 'paused', 'closed', 'cancelled')),
    priority INTEGER CHECK (priority BETWEEN 1 AND 5),

    headcount_needed INTEGER DEFAULT 1,
    headcount_filled INTEGER DEFAULT 0,

    created_at, updated_at, created_by, updated_by
)
```

## 🔗 RELATIONSHIPS

```
departments (existing)
    ↳ company_contacts.department_id
    ↳ positions.department_id

company_contacts
    ↳ positions.hr_contact_id      (người HR ký email)
    ↳ positions.interviewer_id     (người phỏng vấn)

profiles (existing)
    ↳ positions.created_by
    ↳ positions.updated_by
```

## 📋 DATA MAPPINGS

### **Departments có sẵn:**
- `IT` (1) - Phòng Công nghệ thông tin
- `HR` (2) - Phòng Nhân sự
- `SALES` (3) - Phòng Kinh doanh
- `MARKETING` (4) - Phòng Marketing
- `FINANCE` (5) - Phòng Tài chính
- `OPERATIONS` (6) - Phòng Vận hành
- `WAREHOUSE` (7) - Kho

### **Company Contacts:**
- `HR001` - Trần Thúy Ngọc (HR Manager)
- `IT001` - Phạm Văn An (IT Manager)
- `MKT001` - Nguyễn Thị Mai (Marketing Manager)
- `SAL001` - Trần Minh Tuấn (Sales Manager)
- `FIN001` - Đỗ Thị Lan (Finance Manager)
- `OPS001` - Võ Văn Hùng (Operations Manager)
- `WH001` - Phan Văn Đức (Warehouse Manager)

### **20 Positions đã tạo:**

**Marketing (4):**
- `MKT001` - Content Marketing
- `MKT002` - Marketing Production
- `MKT003` - Nhân viên Marketing

**Finance (5):**
- `FIN001` - Kế toán
- `FIN002` - Kế toán thuế
- `FIN003` - Kế toán tổng hợp

**Operations (6):**
- `OPS001` - Nhân viên thu mua
- `OPS002` - Nhân viên Thu mua
- `OPS003` - Nhân viên Kỹ thuật
- `OPS004` - Nhân viên QA

**IT (1):**
- `IT001` - Nhân viên Công nghệ

**Warehouse (7):**
- `WH001` - Thủ kho
- `WH002` - Nhân viên Giao nhận
- `WH003` - Nhân viên Kho
- `WH004` - Nhân viên Lái xe

**Sales (3):**
- `SAL001` - Nhân viên Kinh doanh (online)
- `SAL002` - Nhân viên Kinh doanh
- `SAL003` - Nhân viên Kinh doanh Kỹ thuật

**HR (2):**
- `HR001` - Nhân viên Nhân sự hành chính
- `HR002` - Nhân viên Tạp vụ

## 🔍 VIEWS & FUNCTIONS

### **Views:**
- `v_positions_complete` - Đầy đủ thông tin positions với joins
- `v_positions_active` - Chỉ positions đang active
- `v_hr_contacts` - Danh sách HR contacts
- `v_interviewers` - Danh sách interviewers

### **Functions:**
- `get_position_email_data(position_code)` - Lấy data cho email templates
- `get_active_positions()` - Lấy danh sách positions cho dropdown

## 📧 EMAIL TEMPLATE INTEGRATION

### **Variables available:**
```javascript
// Company Info
{{companyName}}         // "CÔNG TY TNHH KIÊN THÀNH TÍN"
{{companyFullName}}     // "CÔNG TY TRÁCH NHIỆM HỮU HẠN KIÊN THÀNH TÍN"
{{companyAddress}}      // Địa chỉ công ty
{{companyPhone}}        // "(028) 3xxx-xxxx"
{{companyEmail}}        // "nhansu@kienthanhtin.com"
{{companyWebsite}}      // "kienthanhtin.com"

// Position Info
{{position}}            // "Content Marketing"
{{positionCode}}        // "MKT001"
{{department}}          // "Marketing Department"
{{salary_range_min}}    // 12000000
{{salary_range_max}}    // 18000000

// HR Manager Info
{{hrManagerName}}       // "Trần Thúy Ngọc"
{{hrManagerTitle}}      // "Trưởng bộ phận Hành chính – Nhân sự"
{{hrManagerEmail}}      // "nhansu@kienthanhtin.com"
{{hrManagerPhone}}      // "(028) 3xxx-0001"

// Interviewer Info
{{interviewer}}         // "Nguyễn Thị Mai"
{{interviewerTitle}}    // "Trưởng phòng Marketing"
{{interviewerEmail}}    // "marketing@kienthanhtin.com"
{{interviewerPhone}}    // "(028) 3xxx-2001"

// Interview Info
{{interviewLocation}}   // "Văn phòng công ty"
{{interviewDuration}}   // 60
{{interviewType}}       // "in_person"
```

### **Query example:**
```sql
-- Lấy đầy đủ thông tin cho email template
SELECT * FROM v_positions_complete
WHERE position_code = 'MKT001';

-- Hoặc dùng function
SELECT get_position_email_data('MKT001');
```

## 🔐 SECURITY

### **RLS Policies:**
- **Read:** Authenticated users có thể đọc active positions
- **Write:** Chỉ HR admin/staff có thể tạo/sửa positions
- **company_contacts:** HR admin quản lý

### **Permissions:**
- `authenticated` role có thể:
  - SELECT từ views
  - EXECUTE functions
  - SELECT positions với status = 'active'

## 🚀 API ENDPOINTS SUGGESTED

### **Frontend cần tạo:**
```javascript
// API calls for UI
GET /api/positions/active          // Lấy danh sách positions cho dropdown
GET /api/positions/:code           // Lấy chi tiết position
GET /api/positions/:code/email     // Lấy data cho email template
GET /api/company-contacts/hr       // Lấy danh sách HR contacts
GET /api/company-contacts/interviewers  // Lấy danh sách interviewers

// Admin APIs
POST /api/positions                // Tạo position mới
PUT /api/positions/:id             // Cập nhật position
DELETE /api/positions/:id          // Xóa position
```

## 🎯 UI INTEGRATION

### **Candidate Application Form:**
```javascript
// UI sẽ load:
1. Dropdown positions từ get_active_positions()
2. Khi chọn position → auto-fill department, HR contact, interviewer
3. Save application với position_id thay vì position text
```

### **Email Templates:**
```javascript
// Khi gửi email:
1. Lấy position_code từ application
2. Gọi get_position_email_data(position_code)
3. Replace variables trong email template
4. Send email với đầy đủ thông tin
```

## 🔄 MIGRATION STATUS

✅ **Completed:**
- Tables created: `company_contacts`, `positions`
- Views created: `v_positions_complete`, `v_positions_active`, etc.
- Functions created: `get_position_email_data()`, `get_active_positions()`
- Data inserted: 8 company contacts, 20 positions
- RLS policies applied
- Indexes created for performance

⏳ **Next Steps:**
- Chạy migration: `npx supabase db push`
- Tạo API endpoints trong frontend
- Cập nhật UI để sử dụng positions system
- Test email templates với data mới

## 🐛 TROUBLESHOOTING

### **Common Issues:**
1. **Migration fails:** Check departments table exists first
2. **Permission denied:** Ensure RLS policies are correct
3. **Email variables empty:** Check position_code mapping in applications table
4. **UI not loading positions:** Check get_active_positions() function

### **Debug Queries:**
```sql
-- Check data
SELECT COUNT(*) FROM positions;
SELECT COUNT(*) FROM company_contacts;

-- Test function
SELECT get_active_positions();
SELECT get_position_email_data('MKT001');

-- Check views
SELECT * FROM v_positions_active LIMIT 5;
```

---

## 📞 SUPPORT

Nếu gặp vấn đề với positions system, check:
1. Migration đã chạy thành công chưa
2. RLS policies có đúng không
3. Functions có permissions chưa
4. UI có gọi đúng API endpoints không

**File này sẽ được cập nhật khi có thay đổi trong hệ thống.**