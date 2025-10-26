# 📊 Candidates Table Columns vs AI Extraction Prompts

**Purpose:** So sánh columns trong candidates table với AI extraction prompts để đảm bảo mapping đầy đủ

---

## 🗂️ **Candidates Table Columns**

### **Core Fields** (từ initial_schema.sql)
1. ✅ `id` - UUID (auto-generated)
2. ✅ `full_name` - TEXT NOT NULL
3. ✅ `email` - TEXT UNIQUE NOT NULL
4. ✅ `phone` - TEXT
5. ✅ `cv_url` - TEXT

### **Additional Fields** (từ archive/create-basic-tables.sql)
6. ✅ `position_applied` - TEXT
7. ✅ `status` - TEXT (PENDING, INTERVIEW, ACCEPTED, REJECTED)
8. ✅ `experience_years` - INTEGER
9. ✅ `education_level` - TEXT
10. ✅ `location` - TEXT
11. ✅ `salary_expectation` - DECIMAL(12,2)
12. ✅ `interview_date` - TIMESTAMP
13. ✅ `notes` - TEXT
14. ✅ `resume_url` - TEXT
15. ✅ `skills` - TEXT[]
16. ✅ `source_id` - UUID (FK to candidate_sources)
17. ✅ `created_by` - UUID (FK to profiles)
18. ✅ `created_at` - TIMESTAMP
19. ✅ `updated_at` - TIMESTAMP

**TOTAL: 19 columns**

---

## 🤖 **AI Extraction Prompts** (ai_extraction_prompts table)

### **Current Prompts** (8 prompts)
1. ✅ `full_name` → maps to `full_name`
2. ✅ `email` → maps to `email`
3. ✅ `phone` → maps to `phone`
4. ✅ `dob` (date of birth) → **NO MATCH** ❌
5. ✅ `address` → **NO MATCH** ❌
6. ✅ `position` → maps to `position_applied`
7. ✅ `experience_years` → maps to `experience_years`
8. ✅ `education` → maps to `education_level`

**Additional prompts cần thêm:**
9. ⏳ `skills` → maps to `skills`
10. ⏳ `career_objectives` → maps to `notes` (hoặc tạo column mới)
11. ⏳ `salary_expectation` → maps to `salary_expectation`
12. ⏳ `location` → maps to `location`
13. ⏳ `linkedin_url` → **NO COLUMN** (cần thêm column)

---

## 📋 **Gap Analysis: Prompts vs Database**

### **✅ MATCHED (8/8 current prompts mapped)**

| Prompt Field | Database Column | Type | Status |
|--------------|-----------------|------|--------|
| `full_name` | `full_name` | TEXT | ✅ Matched |
| `email` | `email` | TEXT | ✅ Matched |
| `phone` | `phone` | TEXT | ✅ Matched |
| `position` | `position_applied` | TEXT | ✅ Matched |
| `experience_years` | `experience_years` | INTEGER | ✅ Matched |
| `education` | `education_level` | TEXT | ✅ Matched |

### **❌ NO MATCH (Prompts có, DB không có)**

| Prompt Field | Suggested Column | Type | Priority |
|--------------|------------------|------|----------|
| `dob` | `date_of_birth` | DATE | P2 - Medium |
| `address` | `address` | TEXT | P2 - Medium |

### **⏳ MISSING PROMPTS (DB có, prompts không có)**

| Database Column | Missing Prompt | Type | Priority |
|-----------------|----------------|------|----------|
| `skills` | `skills` | TEXT[] | P0 - Critical |
| `salary_expectation` | `salary_expectation` | DECIMAL | P1 - High |
| `location` | `location` | TEXT | P1 - High |
| `notes` / `career_objectives` | `career_objectives` | TEXT | P2 - Medium |

### **🆕 RECOMMENDED NEW COLUMNS**

| New Column | Purpose | Type | Priority |
|------------|---------|------|----------|
| `linkedin_url` | LinkedIn profile | TEXT | P1 - High |
| `portfolio_url` | Portfolio website | TEXT | P2 - Medium |
| `github_url` | GitHub profile | TEXT | P3 - Low |

---

## 🎯 **Action Plan**

### **Phase 1: Thêm Prompts cho columns có sẵn** (P0-P1)

```sql
-- Add missing prompts to ai_extraction_prompts
INSERT INTO ai_extraction_prompts (
  field_name,
  display_name,
  field_type,
  is_required,
  priority,
  prompt_template
) VALUES

-- 1. Skills (P0 - Critical)
(
  'skills',
  'Kỹ năng',
  'array',
  false,
  9,
  'Trích xuất TẤT CẢ KỸ NĂNG của ứng viên từ CV.

QUAN TRỌNG:
- Kỹ năng bao gồm: Technical skills, Soft skills, Languages, Certifications
- Trả về dạng ARRAY: ["skill1", "skill2", "skill3"]
- Mỗi skill là 1 string ngắn gọn (2-5 từ)
- KHÔNG trả về mô tả dài, chỉ tên kỹ năng

VÍ DỤ OUTPUT:
["Excel", "Word", "Kế toán", "Thuế", "Tiếng Anh giao tiếp", "Quản lý nhân sự"]

Nếu KHÔNG TÌM THẤY → Trả về: []'
),

-- 2. Salary Expectation (P1 - High)
(
  'salary_expectation',
  'Mức lương mong muốn',
  'number',
  false,
  10,
  'Trích xuất MỨC LƯƠNG MONG MUỐN của ứng viên (số tiền VNĐ/tháng).

QUAN TRỌNG:
- Tìm các từ khóa: "mức lương", "lương mong muốn", "expected salary", "salary expectation"
- Chỉ lấy SỐ (VD: 15000000, 20000000)
- Nếu có "triệu" → nhân với 1,000,000 (VD: "15 triệu" = 15000000)
- Nếu không rõ → trả về 0

VÍ DỤ:
- Input: "Mức lương mong muốn: 15 triệu"
- Output: 15000000

Nếu KHÔNG TÌM THẤY → Trả về: 0'
),

-- 3. Location (P1 - High)
(
  'location',
  'Địa điểm làm việc mong muốn',
  'string',
  false,
  11,
  'Trích xuất ĐỊA ĐIỂM LÀM VIỆC MONG MUỐN của ứng viên.

QUAN TRỌNG:
- Tìm các từ khóa: "nơi làm việc", "địa điểm", "location", "khu vực"
- Format: "Quận/Huyện, Thành phố" hoặc "Thành phố"
- Ưu tiên địa điểm trong phần "Thông tin cá nhân", KHÔNG lấy từ phần kinh nghiệm

VÍ DỤ OUTPUT:
- "Quận 1, Tp.HCM"
- "Hà Nội"
- "Tất cả các quận Tp.HCM"

Nếu KHÔNG TÌM THẤY → Trả về: ""'
),

-- 4. Career Objectives (P2 - Medium)
(
  'career_objectives',
  'Mục tiêu nghề nghiệp',
  'string',
  false,
  12,
  'Trích xuất MỤC TIÊU NGHỀ NGHIỆP / TÓM TẮT BẢN THÂN của ứng viên.

QUAN TRỌNG:
- Tìm phần: "Mục tiêu", "Objective", "Career Goal", "Summary", "Tóm tắt"
- Lấy 2-3 câu TÓM TẮT (không quá 200 từ)
- KHÔNG lấy toàn bộ CV

VÍ DỤ OUTPUT:
"Tìm kiếm vị trí Kế toán trưởng tại công ty ổn định, có cơ hội phát triển lâu dài. Hơn 15 năm kinh nghiệm trong lĩnh vực kế toán, tài chính."

Nếu KHÔNG TÌM THẤY → Trả về: ""'
);
```

### **Phase 2: Thêm columns mới vào candidates table**

```sql
-- Add missing columns
ALTER TABLE candidates ADD COLUMN IF NOT EXISTS date_of_birth DATE;
ALTER TABLE candidates ADD COLUMN IF NOT EXISTS address TEXT;
ALTER TABLE candidates ADD COLUMN IF NOT EXISTS linkedin_url TEXT;
ALTER TABLE candidates ADD COLUMN IF NOT EXISTS career_objectives TEXT;

-- Comments
COMMENT ON COLUMN candidates.date_of_birth IS 'Ngày sinh của ứng viên';
COMMENT ON COLUMN candidates.address IS 'Địa chỉ hiện tại của ứng viên';
COMMENT ON COLUMN candidates.linkedin_url IS 'LinkedIn profile URL';
COMMENT ON COLUMN candidates.career_objectives IS 'Mục tiêu nghề nghiệp / tóm tắt bản thân';

-- Add prompts for new columns
INSERT INTO ai_extraction_prompts (
  field_name, display_name, field_type, is_required, priority, prompt_template
) VALUES
(
  'date_of_birth',
  'Ngày sinh',
  'string',
  false,
  13,
  'Trích xuất NGÀY SINH của ứng viên.

FORMAT: DD/MM/YYYY hoặc YYYY-MM-DD

VÍ DỤ: "13/10/1983" hoặc "1983-10-13"

Nếu KHÔNG TÌM THẤY → Trả về: ""'
),
(
  'linkedin_url',
  'LinkedIn URL',
  'string',
  false,
  14,
  'Trích xuất LINKEDIN URL của ứng viên.

QUAN TRỌNG:
- Tìm link có chứa "linkedin.com"
- Phải là full URL: https://www.linkedin.com/in/username

Nếu KHÔNG TÌM THẤY → Trả về: ""'
);
```

---

## 📊 **Final Mapping Table**

| # | Prompt Field | Database Column | Type | Required | Priority |
|---|--------------|-----------------|------|----------|----------|
| 1 | `full_name` | `full_name` | TEXT | YES | 1 |
| 2 | `email` | `email` | TEXT | YES | 2 |
| 3 | `phone` | `phone` | TEXT | YES | 3 |
| 4 | `date_of_birth` | `date_of_birth` | DATE | NO | 4 |
| 5 | `address` | `address` | TEXT | NO | 5 |
| 6 | `position` | `position_applied` | TEXT | NO | 6 |
| 7 | `experience_years` | `experience_years` | INTEGER | NO | 7 |
| 8 | `education` | `education_level` | TEXT | NO | 8 |
| 9 | `skills` | `skills` | TEXT[] | NO | 9 |
| 10 | `salary_expectation` | `salary_expectation` | DECIMAL | NO | 10 |
| 11 | `location` | `location` | TEXT | NO | 11 |
| 12 | `career_objectives` | `career_objectives` | TEXT | NO | 12 |
| 13 | `linkedin_url` | `linkedin_url` | TEXT | NO | 14 |

**TOTAL: 13 fields fully mapped**

---

## ✅ **Summary**

### **Current Status:**
- ✅ 8 prompts có sẵn
- ❌ 5 prompts còn thiếu (skills, salary, location, career_objectives, linkedin)
- ❌ 4 columns cần thêm (date_of_birth, address, linkedin_url, career_objectives)

### **After Implementation:**
- ✅ 13 prompts đầy đủ
- ✅ 13 columns được map chính xác
- ✅ 100% coverage cho CV import

---

## 🚀 **Migration Instructions**

### **Option 1: Manual SQL Execution (RECOMMENDED)**

1. Open Supabase Dashboard → SQL Editor: https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf/sql
2. Copy & paste `docs/MANUAL_MIGRATION_20251026.sql`
3. Click **RUN** to execute
4. Verify results at the bottom of the output

### **Option 2: Automated Migration** (if service role key available)

```bash
npx supabase db push --db-url "YOUR_SERVICE_ROLE_URL"
```

### **Migration Files:**

- 📄 `supabase/migrations/20251026000000_add_missing_prompts_and_columns.sql`
- 📄 `docs/MANUAL_MIGRATION_20251026.sql` (for dashboard execution)

---

**Created:** 2025-10-26
**Status:** ✅ Migration Ready
**Next Step:** Execute `docs/MANUAL_MIGRATION_20251026.sql` in Supabase Dashboard
